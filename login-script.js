// Login Script for UDAAN
// Handles user authentication with local users.json file

document.addEventListener('DOMContentLoaded', function() {
    // Listen for the login form submission
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleLogin();
        });
    }

    // Initialize social login buttons
    initializeSocialButtons();
    
    // Check for remembered user
    checkRememberedUser();
});

// Handle the login process
function handleLogin() {
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const rememberMe = document.getElementById('remember-me');

    if (!emailInput || !passwordInput) {
        showMessage('Form inputs not found', 'error');
        return;
    }

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const remember = rememberMe && rememberMe.checked;

    if (!email || !password) {
        showMessage('Please enter both email and password', 'error');
        return;
    }

    // Show loading message
    showMessage('Logging in...', 'info');

    // Fetch users from JSON file and check credentials
    fetch('data/users.json')
        .then(response => {
            if (!response.ok) {
                throw new Error('Could not fetch user data');
            }
            return response.json();
        })
        .then(users => {
            const user = users.find(u => u.email === email);
            
            if (!user) {
                showMessage('User not found', 'error');
                return;
            }
            
            // In a real app you would properly verify the hashed password
            if (user.password_hash === password) {
                // Login successful
                const userData = {
                    id: user.id,
                    name: user.full_name,
                    email: user.email,
                    lastLogin: new Date().toISOString()
                };
                
                // Set localStorage items for auth
                localStorage.setItem('auth_token', 'token_' + Math.random().toString(36).substring(2));
                localStorage.setItem('user', JSON.stringify(userData));
                
                // If remember me is checked, store email
                if (remember) {
                    localStorage.setItem('remembered_email', email);
                } else {
                    localStorage.removeItem('remembered_email');
                }
                
                showMessage('Login successful! Redirecting...', 'success');
                
                // Redirect after a short delay
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 1000);
            } else {
                showMessage('Invalid password', 'error');
            }
        })
        .catch(error => {
            console.error('Login error:', error);
            showMessage('Login failed: ' + error.message, 'error');
        });
}

// Show status messages to the user
function showMessage(message, type = 'info') {
    const messageContainer = document.getElementById('message-container');
    if (!messageContainer) {
        alert(message);
        return;
    }
    
    messageContainer.innerHTML = '';
    const messageElement = document.createElement('div');
    messageElement.className = 'message ' + type;
    messageElement.textContent = message;
    messageContainer.appendChild(messageElement);
    
    // Clear success or info messages after a delay
    if (type === 'success' || type === 'info') {
        setTimeout(() => {
            if (messageContainer.contains(messageElement)) {
                messageContainer.removeChild(messageElement);
            }
        }, 5000);
    }
}

// Initialize Google authentication
function initializeGoogleAuth() {
    const googleBtn = document.querySelector('.google-btn');
    if (googleBtn) {
        googleBtn.addEventListener('click', function() {
            showMessage('Google login is not implemented in this version', 'info');
        });
    }
}

// Initialize all social login buttons
function initializeSocialButtons() {
    initializeGoogleAuth();
    
    const facebookBtn = document.querySelector('.facebook-btn');
    if (facebookBtn) {
        facebookBtn.addEventListener('click', function() {
            showMessage('Facebook login is not implemented in this version', 'info');
        });
    }
}

// Check if user has saved email
function checkRememberedUser() {
    const emailInput = document.getElementById('email');
    const rememberedEmail = localStorage.getItem('remembered_email');
    
    if (emailInput && rememberedEmail) {
        emailInput.value = rememberedEmail;
        
        // Also check the remember me checkbox
        const rememberMe = document.getElementById('remember-me');
        if (rememberMe) {
            rememberMe.checked = true;
        }
    }
}