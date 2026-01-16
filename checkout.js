// Checkout JavaScript Functionality

// API Base URL
const CHECKOUT_API_BASE = window.location.origin + (window.location.pathname.includes('/midwifeshop/') ? '/midwifeshop/api' : '/api');

// Initialize Stripe - will be set after fetching config
let stripe = null;
let elements = null;
let paymentIntentClientSecret = null;

// Fetch Stripe publishable key from server
async function initializeStripe() {
    try {
        const response = await fetch(`${CHECKOUT_API_BASE}/stripe.php?action=get-config`);
        const config = await response.json();
        
        if (config.publishableKey && config.publishableKey !== 'pk_test_YOUR_KEY_HERE') {
            stripe = Stripe(config.publishableKey);
            elements = stripe.elements();
            return true;
        } else {
            console.warn('Stripe publishable key not configured. Using demo mode.');
            return false;
        }
    } catch (error) {
        console.error('Failed to initialize Stripe:', error);
        return false;
    }
}

// Initialize Stripe on load
let stripeInitialized = false;
initializeStripe().then(result => {
    stripeInitialized = result;
});

// Checkout Manager Class
class CheckoutManager {
    constructor() {
        this.cart = JSON.parse(localStorage.getItem('cart')) || [];
        this.deliveryCost = 4.99;
        this.taxRate = 0.20; // 20% VAT
        this.currentPaymentMethod = 'card';
        
        this.initializeStripeElements();
        this.loadOrderSummary();
        this.setupEventListeners();
        this.populateUserData();
    }

    // Initialize Stripe Elements
    async initializeStripeElements() {
        // Wait for Stripe to be initialized
        let attempts = 0;
        while (!stripe && attempts < 10) {
            await new Promise(resolve => setTimeout(resolve, 200));
            attempts++;
        }
        
        if (!stripe || !elements) {
            console.warn('Stripe not available, card payments will use demo mode');
            this.showDemoCardForm();
            return;
        }
        
        const style = {
            base: {
                fontSize: '16px',
                color: '#3F3A36',
                fontFamily: 'Inter, sans-serif',
                '::placeholder': {
                    color: '#A1A1A1',
                },
            },
            invalid: {
                color: '#dc3545',
                iconColor: '#dc3545'
            }
        };

        this.cardNumber = elements.create('cardNumber', { style });
        this.cardExpiry = elements.create('cardExpiry', { style });
        this.cardCvc = elements.create('cardCvc', { style });

        this.cardNumber.mount('#card-number');
        this.cardExpiry.mount('#card-expiry');
        this.cardCvc.mount('#card-cvc');

        // Handle real-time validation errors
        this.cardNumber.on('change', this.handleCardChange.bind(this));
        this.cardExpiry.on('change', this.handleCardChange.bind(this));
        this.cardCvc.on('change', this.handleCardChange.bind(this));
        
        this.stripeReady = true;
    }
    
    // Show demo card form when Stripe is not configured
    showDemoCardForm() {
        const cardPayment = document.getElementById('cardPayment');
        if (cardPayment) {
            cardPayment.innerHTML = `
                <div class="demo-notice" style="background: #fff3cd; padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
                    <p style="margin: 0; color: #856404;"><strong>Demo Mode:</strong> Stripe API keys not configured. Payments will be simulated.</p>
                </div>
                <div class="form-group">
                    <label for="cardNumber" class="form-label">Card Number *</label>
                    <input type="text" id="demoCardNumber" class="form-input" placeholder="4242 4242 4242 4242" value="4242 4242 4242 4242">
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label for="cardExpiry" class="form-label">Expiry Date *</label>
                        <input type="text" id="demoCardExpiry" class="form-input" placeholder="12/25" value="12/25">
                    </div>
                    <div class="form-group">
                        <label for="cardCvc" class="form-label">CVC *</label>
                        <input type="text" id="demoCardCvc" class="form-input" placeholder="123" value="123">
                    </div>
                </div>
                <div class="form-group">
                    <label for="cardName" class="form-label">Cardholder Name *</label>
                    <input type="text" id="cardName" name="cardName" class="form-input" required>
                </div>
            `;
        }
        this.stripeReady = false;
    }

