// Product Detail JavaScript Functionality

// Shopping Cart Management
class ShoppingCart {
    constructor() {
        this.items = JSON.parse(localStorage.getItem('cart')) || [];
        this.updateCartDisplay();
    }

    addItem(product) {
        const existingItem = this.items.find(item => item.id === product.id);
        
        if (existingItem) {
            existingItem.quantity += product.quantity;
        } else {
            this.items.push(product);
        }
        
        this.saveCart();
        this.updateCartDisplay();
        this.showCartSidebar();
        this.showNotification(`${product.name} added to cart!`);
    }

    removeItem(productId) {
        this.items = this.items.filter(item => item.id !== productId);
        this.saveCart();
        this.updateCartDisplay();
    }

    updateQuantity(productId, newQuantity) {
        const item = this.items.find(item => item.id === productId);
        if (item) {
            if (newQuantity <= 0) {
                this.removeItem(productId);
            } else {
                item.quantity = newQuantity;
                this.saveCart();
                this.updateCartDisplay();
            }
        }
    }

    getTotal() {
        return this.items.reduce((total, item) => total + (item.price * item.quantity), 0);
    }

    getTotalItems() {
        return this.items.reduce((total, item) => total + item.quantity, 0);
    }

    saveCart() {
        localStorage.setItem('cart', JSON.stringify(this.items));
    }

    updateCartDisplay() {
        // Update cart count
        const cartCount = document.getElementById('cartCount');
        if (cartCount) {
            cartCount.textContent = this.getTotalItems();
        }

        // Update cart total
        const cartTotal = document.getElementById('cartTotal');
        if (cartTotal) {
            cartTotal.textContent = this.getTotal().toFixed(2);
        }

        // Update cart content
        this.renderCartItems();
    }

