// Admin Dashboard JavaScript Functionality

// API Base URL
const ADMIN_API_BASE = window.location.origin + (window.location.pathname.includes('/midwifeshop/') ? '/midwifeshop/api' : '/api');

// Admin Dashboard Manager
class AdminDashboard {
    constructor() {
        this.currentSection = 'dashboard';
        this.charts = {};
        this.sampleData = this.generateSampleData();
        this.adminUser = null;
        
        // Check authentication before initializing
        this.checkAuthentication();
    }

    // Check if user is authenticated via API
    async checkAuthentication() {
        try {
            const response = await fetch(`${ADMIN_API_BASE}/admin-auth.php?action=check`, {
                credentials: 'include'
            });
            const data = await response.json();
            
            if (data.authenticated && data.admin) {
                this.adminUser = data.admin;
                this.updateUserInfo(data.admin);
                this.init();
            } else {
                this.redirectToLogin();
            }
        } catch (error) {
            console.error('Auth check failed:', error);
            this.redirectToLogin();
        }
    }

    // Redirect to login page
    redirectToLogin(message = '') {
        if (message) {
            localStorage.setItem('loginMessage', message);
        }
        window.location.href = 'admin-login.html';
    }

    // Update user info in navbar
    updateUserInfo(admin) {
        const adminNameElement = document.querySelector('.admin-name');
        if (adminNameElement && admin) {
            adminNameElement.textContent = admin.firstName || admin.email.split('@')[0];
        }
    }

    init() {
        this.loadDashboardData();
        this.initializeCharts();
        this.loadOrders();
        this.loadCustomers();
        this.loadCategories();
        this.loadAnalytics();
        this.loadProducts();
        this.setupEventListeners();
    }

    // Generate sample data for demo
    generateSampleData() {
        return {
            orders: [
                {
                    id: 'MW24111301',
                    customer: 'Sarah Johnson',
                    email: 'sarah.j@email.com',
                    date: '2024-11-13',
                    total: 192.17,
                    status: 'processing',
                    items: 2,
                    paymentMethod: 'Credit Card',
                    shippingAddress: '123 Oak Street, London, SW1A 1AA',
                    products: ['New Mom Care Kit', 'Baby Essentials Bundle']
                },
                {
                    id: 'MW24111302',
                    customer: 'Emma Wilson',
                    email: 'emma.w@email.com',
                    date: '2024-11-12',
                    total: 89.99,
                    status: 'shipped',
                    items: 1,
                    paymentMethod: 'PayPal',
                    shippingAddress: '456 Pine Road, Manchester, M1 2AB',
                    products: ['New Mom Care Kit']
                },
                {
                    id: 'MW24111303',
                    customer: 'Lisa Brown',
                    email: 'lisa.b@email.com',
                    date: '2024-11-11',
                    total: 155.98,
                    status: 'delivered',
                    items: 3,
                    paymentMethod: 'Credit Card',
                    shippingAddress: '789 Elm Avenue, Birmingham, B1 3CD',
                    products: ['Baby Essentials Bundle', 'Comfort & Wellness Set', 'New Mom Care Kit']
                },
                {
                    id: 'MW24111304',
                    customer: 'Amy Davis',
                    email: 'amy.d@email.com',
                    date: '2024-11-10',
                    total: 65.99,
                    status: 'pending',
                    items: 1,
                    paymentMethod: 'Apple Pay',
                    shippingAddress: '321 Maple Street, Leeds, LS1 4EF',
                    products: ['Baby Essentials Bundle']
                },
                {
                    id: 'MW24111305',
                    customer: 'Rachel Green',
                    email: 'rachel.g@email.com',
                    date: '2024-11-09',
                    total: 134.98,
                    status: 'cancelled',
                    items: 2,
                    paymentMethod: 'Credit Card',
                    shippingAddress: '654 Cedar Lane, Bristol, BS1 5GH',
                    products: ['Comfort & Wellness Set', 'New Mom Care Kit']
                }
            ],
            customers: [
                {
                    id: 1,
                    name: 'Sarah Johnson',
                    email: 'sarah.j@email.com',
                    phone: '+44 7700 900123',
                    orders: 3,
                    totalSpent: 267.45,
                    joined: '2024-10-15',
                    status: 'active',
                    lastOrder: '2024-11-13',
                    address: '123 Oak Street, London, SW1A 1AA'
                },
                {
                    id: 2,
                    name: 'Emma Wilson',
                    email: 'emma.w@email.com',
                    phone: '+44 7700 900124',
                    orders: 2,
                    totalSpent: 155.98,
                    joined: '2024-09-22',
                    status: 'active',
                    lastOrder: '2024-11-12',
                    address: '456 Pine Road, Manchester, M1 2AB'
                },
                {
                    id: 3,
                    name: 'Lisa Brown',
                    email: 'lisa.b@email.com',
                    phone: '+44 7700 900125',
                    orders: 4,
                    totalSpent: 389.76,
                    joined: '2024-08-10',
                    status: 'vip',
                    lastOrder: '2024-11-11',
                    address: '789 Elm Avenue, Birmingham, B1 3CD'
                },
                {
                    id: 4,
                    name: 'Amy Davis',
                    email: 'amy.d@email.com',
                    phone: '+44 7700 900126',
                    orders: 1,
                    totalSpent: 65.99,
                    joined: '2024-11-01',
                    status: 'new',
                    lastOrder: '2024-11-10',
                    address: '321 Maple Street, Leeds, LS1 4EF'
                }
            ],
            products: [
                {
                    name: 'New Mom Care Kit',
                    sales: 45,
                    revenue: 4049.55,
                    stock: 25,
                    category: 'Maternal Care'
                },
                {
                    name: 'Baby Essentials Bundle',
                    sales: 32,
                    revenue: 2111.68,
                    stock: 18,
                    category: 'Baby Care'
                },
                {
                    name: 'Comfort & Wellness Set',
                    sales: 28,
                    revenue: 1287.72,
                    stock: 30,
                    category: 'Maternal Care'
                }
            ],
            categories: [
                {
                    id: 1,
                    name: 'Baby Care',
                    slug: 'baby-care',
                    description: 'Essential products for your little one\'s comfort and care',
                    status: 'active',
                    sortOrder: 1,
                    productCount: 5,
                    imageUrl: '/images/categories/baby-care.jpg',
                    featured: true,
                    createdAt: '2024-10-01'
                },
                {
                    id: 2,
                    name: 'Maternal Care',
                    slug: 'maternal-care',
                    description: 'Supporting mothers through pregnancy and postpartum recovery',
                    status: 'active',
                    sortOrder: 2,
                    productCount: 8,
                    imageUrl: '/images/categories/maternal-care.jpg',
                    featured: true,
                    createdAt: '2024-10-01'
                },
                {
                    id: 3,
                    name: 'Care Packages',
                    slug: 'care-packages',
                    description: 'Curated bundles designed for different stages of your journey',
                    status: 'active',
                    sortOrder: 3,
                    productCount: 3,
                    imageUrl: '/images/categories/care-packages.jpg',
                    featured: false,
                    createdAt: '2024-10-15'
                },
                {
                    id: 4,
                    name: 'Wellness & Comfort',
                    slug: 'wellness-comfort',
                    description: 'Products focused on wellbeing and comfort during special times',
                    status: 'inactive',
                    sortOrder: 4,
                    productCount: 0,
                    imageUrl: '/images/categories/wellness.jpg',
                    featured: false,
                    createdAt: '2024-11-01'
                }
            ],
            settings: {
                storeName: 'MidwifePlus',
                storeEmail: 'hello@midwifeplus.com',
                currency: 'GBP',
                taxRate: 20,
                freeShippingThreshold: 50,
                standardShipping: 4.99,
                expressShipping: 9.99,
                nextDayShipping: 14.99,
                emailNotifications: true,
                smsNotifications: true,
                dailyReports: false
            }
        };
    }

