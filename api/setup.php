<?php
/**
 * Database Setup Script
 * Run once to initialize database and create admin user
 */

require_once __DIR__ . '/../config/database.php';

header('Content-Type: application/json');

$database = new Database();
$db = $database->getConnection();

if (!$db) {
    echo json_encode(['error' => 'Database connection failed']);
    exit();
}

try {
    // Initialize tables
    $database->initializeTables();
    
    // Check if admin user exists
    $stmt = $db->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute(['admin@midwifeplus.com']);
    $existingAdmin = $stmt->fetch();
    
    if (!$existingAdmin) {
        // Create admin user with hashed password
        $passwordHash = password_hash('Admin123!', PASSWORD_BCRYPT, ['cost' => 12]);
        
        $stmt = $db->prepare("
            INSERT INTO users (first_name, last_name, email, password_hash, is_admin, is_verified)
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        
        $stmt->execute([
            'Admin',
            'User',
            'admin@midwifeplus.com',
            $passwordHash,
            true,
            true
        ]);
        
        echo json_encode([
            'success' => true,
            'message' => 'Database initialized and admin user created',
            'admin_credentials' => [
                'email' => 'admin@midwifeplus.com',
                'password' => 'Admin123!'
            ]
        ]);
    } else {
        echo json_encode([
            'success' => true,
            'message' => 'Database already initialized, admin user exists',
            'admin_credentials' => [
                'email' => 'admin@midwifeplus.com',
                'password' => 'Admin123!'
            ]
        ]);
    }
    
    // Insert sample data
    $database->insertSampleData();
    
} catch (PDOException $e) {
    echo json_encode([
        'error' => 'Setup failed: ' . $e->getMessage()
    ]);
}
?>
