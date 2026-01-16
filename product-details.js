// Product Details JavaScript

// Product data
const products = {
    'new-mom-care': {
        id: 'new-mom-care',
        title: 'New Mom Care Kit',
        price: 89.99,
        originalPrice: 99.99,
        discount: 10,
        rating: 4.2,
        reviews: 127,
        description: 'A comprehensive care package designed specifically for new mothers. This thoughtfully curated kit includes everything you need for postpartum recovery and comfort, featuring premium organic products that are gentle on sensitive skin.',
        features: [
            'Organic postpartum recovery balm',
            'Soothing herbal tea blend',
            'Comfortable nursing pads',
            'Gentle cleansing wipes',
            'Recovery guide booklet'
        ],
        images: [
            'https://images.unsplash.com/photo-1584464491033-06628f3a6b7b?w=600&h=600&fit=crop',
            'https://images.unsplash.com/photo-1612198188060-c7c2a3b66eae?w=600&h=600&fit=crop',
            'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=600&h=600&fit=crop'
        ],
        category: 'Maternal Care',
        isNew: false,
        onSale: true
    },
    'baby-essentials': {
        id: 'baby-essentials',
        title: 'Baby Essentials Bundle',
        price: 65.99,
        originalPrice: null,
        discount: 0,
        rating: 4.5,
        reviews: 89,
        description: 'Everything you need for your little one\'s first months. This carefully selected bundle includes gentle, organic products that are perfect for sensitive baby skin.',
        features: [
            'Organic baby lotion',
            'Gentle baby shampoo',
            'Soft cotton washcloths',
            'Natural baby powder',
            'Baby care guide'
        ],
        images: [
            'https://images.unsplash.com/photo-1612198188060-c7c2a3b66eae?w=600&h=600&fit=crop',
            'https://images.unsplash.com/photo-1584464491033-06628f3a6b7b?w=600&h=600&fit=crop',
            'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=600&h=600&fit=crop'
        ],
        category: 'Baby Care',
        isNew: true,
        onSale: false
    },
    'comfort-wellness': {
        id: 'comfort-wellness',
        title: 'Comfort & Wellness Set',
        price: 45.99,
        originalPrice: null,
        discount: 0,
        rating: 4.0,
        reviews: 64,
        description: 'Promote relaxation and wellness during your special journey. This set focuses on comfort and self-care with natural, soothing products.',
        features: [
            'Aromatherapy essential oils',
            'Relaxing bath salts',
            'Comfort pillow',
            'Wellness journal',
            'Meditation guide'
        ],
        images: [
            'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=600&h=600&fit=crop',
            'https://images.unsplash.com/photo-1584464491033-06628f3a6b7b?w=600&h=600&fit=crop',
            'https://images.unsplash.com/photo-1612198188060-c7c2a3b66eae?w=600&h=600&fit=crop'
        ],
        category: 'Wellness',
        isNew: false,
        onSale: false
    },
    'nursing-support': {
        id: 'nursing-support',
        title: 'Nursing Support Kit',
        price: 39.99,
        originalPrice: 49.99,
        discount: 20,
        rating: 4.3,
        reviews: 156,
        description: 'Essential support for nursing mothers. This kit provides comfort and convenience during your breastfeeding journey.',
        features: [
            'Nursing pillow',
            'Breast pads',
            'Nipple cream',
            'Nursing cover',
            'Support guide'
        ],
        images: [
            'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&h=600&fit=crop',
            'https://images.unsplash.com/photo-1584464491033-06628f3a6b7b?w=600&h=600&fit=crop',
            'https://images.unsplash.com/photo-1612198188060-c7c2a3b66eae?w=600&h=600&fit=crop'
        ],
        category: 'Nursing',
        isNew: false,
        onSale: true
    }
};

// Current product and cart
let currentProduct = null;
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];

// Initialize product page
function initializeProductPage() {
    // Get product ID from URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id') || 'new-mom-care';
    
    loadProduct(productId);
    updateCartBadge();
    
    // Initialize cart from localStorage
    displayCart();
}

// Load product data
function loadProduct(productId) {
    const product = products[productId];
    if (!product) {
        console.error('Product not found:', productId);
        return;
    }
    
    currentProduct = product;
    
    // Update URL without page reload
    const newUrl = `${window.location.pathname}?id=${productId}`;
    window.history.pushState({}, '', newUrl);
    
    // Update page content
    updateProductDisplay(product);
    updateWishlistButton();
}