    // Load dashboard statistics
    loadDashboardData() {
        const totalOrders = this.sampleData.orders.length;
        const totalRevenue = this.sampleData.orders.reduce((sum, order) => sum + order.total, 0);
        const totalCustomers = this.sampleData.customers.length;

        document.getElementById('totalOrders').textContent = totalOrders;
        document.getElementById('totalRevenue').textContent = `£${totalRevenue.toFixed(2)}`;
        document.getElementById('totalCustomers').textContent = totalCustomers;

        // Load recent activity
        this.loadRecentActivity();
    }

    // Load recent activity
    loadRecentActivity() {
        const activities = [
            {
                icon: 'shopping-bag',
                text: 'New order received from Sarah Johnson',
                time: '2 minutes ago'
            },
            {
                icon: 'user-plus',
                text: 'New customer registered: Emma Wilson',
                time: '1 hour ago'
            },
            {
                icon: 'package',
                text: 'Product "New Mom Care Kit" updated',
                time: '3 hours ago'
            },
            {
                icon: 'truck',
                text: 'Order MW24111302 shipped to Lisa Brown',
                time: '5 hours ago'
            }
        ];

        const activityList = document.getElementById('recentActivity');
        activityList.innerHTML = activities.map(activity => `
            <div class="activity-item">
                <div class="activity-icon">
                    <i data-feather="${activity.icon}"></i>
                </div>
                <div class="activity-content">
                    <p>${activity.text}</p>
                    <span class="activity-date">${activity.time}</span>
                </div>
            </div>
        `).join('');

        feather.replace();
    }

    // Initialize charts
    initializeCharts() {
        this.initSalesChart();
        this.initProductsChart();
        this.initRevenueChart();
        this.initCustomerChart();
    }

