<?php
// Create admin user script
require_once __DIR__ . '/config/database.php';

$database = new Database();
$db = $database->getConnection();

if (!$db) {
    die(json_encode(['error' => 'Database connection failed']));
}

// Create admin user with hashed password
$email = 'chuks-admin@midwifeplus.shop';
$password = 'password123!';
$passwordHash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);

try {
    // Delete existing admin if exists
    $stmt = $db->prepare("DELETE FROM users WHERE email = ?");
    $stmt->execute([$email]);
    
    // Insert new admin user
    $stmt = $db->prepare("
        INSERT INTO users (first_name, last_name, email, password_hash, is_admin, is_verified)
        VALUES (?, ?, ?, ?, ?, ?)
    ");
    
    $stmt->execute([
        'Admin',
        'User',
        $email,
        $passwordHash,
        1,
        1
    ]);
    
    echo json_encode([
        'success' => true,
        'message' => 'Admin user created successfully',
        'credentials' => [
            'email' => $email,
            'password' => $password
        ]
    ]);
    
} catch (PDOException $e) {
    echo json_encode([
        'error' => 'Failed to create admin user: ' . $e->getMessage()
    ]);
}
?>
