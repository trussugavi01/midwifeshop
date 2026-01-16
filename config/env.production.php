<?php
/**
 * Production Environment Configuration for Hostinger
 * 
 * INSTRUCTIONS:
 * 1. Rename this file to env.php on the server
 * 2. Update the database credentials from Hostinger panel
 * 3. Keep this file secure - it contains sensitive data
 */

// Database Configuration - UPDATE THESE FROM HOSTINGER
// Find these in: Hostinger Panel > Databases > MySQL Databases
define('DB_HOST', 'localhost'); // Usually localhost on Hostinger
define('DB_NAME', 'u123456789_midwifeplus'); // Your database name from Hostinger
define('DB_USER', 'u123456789_dbuser'); // Your database username from Hostinger
define('DB_PASS', 'YOUR_DATABASE_PASSWORD'); // Your database password

// Stripe Configuration
// IMPORTANT: Replace these with your actual LIVE Stripe keys
// Get your keys from: https://dashboard.stripe.com/apikeys
define('STRIPE_PUBLISHABLE_KEY', 'pk_live_YOUR_PUBLISHABLE_KEY_HERE');
define('STRIPE_SECRET_KEY', 'sk_live_YOUR_SECRET_KEY_HERE');
define('STRIPE_WEBHOOK_SECRET', 'whsec_YOUR_WEBHOOK_SECRET_HERE');

// Application Settings
define('APP_NAME', 'MidwifePlus');
define('APP_URL', 'https://midwifeplus.shop');
define('APP_ENV', 'production');

// Session Configuration
define('SESSION_LIFETIME', 3600);
define('SESSION_NAME', 'midwifeplus_session');

// Security
define('CSRF_TOKEN_NAME', 'csrf_token');
define('PASSWORD_COST', 12);

// Email Configuration (Update if using Hostinger email)
define('SMTP_HOST', 'smtp.hostinger.com');
define('SMTP_PORT', 465);
define('SMTP_USER', 'hello@midwifeplus.shop');
define('SMTP_PASS', 'YOUR_EMAIL_PASSWORD');
define('SMTP_FROM', 'hello@midwifeplus.shop');
define('SMTP_FROM_NAME', 'MidwifePlus');
?>
