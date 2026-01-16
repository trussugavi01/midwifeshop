<?php
/**
 * Orders API Endpoint
 * Handles order creation, retrieval, and management
 */

// Suppress any output before JSON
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
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/../config/database.php';

class OrdersAPI {
    private $db;
    
    public function __construct($database) {
        $this->db = $database;
    }
    
    /**
     * Handle API requests
     */
    public function handleRequest() {
        $method = $_SERVER['REQUEST_METHOD'];
        $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        $pathParts = explode('/', trim($path, '/'));
        
        // Get order ID if provided
        $orderId = isset($pathParts[3]) ? $pathParts[3] : null;
        
        switch ($method) {
            case 'GET':
                if ($orderId) {
                    $this->getOrder($orderId);
                } else {
                    $this->getOrders();
                }
                break;
                
            case 'POST':
                $this->createOrder();
                break;
                
            case 'PUT':
                if ($orderId) {
                    $this->updateOrder($orderId);
                } else {
                    $this->sendError('Order ID required for update', 400);
                }
                break;
                
            case 'DELETE':
                if ($orderId) {
                    $this->deleteOrder($orderId);
                } else {
                    $this->sendError('Order ID required for deletion', 400);
                }
                break;
                
            default:
                $this->sendError('Method not allowed', 405);
        }
    }
    
    /**
     * Get all orders with pagination
     */
    private function getOrders() {
        try {
            $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
            $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 20;
            $status = isset($_GET['status']) ? $_GET['status'] : null;
            $userId = isset($_GET['user_id']) ? (int)$_GET['user_id'] : null;
            
            $offset = ($page - 1) * $limit;
            
            // Build query
            $whereConditions = [];
            $params = [];
            
            if ($status) {
                $whereConditions[] = "o.status = ?";
                $params[] = $status;
            }
            
            if ($userId) {
                $whereConditions[] = "o.user_id = ?";
                $params[] = $userId;
            }
            
            $whereClause = !empty($whereConditions) ? 'WHERE ' . implode(' AND ', $whereConditions) : '';
            
            // Get total count
            $countSql = "SELECT COUNT(*) as total FROM orders o $whereClause";
            $countStmt = $this->db->prepare($countSql);
            $countStmt->execute($params);
            $total = $countStmt->fetch()['total'];
            
            // Get orders
            $sql = "
                SELECT 
                    o.*,
                    CONCAT(o.shipping_first_name, ' ', o.shipping_last_name) as customer_name,
                    COUNT(oi.id) as item_count
                FROM orders o
                LEFT JOIN order_items oi ON o.id = oi.order_id
                $whereClause
                GROUP BY o.id
                ORDER BY o.created_at DESC
                LIMIT ? OFFSET ?
            ";
            
            $params[] = $limit;
            $params[] = $offset;
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute($params);
            $orders = $stmt->fetchAll();
            
            $this->sendResponse([
                'orders' => $orders,
                'pagination' => [
                    'page' => $page,
                    'limit' => $limit,
                    'total' => $total,
                    'pages' => ceil($total / $limit)
                ]
            ]);
            
        } catch (Exception $e) {
            $this->sendError('Failed to fetch orders: ' . $e->getMessage(), 500);
        }
    }
    
    /**
     * Get single order with items
     */
    private function getOrder($orderId) {
        try {
            // Get order details
            $sql = "SELECT * FROM orders WHERE id = ? OR order_number = ?";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([$orderId, $orderId]);
            $order = $stmt->fetch();
            
            if (!$order) {
                $this->sendError('Order not found', 404);
                return;
            }
            
            // Get order items
            $itemsSql = "
                SELECT 
                    oi.*,
                    p.name as current_product_name,
                    p.image_url
                FROM order_items oi
                LEFT JOIN products p ON oi.product_id = p.id
                WHERE oi.order_id = ?
            ";
            $itemsStmt = $this->db->prepare($itemsSql);
            $itemsStmt->execute([$order['id']]);
            $items = $itemsStmt->fetchAll();
            
            $order['items'] = $items;
            
            $this->sendResponse(['order' => $order]);
            
        } catch (Exception $e) {
            $this->sendError('Failed to fetch order: ' . $e->getMessage(), 500);
        }
    }
    
