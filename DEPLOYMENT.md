# MidwifePlus Deployment Guide for Hostinger

## Pre-Deployment Checklist

### 1. Create MySQL Database on Hostinger
1. Log in to Hostinger Panel (hpanel.hostinger.com)
2. Go to **Databases** → **MySQL Databases**
3. Create a new database:
   - Database name: `midwifeplus` (Hostinger adds prefix automatically)
   - Username: Create a new user
   - Password: Generate a strong password
4. **Save these credentials** - you'll need them for `env.php`

### 2. Upload Files
Upload all files to `public_html` folder via:
- **File Manager** in Hostinger Panel, OR
- **FTP** (credentials in Hostinger Panel → Files → FTP Accounts)

```
public_html/
├── api/
├── config/
├── index.html
├── checkout.html
├── login.html
├── ... (all other files)
└── .htaccess
```

### 3. Configure Environment
1. Navigate to `public_html/config/`
2. Rename `env.production.php` to `env.php`
3. Edit `env.php` and update:

```php
// Database - from Hostinger MySQL panel
define('DB_HOST', 'localhost');
define('DB_NAME', 'u123456789_midwifeplus');  // Your actual DB name
define('DB_USER', 'u123456789_dbuser');        // Your actual username
define('DB_PASS', 'your_actual_password');     // Your actual password
```

### 4. Initialize Database Tables
Visit this URL once to create tables:
```
https://midwifeplus.shop/api/setup.php
```

### 5. Create Admin User
Visit this URL once to create admin:
```
https://midwifeplus.shop/create_admin.php
```
Then **DELETE** `create_admin.php` from server for security.

### 6. Configure Stripe Webhook
1. Go to [Stripe Dashboard](https://dashboard.stripe.com/webhooks)
2. Click **Add endpoint**
3. URL: `https://midwifeplus.shop/api/stripe-webhook.php`
4. Events: `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded`

### 7. SSL Certificate
Hostinger provides free SSL. Enable it:
1. Go to **SSL** in Hostinger Panel
2. Install free SSL certificate for `midwifeplus.shop`

---

## File Permissions (if needed)
```
Files: 644
Directories: 755
config/env.php: 600 (more restrictive)
```

## Security Reminders
- [ ] Delete `create_admin.php` after creating admin
- [ ] Delete `api/setup.php` after database is initialized
- [ ] Ensure `config/` directory is not publicly accessible
- [ ] Keep `env.php` credentials secure

## Testing After Deployment
1. ✅ Homepage loads: https://midwifeplus.shop
2. ✅ User registration works
3. ✅ User login works
4. ✅ Admin login works: https://midwifeplus.shop/admin-login.html
5. ✅ Checkout page loads with Stripe
6. ✅ Test payment with Stripe test card (if using test keys)

## Troubleshooting

### Database Connection Error
- Verify credentials in `config/env.php`
- Check database exists in Hostinger panel
- Ensure DB user has permissions

### 500 Internal Server Error
- Check `.htaccess` syntax
- Check PHP error logs in Hostinger Panel → Advanced → Error Logs

### Stripe Not Working
- Verify API keys in `env.php`
- Check browser console for JavaScript errors
- Ensure HTTPS is enabled

## Support
- Hostinger Support: support.hostinger.com
- Stripe Support: support.stripe.com