    // Sales overview chart
    initSalesChart() {
        const ctx = document.getElementById('salesChart');
        if (!ctx) return;

        this.charts.sales = new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'],
                datasets: [{
                    label: 'Sales',
                    data: [1200, 1900, 3000, 2500, 2200, 3000, 3500, 4000, 3200, 3800, 4200],
                    borderColor: '#F7C948',
                    backgroundColor: 'rgba(247, 201, 72, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: '#E5E5E5'
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }

    // Top products chart
    initProductsChart() {
        const ctx = document.getElementById('productsChart');
        if (!ctx) return;

        this.charts.products = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['New Mom Care Kit', 'Baby Essentials Bundle', 'Comfort & Wellness Set'],
                datasets: [{
                    data: [45, 32, 28],
                    backgroundColor: ['#F7C948', '#FCD34D', '#FBF5E3'],
                    borderColor: '#FFFFFF',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    }
                }
            }
        });
    }

    // Revenue trends chart
    initRevenueChart() {
        const ctx = document.getElementById('revenueChart');
        if (!ctx) return;

        this.charts.revenue = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
                datasets: [{
                    label: 'Revenue',
                    data: [2400, 3200, 2800, 3600],
                    backgroundColor: '#F7C948',
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: '#E5E5E5'
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }

    // Customer growth chart
    initCustomerChart() {
        const ctx = document.getElementById('customerChart');
        if (!ctx) return;

        this.charts.customer = new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
                datasets: [{
                    label: 'New Customers',
                    data: [12, 19, 15, 25, 22, 30],
                    borderColor: '#F7C948',
                    backgroundColor: 'rgba(247, 201, 72, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: '#E5E5E5'
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }

    // Load orders table
    loadOrders() {
        this.displayOrders(this.sampleData.orders);
    }

    // Load customers table
    loadCustomers() {
        this.displayCustomers(this.sampleData.customers);
    }

    // Load categories table
    loadCategories() {
        this.displayCategories(this.sampleData.categories);
    }

    // Display categories
    displayCategories(categories) {
        const categoriesTableBody = document.getElementById('categoriesTableBody');
        if (!categoriesTableBody) return;

        categoriesTableBody.innerHTML = categories.map(category => `
            <tr>
                <td>
                    <div class="product-cell">
                        <div class="product-image">
                            <i data-feather="folder"></i>
                        </div>
                        <div class="product-info">
                            <strong>${category.name}</strong>
                            <span>${category.slug}</span>
                            ${category.featured ? '<span class="status-badge featured">Featured</span>' : ''}
                        </div>
                    </div>
                </td>
                <td>${category.description}</td>
                <td>${category.productCount}</td>
                <td><span class="status-badge ${category.status}">${this.capitalizeFirst(category.status)}</span></td>
                <td>${new Date(category.createdAt).toLocaleDateString()}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-icon" onclick="admin.viewCategory(${category.id})" title="View Category">
                            <i data-feather="eye"></i>
                        </button>
                        <button class="btn-icon" onclick="admin.editCategory(${category.id})" title="Edit Category">
                            <i data-feather="edit"></i>
                        </button>
                        <button class="btn-icon" onclick="admin.deleteCategory(${category.id})" title="Delete Category">
                            <i data-feather="trash-2"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');

        feather.replace();
    }

    // Load analytics data
    loadAnalytics() {
        // Product performance
        const productPerformance = document.getElementById('productPerformance');
        if (productPerformance) {
            productPerformance.innerHTML = this.sampleData.products.map(product => `
                <div class="performance-item">
                    <div>
                        <strong>${product.name}</strong>
                        <br>
                        <small>${product.sales} sales</small>
                    </div>
                    <div>£${product.revenue.toFixed(2)}</div>
                </div>
            `).join('');
        }

        // Geographic distribution
        const geoDistribution = document.getElementById('geoDistribution');
        if (geoDistribution) {
            const geoData = [
                { location: 'London', percentage: 45 },
                { location: 'Manchester', percentage: 25 },
                { location: 'Birmingham', percentage: 15 },
                { location: 'Other', percentage: 15 }
            ];

            geoDistribution.innerHTML = geoData.map(geo => `
                <div class="geo-item">
                    <div>${geo.location}</div>
                    <div>${geo.percentage}%</div>
                </div>
            `).join('');
        }
    }

    // Setup event listeners
    setupEventListeners() {
        // Settings forms
        const settingsForms = document.querySelectorAll('.settings-form');
        settingsForms.forEach(form => {
            form.addEventListener('submit', this.handleSettingsSubmit.bind(this));
        });

        // Product form
        const productForm = document.getElementById('productForm');
        if (productForm) {
            productForm.addEventListener('submit', this.handleProductSubmit.bind(this));
        }

        // Category form
        const categoryForm = document.getElementById('categoryForm');
        if (categoryForm) {
            categoryForm.addEventListener('submit', this.handleCategorySubmit.bind(this));
        }

        // Window resize handler for charts
        window.addEventListener('resize', () => {
            Object.values(this.charts).forEach(chart => {
                if (chart && typeof chart.resize === 'function') {
                    chart.resize();
                }
            });
        });
    }

    // Handle settings form submission
    handleSettingsSubmit(event) {
        event.preventDefault();
        this.showNotification('Settings saved successfully!', 'success');
    }

    // Handle product form submission
    async handleProductSubmit(event) {
        event.preventDefault();
        
        const productData = {
            action: 'create',
            name: document.getElementById('productName').value,
            category: document.getElementById('productCategory').value,
            price: document.getElementById('productPrice').value,
            stock: document.getElementById('productStock').value,
            description: document.getElementById('productDescription').value,
            image_url: document.getElementById('productImageUrl')?.value || ''
        };

        // Check if we're editing an existing product
        const productId = document.getElementById('productForm').dataset.productId;
        if (productId) {
            productData.action = 'update';
            productData.id = productId;
        }

        try {
            const response = await fetch('api/products.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(productData)
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.showNotification(result.message || 'Product saved successfully!', 'success');
                this.closeProductModal();
                this.loadProducts(); // Refresh product list
            } else {
                this.showNotification(result.message || 'Failed to save product', 'error');
            }
        } catch (error) {
            console.error('Error saving product:', error);
            this.showNotification('Failed to save product. Please try again.', 'error');
        }
    }

    // Utility functions
    capitalizeFirst(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    showNotification(message, type = 'success') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        const bgColor = type === 'success' ? 'var(--brand-primary)' : '#dc3545';
        const textColor = type === 'success' ? 'var(--brand-dark)' : '#ffffff';
        
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background-color: ${bgColor};
            color: ${textColor};
            padding: 1rem 1.5rem;
            border-radius: var(--radius-button);
            box-shadow: var(--shadow-medium);
            z-index: 10000;
            font-weight: var(--font-weight-medium);
            animation: slideIn 0.3s ease-out;
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease-in';
            setTimeout(() => {
                if (document.body.contains(notification)) {
                    document.body.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    // Enhanced Order Management
    viewOrder(orderId) {
        const order = this.sampleData.orders.find(o => o.id === orderId);
        if (order) {
            this.showOrderModal(order);
        } else {
            this.showNotification(`Order ${orderId} not found`, 'error');
        }
    }

    editOrder(orderId) {
        const order = this.sampleData.orders.find(o => o.id === orderId);
        if (order) {
            this.showOrderEditModal(order);
        } else {
            this.showNotification(`Order ${orderId} not found`, 'error');
        }
    }

    updateOrderStatus(orderId, newStatus) {
        const order = this.sampleData.orders.find(o => o.id === orderId);
        if (order) {
            order.status = newStatus;
            this.loadOrders();
            this.showNotification(`Order ${orderId} status updated to ${newStatus}`, 'success');
        }
    }

    // Enhanced Customer Management
    viewCustomer(email) {
        const customer = this.sampleData.customers.find(c => c.email === email);
        if (customer) {
            this.showCustomerModal(customer);
        } else {
            this.showNotification(`Customer ${email} not found`, 'error');
        }
    }

    editCustomer(email) {
        const customer = this.sampleData.customers.find(c => c.email === email);
        if (customer) {
            this.showCustomerEditModal(customer);
        } else {
            this.showNotification(`Customer ${email} not found`, 'error');
        }
    }

    searchCustomers(query) {
        if (!query) {
            this.loadCustomers();
            return;
        }
        
        const filtered = this.sampleData.customers.filter(customer => 
            customer.name.toLowerCase().includes(query.toLowerCase()) ||
            customer.email.toLowerCase().includes(query.toLowerCase())
        );
        
        this.displayCustomers(filtered);
    }

    // Filter Orders
    filterOrders(status) {
        let filtered = this.sampleData.orders;
        
        if (status !== 'all') {
            filtered = this.sampleData.orders.filter(order => order.status === status);
        }
        
        this.displayOrders(filtered);
    }

    // Display filtered orders
    displayOrders(orders) {
        const ordersTableBody = document.getElementById('ordersTableBody');
        if (!ordersTableBody) return;

        ordersTableBody.innerHTML = orders.map(order => `
            <tr>
                <td><strong>${order.id}</strong></td>
                <td>${order.customer}</td>
                <td>${new Date(order.date).toLocaleDateString()}</td>
                <td>£${order.total.toFixed(2)}</td>
                <td>
                    <select class="status-select" onchange="admin.updateOrderStatus('${order.id}', this.value)">
                        <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Pending</option>
                        <option value="processing" ${order.status === 'processing' ? 'selected' : ''}>Processing</option>
                        <option value="shipped" ${order.status === 'shipped' ? 'selected' : ''}>Shipped</option>
                        <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>Delivered</option>
                        <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                    </select>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-icon" onclick="admin.viewOrder('${order.id}')" title="View Order">
                            <i data-feather="eye"></i>
                        </button>
                        <button class="btn-icon" onclick="admin.editOrder('${order.id}')" title="Edit Order">
                            <i data-feather="edit"></i>
                        </button>
                        <button class="btn-icon" onclick="admin.deleteOrder('${order.id}')" title="Delete Order">
                            <i data-feather="trash-2"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');

        feather.replace();
    }

    // Display filtered customers
    displayCustomers(customers) {
        const customersTableBody = document.getElementById('customersTableBody');
        if (!customersTableBody) return;

        customersTableBody.innerHTML = customers.map(customer => `
            <tr>
                <td>
                    <div class="product-cell">
                        <div class="product-image">
                            <i data-feather="user"></i>
                        </div>
                        <div class="product-info">
                            <strong>${customer.name}</strong>
                            <span class="status-badge ${customer.status}">${this.capitalizeFirst(customer.status)}</span>
                        </div>
                    </div>
                </td>
                <td>${customer.email}</td>
                <td>${customer.orders}</td>
                <td>£${customer.totalSpent.toFixed(2)}</td>
                <td>${new Date(customer.joined).toLocaleDateString()}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-icon" onclick="admin.viewCustomer('${customer.email}')" title="View Customer">
                            <i data-feather="eye"></i>
                        </button>
                        <button class="btn-icon" onclick="admin.editCustomer('${customer.email}')" title="Edit Customer">
                            <i data-feather="edit"></i>
                        </button>
                        <button class="btn-icon" onclick="admin.sendEmail('${customer.email}')" title="Send Email">
                            <i data-feather="mail"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');

        feather.replace();
    }

    editProduct(productId) {
        this.showNotification(`Editing product ${productId}`, 'success');
        // In a real implementation, you would load the product data and populate the form
        this.openProductModal();
    }

    async deleteProduct(productId) {
        if (!confirm('Are you sure you want to delete this product?')) {
            return;
        }
        
        try {
            const response = await fetch('api/products.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'delete', id: productId })
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.showNotification('Product deleted successfully', 'success');
                this.loadProducts();
            } else {
                this.showNotification(result.message || 'Failed to delete product', 'error');
            }
        } catch (error) {
            console.error('Error deleting product:', error);
            this.showNotification('Failed to delete product', 'error');
        }
    }

    openProductModal() {
        const modal = document.getElementById('productModal');
        const overlay = document.getElementById('modalOverlay');
        
        if (modal && overlay) {
            modal.classList.add('active');
            overlay.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }

    closeProductModal() {
        const modal = document.getElementById('productModal');
        const overlay = document.getElementById('modalOverlay');
        
        if (modal && overlay) {
            modal.classList.remove('active');
            overlay.classList.remove('active');
            document.body.style.overflow = '';
        }

        // Reset form
        const form = document.getElementById('productForm');
        if (form) {
            form.reset();
            delete form.dataset.productId;
        }
        
        // Reset image upload
        if (typeof removeProductImage === 'function') {
            removeProductImage();
        }
    }

    // Load products from API and update dashboard
    async loadProducts() {
        try {
            const cacheBuster = new Date().getTime();
            const response = await fetch(`api/products.php?action=list&_=${cacheBuster}`);
            const data = await response.json();
            
            if (data.success) {
                this.products = data.products;
                this.updateProductsDisplay();
                this.updateDashboardStats();
            }
        } catch (error) {
            console.error('Error loading products:', error);
        }
    }
    
    updateProductsDisplay() {
        const productsList = document.querySelector('.products-list, .data-table tbody');
        if (!productsList || !this.products) return;
        
        if (this.products.length === 0) {
            productsList.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:2rem;">No products found</td></tr>';
            return;
        }
        
        productsList.innerHTML = this.products.map(product => `
            <tr>
                <td>
                    <div style="display:flex;align-items:center;gap:10px;">
                        ${product.image_url ? 
                            `<img src="${product.image_url}" alt="${product.name}" style="width:40px;height:40px;object-fit:cover;border-radius:4px;">` :
                            `<div style="width:40px;height:40px;background:#f0f0f0;border-radius:4px;display:flex;align-items:center;justify-content:center;"><i data-feather="package"></i></div>`
                        }
                        ${product.name}
                    </div>
                </td>
                <td>${product.category_name || 'Uncategorized'}</td>
                <td>£${parseFloat(product.price).toFixed(2)}</td>
                <td>${product.stock_quantity}</td>
                <td><span class="status-badge ${product.is_active ? 'active' : 'inactive'}">${product.is_active ? 'Active' : 'Inactive'}</span></td>
                <td>
                    <button class="btn-icon" onclick="admin.editProduct(${product.id})" title="Edit">
                        <i data-feather="edit-2"></i>
                    </button>
                    <button class="btn-icon" onclick="admin.deleteProduct(${product.id})" title="Delete">
                        <i data-feather="trash-2"></i>
                    </button>
                </td>
            </tr>
        `).join('');
        
        feather.replace();
    }
    
    updateDashboardStats() {
        const totalProductsEl = document.getElementById('totalProducts');
        if (totalProductsEl && this.products) {
            totalProductsEl.textContent = this.products.length;
        }
    }

    // Modal Management
    showOrderModal(order) {
        const modalHtml = `
            <div class="modal active" id="orderModal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h2>Order Details - ${order.id}</h2>
                        <button class="close-btn" onclick="admin.closeModal('orderModal')">
                            <i data-feather="x"></i>
                        </button>
                    </div>
                    <div class="modal-body">
                        <div class="order-details">
                            <div class="detail-row">
                                <strong>Customer:</strong> ${order.customer}
                            </div>
                            <div class="detail-row">
                                <strong>Email:</strong> ${order.email}
                            </div>
                            <div class="detail-row">
                                <strong>Date:</strong> ${new Date(order.date).toLocaleDateString()}
                            </div>
                            <div class="detail-row">
                                <strong>Status:</strong> <span class="status-badge ${order.status}">${this.capitalizeFirst(order.status)}</span>
                            </div>
                            <div class="detail-row">
                                <strong>Payment Method:</strong> ${order.paymentMethod}
                            </div>
                            <div class="detail-row">
                                <strong>Total:</strong> £${order.total.toFixed(2)}
                            </div>
                            <div class="detail-row">
                                <strong>Shipping Address:</strong> ${order.shippingAddress}
                            </div>
                            <div class="detail-row">
                                <strong>Products:</strong>
                                <ul>
                                    ${order.products.map(product => `<li>${product}</li>`).join('')}
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        document.body.style.overflow = 'hidden';
        feather.replace();
    }

    showCustomerModal(customer) {
        const customerOrders = this.sampleData.orders.filter(order => order.email === customer.email);
        
        const modalHtml = `
            <div class="modal active" id="customerModal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h2>Customer Details - ${customer.name}</h2>
                        <button class="close-btn" onclick="admin.closeModal('customerModal')">
                            <i data-feather="x"></i>
                        </button>
                    </div>
                    <div class="modal-body">
                        <div class="customer-details">
                            <div class="detail-row">
                                <strong>Name:</strong> ${customer.name}
                            </div>
                            <div class="detail-row">
                                <strong>Email:</strong> ${customer.email}
                            </div>
                            <div class="detail-row">
                                <strong>Phone:</strong> ${customer.phone}
                            </div>
                            <div class="detail-row">
                                <strong>Status:</strong> <span class="status-badge ${customer.status}">${this.capitalizeFirst(customer.status)}</span>
                            </div>
                            <div class="detail-row">
                                <strong>Total Orders:</strong> ${customer.orders}
                            </div>
                            <div class="detail-row">
                                <strong>Total Spent:</strong> £${customer.totalSpent.toFixed(2)}
                            </div>
                            <div class="detail-row">
                                <strong>Joined:</strong> ${new Date(customer.joined).toLocaleDateString()}
                            </div>
                            <div class="detail-row">
                                <strong>Last Order:</strong> ${new Date(customer.lastOrder).toLocaleDateString()}
                            </div>
                            <div class="detail-row">
                                <strong>Address:</strong> ${customer.address}
                            </div>
                            <div class="detail-row">
                                <strong>Recent Orders:</strong>
                                <ul>
                                    ${customerOrders.map(order => `<li>${order.id} - £${order.total.toFixed(2)} (${order.status})</li>`).join('')}
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        document.body.style.overflow = 'hidden';
        feather.replace();
    }

    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.remove();
            document.body.style.overflow = '';
        }
    }

    // Settings Management
    loadSettings() {
        const settings = this.sampleData.settings;
        
        // General Settings
        const storeNameInput = document.querySelector('input[value="MidwifePlus"]');
        const storeEmailInput = document.querySelector('input[value="hello@midwifeplus.com"]');
        const currencySelect = document.querySelector('select');
        
        if (storeNameInput) storeNameInput.value = settings.storeName;
        if (storeEmailInput) storeEmailInput.value = settings.storeEmail;
        if (currencySelect) currencySelect.value = settings.currency;
        
        // Shipping Settings
        const shippingInputs = document.querySelectorAll('input[type="number"]');
        if (shippingInputs[0]) shippingInputs[0].value = settings.freeShippingThreshold;
        if (shippingInputs[1]) shippingInputs[1].value = settings.standardShipping;
        if (shippingInputs[2]) shippingInputs[2].value = settings.expressShipping;
        if (shippingInputs[3]) shippingInputs[3].value = settings.taxRate;
        
        // Notification Settings
        const checkboxes = document.querySelectorAll('input[type="checkbox"]');
        if (checkboxes[1]) checkboxes[1].checked = settings.emailNotifications;
        if (checkboxes[2]) checkboxes[2].checked = settings.smsNotifications;
        if (checkboxes[3]) checkboxes[3].checked = settings.dailyReports;
    }

    saveSettings(formData) {
        // In a real app, this would save to the server
        Object.assign(this.sampleData.settings, formData);
        this.showNotification('Settings saved successfully!', 'success');
    }

    // Additional utility functions
    deleteOrder(orderId) {
        if (confirm(`Are you sure you want to delete order ${orderId}?`)) {
            const index = this.sampleData.orders.findIndex(o => o.id === orderId);
            if (index > -1) {
                this.sampleData.orders.splice(index, 1);
                this.loadOrders();
                this.showNotification(`Order ${orderId} deleted successfully`, 'success');
            }
        }
    }

    sendEmail(email) {
        this.showNotification(`Email sent to ${email}`, 'success');
    }

    exportData(type) {
        this.showNotification(`Exporting ${type} data...`, 'success');
        // In a real app, this would generate and download a file
    }

    // Category Management Methods
    viewCategory(categoryId) {
        const category = this.sampleData.categories.find(c => c.id === categoryId);
        if (category) {
            this.showCategoryModal(category);
        } else {
            this.showNotification(`Category not found`, 'error');
        }
    }

    editCategory(categoryId) {
        const category = this.sampleData.categories.find(c => c.id === categoryId);
        if (category) {
            this.openCategoryModal(category);
        } else {
            this.showNotification(`Category not found`, 'error');
        }
    }

    deleteCategory(categoryId) {
        const category = this.sampleData.categories.find(c => c.id === categoryId);
        if (!category) {
            this.showNotification('Category not found', 'error');
            return;
        }

        if (category.productCount > 0) {
            this.showNotification(`Cannot delete category with ${category.productCount} products. Move products first.`, 'error');
            return;
        }

        if (confirm(`Are you sure you want to delete the category "${category.name}"?`)) {
            const index = this.sampleData.categories.findIndex(c => c.id === categoryId);
            if (index > -1) {
                this.sampleData.categories.splice(index, 1);
                this.loadCategories();
                this.updateProductCategoryOptions();
                this.showNotification(`Category "${category.name}" deleted successfully`, 'success');
            }
        }
    }

    createCategory(categoryData) {
        // Generate new ID
        const newId = Math.max(...this.sampleData.categories.map(c => c.id)) + 1;
        
        // Generate slug from name if not provided
        if (!categoryData.slug) {
            categoryData.slug = categoryData.name.toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '');
        }

        const newCategory = {
            id: newId,
            name: categoryData.name,
            slug: categoryData.slug,
            description: categoryData.description || '',
            status: categoryData.status || 'active',
            sortOrder: parseInt(categoryData.sortOrder) || 0,
            productCount: 0,
            imageUrl: categoryData.imageUrl || '',
            featured: categoryData.featured || false,
            createdAt: new Date().toISOString().split('T')[0]
        };

        this.sampleData.categories.push(newCategory);
        this.sampleData.categories.sort((a, b) => a.sortOrder - b.sortOrder);
        this.loadCategories();
        this.updateProductCategoryOptions();
        this.showNotification(`Category "${newCategory.name}" created successfully`, 'success');
    }

    updateCategory(categoryId, categoryData) {
        const categoryIndex = this.sampleData.categories.findIndex(c => c.id === categoryId);
        if (categoryIndex === -1) {
            this.showNotification('Category not found', 'error');
            return;
        }

        // Generate slug from name if not provided
        if (!categoryData.slug) {
            categoryData.slug = categoryData.name.toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '');
        }

        // Update category
        Object.assign(this.sampleData.categories[categoryIndex], {
            name: categoryData.name,
            slug: categoryData.slug,
            description: categoryData.description || '',
            status: categoryData.status || 'active',
            sortOrder: parseInt(categoryData.sortOrder) || 0,
            imageUrl: categoryData.imageUrl || '',
            featured: categoryData.featured || false
        });

        this.sampleData.categories.sort((a, b) => a.sortOrder - b.sortOrder);
        this.loadCategories();
        this.updateProductCategoryOptions();
        this.showNotification(`Category "${categoryData.name}" updated successfully`, 'success');
    }

    // Update product category dropdown options
    updateProductCategoryOptions() {
        const categorySelect = document.getElementById('productCategory');
        if (categorySelect) {
            const activeCategories = this.sampleData.categories.filter(c => c.status === 'active');
            categorySelect.innerHTML = `
                <option value="">Select Category</option>
                ${activeCategories.map(category => 
                    `<option value="${category.slug}">${category.name}</option>`
                ).join('')}
            `;
        }
    }

    // Category Modal Management
    openCategoryModal(category = null) {
        const modal = document.getElementById('categoryModal');
        const overlay = document.getElementById('modalOverlay');
        const title = document.getElementById('categoryModalTitle');
        const form = document.getElementById('categoryForm');
        
        if (category) {
            // Edit mode
            title.textContent = 'Edit Category';
            document.getElementById('categoryName').value = category.name;
            document.getElementById('categorySlug').value = category.slug;
            document.getElementById('categoryDescription').value = category.description;
            document.getElementById('categorySortOrder').value = category.sortOrder;
            document.getElementById('categoryStatus').value = category.status;
            document.getElementById('categoryImageUrl').value = category.imageUrl;
            document.getElementById('categoryFeatured').checked = category.featured;
            form.dataset.categoryId = category.id;
        } else {
            // Create mode
            title.textContent = 'Add New Category';
            form.reset();
            delete form.dataset.categoryId;
        }
        
        modal.classList.add('active');
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
        
        // Auto-generate slug from name
        const nameInput = document.getElementById('categoryName');
        const slugInput = document.getElementById('categorySlug');
        nameInput.addEventListener('input', () => {
            if (!category) { // Only auto-generate for new categories
                slugInput.value = nameInput.value.toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/(^-|-$)/g, '');
            }
        });
    }

    closeCategoryModal() {
        const modal = document.getElementById('categoryModal');
        const overlay = document.getElementById('modalOverlay');
        
        modal.classList.remove('active');
        overlay.classList.remove('active');
        document.body.style.overflow = '';
        
        // Reset form
        const form = document.getElementById('categoryForm');
        form.reset();
        delete form.dataset.categoryId;
    }

    showCategoryModal(category) {
        const modalHtml = `
            <div class="modal active" id="categoryViewModal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h2>Category Details - ${category.name}</h2>
                        <button class="close-btn" onclick="admin.closeModal('categoryViewModal')">
                            <i data-feather="x"></i>
                        </button>
                    </div>
                    <div class="modal-body">
                        <div class="category-details">
                            <div class="detail-row">
                                <strong>Name:</strong> ${category.name}
                            </div>
                            <div class="detail-row">
                                <strong>Slug:</strong> ${category.slug}
                            </div>
                            <div class="detail-row">
                                <strong>Description:</strong> ${category.description}
                            </div>
                            <div class="detail-row">
                                <strong>Status:</strong> <span class="status-badge ${category.status}">${this.capitalizeFirst(category.status)}</span>
                            </div>
                            <div class="detail-row">
                                <strong>Sort Order:</strong> ${category.sortOrder}
                            </div>
                            <div class="detail-row">
                                <strong>Product Count:</strong> ${category.productCount}
                            </div>
                            <div class="detail-row">
                                <strong>Featured:</strong> ${category.featured ? 'Yes' : 'No'}
                            </div>
                            <div class="detail-row">
                                <strong>Created:</strong> ${new Date(category.createdAt).toLocaleDateString()}
                            </div>
                            ${category.imageUrl ? `
                                <div class="detail-row">
                                    <strong>Image:</strong> 
                                    <img src="${category.imageUrl}" alt="${category.name}" style="max-width: 200px; border-radius: 8px; margin-top: 0.5rem;">
                                </div>
                            ` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        document.body.style.overflow = 'hidden';
        feather.replace();
    }

    // Handle category form submission
    handleCategorySubmit(event) {
        event.preventDefault();
        
        const form = event.target;
        const categoryId = form.dataset.categoryId;
        
        const categoryData = {
            name: document.getElementById('categoryName').value,
            slug: document.getElementById('categorySlug').value,
            description: document.getElementById('categoryDescription').value,
            sortOrder: document.getElementById('categorySortOrder').value,
            status: document.getElementById('categoryStatus').value,
            imageUrl: document.getElementById('categoryImageUrl').value,
            featured: document.getElementById('categoryFeatured').checked
        };

        // Validate required fields
        if (!categoryData.name.trim()) {
            this.showNotification('Category name is required', 'error');
            return;
        }

        // Check for duplicate slug
        const existingCategory = this.sampleData.categories.find(c => 
            c.slug === categoryData.slug && c.id != categoryId
        );
        if (existingCategory) {
            this.showNotification('Category slug already exists', 'error');
            return;
        }

        if (categoryId) {
            this.updateCategory(parseInt(categoryId), categoryData);
        } else {
            this.createCategory(categoryData);
        }

        this.closeCategoryModal();
    }
}

// Global functions for HTML onclick handlers
function showSection(sectionName) {
    // Hide all sections
    const sections = document.querySelectorAll('.admin-section');
    sections.forEach(section => {
        section.classList.remove('active');
    });

    // Show selected section
    const targetSection = document.getElementById(sectionName);
    if (targetSection) {
        targetSection.classList.add('active');
    }

    // Update navigation
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.classList.remove('active');
    });

    const activeNavItem = document.querySelector(`[onclick="showSection('${sectionName}')"]`);
    if (activeNavItem) {
        activeNavItem.classList.add('active');
    }

    // Update current section
    if (window.admin) {
        window.admin.currentSection = sectionName;
    }
}

function toggleNotifications() {
    if (window.admin) {
        window.admin.showNotification('Notifications feature coming soon!', 'success');
    }
}

// Logout Modal Functions
function showLogoutModal() {
    const modal = document.getElementById('logoutModal');
    const overlay = document.getElementById('modalOverlay');
    
    if (modal && overlay) {
        modal.classList.add('active');
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
        
        // Re-initialize feather icons for the modal
        setTimeout(() => feather.replace(), 100);
    }
}

function closeLogoutModal() {
    const modal = document.getElementById('logoutModal');
    const overlay = document.getElementById('modalOverlay');
    
    if (modal && overlay) {
        modal.classList.remove('active');
        overlay.classList.remove('active');
        document.body.style.overflow = '';
    }
}

function confirmLogout() {
    // Close modal first
    closeLogoutModal();
    
    // Clear admin session
    localStorage.removeItem('adminSession');
    
    // Set logout message
    localStorage.setItem('loginMessage', 'You have been successfully logged out.');
    
    // Show notification if admin instance exists
    if (window.admin) {
        window.admin.showNotification('Logging out...', 'success');
    }
    
    // Redirect to login page after short delay
    setTimeout(() => {
        window.location.href = 'admin-login.html';
    }, 1000);
}

// Legacy logout function for backward compatibility
function logout() {
    showLogoutModal();
}

function viewWebsite() {
    // Open the main website in a new tab/window
    window.open('index.html', '_blank');
}

function addNewProduct() {
    if (window.admin) {
        window.admin.openProductModal();
    }
}

function closeProductModal() {
    if (window.admin) {
        window.admin.closeProductModal();
    }
}

function editProduct(productId) {
    if (window.admin) {
        window.admin.editProduct(productId);
    }
}

function deleteProduct(productId) {
    if (window.admin) {
        window.admin.deleteProduct(productId);
    }
}

function filterOrders(status) {
    if (window.admin) {
        window.admin.filterOrders(status);
    }
}

// Category management global functions
function addNewCategory() {
    if (window.admin) {
        window.admin.openCategoryModal();
    }
}

function closeCategoryModal() {
    if (window.admin) {
        window.admin.closeCategoryModal();
    }
}

function closeActiveModal() {
    // Close any active modal
    const activeModals = document.querySelectorAll('.modal.active');
    activeModals.forEach(modal => {
        modal.classList.remove('active');
    });
    
    const overlay = document.getElementById('modalOverlay');
    if (overlay) {
        overlay.classList.remove('active');
    }
    
    document.body.style.overflow = '';
    
    // Reset any form data if needed
    const forms = document.querySelectorAll('.modal form');
    forms.forEach(form => {
        if (form.id !== 'loginForm') { // Don't reset login form
            form.reset();
        }
    });
}

// Initialize admin dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    window.admin = new AdminDashboard();
    
    // Update product category options after initialization
    setTimeout(() => {
        if (window.admin) {
            window.admin.updateProductCategoryOptions();
        }
    }, 100);
    
    // Add CSS animations
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        
        @keyframes slideOut {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(style);
    
    // Initialize drag-and-drop image upload
    initImageUpload();
});

// ============================================
// Drag & Drop Image Upload Functionality
// ============================================

function initImageUpload() {
    const dropZone = document.getElementById('categoryImageDropZone');
    const fileInput = document.getElementById('categoryImageFile');
    const placeholder = document.getElementById('categoryUploadPlaceholder');
    const preview = document.getElementById('categoryImagePreview');
    const previewImg = document.getElementById('categoryPreviewImg');
    const imageUrlInput = document.getElementById('categoryImageUrl');
    
    if (!dropZone || !fileInput) return;
    
    // Click to browse
    dropZone.addEventListener('click', (e) => {
        if (e.target.closest('.remove-image-btn')) return;
        fileInput.click();
    });
    
    // File input change
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            handleImageFile(file);
        }
    });
    
    // Drag events
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });
    
    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }
    
    // Drag enter/over - highlight
    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => {
            dropZone.classList.add('drag-over');
        }, false);
    });
    
    // Drag leave/drop - remove highlight
    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => {
            dropZone.classList.remove('drag-over');
        }, false);
    });
    
    // Handle drop
    dropZone.addEventListener('drop', (e) => {
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleImageFile(files[0]);
        }
    }, false);
}

