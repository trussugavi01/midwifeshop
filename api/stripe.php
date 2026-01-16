<?php
/**
 * Stripe Payment API Endpoint
 * Handles payment intent creation and confirmation
 */

error_reporting(E_ALL);
ini_set('display_errors', 0);
ob_start();

header('Content-Type: application/json');

// Set CORS headers based on environment
$allowedOrigins = ['https://midwifeplus.shop', 'http://localhost', 'http://localhost:8080'];
$origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
if (in_array($origin, $allowedOrigins)) {
    header('Access-Control-Allow-Origin: ' . $origin);
} else {
    header('Access-Control-Allow-Origin: https://midwifeplus.shop');
}
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/../config/env.php';
require_once __DIR__ . '/../config/database.php';

class StripeAPI {
    private $db;
    private $secretKey;
    
    public function __construct($database) {
        $this->db = $database;
        $this->secretKey = STRIPE_SECRET_KEY;
    }
    
    /**
     * Handle API requests
     */
    public function handleRequest() {
        $method = $_SERVER['REQUEST_METHOD'];
        $action = isset($_GET['action']) ? $_GET['action'] : '';
        
        switch ($action) {
            case 'create-payment-intent':
                if ($method === 'POST') {
                    $this->createPaymentIntent();
                } else {
                    $this->sendError('Method not allowed', 405);
                }
                break;
                
            case 'get-config':
                $this->getConfig();
                break;
                
            case 'confirm-payment':
                if ($method === 'POST') {
                    $this->confirmPayment();
                } else {
                    $this->sendError('Method not allowed', 405);
                }
                break;
                
            default:
                $this->sendError('Invalid action', 400);
        }
    }
    
    /**
     * Get Stripe publishable key
     */
    private function getConfig() {
        $this->sendResponse([
            'publishableKey' => STRIPE_PUBLISHABLE_KEY
        ]);
    }
    
    /**
     * Create a Payment Intent
     */
    private function createPaymentIntent() {
        try {
            $input = json_decode(file_get_contents('php://input'), true);
            
            if (!$input) {
                $this->sendError('Invalid JSON input', 400);
                return;
            }
            
            // Validate required fields
            if (!isset($input['amount']) || !is_numeric($input['amount'])) {
                $this->sendError('Invalid amount', 400);
                return;
            }
            
            $amount = (int)($input['amount'] * 100); // Convert to pence/cents
            $currency = isset($input['currency']) ? strtolower($input['currency']) : 'gbp';
            $customerEmail = isset($input['email']) ? $input['email'] : null;
            $metadata = isset($input['metadata']) ? $input['metadata'] : [];
            
            // Create Payment Intent via Stripe API
            $paymentIntentData = [
                'amount' => $amount,
                'currency' => $currency,
                'automatic_payment_methods' => ['enabled' => 'true'],
            ];
            
            if ($customerEmail) {
                $paymentIntentData['receipt_email'] = $customerEmail;
            }
            
            if (!empty($metadata)) {
                $paymentIntentData['metadata'] = $metadata;
            }
            
            // Make API call to Stripe
            $response = $this->stripeRequest('POST', 'payment_intents', $paymentIntentData);
            
            if (isset($response['error'])) {
                $this->sendError($response['error']['message'], 400);
                return;
            }
            
            // Store payment intent in database for tracking
            $this->storePaymentIntent($response['id'], $amount, $currency, $customerEmail);
            
            $this->sendResponse([
                'clientSecret' => $response['client_secret'],
                'paymentIntentId' => $response['id']
            ]);
            
        } catch (Exception $e) {
            $this->sendError('Failed to create payment intent: ' . $e->getMessage(), 500);
        }
    }
    
    /**
     * Confirm payment was successful
     */
    private function confirmPayment() {
        try {
            $input = json_decode(file_get_contents('php://input'), true);
            
            if (!isset($input['payment_intent_id'])) {
                $this->sendError('Payment intent ID required', 400);
                return;
            }
            
            // Retrieve payment intent from Stripe to verify status
            $response = $this->stripeRequest('GET', 'payment_intents/' . $input['payment_intent_id']);
            
            if (isset($response['error'])) {
                $this->sendError($response['error']['message'], 400);
                return;
            }
            
            // Update local record
            $this->updatePaymentStatus($input['payment_intent_id'], $response['status']);
            
            $this->sendResponse([
                'status' => $response['status'],
                'amount' => $response['amount'] / 100,
                'currency' => strtoupper($response['currency'])
            ]);
            
        } catch (Exception $e) {
            $this->sendError('Failed to confirm payment: ' . $e->getMessage(), 500);
        }
    }
    
