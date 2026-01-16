// Profile Page JavaScript

// API Base URL
const PROFILE_API_BASE = window.location.origin + (window.location.pathname.includes('/midwifeshop/') ? '/midwifeshop/api' : '/api');

// User data loaded from backend
let userData = null;

// Sample orders data
const sampleOrders = [
    {
        id: 'ORD-001',
        date: '2024-11-10',
        status: 'delivered',
        total: 89.99,
        items: ['New Mom Care Kit'],
        trackingNumber: 'TRK123456789'
    },
    {
        id: 'ORD-002',
        date: '2024-11-05',
        status: 'shipped',
        total: 65.99,
        items: ['Baby Essentials Bundle'],
        trackingNumber: 'TRK987654321'
    }
];

// Sample wishlist data
const sampleWishlist = [
    {
        id: 'comfort-wellness',
        title: 'Comfort & Wellness Set',
        price: 45.99,
        image: 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=300&h=300&fit=crop'
    },
    {
        id: 'prenatal-vitamins',
        title: 'Prenatal Vitamin Pack',
        price: 29.99,
        image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=300&h=300&fit=crop'
    }
];

// Sample addresses data
const sampleAddresses = [
    {
        id: 'addr-1',
        type: 'Home',
        name: 'Sarah Johnson',
        street: '123 Oak Street',
        city: 'London',
        postcode: 'SW1A 1AA',
        country: 'United Kingdom',
        isDefault: true
    }
];

// Initialize page
document.addEventListener('DOMContentLoaded', async function() {
    // Check authentication first
    const isAuthenticated = await checkAuthentication();
    
    if (!isAuthenticated) {
        window.location.href = 'login.html';
        return;
    }
    
    await loadUserData();
    loadOrders();
    loadWishlist();
    loadAddresses();
    setupEventListeners();
    
    // Show overview section by default
    showSection('overview');
});

// Check if user is authenticated
async function checkAuthentication() {
    try {
        const response = await fetch(`${PROFILE_API_BASE}/auth.php?action=check`, {
            credentials: 'include'
        });
        const data = await response.json();
        return data.authenticated;
    } catch (error) {
        console.error('Auth check failed:', error);
        return false;
    }
}

// Load user data from backend API
async function loadUserData() {
    try {
        const response = await fetch(`${PROFILE_API_BASE}/auth.php?action=profile`, {
            credentials: 'include'
        });
        const data = await response.json();
        
        if (data.success && data.user) {
            userData = data.user;
            userData.preferences = {
                emailNotifications: true,
                smsNotifications: false,
                newsletter: true
            };
            
            // Update profile info
            document.getElementById('profileName').textContent = `${userData.firstName} ${userData.lastName}`;
            document.getElementById('profileEmail').textContent = userData.email;
            document.getElementById('userName').textContent = userData.firstName;
            document.getElementById('joinDate').textContent = userData.createdAt ? new Date(userData.createdAt).toLocaleDateString() : 'Recently';
            
            // Update form fields
            document.getElementById('editFirstName').value = userData.firstName || '';
            document.getElementById('editLastName').value = userData.lastName || '';
            document.getElementById('editEmail').value = userData.email || '';
            document.getElementById('editPhone').value = userData.phone || '';
            document.getElementById('editDueDate').value = userData.dueDate || '';
            
            // Update preferences
            document.getElementById('emailNotifications').checked = userData.preferences.emailNotifications;
            document.getElementById('smsNotifications').checked = userData.preferences.smsNotifications;
            document.getElementById('newsletter').checked = userData.preferences.newsletter;
            
            // Update counts
            document.getElementById('orderCount').textContent = data.orderCount || 0;
            document.getElementById('wishlistCount').textContent = sampleWishlist.length;
        }
    } catch (error) {
        console.error('Failed to load user data:', error);
        showNotification('Failed to load profile data', 'error');
    }
}

// Show specific section
function showSection(sectionName) {
    // Hide all sections
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => section.classList.remove('active'));
    
    // Remove active class from all nav items
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => item.classList.remove('active'));
    
    // Show selected section
    const targetSection = document.getElementById(sectionName);
    if (targetSection) {
        targetSection.classList.add('active');
    }
    
    // Add active class to corresponding nav item
    const activeNavItem = document.querySelector(`[onclick="showSection('${sectionName}')"]`);
    if (activeNavItem) {
        activeNavItem.classList.add('active');
    }
    
    // Load section-specific data
    switch(sectionName) {
        case 'orders':
            loadOrders();
            break;
        case 'wishlist':
            loadWishlist();
            break;
        case 'addresses':
            loadAddresses();
            break;
    }
}