function handleImageFile(file) {
    const dropZone = document.getElementById('categoryImageDropZone');
    const placeholder = document.getElementById('categoryUploadPlaceholder');
    const preview = document.getElementById('categoryImagePreview');
    const previewImg = document.getElementById('categoryPreviewImg');
    const imageUrlInput = document.getElementById('categoryImageUrl');
    
    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
        showImageError('Please upload a valid image file (JPG, PNG, GIF, or WebP)');
        return;
    }
    
    // Validate file size (5MB max)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
        showImageError('Image size must be less than 5MB');
        return;
    }
    
    // Clear any previous errors
    clearImageError();
    
    // Show uploading state
    dropZone.classList.add('uploading');
    
    // Read and preview the file
    const reader = new FileReader();
    
    reader.onload = (e) => {
        // Simulate upload delay for visual feedback
        setTimeout(() => {
            previewImg.src = e.target.result;
            imageUrlInput.value = e.target.result;
            
            placeholder.style.display = 'none';
            preview.style.display = 'flex';
            dropZone.classList.add('has-image');
            dropZone.classList.remove('uploading');
            
            // Re-initialize feather icons for the remove button
            if (typeof feather !== 'undefined') {
                feather.replace();
            }
        }, 500);
    };
    
    reader.onerror = () => {
        dropZone.classList.remove('uploading');
        showImageError('Failed to read image file');
    };
    
    reader.readAsDataURL(file);
}