    // Handle Stripe element changes
    handleCardChange(event) {
        const displayError = document.getElementById('card-errors');
        if (event.error) {
            if (displayError) {
                displayError.textContent = event.error.message;
            }
        } else {
            if (displayError) {
                displayError.textContent = '';
            }
        }
    }

    // Load order summary
    loadOrderSummary() {
        const summaryItems = document.getElementById('summaryItems');
        const subtotalEl = document.getElementById('subtotal');
        const shippingEl = document.getElementById('shippingCost');
        const taxEl = document.getElementById('tax');
        const totalEl = document.getElementById('total');

        if (this.cart.length === 0) {
            summaryItems.innerHTML = '<p class="empty-cart">Your cart is empty</p>';
            return;
        }

        // Render cart items
        summaryItems.innerHTML = this.cart.map(item => `
            <div class="summary-item">
                <div class="item-image">
                    <i data-feather="${item.icon || 'gift'}"></i>
                </div>
                <div class="item-details">
                    <div class="item-name">${item.name}</div>
                    <div class="item-quantity">Qty: ${item.quantity}</div>
                </div>
                <div class="item-price">£${(item.price * item.quantity).toFixed(2)}</div>
            </div>
        `).join('');

        // Calculate totals
        const subtotal = this.cart.reduce((total, item) => total + (item.price * item.quantity), 0);
        const tax = subtotal * this.taxRate;
        const total = subtotal + this.deliveryCost + tax;

        // Update display
        subtotalEl.textContent = `£${subtotal.toFixed(2)}`;
        shippingEl.textContent = `£${this.deliveryCost.toFixed(2)}`;
        taxEl.textContent = `£${tax.toFixed(2)}`;
        totalEl.textContent = `£${total.toFixed(2)}`;

        // Re-initialize feather icons
        feather.replace();
    }

    // Setup event listeners
    setupEventListeners() {
        // Payment method selection
        const paymentMethods = document.querySelectorAll('input[name="paymentMethod"]');
        paymentMethods.forEach(method => {
            method.addEventListener('change', this.handlePaymentMethodChange.bind(this));
        });

        // Delivery option selection
        const deliveryOptions = document.querySelectorAll('input[name="delivery"]');
        deliveryOptions.forEach(option => {
            option.addEventListener('change', this.handleDeliveryChange.bind(this));
        });

        // Form submission
        const checkoutForm = document.getElementById('checkoutForm');
        checkoutForm.addEventListener('submit', this.handleFormSubmit.bind(this));

        // Country selection for tax calculation
        const countrySelect = document.getElementById('country');
        countrySelect.addEventListener('change', this.handleCountryChange.bind(this));
    }

    // Handle payment method change
    handlePaymentMethodChange(event) {
        this.currentPaymentMethod = event.target.value;
        
        // Hide all payment forms
        document.getElementById('cardPayment').style.display = 'none';
        document.getElementById('paypalPayment').style.display = 'none';
        document.getElementById('applePayPayment').style.display = 'none';

        // Show selected payment form
        switch (this.currentPaymentMethod) {
            case 'card':
                document.getElementById('cardPayment').style.display = 'block';
                break;
            case 'paypal':
                document.getElementById('paypalPayment').style.display = 'block';
                this.initializePayPal();
                break;
            case 'apple-pay':
                document.getElementById('applePayPayment').style.display = 'block';
                this.initializeApplePay();
                break;
        }
    }

    // Handle delivery option change
    handleDeliveryChange(event) {
        const deliveryType = event.target.value;
        let cost = 4.99;

        switch (deliveryType) {
            case 'standard':
                cost = 4.99;
                break;
            case 'express':
                cost = 9.99;
                break;
            case 'next-day':
                cost = 14.99;
                break;
        }

        this.deliveryCost = cost;
        this.loadOrderSummary();
    }

    // Handle country change for tax calculation
    handleCountryChange(event) {
        const country = event.target.value;
        
        // Adjust tax rate based on country
        switch (country) {
            case 'GB':
                this.taxRate = 0.20; // UK VAT
                break;
            case 'IE':
                this.taxRate = 0.23; // Ireland VAT
                break;
            case 'US':
                this.taxRate = 0.08; // Average US sales tax
                break;
            case 'CA':
                this.taxRate = 0.13; // Average Canadian tax
                break;
            case 'AU':
                this.taxRate = 0.10; // Australia GST
                break;
            default:
                this.taxRate = 0.20;
        }

        this.loadOrderSummary();
    }