// Update product display
function updateProductDisplay(product) {
    // Update breadcrumb
    document.getElementById('productBreadcrumb').textContent = product.title;
    
    // Update title and meta
    document.title = `${product.title} - MidwifePlus`;
    
    // Update main image
    document.getElementById('mainProductImage').src = product.images[0];
    document.getElementById('mainProductImage').alt = product.title;
    
    // Update thumbnails
    const thumbnailContainer = document.querySelector('.thumbnail-images');
    thumbnailContainer.innerHTML = product.images.map((image, index) => 
        `<img class="thumbnail ${index === 0 ? 'active' : ''}" 
              src="${image.replace('600', '150')}" 
              alt="Thumbnail ${index + 1}" 
              onclick="changeMainImage('${image}')">`
    ).join('');
    
    // Update badges
    const newBadge = document.getElementById('newBadge');
    const saleBadge = document.getElementById('saleBadge');
    
    newBadge.style.display = product.isNew ? 'block' : 'none';
    saleBadge.style.display = product.onSale ? 'block' : 'none';
    
    // Update product info
    document.getElementById('productTitle').textContent = product.title;
    document.getElementById('currentPrice').textContent = `£${product.price.toFixed(2)}`;
    
    const originalPriceElement = document.getElementById('originalPrice');
    const discountBadgeElement = document.getElementById('discountBadge');
    
    if (product.originalPrice) {
        originalPriceElement.textContent = `£${product.originalPrice.toFixed(2)}`;
        originalPriceElement.style.display = 'inline';
        discountBadgeElement.textContent = `${product.discount}% OFF`;
        discountBadgeElement.style.display = 'inline';
    } else {
        originalPriceElement.style.display = 'none';
        discountBadgeElement.style.display = 'none';
    }
    
    // Update description
    document.getElementById('productDescription').textContent = product.description;
    
    // Update features
    const featuresContainer = document.getElementById('productFeatures');
    featuresContainer.innerHTML = product.features.map(feature => 
        `<li><i data-feather="check"></i> ${feature}</li>`
    ).join('');
    
    // Update rating
    updateRatingDisplay(product.rating, product.reviews);
    
    // Re-initialize feather icons
    feather.replace();
}

// Update rating display
function updateRatingDisplay(rating, reviewCount) {
    const stars = document.querySelectorAll('.product-rating .star');
    const fullStars = Math.floor(rating);
    
    stars.forEach((star, index) => {
        if (index < fullStars) {
            star.classList.add('filled');
        } else {
            star.classList.remove('filled');
        }
    });
    
    document.querySelector('.rating-text').textContent = `(${rating}) • ${reviewCount} reviews`;
}

// Change main image
function changeMainImage(imageSrc) {
    document.getElementById('mainProductImage').src = imageSrc;
    
    // Update active thumbnail
    document.querySelectorAll('.thumbnail').forEach(thumb => {
        thumb.classList.remove('active');
        if (thumb.src.replace('150', '600') === imageSrc) {
            thumb.classList.add('active');
        }
    });
}

// Quantity management
function changeQuantity(delta) {
    const quantityInput = document.getElementById('quantity');
    let currentQuantity = parseInt(quantityInput.value);
    let newQuantity = currentQuantity + delta;
    
    if (newQuantity < 1) newQuantity = 1;
    if (newQuantity > 10) newQuantity = 10;
    
    quantityInput.value = newQuantity;
}

// Tab management
function showTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.remove('active');
    });
    
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    document.getElementById(`${tabName}-tab`).classList.add('active');
    event.target.classList.add('active');
}

// Wishlist management
function toggleWishlist() {
    if (!currentProduct) return;
    
    const productId = currentProduct.id;
    const wishlistIndex = wishlist.findIndex(item => item.id === productId);
    
    if (wishlistIndex > -1) {
        // Remove from wishlist
        wishlist.splice(wishlistIndex, 1);
        showNotification('Removed from wishlist', 'info');
    } else {
        // Add to wishlist
        wishlist.push({
            id: productId,
            title: currentProduct.title,
            price: currentProduct.price,
            image: currentProduct.images[0]
        });
        showNotification('Added to wishlist', 'success');
    }
    
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
    updateWishlistButton();
}

// Update wishlist button
function updateWishlistButton() {
    if (!currentProduct) return;
    
    const wishlistBtn = document.querySelector('.btn-wishlist');
    const wishlistIcon = document.getElementById('wishlistIcon');
    const isInWishlist = wishlist.some(item => item.id === currentProduct.id);
    
    if (isInWishlist) {
        wishlistBtn.classList.add('active');
        wishlistIcon.setAttribute('data-feather', 'heart');
        wishlistIcon.style.fill = 'currentColor';
    } else {
        wishlistBtn.classList.remove('active');
        wishlistIcon.setAttribute('data-feather', 'heart');
        wishlistIcon.style.fill = 'none';
    }
    
    feather.replace();
}

