// Authentication JavaScript Functionality

// API Base URL
const API_BASE = window.location.origin + (window.location.pathname.includes('/midwifeshop/') ? '/midwifeshop/api' : '/api');

// User Management Class - Now uses PHP backend API
class UserManager {
    constructor() {
        this.currentUser = null;
        this.initialized = false;
        this.initPromise = this.checkAuthStatus();
    }

    // Check authentication status with server
    async checkAuthStatus() {
        try {
            const response = await fetch(`${API_BASE}/auth.php?action=check`, {
                credentials: 'include'
            });
            const data = await response.json();
            
            if (data.authenticated && data.user) {
                this.currentUser = data.user;
            }
            this.initialized = true;
            return this.currentUser;
        } catch (error) {
            console.error('Auth check failed:', error);
            this.initialized = true;
            return null;
        }
    }

    // Register new user via API
    async register(userData) {
        const response = await fetch(`${API_BASE}/auth.php?action=register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(userData)
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Registration failed');
        }
        
        this.currentUser = data.user;
        return data.user;
    }

    // Login user via API
    async login(email, password) {
        const response = await fetch(`${API_BASE}/auth.php?action=login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Login failed');
        }
        
        this.currentUser = data.user;
        return data.user;
    }

    // Logout user via API
    async logout() {
        try {
            await fetch(`${API_BASE}/auth.php?action=logout`, {
                credentials: 'include'
            });
        } catch (error) {
            console.error('Logout error:', error);
        }
        this.currentUser = null;
    }

    // Check if user is logged in
    isLoggedIn() {
        return this.currentUser !== null;
    }

    // Get current user
    getCurrentUser() {
        return this.currentUser;
    }

    // Update user profile via API
    async updateProfile(profileData) {
        const response = await fetch(`${API_BASE}/auth.php?action=profile`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(profileData)
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Profile update failed');
        }
        
        this.currentUser = data.user;
        return data.user;
    }

    // Get full profile with addresses and order count
    async getProfile() {
        const response = await fetch(`${API_BASE}/auth.php?action=profile`, {
            credentials: 'include'
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Failed to get profile');
        }
        
        return data;
    }
}

// Initialize user manager
const userManager = new UserManager();

// Password strength checker
function checkPasswordStrength(password) {
    let strength = 0;
    let feedback = [];

    if (password.length >= 8) strength += 1;
    else feedback.push('At least 8 characters');

    if (/[a-z]/.test(password)) strength += 1;
    else feedback.push('Lowercase letter');

    if (/[A-Z]/.test(password)) strength += 1;
    else feedback.push('Uppercase letter');

    if (/[0-9]/.test(password)) strength += 1;
    else feedback.push('Number');

    if (/[^A-Za-z0-9]/.test(password)) strength += 1;
    else feedback.push('Special character');

    const levels = ['weak', 'weak', 'fair', 'good', 'strong'];
    const messages = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'];

    return {
        strength: levels[strength],
        message: messages[strength],
        feedback: feedback
    };
}

// Update password strength indicator
function updatePasswordStrength(password) {
    const strengthFill = document.getElementById('strengthFill');
    const strengthText = document.getElementById('strengthText');
    
    if (!strengthFill || !strengthText) return;

    const result = checkPasswordStrength(password);
    
    strengthFill.className = `strength-fill ${result.strength}`;
    strengthText.textContent = result.message;
    
    if (result.feedback.length > 0 && password.length > 0) {
        strengthText.textContent += ` (Need: ${result.feedback.join(', ')})`;
    }
}

// Toggle password visibility
function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    const toggle = document.getElementById(inputId + 'Toggle');
    
    if (input.type === 'password') {
        input.type = 'text';
        toggle.setAttribute('data-feather', 'eye-off');
    } else {
        input.type = 'password';
        toggle.setAttribute('data-feather', 'eye');
    }
    
    feather.replace();
}

// Form validation
function validateForm(formData, isLogin = false) {
    const errors = {};

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
        errors.email = 'Please enter a valid email address';
    }

    // Password validation
    if (formData.password.length < 6) {
        errors.password = 'Password must be at least 6 characters long';
    }

    if (!isLogin) {
        // Registration-specific validations
        if (!formData.firstName || formData.firstName.trim().length < 2) {
            errors.firstName = 'First name must be at least 2 characters';
        }

        if (!formData.lastName || formData.lastName.trim().length < 2) {
            errors.lastName = 'Last name must be at least 2 characters';
        }

        if (formData.password !== formData.confirmPassword) {
            errors.confirmPassword = 'Passwords do not match';
        }

        if (!formData.terms) {
            errors.terms = 'You must agree to the terms and conditions';
        }

        // Phone validation (if provided)
        if (formData.phone && formData.phone.length > 0) {
            const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
            if (!phoneRegex.test(formData.phone.replace(/\s/g, ''))) {
                errors.phone = 'Please enter a valid phone number';
            }
        }
    }

    return errors;
}