    renderCartItems() {
        const cartContent = document.getElementById('cartContent');
        if (!cartContent) return;

        if (this.items.length === 0) {
            cartContent.innerHTML = '<p class="empty-cart">Your cart is empty</p>';
            return;
        }

        cartContent.innerHTML = this.items.map(item => `
            <div class="cart-item">
                <div class="cart-item-image">
                    <i data-feather="${item.icon || 'gift'}"></i>
                </div>
                <div class="cart-item-details">
                    <div class="cart-item-title">${item.name}</div>
                    <div class="cart-item-price">£${item.price.toFixed(2)}</div>
                    <div class="cart-item-quantity">
                        <button class="cart-qty-btn" onclick="cart.updateQuantity('${item.id}', ${item.quantity - 1})">-</button>
                        <span class="cart-item-qty">${item.quantity}</span>
                        <button class="cart-qty-btn" onclick="cart.updateQuantity('${item.id}', ${item.quantity + 1})">+</button>
                        <button class="remove-item" onclick="cart.removeItem('${item.id}')">
                            <i data-feather="trash-2"></i>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        // Re-initialize feather icons
        feather.replace();
    }

    showCartSidebar() {
        const sidebar = document.getElementById('cartSidebar');
        const overlay = document.getElementById('cartOverlay');
        
        if (sidebar && overlay) {
            sidebar.classList.add('open');
            overlay.classList.add('open');
            document.body.style.overflow = 'hidden';
        }
    }

    hideCartSidebar() {
        const sidebar = document.getElementById('cartSidebar');
        const overlay = document.getElementById('cartOverlay');
        
        if (sidebar && overlay) {
            sidebar.classList.remove('open');
            overlay.classList.remove('open');
            document.body.style.overflow = '';
        }
    }

    showNotification(message) {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background-color: var(--brand-primary);
            color: var(--brand-dark);
            padding: 1rem 1.5rem;
            border-radius: var(--radius-button);
            box-shadow: var(--shadow-medium);
            z-index: 10000;
            font-weight: var(--font-weight-medium);
            animation: slideIn 0.3s ease-out;
        `;

        document.body.appendChild(notification);

        // Remove notification after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease-in';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }
}

// Initialize cart
const cart = new ShoppingCart();

// Product Detail Functions
function increaseQuantity() {
    const quantityInput = document.getElementById('quantity');
    const currentValue = parseInt(quantityInput.value);
    const maxValue = parseInt(quantityInput.max) || 10;
    
    if (currentValue < maxValue) {
        quantityInput.value = currentValue + 1;
    }
}

function decreaseQuantity() {
    const quantityInput = document.getElementById('quantity');
    const currentValue = parseInt(quantityInput.value);
    const minValue = parseInt(quantityInput.min) || 1;
    
    if (currentValue > minValue) {
        quantityInput.value = currentValue - 1;
    }
}

function addToCart() {
    const quantity = parseInt(document.getElementById('quantity').value);
    
    const product = {
        id: 'new-mom-care-kit',
        name: 'New Mom Care Kit',
        price: 89.99,
        quantity: quantity,
        icon: 'gift'
    };
    
    cart.addItem(product);
}

function buyNow() {
    addToCart();
    // Redirect to checkout
    setTimeout(() => {
        window.location.href = 'checkout.html';
    }, 500);
}

function toggleWishlist() {
    const wishlistIcon = document.getElementById('wishlistIcon');
    const isWishlisted = wishlistIcon.getAttribute('data-wishlisted') === 'true';
    
    if (isWishlisted) {
        wishlistIcon.setAttribute('data-wishlisted', 'false');
        wishlistIcon.style.color = 'var(--brand-text)';
        cart.showNotification('Removed from wishlist');
    } else {
        wishlistIcon.setAttribute('data-wishlisted', 'true');
        wishlistIcon.style.color = '#dc3545';
        cart.showNotification('Added to wishlist');
    }
}

function toggleCart() {
    const sidebar = document.getElementById('cartSidebar');
    const isOpen = sidebar.classList.contains('open');
    
    if (isOpen) {
        cart.hideCartSidebar();
    } else {
        cart.showCartSidebar();
    }
}

function toggleAccount() {
    // For now, redirect to login page
    window.location.href = 'login.html';
}

function goToCheckout() {
    if (cart.items.length === 0) {
        cart.showNotification('Your cart is empty');
        return;
    }
    window.location.href = 'checkout.html';
}

// Tab Functionality
function showTab(tabName) {
    // Hide all tab contents
    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(content => {
        content.classList.remove('active');
    });
    
    // Remove active class from all tab buttons
    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab content
    const selectedTab = document.getElementById(tabName);
    if (selectedTab) {
        selectedTab.classList.add('active');
    }
    
    // Add active class to clicked button
    const clickedButton = event.target;
    clickedButton.classList.add('active');
}

// Thumbnail Image Functionality
function selectThumbnail(thumbnail) {
    // Remove active class from all thumbnails
    const thumbnails = document.querySelectorAll('.thumbnail');
    thumbnails.forEach(thumb => {
        thumb.classList.remove('active');
    });
    
    // Add active class to clicked thumbnail
    thumbnail.classList.add('active');
    
    // Update main image (in a real implementation, you'd change the src)
    const mainIcon = document.querySelector('.main-product-icon');
    const thumbIcon = thumbnail.querySelector('.thumb-icon');
    
    if (mainIcon && thumbIcon) {
        // Copy the icon from thumbnail to main image
        mainIcon.setAttribute('data-feather', thumbIcon.getAttribute('data-feather'));
        feather.replace();
    }
}

// Related Products
function addRelatedToCart(productName, price, icon = 'gift') {
    const product = {
        id: productName.toLowerCase().replace(/\s+/g, '-'),
        name: productName,
        price: price,
        quantity: 1,
        icon: icon
    };
    
    cart.addItem(product);
}

// Initialize page functionality
document.addEventListener('DOMContentLoaded', function() {
    // Add click handlers to thumbnails
    const thumbnails = document.querySelectorAll('.thumbnail');
    thumbnails.forEach(thumbnail => {
        thumbnail.addEventListener('click', () => selectThumbnail(thumbnail));
    });
    
    // Add click handlers to related product buttons
    const relatedButtons = document.querySelectorAll('.related-products .btn');
    relatedButtons.forEach((button, index) => {
        const productCard = button.closest('.product-card');
        const productTitle = productCard.querySelector('.product-title').textContent;
        const productPrice = parseFloat(productCard.querySelector('.product-price').textContent.replace('£', ''));
        
        button.addEventListener('click', (e) => {
            e.preventDefault();
            addRelatedToCart(productTitle, productPrice);
        });
    });
    
    // Close cart when clicking outside
    document.addEventListener('click', function(e) {
        const cartSidebar = document.getElementById('cartSidebar');
        const cartButton = document.querySelector('[onclick="toggleCart()"]');
        
        if (cartSidebar && cartSidebar.classList.contains('open')) {
            if (!cartSidebar.contains(e.target) && !cartButton.contains(e.target)) {
                cart.hideCartSidebar();
            }
        }
    });
    
    // Handle quantity input changes
    const quantityInput = document.getElementById('quantity');
    if (quantityInput) {
        quantityInput.addEventListener('change', function() {
            const value = parseInt(this.value);
            const min = parseInt(this.min) || 1;
            const max = parseInt(this.max) || 10;
            
            if (value < min) this.value = min;
            if (value > max) this.value = max;
        });
    }
    
    // Initialize cart display
    cart.updateCartDisplay();
});

// Add CSS for animations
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
    
    .notification {
        animation: slideIn 0.3s ease-out;
    }
`;
document.head.appendChild(style);