function removeCategoryImage() {
    const dropZone = document.getElementById('categoryImageDropZone');
    const placeholder = document.getElementById('categoryUploadPlaceholder');
    const preview = document.getElementById('categoryImagePreview');
    const previewImg = document.getElementById('categoryPreviewImg');
    const imageUrlInput = document.getElementById('categoryImageUrl');
    const fileInput = document.getElementById('categoryImageFile');
    
    // Reset everything
    previewImg.src = '';
    imageUrlInput.value = '';
    fileInput.value = '';
    
    preview.style.display = 'none';
    placeholder.style.display = 'flex';
    dropZone.classList.remove('has-image');
    
    // Re-initialize feather icons
    if (typeof feather !== 'undefined') {
        feather.replace();
    }
}

function showImageError(message) {
    const dropZone = document.getElementById('categoryImageDropZone');
    dropZone.classList.add('error');
    
    // Remove existing error message
    clearImageError();
    
    // Add error message
    const errorEl = document.createElement('div');
    errorEl.className = 'upload-error-message';
    errorEl.textContent = message;
    dropZone.parentNode.appendChild(errorEl);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        clearImageError();
    }, 5000);
}

function clearImageError() {
    const dropZone = document.getElementById('categoryImageDropZone');
    if (dropZone) {
        dropZone.classList.remove('error');
    }
    
    const existingError = document.querySelector('.upload-error-message');
    if (existingError) {
        existingError.remove();
    }
}