    /**
     * Make a request to Stripe API
     */
    private function stripeRequest($method, $endpoint, $data = null) {
        $url = 'https://api.stripe.com/v1/' . $endpoint;
        
        $ch = curl_init();
        
        $headers = [
            'Authorization: Bearer ' . $this->secretKey,
            'Content-Type: application/x-www-form-urlencoded'
        ];
        
        curl_setopt($ch, CURLOPT_URL, $url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
        
        if ($method === 'POST' && $data) {
            curl_setopt($ch, CURLOPT_POST, true);
            curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($this->flattenArray($data)));
        }
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        
        if (curl_errno($ch)) {
            throw new Exception('Curl error: ' . curl_error($ch));
        }
        
        curl_close($ch);
        
        return json_decode($response, true);
    }
    
    /**
     * Flatten nested array for Stripe API
     */
    private function flattenArray($array, $prefix = '') {
        $result = [];
        foreach ($array as $key => $value) {
            $newKey = $prefix ? "{$prefix}[{$key}]" : $key;
            if (is_array($value)) {
                $result = array_merge($result, $this->flattenArray($value, $newKey));
            } else {
                $result[$newKey] = $value;
            }
        }
        return $result;
    }
    
    /**
     * Store payment intent in database
     */
    private function storePaymentIntent($paymentIntentId, $amount, $currency, $email) {
        try {
            // Check if payments table exists, if not create it
            $this->ensurePaymentsTable();
            
            $sql = "INSERT INTO payments (stripe_payment_intent_id, amount, currency, customer_email, status, created_at) 
                    VALUES (?, ?, ?, ?, 'pending', NOW())";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([$paymentIntentId, $amount / 100, $currency, $email]);
        } catch (Exception $e) {
            // Log but don't fail the payment
            error_log("Failed to store payment intent: " . $e->getMessage());
        }
    }
    
    /**
     * Update payment status in database
     */
    private function updatePaymentStatus($paymentIntentId, $status) {
        try {
            $sql = "UPDATE payments SET status = ?, updated_at = NOW() WHERE stripe_payment_intent_id = ?";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([$status, $paymentIntentId]);
        } catch (Exception $e) {
            error_log("Failed to update payment status: " . $e->getMessage());
        }
    }
    
    /**
     * Ensure payments table exists
     */
    private function ensurePaymentsTable() {
        $sql = "CREATE TABLE IF NOT EXISTS payments (
            id INT AUTO_INCREMENT PRIMARY KEY,
            stripe_payment_intent_id VARCHAR(255) UNIQUE NOT NULL,
            order_id INT NULL,
            amount DECIMAL(10, 2) NOT NULL,
            currency VARCHAR(3) DEFAULT 'gbp',
            customer_email VARCHAR(255),
            status VARCHAR(50) DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL,
            FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
        )";
        $this->db->exec($sql);
    }
    
    /**
     * Send JSON response
     */
    private function sendResponse($data, $statusCode = 200) {
        ob_end_clean();
        http_response_code($statusCode);
        echo json_encode($data);
        exit();
    }
    
    /**
     * Send error response
     */
    private function sendError($message, $statusCode = 400) {
        ob_end_clean();
        http_response_code($statusCode);
        echo json_encode(['error' => $message]);
        exit();
    }
}

// Initialize and handle request
try {
    $database = new Database();
    $db = $database->getConnection();
    
    if (!$db) {
        throw new Exception('Database connection failed');
    }
    
    $api = new StripeAPI($db);
    $api->handleRequest();
} catch (Exception $e) {
    ob_end_clean();
    http_response_code(500);
    echo json_encode(['error' => 'Internal server error: ' . $e->getMessage()]);
}
?>
