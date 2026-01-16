<?php
/**
 * Admin Authentication API
 * Handles admin login, logout, and session management
 */

// Suppress any output before JSON
error_reporting(E_ALL);
ini_set('display_errors', 0);
ob_start();

session_start();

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

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/../config/database.php';

class AdminAuthAPI {
    private $db;
    
    public function __construct($database) {
        $this->db = $database;
    }
    
    public function handleRequest() {
        $method = $_SERVER['REQUEST_METHOD'];
        $action = isset($_GET['action']) ? $_GET['action'] : '';
        
        switch ($action) {
            case 'login':
                if ($method === 'POST') {
                    $this->login();
                } else {
                    $this->sendError('Method not allowed', 405);
                }
                break;
                
            case 'logout':
                $this->logout();
                break;
                
            case 'check':
                $this->checkAuth();
                break;
                
            default:
                $this->sendError('Invalid action', 400);
        }
    }
    
    private function login() {
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (empty($data['email']) || empty($data['password'])) {
            $this->sendError('Email and password are required', 400);
            return;
        }
        
        try {
            $stmt = $this->db->prepare("SELECT * FROM users WHERE email = ? AND is_admin = 1");
            $stmt->execute([strtolower($data['email'])]);
            $user = $stmt->fetch();
            
            if (!$user) {
                $this->sendError('Invalid admin credentials', 401);
                return;
            }
            
            if (!password_verify($data['password'], $user['password_hash'])) {
                $this->sendError('Invalid admin credentials', 401);
                return;
            }
            
            $_SESSION['admin_id'] = $user['id'];
            $_SESSION['admin_email'] = $user['email'];
            $_SESSION['is_admin'] = true;
            $_SESSION['admin_login_time'] = time();
            
            $this->sendResponse([
                'success' => true,
                'message' => 'Admin login successful',
                'admin' => [
                    'id' => $user['id'],
                    'firstName' => $user['first_name'],
                    'lastName' => $user['last_name'],
                    'email' => $user['email']
                ]
            ]);
            
        } catch (PDOException $e) {
            $this->sendError('Login failed: ' . $e->getMessage(), 500);
        }
    }
    
    private function logout() {
        unset($_SESSION['admin_id']);
        unset($_SESSION['admin_email']);
        unset($_SESSION['is_admin']);
        unset($_SESSION['admin_login_time']);
        
        $this->sendResponse([
            'success' => true,
            'message' => 'Admin logged out successfully'
        ]);
    }
    
    private function checkAuth() {
        if (isset($_SESSION['admin_id']) && isset($_SESSION['is_admin']) && $_SESSION['is_admin'] === true) {
            try {
                $stmt = $this->db->prepare("SELECT id, first_name, last_name, email FROM users WHERE id = ? AND is_admin = 1");
                $stmt->execute([$_SESSION['admin_id']]);
                $user = $stmt->fetch();
                
                if ($user) {
                    $this->sendResponse([
                        'authenticated' => true,
                        'admin' => [
                            'id' => $user['id'],
                            'firstName' => $user['first_name'],
                            'lastName' => $user['last_name'],
                            'email' => $user['email']
                        ]
                    ]);
                    return;
                }
            } catch (PDOException $e) {
                // Fall through
            }
        }
        
        $this->sendResponse([
            'authenticated' => false,
            'admin' => null
        ]);
    }
    
    private function sendResponse($data, $statusCode = 200) {
        ob_clean();
        http_response_code($statusCode);
        echo json_encode($data);
        exit();
    }
    
    private function sendError($message, $statusCode = 400) {
        ob_clean();
        http_response_code($statusCode);
        echo json_encode([
            'success' => false,
            'error' => $message
        ]);
        exit();
    }
}

$database = new Database();
$db = $database->getConnection();

if ($db) {
    $api = new AdminAuthAPI($db);
    $api->handleRequest();
} else {
    ob_clean();
    http_response_code(500);
    echo json_encode(['error' => 'Database connection failed']);
}

ob_end_flush();
?>
