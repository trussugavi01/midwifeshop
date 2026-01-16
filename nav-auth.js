// Navigation Authentication State Handler
// Professional header with fluid animations

(function() {
    const API_BASE = window.location.origin + (window.location.pathname.includes('/midwifeshop/') ? '/midwifeshop/api' : '/api');
    
    // Update navigation based on auth state
    async function updateNavAuth() {
        const userMenuBtn = document.getElementById('userMenuBtn');
        if (!userMenuBtn) return;
        
        // Add loading state
        userMenuBtn.classList.add('loading');
        
        try {
            const cacheBuster = new Date().getTime();
            const response = await fetch(`${API_BASE}/auth.php?action=check&_=${cacheBuster}`, {
                credentials: 'include',
                cache: 'no-store'
            });
            const data = await response.json();
            
            userMenuBtn.classList.remove('loading');
            
            if (data.authenticated && data.user) {
                // User is logged in - replace button with dropdown
                const userMenu = document.createElement('div');
                userMenu.className = 'nav-user-menu';
                
                // Build admin dashboard link if user is admin
                const adminDashboardLink = data.user.isAdmin ? `
                    <a href="admin.html" class="dropdown-item admin-link">
                        <i data-feather="shield"></i>
                        <span>Admin Dashboard</span>
                    </a>
                    <div class="dropdown-divider"></div>
                ` : '';
                
                userMenu.innerHTML = `
                    <button class="nav-icon-btn" id="authDropdownBtn" title="My Account" aria-label="Account menu">
                        <i data-feather="user"></i>
                    </button>
                    <div class="user-dropdown" id="userDropdown">
                        <div class="dropdown-header">
                            <div class="user-name">${data.user.firstName} ${data.user.lastName}</div>
                            <div class="user-email">${data.user.email}</div>
                        </div>
                        ${adminDashboardLink}
                        <a href="profile.html" class="dropdown-item">
                            <i data-feather="user"></i>
                            <span>My Profile</span>
                        </a>
                        <a href="profile.html#orders" class="dropdown-item">
                            <i data-feather="package"></i>
                            <span>My Orders</span>
                        </a>
                        <a href="profile.html#wishlist" class="dropdown-item">
                            <i data-feather="heart"></i>
                            <span>Wishlist</span>
                        </a>
                        <button class="dropdown-item logout" id="logoutBtn">
                            <i data-feather="log-out"></i>
                            <span>Sign Out</span>
                        </button>
                    </div>
                `;
                
                userMenuBtn.replaceWith(userMenu);
                
                // Set up dropdown toggle
                const authBtn = document.getElementById('authDropdownBtn');
                const dropdown = document.getElementById('userDropdown');
                
                authBtn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    dropdown.classList.toggle('show');
                    authBtn.setAttribute('aria-expanded', dropdown.classList.contains('show'));
                });
                
                // Set up logout
                document.getElementById('logoutBtn').addEventListener('click', logoutUser);
                
            } else {
                // User is not logged in - replace with auth buttons
                const authButtons = document.createElement('div');
                authButtons.className = 'nav-auth-buttons';
                authButtons.innerHTML = `
                    <a href="login.html" class="btn-login">
                        <i data-feather="log-in"></i>
                        <span>Login</span>
                    </a>
                    <a href="register.html" class="btn-register">
                        <span>Sign Up</span>
                    </a>
                `;
                
                userMenuBtn.replaceWith(authButtons);
            }
            
            // Refresh feather icons
            if (typeof feather !== 'undefined') {
                feather.replace();
            }
            
        } catch (error) {
            console.error('Auth check failed:', error);
            userMenuBtn.classList.remove('loading');
            // On error, make button go to login
            userMenuBtn.addEventListener('click', () => window.location.href = 'login.html');
        }
    }
    
    // Close dropdown when clicking outside
    document.addEventListener('click', function(event) {
        const dropdown = document.getElementById('userDropdown');
        const authBtn = document.getElementById('authDropdownBtn');
        if (dropdown && dropdown.classList.contains('show')) {
            if (!authBtn.contains(event.target) && !dropdown.contains(event.target)) {
                dropdown.classList.remove('show');
                authBtn.setAttribute('aria-expanded', 'false');
            }
        }
    });
    
    // Close dropdown on escape key
    document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape') {
            const dropdown = document.getElementById('userDropdown');
            if (dropdown && dropdown.classList.contains('show')) {
                dropdown.classList.remove('show');
                document.getElementById('authDropdownBtn').setAttribute('aria-expanded', 'false');
            }
        }
    });
    
    // Logout function with smooth transition
    async function logoutUser() {
        const dropdown = document.getElementById('userDropdown');
        if (dropdown) {
            dropdown.classList.remove('show');
        }
        
        try {
            const response = await fetch(`${API_BASE}/auth.php?action=logout`, {
                credentials: 'include',
                cache: 'no-store'
            });
            const result = await response.json();
            console.log('Logout result:', result);
        } catch (error) {
            console.error('Logout error:', error);
        }
        
        // Clear any cached auth state
        sessionStorage.clear();
        
        // Force reload to clear any cached state
        document.body.style.opacity = '0';
        document.body.style.transition = 'opacity 0.3s ease';
        setTimeout(() => {
            window.location.replace('index.html');
        }, 300);
    }
    
    // Navbar scroll effect
    function handleNavbarScroll() {
        const navbar = document.querySelector('.navbar');
        if (navbar) {
            if (window.scrollY > 20) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }
        }
    }
    
    // Initialize
    function init() {
        updateNavAuth();
        handleNavbarScroll();
        window.addEventListener('scroll', handleNavbarScroll, { passive: true });
        
        // Fade in body on page load
        document.body.style.opacity = '1';
    }
    
    // Run when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