// Load orders
function loadOrders() {
    const ordersList = document.getElementById('ordersList');
    
    if (sampleOrders.length === 0) {
        ordersList.innerHTML = `
            <div class="empty-state">
                <i data-feather="shopping-bag" class="empty-icon"></i>
                <h3>No orders yet</h3>
                <p>When you place your first order, it will appear here.</p>
                <a href="index.html" class="btn btn-primary">Start Shopping</a>
            </div>
        `;
    } else {
        ordersList.innerHTML = sampleOrders.map(order => `
            <div class="order-card" data-status="${order.status}">
                <div class="order-header">
                    <div class="order-info">
                        <h4>Order ${order.id}</h4>
                        <p>Placed on ${new Date(order.date).toLocaleDateString()}</p>
                    </div>
                    <div class="order-status">
                        <span class="status-badge status-${order.status}">${order.status.charAt(0).toUpperCase() + order.status.slice(1)}</span>
                    </div>
                </div>
                <div class="order-items">
                    <p><strong>Items:</strong> ${order.items.join(', ')}</p>
                    <p><strong>Total:</strong> £${order.total.toFixed(2)}</p>
                    ${order.trackingNumber ? `<p><strong>Tracking:</strong> ${order.trackingNumber}</p>` : ''}
                </div>
                <div class="order-actions">
                    <button class="btn btn-outline btn-small" onclick="viewOrderDetails('${order.id}')">View Details</button>
                    ${order.status === 'delivered' ? '<button class="btn btn-outline btn-small" onclick="reorder(\'' + order.id + '\')">Reorder</button>' : ''}
                    ${order.trackingNumber ? '<button class="btn btn-outline btn-small" onclick="trackOrder(\'' + order.trackingNumber + '\')">Track Package</button>' : ''}
                </div>
            </div>
        `).join('');
    }
    
    feather.replace();
}