    // Populate user data if logged in
    async populateUserData() {
        try {
            const response = await fetch(`${CHECKOUT_API_BASE}/auth.php?action=check`, {
                credentials: 'include'
            });
            const data = await response.json();
            
            if (data.authenticated && data.user) {
                document.getElementById('firstName').value = data.user.firstName || '';
                document.getElementById('lastName').value = data.user.lastName || '';
                document.getElementById('email').value = data.user.email || '';
                document.getElementById('phone').value = data.user.phone || '';
            }
        } catch (error) {
            console.error('Failed to load user data:', error);
        }
    }

    // Initialize PayPal
    initializePayPal() {
        // This would integrate with PayPal SDK
        const paypalContainer = document.getElementById('paypal-button-container');
        if (paypalContainer && !paypalContainer.hasChildNodes()) {
            paypalContainer.innerHTML = `
                <div class="paypal-placeholder">
                    <p>PayPal integration would be implemented here with the PayPal SDK</p>
                    <button class="btn btn-primary" onclick="checkout.simulatePayPalPayment()">
                        Simulate PayPal Payment
                    </button>
                </div>
            `;
        }
    }

    // Initialize Apple Pay
    initializeApplePay() {
        const applePayButton = document.getElementById('apple-pay-button');
        if (applePayButton) {
            applePayButton.addEventListener('click', this.simulateApplePayPayment.bind(this));
        }
    }

    // Simulate PayPal payment
    simulatePayPalPayment() {
        this.showNotification('PayPal payment simulation - Order would be processed', 'success');
        setTimeout(() => {
            this.completeOrder({ paymentMethod: 'paypal', transactionId: 'PP_' + Date.now() });
        }, 2000);
    }

    // Simulate Apple Pay payment
    simulateApplePayPayment() {
        this.showNotification('Apple Pay simulation - Order would be processed', 'success');
        setTimeout(() => {
            this.completeOrder({ paymentMethod: 'apple-pay', transactionId: 'AP_' + Date.now() });
        }, 2000);
    }

    // Handle form submission
    async handleFormSubmit(event) {
        event.preventDefault();

        if (this.cart.length === 0) {
            this.showNotification('Your cart is empty', 'error');
            return;
        }

        const formData = new FormData(event.target);
        const orderData = this.collectOrderData(formData);

        // Validate form
        const validation = this.validateForm(orderData);
        if (!validation.isValid) {
            this.displayErrors(validation.errors);
            return;
        }

        // Show loading state
        const submitBtn = document.getElementById('submitOrder');
        const originalText = submitBtn.innerHTML;
        submitBtn.classList.add('loading');
        submitBtn.disabled = true;

        try {
            if (this.currentPaymentMethod === 'card') {
                await this.processCardPayment(orderData);
            } else if (this.currentPaymentMethod === 'paypal') {
                this.simulatePayPalPayment();
            } else if (this.currentPaymentMethod === 'apple-pay') {
                this.simulateApplePayPayment();
            }
        } catch (error) {
            this.showNotification(error.message, 'error');
            submitBtn.classList.remove('loading');
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;
        }
    }

    // Collect order data from form
    collectOrderData(formData) {
        return {
            shipping: {
                firstName: formData.get('firstName'),
                lastName: formData.get('lastName'),
                email: formData.get('email'),
                phone: formData.get('phone'),
                address: formData.get('address'),
                city: formData.get('city'),
                postcode: formData.get('postcode'),
                country: formData.get('country')
            },
            delivery: formData.get('delivery'),
            paymentMethod: this.currentPaymentMethod,
            cardName: formData.get('cardName'),
            orderNotes: formData.get('orderNotes'),
            saveAddress: formData.get('saveAddress') === 'on'
        };
    }