// Display form errors
function displayErrors(errors) {
    // Clear previous errors
    document.querySelectorAll('.error-message').forEach(el => el.remove());
    document.querySelectorAll('.form-input').forEach(el => {
        el.classList.remove('error', 'success');
    });

    // Display new errors
    Object.keys(errors).forEach(field => {
        const input = document.getElementById(field) || document.querySelector(`[name="${field}"]`);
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
}

// Show notification
function showNotification(message, type = 'success') {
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
        max-width: 300px;
    `;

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

// Handle login form submission
async function handleLogin(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const loginData = {
        email: formData.get('email'),
        password: formData.get('password'),
        remember: formData.get('remember') === 'on'
    };

    const errors = validateForm(loginData, true);
    
    if (Object.keys(errors).length > 0) {
        displayErrors(errors);
        return;
    }

    // Show loading state
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.classList.add('loading');
    submitBtn.disabled = true;

    try {
        const user = await userManager.login(loginData.email, loginData.password);
        showNotification(`Welcome back, ${user.firstName}!`);
        
        // Redirect after successful login
        setTimeout(() => {
            window.location.href = 'profile.html';
        }, 1500);
        
    } catch (error) {
        showNotification(error.message, 'error');
        submitBtn.classList.remove('loading');
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

// Handle registration form submission
async function handleRegister(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const registerData = {
        firstName: formData.get('firstName'),
        lastName: formData.get('lastName'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        password: formData.get('password'),
        confirmPassword: formData.get('confirmPassword'),
        dueDate: formData.get('dueDate'),
        terms: formData.get('terms') === 'on',
        newsletter: formData.get('newsletter') === 'on'
    };

    const errors = validateForm(registerData, false);
    
    if (Object.keys(errors).length > 0) {
        displayErrors(errors);
        return;
    }

    // Show loading state
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.classList.add('loading');
    submitBtn.disabled = true;

    try {
        // Remove confirmPassword before sending
        delete registerData.confirmPassword;
        
        const user = await userManager.register(registerData);
        showNotification('Account created successfully! Welcome to MidwifePlus.');
        
        // Redirect after successful registration
        setTimeout(() => {
            window.location.href = 'profile.html';
        }, 1500);
        
    } catch (error) {
        showNotification(error.message, 'error');
        submitBtn.classList.remove('loading');
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

// Initialize page functionality
document.addEventListener('DOMContentLoaded', async function() {
    // Wait for auth status check to complete
    await userManager.initPromise;
    
    // Check if user is already logged in
    if (userManager.isLoggedIn() && (window.location.pathname.includes('login.html') || window.location.pathname.includes('register.html'))) {
        window.location.href = 'profile.html';
        return;
    }

    // Login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // Register form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
        
        // Password strength checker
        const passwordInput = document.getElementById('password');
        if (passwordInput) {
            passwordInput.addEventListener('input', function() {
                updatePasswordStrength(this.value);
            });
        }

        // Real-time password confirmation
        const confirmPasswordInput = document.getElementById('confirmPassword');
        if (confirmPasswordInput && passwordInput) {
            confirmPasswordInput.addEventListener('input', function() {
                if (this.value && passwordInput.value) {
                    if (this.value === passwordInput.value) {
                        this.classList.remove('error');
                        this.classList.add('success');
                    } else {
                        this.classList.remove('success');
                        this.classList.add('error');
                    }
                }
            });
        }
    }

    // Social login buttons
    const googleBtn = document.querySelector('.btn-google');
    if (googleBtn) {
        googleBtn.addEventListener('click', function() {
            showNotification('Google login will be implemented with OAuth integration', 'error');
        });
    }

    // Real-time email validation
    const emailInputs = document.querySelectorAll('input[type="email"]');
    emailInputs.forEach(input => {
        input.addEventListener('blur', function() {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (this.value) {
                if (emailRegex.test(this.value)) {
                    this.classList.remove('error');
                    this.classList.add('success');
                } else {
                    this.classList.remove('success');
                    this.classList.add('error');
                }
            }
        });
    });

    // Initialize feather icons
    feather.replace();
});

// Export for use in other files
window.userManager = userManager;