    /**
     * Create new order
     */
    private function createOrder() {
        try {
            $input = json_decode(file_get_contents('php://input'), true);
            
            if (!$input) {
                $this->sendError('Invalid JSON input', 400);
                return;
            }
            
            // Validate required fields
            $required = ['items', 'shipping_address', 'billing_address', 'payment_method'];
            foreach ($required as $field) {
                if (!isset($input[$field])) {
                    $this->sendError("Missing required field: $field", 400);
                    return;
                }
            }
            
            // Start transaction
            $this->db->beginTransaction();
            
            // Generate order number
            $database = new Database();
            $orderNumber = $database->generateOrderNumber();
            
            // Calculate totals
            $subtotal = 0;
            foreach ($input['items'] as $item) {
                $subtotal += $item['price'] * $item['quantity'];
            }
            
            $taxRate = $database->getSetting('tax_rate', 20) / 100;
            $shippingCost = isset($input['shipping_cost']) ? $input['shipping_cost'] : $database->getSetting('standard_shipping_cost', 4.99);
            $taxAmount = $subtotal * $taxRate;
            $total = $subtotal + $shippingCost + $taxAmount;
            
            // Insert order
            $orderSql = "
                INSERT INTO orders (
                    order_number, user_id, status, payment_status, payment_method,
                    subtotal, tax_amount, shipping_amount, total_amount,
                    billing_first_name, billing_last_name, billing_address_line_1,
                    billing_city, billing_postcode, billing_country, billing_phone,
                    shipping_first_name, shipping_last_name, shipping_address_line_1,
                    shipping_city, shipping_postcode, shipping_country, shipping_phone,
                    notes
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ";
            
            $billing = $input['billing_address'];
            $shipping = $input['shipping_address'];
            
            $orderParams = [
                $orderNumber,
                isset($input['user_id']) ? $input['user_id'] : null,
                'pending',
                'pending',
                $input['payment_method'],
                $subtotal,
                $taxAmount,
                $shippingCost,
                $total,
                $billing['first_name'],
                $billing['last_name'],
                $billing['address'],
                $billing['city'],
                $billing['postcode'],
                $billing['country'],
                $billing['phone'],
                $shipping['first_name'],
                $shipping['last_name'],
                $shipping['address'],
                $shipping['city'],
                $shipping['postcode'],
                $shipping['country'],
                $shipping['phone'],
                isset($input['notes']) ? $input['notes'] : null
            ];
            
            $orderStmt = $this->db->prepare($orderSql);
            $orderStmt->execute($orderParams);
            $orderId = $this->db->lastInsertId();
            
            // Insert order items
            $itemSql = "
                INSERT INTO order_items (
                    order_id, product_id, product_name, product_sku,
                    quantity, unit_price, total_price, product_attributes
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ";
            
            $itemStmt = $this->db->prepare($itemSql);
            
            foreach ($input['items'] as $item) {
                $itemTotal = $item['price'] * $item['quantity'];
                $attributes = isset($item['attributes']) ? json_encode($item['attributes']) : null;
                
                $itemStmt->execute([
                    $orderId,
                    $item['product_id'],
                    $item['name'],
                    isset($item['sku']) ? $item['sku'] : null,
                    $item['quantity'],
                    $item['price'],
                    $itemTotal,
                    $attributes
                ]);
                
                // Update product stock
                if (isset($item['product_id'])) {
                    $stockSql = "UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ? AND track_stock = 1";
                    $stockStmt = $this->db->prepare($stockSql);
                    $stockStmt->execute([$item['quantity'], $item['product_id']]);
                }
            }
            
            // Commit transaction
            $this->db->commit();
            
            // Send confirmation email (simulate)
            $this->sendOrderConfirmationEmail($orderId);
            
            $this->sendResponse([
                'success' => true,
                'order_id' => $orderId,
                'order_number' => $orderNumber,
                'total' => $total,
                'message' => 'Order created successfully'
            ], 201);
            
        } catch (Exception $e) {
            $this->db->rollBack();
            $this->sendError('Failed to create order: ' . $e->getMessage(), 500);
        }
    }
    
    /**
     * Update order status
     */
    private function updateOrder($orderId) {
        try {
            $input = json_decode(file_get_contents('php://input'), true);
            
            if (!$input) {
                $this->sendError('Invalid JSON input', 400);
                return;
            }
            
            $allowedFields = ['status', 'payment_status', 'notes', 'tracking_number'];
            $updateFields = [];
            $params = [];
            
            foreach ($allowedFields as $field) {
                if (isset($input[$field])) {
                    $updateFields[] = "$field = ?";
                    $params[] = $input[$field];
                }
            }
            
            if (empty($updateFields)) {
                $this->sendError('No valid fields to update', 400);
                return;
            }
            
            // Add timestamp fields based on status
            if (isset($input['status'])) {
                if ($input['status'] === 'shipped' && !isset($input['shipped_at'])) {
                    $updateFields[] = "shipped_at = NOW()";
                } elseif ($input['status'] === 'delivered' && !isset($input['delivered_at'])) {
                    $updateFields[] = "delivered_at = NOW()";
                }
            }
            
            $params[] = $orderId;
            
            $sql = "UPDATE orders SET " . implode(', ', $updateFields) . " WHERE id = ?";
            $stmt = $this->db->prepare($sql);
            $result = $stmt->execute($params);
            
            if ($stmt->rowCount() === 0) {
                $this->sendError('Order not found or no changes made', 404);
                return;
            }
            
            $this->sendResponse([
                'success' => true,
                'message' => 'Order updated successfully'
            ]);
            
        } catch (Exception $e) {
            $this->sendError('Failed to update order: ' . $e->getMessage(), 500);
        }
    }
    
    /**
     * Delete/cancel order
     */
    private function deleteOrder($orderId) {
        try {
            // Check if order can be cancelled
            $sql = "SELECT status FROM orders WHERE id = ?";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([$orderId]);
            $order = $stmt->fetch();
            
            if (!$order) {
                $this->sendError('Order not found', 404);
                return;
            }
            
            if (in_array($order['status'], ['shipped', 'delivered'])) {
                $this->sendError('Cannot cancel shipped or delivered orders', 400);
                return;
            }
            
            // Update status to cancelled instead of deleting
            $updateSql = "UPDATE orders SET status = 'cancelled' WHERE id = ?";
            $updateStmt = $this->db->prepare($updateSql);
            $updateStmt->execute([$orderId]);
            
            // Restore product stock
            $itemsSql = "SELECT product_id, quantity FROM order_items WHERE order_id = ?";
            $itemsStmt = $this->db->prepare($itemsSql);
            $itemsStmt->execute([$orderId]);
            $items = $itemsStmt->fetchAll();
            
            foreach ($items as $item) {
                $stockSql = "UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ? AND track_stock = 1";
                $stockStmt = $this->db->prepare($stockSql);
                $stockStmt->execute([$item['quantity'], $item['product_id']]);
            }
            
            $this->sendResponse([
                'success' => true,
                'message' => 'Order cancelled successfully'
            ]);
            
        } catch (Exception $e) {
            $this->sendError('Failed to cancel order: ' . $e->getMessage(), 500);
        }
    }
    
    /**
     * Send order confirmation email (simulation)
     */
    private function sendOrderConfirmationEmail($orderId) {
        // In a real implementation, this would send an actual email
        // For now, we'll just log it or store it in a queue
        
        try {
            $logSql = "INSERT INTO activity_log (action, entity_type, entity_id, description) VALUES (?, ?, ?, ?)";
            $logStmt = $this->db->prepare($logSql);
            $logStmt->execute([
                'email_sent',
                'order',
                $orderId,
                'Order confirmation email sent'
            ]);
        } catch (Exception $e) {
            // Log error but don't fail the order creation
            error_log("Failed to log email send: " . $e->getMessage());
        }
    }
    
    /**
     * Send JSON response
     */
    private function sendResponse($data, $statusCode = 200) {
        http_response_code($statusCode);
        echo json_encode($data);
        exit();
    }
    
    /**
     * Send error response
     */
    private function sendError($message, $statusCode = 400) {
        http_response_code($statusCode);
        echo json_encode(['error' => $message]);
        exit();
    }
}

// Initialize and handle request
try {
    $api = new OrdersAPI($db);
    $api->handleRequest();
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Internal server error']);
}
?>