    // Validate form data
    validateForm(orderData) {
        const errors = {};
        const shipping = orderData.shipping;

        // Required field validation
        if (!shipping.firstName) errors.firstName = 'First name is required';
        if (!shipping.lastName) errors.lastName = 'Last name is required';
        if (!shipping.email) errors.email = 'Email is required';
        if (!shipping.phone) errors.phone = 'Phone number is required';
        if (!shipping.address) errors.address = 'Address is required';
        if (!shipping.city) errors.city = 'City is required';
        if (!shipping.postcode) errors.postcode = 'Postcode is required';
        if (!shipping.country) errors.country = 'Country is required';

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (shipping.email && !emailRegex.test(shipping.email)) {
            errors.email = 'Please enter a valid email address';
        }

        // Card name validation for card payments
        if (orderData.paymentMethod === 'card' && !orderData.cardName) {
            errors.cardName = 'Cardholder name is required';
        }

        return {
            isValid: Object.keys(errors).length === 0,
            errors
        };
    }

    // Display form errors
    displayErrors(errors) {
        // Clear previous errors
        document.querySelectorAll('.error-message').forEach(el => el.remove());
        document.querySelectorAll('.form-input, .form-select').forEach(el => {
            el.classList.remove('error');
        });

        // Display new errors
        Object.keys(errors).forEach(field => {
            const input = document.getElementById(field);
            if (input) {
                input.classList.add('error');
                
                const errorDiv = document.createElement('div');
                errorDiv.className = 'error-message';
                errorDiv.textContent = errors[field];
                
                const formGroup = input.closest('.form-group');
                if (formGroup) {
                    formGroup.appendChild(errorDiv);
                }
            }
        });

        // Scroll to first error
        const firstError = document.querySelector('.error-message');
        if (firstError) {
            firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    // Process card payment with Stripe Payment Intents
    async processCardPayment(orderData) {
        // If Stripe is not ready, use demo mode
        if (!this.stripeReady || !stripe) {
            this.showNotification('Processing demo payment...', 'success');
            setTimeout(() => {
                this.completeOrder({
                    paymentMethod: 'card',
                    transactionId: 'DEMO_' + Date.now(),
                    demo: true
                });
            }, 2000);
            return;
        }
        
        try {
            // Step 1: Create Payment Intent on server
            const total = this.calculateTotal();
            const response = await fetch(`${CHECKOUT_API_BASE}/stripe.php?action=create-payment-intent`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    amount: total,
                    currency: 'gbp',
                    email: orderData.shipping.email,
                    metadata: {
                        customer_name: `${orderData.shipping.firstName} ${orderData.shipping.lastName}`,
                        items_count: this.cart.length
                    }
                })
            });
            
            const intentData = await response.json();
            
            if (intentData.error) {
                throw new Error(intentData.error);
            }
            
            this.showNotification('Processing payment...', 'success');
            
            // Step 2: Confirm the payment with Stripe.js
            const { error, paymentIntent } = await stripe.confirmCardPayment(intentData.clientSecret, {
                payment_method: {
                    card: this.cardNumber,
                    billing_details: {
                        name: orderData.cardName,
                        email: orderData.shipping.email,
                        phone: orderData.shipping.phone,
                        address: {
                            line1: orderData.shipping.address,
                            city: orderData.shipping.city,
                            postal_code: orderData.shipping.postcode,
                            country: orderData.shipping.country
                        }
                    }
                }
            });
            
            if (error) {
                throw new Error(error.message);
            }
            
            if (paymentIntent.status === 'succeeded') {
                // Payment successful
                this.completeOrder({
                    paymentMethod: 'card',
                    transactionId: paymentIntent.id,
                    stripePaymentIntentId: paymentIntent.id
                });
            } else if (paymentIntent.status === 'requires_action') {
                // 3D Secure authentication required - Stripe.js handles this automatically
                this.showNotification('Additional authentication required...', 'info');
            } else {
                throw new Error('Payment failed. Please try again.');
            }
            
        } catch (error) {
            throw error;
        }
    }

    // Complete order
    async completeOrder(paymentData) {
        const formData = new FormData(document.getElementById('checkoutForm'));
        const shipping = this.collectOrderData(formData).shipping;
        
        const subtotal = this.cart.reduce((total, item) => total + (item.price * item.quantity), 0);
        const tax = subtotal * this.taxRate;
        const total = subtotal + this.deliveryCost + tax;
        
        const orderPayload = {
            items: this.cart.map(item => ({
                product_id: item.id || 1,
                product_name: item.name,
                quantity: item.quantity,
                unit_price: item.price,
                total_price: item.price * item.quantity
            })),
            subtotal: subtotal,
            tax_amount: tax,
            shipping_amount: this.deliveryCost,
            total_amount: total,
            payment_method: paymentData.paymentMethod,
            payment_reference: paymentData.transactionId || paymentData.token,
            shipping_first_name: shipping.firstName,
            shipping_last_name: shipping.lastName,
            shipping_address_line_1: shipping.address,
            shipping_city: shipping.city,
            shipping_postcode: shipping.postcode,
            shipping_country: shipping.country,
            shipping_phone: shipping.phone,
            billing_first_name: shipping.firstName,
            billing_last_name: shipping.lastName,
            billing_address_line_1: shipping.address,
            billing_city: shipping.city,
            billing_postcode: shipping.postcode,
            billing_country: shipping.country,
            billing_phone: shipping.phone
        };

        try {
            const response = await fetch(`${CHECKOUT_API_BASE}/orders.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify(orderPayload)
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Failed to create order');
            }
            
            // Clear cart
            localStorage.removeItem('cart');

            // Show success message
            this.showNotification('Order placed successfully!', 'success');

            // Redirect to confirmation page
            setTimeout(() => {
                window.location.href = `order-confirmation.html?order=${data.order.order_number}`;
            }, 2000);
            
        } catch (error) {
            console.error('Order creation failed:', error);
            // Fallback to localStorage if API fails
            const orderData = {
                id: 'ORDER_' + Date.now(),
                items: this.cart,
                total: total,
                payment: paymentData,
                status: 'confirmed',
                createdAt: new Date().toISOString()
            };
            
            const orders = JSON.parse(localStorage.getItem('orders')) || [];
            orders.push(orderData);
            localStorage.setItem('orders', JSON.stringify(orders));
            
            localStorage.removeItem('cart');
            this.showNotification('Order placed successfully!', 'success');
            
            setTimeout(() => {
                window.location.href = `order-confirmation.html?order=${orderData.id}`;
            }, 2000);
        }
    }

    // Calculate total
    calculateTotal() {
        const subtotal = this.cart.reduce((total, item) => total + (item.price * item.quantity), 0);
        const tax = subtotal * this.taxRate;
        return subtotal + this.deliveryCost + tax;
    }

    // Show notification
    showNotification(message, type = 'success') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease-in';
            setTimeout(() => {
                if (document.body.contains(notification)) {
                    document.body.removeChild(notification);
                }
            }, 300);
        }, 4000);
    }
}

// Initialize checkout when DOM is loaded
let checkout;

document.addEventListener('DOMContentLoaded', function() {
    // Check if cart has items
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    if (cart.length === 0) {
        // Redirect to cart page or show empty state
        document.querySelector('.checkout-section').innerHTML = `
            <div class="container">
                <div class="empty-checkout">
                    <div class="empty-state">
                        <i data-feather="shopping-cart" class="empty-icon" style="width: 64px; height: 64px; color: var(--gray-400);"></i>
                        <h2>Your cart is empty</h2>
                        <p>Add some products to your cart before proceeding to checkout.</p>
                        <a href="index.html" class="btn btn-primary">Continue Shopping</a>
                    </div>
                </div>
            </div>
        `;
        feather.replace();
        return;
    }

    // Initialize checkout
    checkout = new CheckoutManager();

    // Auto-fill form for demo purposes
    const demoBtn = document.createElement('button');
    demoBtn.textContent = 'Fill Demo Data';
    demoBtn.className = 'btn btn-outline';
    demoBtn.style.position = 'fixed';
    demoBtn.style.bottom = '20px';
    demoBtn.style.left = '20px';
    demoBtn.style.zIndex = '1000';
    demoBtn.onclick = fillDemoData;
    document.body.appendChild(demoBtn);
});

// Fill demo data for testing
function fillDemoData() {
    document.getElementById('firstName').value = 'Sarah';
    document.getElementById('lastName').value = 'Johnson';
    document.getElementById('email').value = 'sarah.johnson@example.com';
    document.getElementById('phone').value = '+44 7700 900123';
    document.getElementById('address').value = '123 Oak Street';
    document.getElementById('city').value = 'London';
    document.getElementById('postcode').value = 'SW1A 1AA';
    document.getElementById('country').value = 'GB';
    document.getElementById('cardName').value = 'Sarah Johnson';
    
    checkout.showNotification('Demo data filled', 'success');
}

// Export for global access
window.checkout = checkout;
