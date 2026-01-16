<?php
/**
 * Stripe Webhook Handler
 * Handles incoming webhook events from Stripe
 */

error_reporting(E_ALL);
ini_set('display_errors', 0);

require_once __DIR__ . '/../config/env.php';
require_once __DIR__ . '/../config/database.php';

// Stripe sends raw JSON in the body
$payload = file_get_contents('php://input');
$sigHeader = isset($_SERVER['HTTP_STRIPE_SIGNATURE']) ? $_SERVER['HTTP_STRIPE_SIGNATURE'] : '';

// Webhook signing secret from env.php
$endpointSecret = STRIPE_WEBHOOK_SECRET;

try {
    // Verify webhook signature
    if (!empty($endpointSecret) && !empty($sigHeader)) {
        $signatureValid = verifyStripeSignature($payload, $sigHeader, $endpointSecret);
        if (!$signatureValid) {
            http_response_code(400);
            echo json_encode(['error' => 'Invalid signature']);
            exit();
        }
    }
    
    $event = json_decode($payload, true);
    
    if (!$event || !isset($event['type'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid payload']);
        exit();
    }
    
    $database = new Database();
    $db = $database->getConnection();
    
    // Handle the event
    switch ($event['type']) {
        case 'payment_intent.succeeded':
            handlePaymentSuccess($db, $event['data']['object']);
            break;
            
        case 'payment_intent.payment_failed':
            handlePaymentFailure($db, $event['data']['object']);
            break;
            
        case 'charge.refunded':
            handleRefund($db, $event['data']['object']);
            break;
            
        default:
            // Log unhandled event types
            error_log('Unhandled Stripe event type: ' . $event['type']);
    }
    
    http_response_code(200);
    echo json_encode(['received' => true]);
    
} catch (Exception $e) {
    error_log('Stripe webhook error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Webhook processing failed']);
}

/**
 * Handle successful payment
 */
function handlePaymentSuccess($db, $paymentIntent) {
    try {
        // Update payment record
        $sql = "UPDATE payments SET status = 'succeeded', updated_at = NOW() WHERE stripe_payment_intent_id = ?";
        $stmt = $db->prepare($sql);
        $stmt->execute([$paymentIntent['id']]);
        
        // If there's an associated order, update its payment status
        $orderSql = "UPDATE orders SET payment_status = 'paid', status = 'processing' 
                     WHERE payment_reference = ?";
        $orderStmt = $db->prepare($orderSql);
        $orderStmt->execute([$paymentIntent['id']]);
        
        // Log the event
        logActivity($db, 'payment_succeeded', 'payment', $paymentIntent['id'], 
            'Payment of ' . ($paymentIntent['amount'] / 100) . ' ' . strtoupper($paymentIntent['currency']) . ' succeeded');
        
    } catch (Exception $e) {
        error_log('Failed to handle payment success: ' . $e->getMessage());
    }
}

/**
 * Handle failed payment
 */
function handlePaymentFailure($db, $paymentIntent) {
    try {
        $errorMessage = isset($paymentIntent['last_payment_error']['message']) 
            ? $paymentIntent['last_payment_error']['message'] 
            : 'Payment failed';
        
        // Update payment record
        $sql = "UPDATE payments SET status = 'failed', updated_at = NOW() WHERE stripe_payment_intent_id = ?";
        $stmt = $db->prepare($sql);
        $stmt->execute([$paymentIntent['id']]);
        
        // Log the event
        logActivity($db, 'payment_failed', 'payment', $paymentIntent['id'], $errorMessage);
        
    } catch (Exception $e) {
        error_log('Failed to handle payment failure: ' . $e->getMessage());
    }
}

/**
 * Handle refund
 */
function handleRefund($db, $charge) {
    try {
        $paymentIntentId = $charge['payment_intent'];
        
        // Update payment record
        $sql = "UPDATE payments SET status = 'refunded', updated_at = NOW() WHERE stripe_payment_intent_id = ?";
        $stmt = $db->prepare($sql);
        $stmt->execute([$paymentIntentId]);
        
        // Update associated order
        $orderSql = "UPDATE orders SET payment_status = 'refunded' WHERE payment_reference = ?";
        $orderStmt = $db->prepare($orderSql);
        $orderStmt->execute([$paymentIntentId]);
        
        // Log the event
        logActivity($db, 'payment_refunded', 'payment', $paymentIntentId, 
            'Refund of ' . ($charge['amount_refunded'] / 100) . ' ' . strtoupper($charge['currency']));
        
    } catch (Exception $e) {
        error_log('Failed to handle refund: ' . $e->getMessage());
    }
}

/**
 * Log activity
 */
function logActivity($db, $action, $entityType, $entityId, $description) {
    try {
        $sql = "INSERT INTO activity_log (action, entity_type, entity_id, description, created_at) 
                VALUES (?, ?, ?, ?, NOW())";
        $stmt = $db->prepare($sql);
        $stmt->execute([$action, $entityType, $entityId, $description]);
    } catch (Exception $e) {
        error_log('Failed to log activity: ' . $e->getMessage());
    }
}

/**
 * Verify Stripe webhook signature
 */
function verifyStripeSignature($payload, $sigHeader, $secret) {
    $elements = explode(',', $sigHeader);
    $timestamp = null;
    $signatures = [];
    
    foreach ($elements as $element) {
        $parts = explode('=', $element, 2);
        if (count($parts) === 2) {
            if ($parts[0] === 't') {
                $timestamp = $parts[1];
            } elseif ($parts[0] === 'v1') {
                $signatures[] = $parts[1];
            }
        }
    }
    
    if (!$timestamp || empty($signatures)) {
        return false;
    }
    
    // Check timestamp is within tolerance (5 minutes)
    if (abs(time() - $timestamp) > 300) {
        return false;
    }
    
    $signedPayload = $timestamp . '.' . $payload;
    $expectedSignature = hash_hmac('sha256', $signedPayload, $secret);
    
    foreach ($signatures as $sig) {
        if (hash_equals($expectedSignature, $sig)) {
            return true;
        }
    }
    
    return false;
}
?>