// ============================================
// Product Image Upload Functionality
// ============================================

function initProductImageUpload() {
    const uploadArea = document.getElementById('imageUploadArea');
    const fileInput = document.getElementById('productImage');
    const placeholder = document.getElementById('uploadPlaceholder');
    const preview = document.getElementById('uploadPreview');
    const previewImg = document.getElementById('previewImage');
    const progressArea = document.getElementById('uploadProgress');
    const imageUrlInput = document.getElementById('productImageUrl');
    
    if (!uploadArea || !fileInput) return;
    
    // Click to browse
    uploadArea.addEventListener('click', (e) => {
        if (e.target.closest('.remove-image-btn')) return;
        if (preview.style.display !== 'none') return;
        fileInput.click();
    });
    
    // File input change
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            uploadProductImage(file);
        }
    });
    
    // Drag events
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
        }, false);
    });
    
    // Drag enter/over - highlight
    ['dragenter', 'dragover'].forEach(eventName => {
        uploadArea.addEventListener(eventName, () => {
            uploadArea.classList.add('dragover');
        }, false);
    });
    
    // Drag leave/drop - remove highlight
    ['dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, () => {
            uploadArea.classList.remove('dragover');
        }, false);
    });
    
    // Handle drop
    uploadArea.addEventListener('drop', (e) => {
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            uploadProductImage(files[0]);
        }
    }, false);
}

