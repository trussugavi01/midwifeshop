<?php
/**
 * Environment Configuration
 * 
 * IMPORTANT: In production, move this file outside web root
 * or use actual environment variables
 */

// Database Configuration
define('DB_HOST', 'localhost');
define('DB_NAME', 'midwifeplus_db');
define('DB_USER', 'root');
define('DB_PASS', '');

// Stripe Configuration
// IMPORTANT: Replace these with your actual Stripe keys
// Get your keys from: https://dashboard.stripe.com/apikeys
define('STRIPE_PUBLISHABLE_KEY', 'pk_test_YOUR_PUBLISHABLE_KEY_HERE');
define('STRIPE_SECRET_KEY', 'sk_test_YOUR_SECRET_KEY_HERE');
define('STRIPE_WEBHOOK_SECRET', 'whsec_YOUR_WEBHOOK_SECRET_HERE');

// Application Settings
define('APP_NAME', 'MidwifePlus');
define('APP_URL', 'https://midwifeplus.shop');
define('APP_ENV', 'production'); // 'development' or 'production'

// Session Configuration
define('SESSION_LIFETIME', 3600); // 1 hour
define('SESSION_NAME', 'midwifeplus_session');

// Security
define('CSRF_TOKEN_NAME', 'csrf_token');
define('PASSWORD_COST', 12); // bcrypt cost factor

// Email Configuration (for future use)
define('SMTP_HOST', '');
define('SMTP_PORT', 587);
define('SMTP_USER', '');
define('SMTP_PASS', '');
define('SMTP_FROM', 'hello@midwifeplus.com');
define('SMTP_FROM_NAME', 'MidwifePlus');
?>
