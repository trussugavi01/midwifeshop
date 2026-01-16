<?php
/**
 * Products API
 * Handles product listing, details, and search
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once __DIR__ . '/../config/database.php';

$database = new Database();
$db = $database->getConnection();

if (!$db) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database connection failed']);
    exit;
}

$action = $_GET['action'] ?? 'list';

// Handle POST requests for create/update/delete
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $action = $input['action'] ?? $_GET['action'] ?? '';
    
    switch ($action) {
        case 'create':
            createProduct($db, $input);
            break;
        case 'update':
            updateProduct($db, $input);
            break;
        case 'delete':
            deleteProduct($db, $input);
            break;
        default:
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Invalid action']);
    }
    exit;
}

// Handle GET requests
switch ($action) {
    case 'list':
        getProducts($db);
        break;
    case 'featured':
        getFeaturedProducts($db);
        break;
    case 'detail':
        getProductDetail($db);
        break;
    case 'category':
        getProductsByCategory($db);
        break;
    case 'search':
        searchProducts($db);
        break;
    default:
        getProducts($db);
}

function getProducts($db) {
    try {
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 50;
        $offset = isset($_GET['offset']) ? (int)$_GET['offset'] : 0;
        
        $stmt = $db->prepare("
            SELECT p.*, c.name as category_name, c.slug as category_slug
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.is_active = 1
            ORDER BY p.created_at DESC
            LIMIT :limit OFFSET :offset
        ");
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();
        
        $products = $stmt->fetchAll();
        
        // Get total count
        $countStmt = $db->query("SELECT COUNT(*) FROM products WHERE is_active = 1");
        $total = $countStmt->fetchColumn();
        
        echo json_encode([
            'success' => true,
            'products' => $products,
            'total' => (int)$total,
            'limit' => $limit,
            'offset' => $offset
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Failed to fetch products']);
    }
}

function getFeaturedProducts($db) {
    try {
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 8;
        
        $stmt = $db->prepare("
            SELECT p.*, c.name as category_name, c.slug as category_slug
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.is_active = 1 AND p.is_featured = 1
            ORDER BY p.created_at DESC
            LIMIT :limit
        ");
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->execute();
        
        $products = $stmt->fetchAll();
        
        // If no featured products, get latest products
        if (empty($products)) {
            $stmt = $db->prepare("
                SELECT p.*, c.name as category_name, c.slug as category_slug
                FROM products p
                LEFT JOIN categories c ON p.category_id = c.id
                WHERE p.is_active = 1
                ORDER BY p.created_at DESC
                LIMIT :limit
            ");
            $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
            $stmt->execute();
            $products = $stmt->fetchAll();
        }
        
        echo json_encode([
            'success' => true,
            'products' => $products
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Failed to fetch featured products']);
    }
}

function getProductDetail($db) {
    $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
    $slug = $_GET['slug'] ?? '';
    
    if (!$id && !$slug) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Product ID or slug required']);
        return;
    }
    
    try {
        if ($id) {
            $stmt = $db->prepare("
                SELECT p.*, c.name as category_name, c.slug as category_slug
                FROM products p
                LEFT JOIN categories c ON p.category_id = c.id
                WHERE p.id = :id AND p.is_active = 1
            ");
            $stmt->bindValue(':id', $id, PDO::PARAM_INT);
        } else {
            $stmt = $db->prepare("
                SELECT p.*, c.name as category_name, c.slug as category_slug
                FROM products p
                LEFT JOIN categories c ON p.category_id = c.id
                WHERE p.slug = :slug AND p.is_active = 1
            ");
            $stmt->bindValue(':slug', $slug, PDO::PARAM_STR);
        }
        
        $stmt->execute();
        $product = $stmt->fetch();
        
        if ($product) {
            echo json_encode([
                'success' => true,
                'product' => $product
            ]);
        } else {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Product not found']);
        }
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Failed to fetch product']);
    }
}

function getProductsByCategory($db) {
    $categoryId = isset($_GET['category_id']) ? (int)$_GET['category_id'] : 0;
    $categorySlug = $_GET['category_slug'] ?? '';
    $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 20;
    
    try {
        if ($categoryId) {
            $stmt = $db->prepare("
                SELECT p.*, c.name as category_name, c.slug as category_slug
                FROM products p
                LEFT JOIN categories c ON p.category_id = c.id
                WHERE p.category_id = :category_id AND p.is_active = 1
                ORDER BY p.created_at DESC
                LIMIT :limit
            ");
            $stmt->bindValue(':category_id', $categoryId, PDO::PARAM_INT);
        } else if ($categorySlug) {
            $stmt = $db->prepare("
                SELECT p.*, c.name as category_name, c.slug as category_slug
                FROM products p
                LEFT JOIN categories c ON p.category_id = c.id
                WHERE c.slug = :category_slug AND p.is_active = 1
                ORDER BY p.created_at DESC
                LIMIT :limit
            ");
            $stmt->bindValue(':category_slug', $categorySlug, PDO::PARAM_STR);
        } else {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Category ID or slug required']);
            return;
        }
        
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->execute();
        $products = $stmt->fetchAll();
        
        echo json_encode([
            'success' => true,
            'products' => $products
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Failed to fetch products']);
    }
}

function searchProducts($db) {
    $query = $_GET['q'] ?? '';
    $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 20;
    
    if (strlen($query) < 2) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Search query must be at least 2 characters']);
        return;
    }
    
    try {
        $searchTerm = '%' . $query . '%';
        $stmt = $db->prepare("
            SELECT p.*, c.name as category_name, c.slug as category_slug
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.is_active = 1 
            AND (p.name LIKE :search OR p.description LIKE :search2 OR p.short_description LIKE :search3)
            ORDER BY p.name ASC
            LIMIT :limit
        ");
        $stmt->bindValue(':search', $searchTerm, PDO::PARAM_STR);
        $stmt->bindValue(':search2', $searchTerm, PDO::PARAM_STR);
        $stmt->bindValue(':search3', $searchTerm, PDO::PARAM_STR);
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->execute();
        
        $products = $stmt->fetchAll();
        
        echo json_encode([
            'success' => true,
            'products' => $products,
            'query' => $query
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Search failed']);
    }
}

function createProduct($db, $data) {
    $name = $data['name'] ?? '';
    $categorySlug = $data['category'] ?? '';
    $price = $data['price'] ?? 0;
    $stock = $data['stock'] ?? 0;
    $description = $data['description'] ?? '';
    $imageUrl = $data['image_url'] ?? '';
    
    if (empty($name) || empty($price)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Name and price are required']);
        return;
    }
    
    try {
        // Get category ID from slug
        $categoryId = null;
        if (!empty($categorySlug)) {
            $catStmt = $db->prepare("SELECT id FROM categories WHERE slug = :slug");
            $catStmt->execute([':slug' => $categorySlug]);
            $category = $catStmt->fetch();
            $categoryId = $category ? $category['id'] : null;
        }
        
        // Generate slug from name
        $slug = strtolower(trim(preg_replace('/[^A-Za-z0-9-]+/', '-', $name)));
        
        $stmt = $db->prepare("
            INSERT INTO products (name, slug, description, short_description, price, stock_quantity, 
                                  category_id, image_url, is_active, is_featured, created_at, updated_at)
            VALUES (:name, :slug, :description, :short_desc, :price, :stock, 
                    :category_id, :image_url, 1, 0, NOW(), NOW())
        ");
        
        $stmt->execute([
            ':name' => $name,
            ':slug' => $slug,
            ':description' => $description,
            ':short_desc' => substr($description, 0, 150),
            ':price' => $price,
            ':stock' => $stock,
            ':category_id' => $categoryId,
            ':image_url' => $imageUrl
        ]);
        
        $productId = $db->lastInsertId();
        
        echo json_encode([
            'success' => true,
            'message' => 'Product created successfully',
            'product_id' => $productId
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Failed to create product: ' . $e->getMessage()]);
    }
}

function updateProduct($db, $data) {
    $id = $data['id'] ?? 0;
    $name = $data['name'] ?? '';
    $categorySlug = $data['category'] ?? '';
    $price = $data['price'] ?? 0;
    $stock = $data['stock'] ?? 0;
    $description = $data['description'] ?? '';
    $imageUrl = $data['image_url'] ?? '';
    
    if (!$id) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Product ID is required']);
        return;
    }
    
    try {
        // Get category ID from slug
        $categoryId = null;
        if (!empty($categorySlug)) {
            $catStmt = $db->prepare("SELECT id FROM categories WHERE slug = :slug");
            $catStmt->execute([':slug' => $categorySlug]);
            $category = $catStmt->fetch();
            $categoryId = $category ? $category['id'] : null;
        }
        
        $slug = strtolower(trim(preg_replace('/[^A-Za-z0-9-]+/', '-', $name)));
        
        $stmt = $db->prepare("
            UPDATE products 
            SET name = :name, slug = :slug, description = :description, 
                short_description = :short_desc, price = :price, stock_quantity = :stock,
                category_id = :category_id, image_url = :image_url, updated_at = NOW()
            WHERE id = :id
        ");
        
        $stmt->execute([
            ':id' => $id,
            ':name' => $name,
            ':slug' => $slug,
            ':description' => $description,
            ':short_desc' => substr($description, 0, 150),
            ':price' => $price,
            ':stock' => $stock,
            ':category_id' => $categoryId,
            ':image_url' => $imageUrl
        ]);
        
        echo json_encode([
            'success' => true,
            'message' => 'Product updated successfully'
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Failed to update product']);
    }
}

function deleteProduct($db, $data) {
    $id = $data['id'] ?? 0;
    
    if (!$id) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Product ID is required']);
        return;
    }
    
    try {
        $stmt = $db->prepare("UPDATE products SET is_active = 0 WHERE id = :id");
        $stmt->execute([':id' => $id]);
        
        echo json_encode([
            'success' => true,
            'message' => 'Product deleted successfully'
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Failed to delete product']);
    }
}
?>