async function uploadProductImage(file) {
    const placeholder = document.getElementById('uploadPlaceholder');
    const preview = document.getElementById('uploadPreview');
    const previewImg = document.getElementById('previewImage');
    const progressArea = document.getElementById('uploadProgress');
    const progressFill = document.getElementById('progressFill');
    const progressText = document.getElementById('progressText');
    const imageUrlInput = document.getElementById('productImageUrl');
    
    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
        showProductImageError('Please upload a valid image (JPG, PNG, GIF, or WebP)');
        return;
    }
    
    // Validate file size (5MB max)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
        showProductImageError('Image size must be less than 5MB');
        return;
    }
    
    // Show progress
    placeholder.style.display = 'none';
    preview.style.display = 'none';
    progressArea.style.display = 'block';
    progressFill.style.width = '0%';
    progressText.textContent = 'Uploading...';
    
    // Create form data
    const formData = new FormData();
    formData.append('image', file);
    
    try {
        // Upload with progress
        const xhr = new XMLHttpRequest();
        
        xhr.upload.addEventListener('progress', (e) => {
            if (e.lengthComputable) {
                const percent = Math.round((e.loaded / e.total) * 100);
                progressFill.style.width = percent + '%';
                progressText.textContent = `Uploading... ${percent}%`;
            }
        });
        
        xhr.onload = function() {
            if (xhr.status === 200) {
                const response = JSON.parse(xhr.responseText);
                if (response.success) {
                    // Show preview
                    previewImg.src = response.image_url;
                    imageUrlInput.value = response.image_url;
                    
                    progressArea.style.display = 'none';
                    preview.style.display = 'block';
                    
                    if (typeof feather !== 'undefined') {
                        feather.replace();
                    }
                    
                    if (window.admin) {
                        window.admin.showNotification('Image uploaded successfully', 'success');
                    }
                } else {
                    throw new Error(response.message || 'Upload failed');
                }
            } else {
                throw new Error('Upload failed');
            }
        };
        
        xhr.onerror = function() {
            showProductImageError('Upload failed. Please try again.');
            progressArea.style.display = 'none';
            placeholder.style.display = 'flex';
        };
        
        xhr.open('POST', 'api/upload.php', true);
        xhr.send(formData);
        
    } catch (error) {
        console.error('Upload error:', error);
        showProductImageError(error.message || 'Upload failed');
        progressArea.style.display = 'none';
        placeholder.style.display = 'flex';
    }
}

function removeProductImage() {
    const placeholder = document.getElementById('uploadPlaceholder');
    const preview = document.getElementById('uploadPreview');
    const previewImg = document.getElementById('previewImage');
    const imageUrlInput = document.getElementById('productImageUrl');
    const fileInput = document.getElementById('productImage');
    
    // Reset everything
    previewImg.src = '';
    imageUrlInput.value = '';
    if (fileInput) fileInput.value = '';
    
    preview.style.display = 'none';
    placeholder.style.display = 'flex';
    
    if (typeof feather !== 'undefined') {
        feather.replace();
    }
}

function showProductImageError(message) {
    const uploadArea = document.getElementById('imageUploadArea');
    const placeholder = document.getElementById('uploadPlaceholder');
    const progressArea = document.getElementById('uploadProgress');
    
    progressArea.style.display = 'none';
    placeholder.style.display = 'flex';
    
    if (window.admin) {
        window.admin.showNotification(message, 'error');
    } else {
        alert(message);
    }
}

// Initialize product image upload when modal opens
document.addEventListener('DOMContentLoaded', function() {
    // Delay initialization to ensure modal elements exist
    setTimeout(initProductImageUpload, 500);
});