// Cart management
function addToCart() {
    if (!currentProduct) return;
    
    const quantity = parseInt(document.getElementById('quantity').value);
    const existingItem = cart.find(item => item.id === currentProduct.id);
    
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.push({
            id: currentProduct.id,
            title: currentProduct.title,
            price: currentProduct.price,
            image: currentProduct.images[0],
            quantity: quantity
        });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartBadge();
    displayCart();
    showNotification(`Added ${quantity} item(s) to cart`, 'success');
    
    // Show cart sidebar briefly
    toggleCart();
    setTimeout(() => {
        if (document.getElementById('cartSidebar').classList.contains('active')) {
            // Auto-close after 3 seconds if user doesn't interact
            setTimeout(() => toggleCart(), 3000);
        }
    }, 100);
}

function buyNow() {
    addToCart();
    setTimeout(() => {
        window.location.href = 'checkout.html';
    }, 500);
}

// Cart UI functions
function toggleCart() {
    const cartSidebar = document.getElementById('cartSidebar');
    const cartOverlay = document.getElementById('cartOverlay');
    
    cartSidebar.classList.toggle('active');
    cartOverlay.classList.toggle('active');
    document.body.style.overflow = cartSidebar.classList.contains('active') ? 'hidden' : '';
}

function displayCart() {
    const cartContent = document.getElementById('cartContent');
    const cartFooter = document.getElementById('cartFooter');
    const cartTotal = document.getElementById('cartTotal');
    
    if (cart.length === 0) {
        cartContent.innerHTML = `
            <div class="empty-cart">
                <i data-feather="shopping-bag"></i>
                <p>Your cart is empty</p>
                <button class="btn btn-primary" onclick="window.location.href='index.html#products'; toggleCart();">Start Shopping</button>
            </div>
        `;
        cartFooter.style.display = 'none';
    } else {
        cartContent.innerHTML = cart.map(item => `
            <div class="cart-item">
                <img src="${item.image}" alt="${item.title}" class="cart-item-image">
                <div class="cart-item-info">
                    <h4>${item.title}</h4>
                    <p class="cart-item-price">£${item.price.toFixed(2)}</p>
                    <div class="cart-item-quantity">
                        <button onclick="updateCartQuantity('${item.id}', -1)">-</button>
                        <span>${item.quantity}</span>
                        <button onclick="updateCartQuantity('${item.id}', 1)">+</button>
                    </div>
                </div>
                <button class="cart-item-remove" onclick="removeFromCart('${item.id}')">
                    <i data-feather="x"></i>
                </button>
            </div>
        `).join('');
        
        const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        cartTotal.textContent = total.toFixed(2);
        cartFooter.style.display = 'block';
    }
    
    feather.replace();
}

function updateCartQuantity(productId, delta) {
    const item = cart.find(item => item.id === productId);
    if (item) {
        item.quantity += delta;
        if (item.quantity <= 0) {
            removeFromCart(productId);
        } else {
            localStorage.setItem('cart', JSON.stringify(cart));
            displayCart();
            updateCartBadge();
        }
    }
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    localStorage.setItem('cart', JSON.stringify(cart));
    displayCart();
    updateCartBadge();
    showNotification('Item removed from cart', 'info');
}

function updateCartBadge() {
    const cartBadge = document.getElementById('cartBadge');
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartBadge.textContent = totalItems;
    cartBadge.style.display = totalItems > 0 ? 'block' : 'none';
}

function goToCheckout() {
    if (cart.length > 0) {
        window.location.href = 'checkout.html';
    }
}

// User menu functions
function toggleUserMenu() {
    const userMenu = document.getElementById('userMenu');
    userMenu.classList.toggle('active');
    
    // Close menu when clicking outside
    document.addEventListener('click', function closeUserMenu(e) {
        if (!userMenu.contains(e.target) && !e.target.closest('.nav-icon-btn')) {
            userMenu.classList.remove('active');
            document.removeEventListener('click', closeUserMenu);
        }
    });
}

// Utility functions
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

// Scroll to products section
function scrollToProducts() {
    window.location.href = 'index.html#products';
}

// Close menus when clicking outside
document.addEventListener('click', function(e) {
    const userMenu = document.getElementById('userMenu');
    if (userMenu && !userMenu.contains(e.target) && !e.target.closest('[onclick="toggleUserMenu()"]')) {
        userMenu.classList.remove('active');
    }
});

// Handle browser back/forward
window.addEventListener('popstate', function(e) {
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id') || 'new-mom-care';
    loadProduct(productId);
});
