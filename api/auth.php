<?php
/**
 * Authentication API Endpoint
 * Handles user registration, login, logout, and session management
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
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/../config/database.php';

class AuthAPI {
    private $db;
    
    public function __construct($database) {
        $this->db = $database;
    }
    
    /**
     * Handle API requests
     */
    public function handleRequest() {
        $method = $_SERVER['REQUEST_METHOD'];
        $action = isset($_GET['action']) ? $_GET['action'] : '';
        
        switch ($action) {
            case 'register':
                if ($method === 'POST') {
                    $this->register();
                } else {
                    $this->sendError('Method not allowed', 405);
                }
                break;
                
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
                
            case 'profile':
                if ($method === 'GET') {
                    $this->getProfile();
                } elseif ($method === 'POST') {
                    $this->updateProfile();
                } else {
                    $this->sendError('Method not allowed', 405);
                }
                break;
                
            default:
                $this->sendError('Invalid action', 400);
        }
    }
    
    /**
     * Register new user
     */
    private function register() {
        $data = json_decode(file_get_contents('php://input'), true);
        
        // Validate required fields
        $required = ['firstName', 'lastName', 'email', 'password'];
        foreach ($required as $field) {
            if (empty($data[$field])) {
                $this->sendError("Field '$field' is required", 400);
                return;
            }
        }
        
        // Validate email format
        if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
            $this->sendError('Invalid email format', 400);
            return;
        }
        
        // Validate password strength
        if (strlen($data['password']) < 8) {
            $this->sendError('Password must be at least 8 characters', 400);
            return;
        }
        
        try {
            // Check if email already exists
            $stmt = $this->db->prepare("SELECT id FROM users WHERE email = ?");
            $stmt->execute([strtolower($data['email'])]);
            
            if ($stmt->fetch()) {
                $this->sendError('An account with this email already exists', 409);
                return;
            }
            
            // Hash password
            $passwordHash = password_hash($data['password'], PASSWORD_BCRYPT, ['cost' => 12]);
            
            // Insert new user
            $stmt = $this->db->prepare("
                INSERT INTO users (first_name, last_name, email, phone, password_hash, due_date, newsletter)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                htmlspecialchars($data['firstName']),
                htmlspecialchars($data['lastName']),
                strtolower($data['email']),
                isset($data['phone']) ? htmlspecialchars($data['phone']) : null,
                $passwordHash,
                isset($data['dueDate']) && !empty($data['dueDate']) ? $data['dueDate'] : null,
                isset($data['newsletter']) ? (bool)$data['newsletter'] : false
            ]);
            
            $userId = $this->db->lastInsertId();
            
            // Get the created user
            $stmt = $this->db->prepare("SELECT id, first_name, last_name, email, phone, due_date, newsletter, created_at FROM users WHERE id = ?");
            $stmt->execute([$userId]);
            $user = $stmt->fetch();
            
            // Start session
            $this->startUserSession($user);
            
            $this->sendResponse([
                'success' => true,
                'message' => 'Registration successful',
                'user' => $this->formatUser($user)
            ], 201);
            
        } catch (PDOException $e) {
            $this->sendError('Registration failed: ' . $e->getMessage(), 500);
        }
    }
    
    /**
     * Login user
     */
    private function login() {
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (empty($data['email']) || empty($data['password'])) {
            $this->sendError('Email and password are required', 400);
            return;
        }
        
        try {
            $stmt = $this->db->prepare("SELECT * FROM users WHERE email = ?");
            $stmt->execute([strtolower($data['email'])]);
            $user = $stmt->fetch();
            
            if (!$user) {
                $this->sendError('No account found with this email address', 401);
                return;
            }
            
            if (!password_verify($data['password'], $user['password_hash'])) {
                $this->sendError('Incorrect password', 401);
                return;
            }
            
            // Start session
            $this->startUserSession($user);
            
            $this->sendResponse([
                'success' => true,
                'message' => 'Login successful',
                'user' => $this->formatUser($user)
            ]);
            
        } catch (PDOException $e) {
            $this->sendError('Login failed: ' . $e->getMessage(), 500);
        }
    }
    
    /**
     * Logout user
     */
    private function logout() {
        $_SESSION = [];
        
        if (ini_get("session.use_cookies")) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000,
                $params["path"], $params["domain"],
                $params["secure"], $params["httponly"]
            );
        }
        
        session_destroy();
        
        $this->sendResponse([
            'success' => true,
            'message' => 'Logged out successfully'
        ]);
    }
    
    /**
     * Check authentication status
     */
    private function checkAuth() {
        if (isset($_SESSION['user_id'])) {
            try {
                $stmt = $this->db->prepare("SELECT id, first_name, last_name, email, phone, due_date, is_admin, created_at FROM users WHERE id = ?");
                $stmt->execute([$_SESSION['user_id']]);
                $user = $stmt->fetch();
                
                if ($user) {
                    $this->sendResponse([
                        'authenticated' => true,
                        'user' => $this->formatUser($user)
                    ]);
                    return;
                }
            } catch (PDOException $e) {
                // Fall through to not authenticated
            }
        }
        
        $this->sendResponse([
            'authenticated' => false,
            'user' => null
        ]);
    }
    
    /**
     * Get user profile
     */
    private function getProfile() {
        if (!isset($_SESSION['user_id'])) {
            $this->sendError('Not authenticated', 401);
            return;
        }
        
        try {
            $stmt = $this->db->prepare("SELECT * FROM users WHERE id = ?");
            $stmt->execute([$_SESSION['user_id']]);
            $user = $stmt->fetch();
            
            if (!$user) {
                $this->sendError('User not found', 404);
                return;
            }
            
            // Get user addresses
            $stmt = $this->db->prepare("SELECT * FROM addresses WHERE user_id = ?");
            $stmt->execute([$_SESSION['user_id']]);
            $addresses = $stmt->fetchAll();
            
            // Get order count
            $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM orders WHERE user_id = ?");
            $stmt->execute([$_SESSION['user_id']]);
            $orderCount = $stmt->fetch()['count'];
            
            $this->sendResponse([
                'success' => true,
                'user' => $this->formatUser($user),
                'addresses' => $addresses,
                'orderCount' => $orderCount
            ]);
            
        } catch (PDOException $e) {
            $this->sendError('Failed to get profile: ' . $e->getMessage(), 500);
        }
    }
    
    /**
     * Update user profile
     */
    private function updateProfile() {
        if (!isset($_SESSION['user_id'])) {
            $this->sendError('Not authenticated', 401);
            return;
        }
        
        $data = json_decode(file_get_contents('php://input'), true);
        
        try {
            $updates = [];
            $params = [];
            
            if (isset($data['firstName'])) {
                $updates[] = 'first_name = ?';
                $params[] = htmlspecialchars($data['firstName']);
            }
            
            if (isset($data['lastName'])) {
                $updates[] = 'last_name = ?';
                $params[] = htmlspecialchars($data['lastName']);
            }
            
            if (isset($data['phone'])) {
                $updates[] = 'phone = ?';
                $params[] = htmlspecialchars($data['phone']);
            }
            
            if (isset($data['dueDate'])) {
                $updates[] = 'due_date = ?';
                $params[] = !empty($data['dueDate']) ? $data['dueDate'] : null;
            }
            
            if (isset($data['emailNotifications'])) {
                $updates[] = 'email_notifications = ?';
                $params[] = (bool)$data['emailNotifications'];
            }
            
            if (isset($data['smsNotifications'])) {
                $updates[] = 'sms_notifications = ?';
                $params[] = (bool)$data['smsNotifications'];
            }
            
            if (isset($data['newsletter'])) {
                $updates[] = 'newsletter = ?';
                $params[] = (bool)$data['newsletter'];
            }
            
            // Handle password change
            if (!empty($data['newPassword'])) {
                if (empty($data['currentPassword'])) {
                    $this->sendError('Current password is required to change password', 400);
                    return;
                }
                
                // Verify current password
                $stmt = $this->db->prepare("SELECT password_hash FROM users WHERE id = ?");
                $stmt->execute([$_SESSION['user_id']]);
                $user = $stmt->fetch();
                
                if (!password_verify($data['currentPassword'], $user['password_hash'])) {
                    $this->sendError('Current password is incorrect', 400);
                    return;
                }
                
                $updates[] = 'password_hash = ?';
                $params[] = password_hash($data['newPassword'], PASSWORD_BCRYPT, ['cost' => 12]);
            }
            
            if (empty($updates)) {
                $this->sendError('No fields to update', 400);
                return;
            }
            
            $params[] = $_SESSION['user_id'];
            
            $stmt = $this->db->prepare("UPDATE users SET " . implode(', ', $updates) . " WHERE id = ?");
            $stmt->execute($params);
            
            // Get updated user
            $stmt = $this->db->prepare("SELECT * FROM users WHERE id = ?");
            $stmt->execute([$_SESSION['user_id']]);
            $user = $stmt->fetch();
            
            $this->sendResponse([
                'success' => true,
                'message' => 'Profile updated successfully',
                'user' => $this->formatUser($user)
            ]);
            
        } catch (PDOException $e) {
            $this->sendError('Failed to update profile: ' . $e->getMessage(), 500);
        }
    }
    
    /**
     * Start user session
     */
    private function startUserSession($user) {
        $_SESSION['user_id'] = $user['id'];
        $_SESSION['user_email'] = $user['email'];
        $_SESSION['is_admin'] = isset($user['is_admin']) ? (bool)$user['is_admin'] : false;
        $_SESSION['login_time'] = time();
    }
    
    /**
     * Format user for response (remove sensitive data)
     */
    private function formatUser($user) {
        return [
            'id' => $user['id'],
            'firstName' => $user['first_name'],
            'lastName' => $user['last_name'],
            'email' => $user['email'],
            'phone' => $user['phone'] ?? '',
            'dueDate' => $user['due_date'] ?? '',
            'isAdmin' => isset($user['is_admin']) ? (bool)$user['is_admin'] : false,
            'createdAt' => $user['created_at']
        ];
    }
    
    /**
     * Send JSON response
     */
    private function sendResponse($data, $statusCode = 200) {
        ob_clean();
        http_response_code($statusCode);
        echo json_encode($data);
        exit();
    }
    
    /**
     * Send error response
     */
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

// Initialize and handle request
$database = new Database();
$db = $database->getConnection();

if ($db) {
    $api = new AuthAPI($db);
    $api->handleRequest();
} else {
    ob_clean();
    http_response_code(500);
    echo json_encode(['error' => 'Database connection failed']);
}

ob_end_flush();
?>