// Filter orders
function filterOrders(status) {
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => btn.classList.remove('active'));
    
    const activeBtn = document.querySelector(`[onclick="filterOrders('${status}')"]`);
    if (activeBtn) {
        activeBtn.classList.add('active');
    }
    
    const orderCards = document.querySelectorAll('.order-card');
    orderCards.forEach(card => {
        if (status === 'all' || card.dataset.status === status) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

// Load wishlist
function loadWishlist() {
    const wishlistGrid = document.getElementById('wishlistGrid');
    
    if (sampleWishlist.length === 0) {
        wishlistGrid.innerHTML = `
            <div class="empty-state">
                <i data-feather="heart" class="empty-icon"></i>
                <h3>Your wishlist is empty</h3>
                <p>Add products you love to your wishlist to save them for later.</p>
                <a href="index.html" class="btn btn-primary">Browse Products</a>
            </div>
        `;
    } else {
        wishlistGrid.innerHTML = sampleWishlist.map(item => `
            <div class="wishlist-item">
                <div class="wishlist-image">
                    <img src="${item.image}" alt="${item.title}">
                    <button class="wishlist-remove" onclick="removeFromWishlist('${item.id}')" title="Remove from wishlist">
                        <i data-feather="x"></i>
                    </button>
                </div>
                <div class="wishlist-info">
                    <h4>${item.title}</h4>
                    <p class="wishlist-price">£${item.price.toFixed(2)}</p>
                    <div class="wishlist-actions">
                        <button class="btn btn-primary btn-small" onclick="addToCart('${item.id}')">Add to Cart</button>
                        <button class="btn btn-outline btn-small" onclick="viewProduct('${item.id}')">View Details</button>
                    </div>
                </div>
            </div>
        `).join('');
    }
    
    feather.replace();
}

// Load addresses
function loadAddresses() {
    const addressesGrid = document.getElementById('addressesGrid');
    
    if (sampleAddresses.length === 0) {
        addressesGrid.innerHTML = `
            <div class="empty-state">
                <i data-feather="map-pin" class="empty-icon"></i>
                <h3>No addresses saved</h3>
                <p>Add a delivery address to make checkout faster.</p>
                <button class="btn btn-primary" onclick="addNewAddress()">Add Address</button>
            </div>
        `;
    } else {
        addressesGrid.innerHTML = sampleAddresses.map(address => `
            <div class="address-card ${address.isDefault ? 'default' : ''}">
                <div class="address-header">
                    <span class="address-type">${address.type}</span>
                    ${address.isDefault ? '<span class="default-badge">Default</span>' : ''}
                </div>
                <div class="address-details">
                    <strong>${address.name}</strong><br>
                    ${address.street}<br>
                    ${address.city}<br>
                    ${address.postcode}<br>
                    ${address.country}
                </div>
                <div class="address-actions">
                    <button class="btn btn-outline btn-small" onclick="editAddress('${address.id}')">Edit</button>
                    ${!address.isDefault ? '<button class="btn btn-outline btn-small" onclick="setDefaultAddress(\'' + address.id + '\')">Set Default</button>' : ''}
                    <button class="btn btn-outline btn-small" onclick="deleteAddress('${address.id}')">Delete</button>
                </div>
            </div>
        `).join('');
    }
}

// Setup event listeners
function setupEventListeners() {
    // Profile form submission
    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
        profileForm.addEventListener('submit', function(e) {
            e.preventDefault();
            saveProfileChanges();
        });
    }
}

// Save profile changes
async function saveProfileChanges() {
    // Get form data
    const formData = new FormData(document.getElementById('profileForm'));
    
    const profileData = {
        firstName: formData.get('firstName'),
        lastName: formData.get('lastName'),
        phone: formData.get('phone'),
        dueDate: formData.get('dueDate'),
        emailNotifications: formData.get('emailNotifications') === 'on',
        smsNotifications: formData.get('smsNotifications') === 'on',
        newsletter: formData.get('newsletter') === 'on'
    };
    
    try {
        const response = await fetch(`${PROFILE_API_BASE}/auth.php?action=profile`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(profileData)
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            // Reload user data to reflect changes
            await loadUserData();
            showNotification('Profile updated successfully!', 'success');
        } else {
            showNotification(data.error || 'Failed to update profile', 'error');
        }
    } catch (error) {
        console.error('Profile update failed:', error);
        showNotification('Failed to update profile', 'error');
    }
}

// Reset form
function resetForm() {
    loadUserData();
    showNotification('Form reset to saved values', 'info');
}

// Logout function
async function logout() {
    if (confirm('Are you sure you want to logout?')) {
        try {
            await fetch(`${PROFILE_API_BASE}/auth.php?action=logout`, {
                credentials: 'include'
            });
        } catch (error) {
            console.error('Logout error:', error);
        }
        // Redirect to home page
        window.location.href = 'index.html';
    }
}

// Order functions
function viewOrderDetails(orderId) {
    showNotification(`Viewing details for order ${orderId}`, 'info');
}

function reorder(orderId) {
    showNotification(`Items from order ${orderId} added to cart`, 'success');
}

function trackOrder(trackingNumber) {
    showNotification(`Tracking package ${trackingNumber}`, 'info');
}

// Wishlist functions
function removeFromWishlist(itemId) {
    if (confirm('Remove this item from your wishlist?')) {
        showNotification('Item removed from wishlist', 'success');
        loadWishlist();
    }
}

function addToCart(itemId) {
    showNotification('Item added to cart', 'success');
}

function viewProduct(itemId) {
    window.location.href = `product-details.html?id=${itemId}`;
}

// Address functions
function addNewAddress() {
    showNotification('Add new address functionality would open here', 'info');
}

function editAddress(addressId) {
    showNotification(`Edit address ${addressId} functionality would open here`, 'info');
}

function setDefaultAddress(addressId) {
    showNotification('Default address updated', 'success');
    loadAddresses();
}

function deleteAddress(addressId) {
    if (confirm('Are you sure you want to delete this address?')) {
        showNotification('Address deleted', 'success');
        loadAddresses();
    }
}

// Settings functions
function changePassword() {
    showNotification('Change password functionality would open here', 'info');
}

function deleteAccount() {
    if (confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
        showNotification('Account deletion process would start here', 'warning');
    }
}

// Notification system
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <span>${message}</span>
            <button onclick="this.parentElement.parentElement.remove()">
                <i data-feather="x"></i>
            </button>
        </div>
    `;
    
    document.body.appendChild(notification);
    feather.replace();
    
    // Auto-remove after 3 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 3000);
}

// Make functions globally accessible
window.showSection = showSection;
window.filterOrders = filterOrders;
window.logout = logout;
window.viewOrderDetails = viewOrderDetails;
window.reorder = reorder;
window.trackOrder = trackOrder;
window.removeFromWishlist = removeFromWishlist;
window.addToCart = addToCart;
window.viewProduct = viewProduct;
window.addNewAddress = addNewAddress;
window.editAddress = editAddress;
window.setDefaultAddress = setDefaultAddress;
window.deleteAddress = deleteAddress;
window.saveProfileChanges = saveProfileChanges;
window.resetForm = resetForm;
window.changePassword = changePassword;
window.deleteAccount = deleteAccount;
