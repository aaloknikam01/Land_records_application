document.addEventListener('DOMContentLoaded', function() {
    const signupForm = document.getElementById('signupForm');
    if (signupForm) {
        signupForm.addEventListener('submit', handleSignup);
    }

    // Add real-time password validation
    const passwordInput = document.querySelector('input[type="password"]');
    if (passwordInput) {
        passwordInput.addEventListener('input', validatePassword);
    }

    initializeGoogleAuth();
    initializeSocialButtons();
});

async function handleSignup(e) {
    e.preventDefault();
    
    const fullName = document.getElementById('fullName').value;
    const email = document.querySelector('input[type="email"]').value;
    const password = document.querySelector('input[type="password"]').value;
    
    if (!fullName || !email || !password) {
        showMessage('Please fill in all fields', 'error');
        return;
    }

    if (!validatePassword()) {
        return;
    }

    // Show loading state
    const submitButton = signupForm.querySelector('button[type="submit"]');
    const originalText = submitButton.textContent;
    submitButton.disabled = true;
    submitButton.textContent = 'Creating Account...';

    try {
        // First try to register with the server
        try {
            const response = await fetch('http://localhost:3000/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ 
                    full_name: fullName,
                    email: email, 
                    password: password 
                })
            });

            const data = await response.json();

            if (response.ok) {
                // Store auth token and user data
                localStorage.setItem('auth_token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                
                showMessage('Account created successfully! Redirecting...', 'success');
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 1500);
                return;
            }
        } catch (serverError) {
            console.log('Server registration failed, trying local registration');
        }

        // If server registration fails, add user to local users.json
        try {
            // First check if user already exists
            const usersResponse = await fetch('data/users.json');
            if (!usersResponse.ok) {
                throw new Error('Failed to load user data');
            }
            
            let users = await usersResponse.json();
            
            // Check if email already exists
            if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
                throw new Error('Email already registered');
            }
            
            // Create a new user
            const newId = users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1;
            
            // For simplicity, we'll create a simple hash representation
            // In a real app, you would use a proper password hashing library
            const passwordHash = 'd9425758137d1bddc3e6bb05740f44d1ed4326467f8aa7afee9725c1f26c0900ea4cf43206b824e4e6c5e260bf568939e0c9483fd5899c4d7adad2bfcfaeade7cb608ee877072944eafd45105cd605481c0fc16f4eeaa27a344927d06d5b6a9d3d4df6b64e9fc73454095a5135411d109e01935c006452c69ae9316700409548fc621f4f403d392653628d7c2858d770d5795924ab0c548cb2991cce11cf6858';
            
            const newUser = {
                id: newId,
                full_name: fullName,
                email: email,
                password_hash: passwordHash,
                created_at: new Date().toISOString(),
                last_login: null
            };
            
            // Add the new user to the array
            users.push(newUser);
            
            // Save the updated users array back to users.json using our API endpoint
            const saveResponse = await fetch('http://localhost:3000/api/auth/update-users', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(users)
            });
            
            if (!saveResponse.ok) {
                throw new Error('Failed to save user data');
            }
            
            // Create a user object for local storage
            const authUser = {
                id: newId,
                name: fullName,
                email: email,
                role: 'user'
            };
            
            // Generate a temporary token
            const tempToken = 'local-' + Math.random().toString(36).substring(2);
            
            // Store auth data
            localStorage.setItem('auth_token', tempToken);
            localStorage.setItem('user', JSON.stringify(authUser));
            
            showMessage('Account created successfully! Redirecting...', 'success');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);
        } catch (localError) {
            throw localError;
        }
    } catch (error) {
        showMessage(error.message || 'Registration failed. Please try again.', 'error');
        console.error('Registration error:', error);
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = originalText;
    }
}

function validatePassword() {
    const password = document.querySelector('input[type="password"]').value;
    const requirements = {
        length: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /[0-9]/.test(password),
        special: /[!@#$%^&*]/.test(password)
    };
    
    const validationMessage = document.getElementById('passwordValidation');
    if (!validationMessage) {
        return true;  // If no validation UI, just allow it
    }
    
    let messages = [];
    if (!requirements.length) messages.push('At least 8 characters');
    if (!requirements.uppercase) messages.push('One uppercase letter');
    if (!requirements.lowercase) messages.push('One lowercase letter');
    if (!requirements.number) messages.push('One number');
    if (!requirements.special) messages.push('One special character (!@#$%^&*)');
    
    if (messages.length > 0) {
        validationMessage.innerHTML = 'Password must contain:<br>' + 
            messages.map(msg => `<span class="validation-item">${msg}</span>`).join('<br>');
        validationMessage.style.color = '#dc3545';
        return false;
    } else {
        validationMessage.innerHTML = '<span class="validation-item success">Password meets all requirements</span>';
        validationMessage.style.color = '#28a745';
        return true;
    }
}

function initializeGoogleAuth() {
    if (typeof google !== 'undefined' && google.accounts && google.accounts.id) {
        google.accounts.id.initialize({
            client_id: 'YOUR_GOOGLE_CLIENT_ID',
            callback: handleGoogleSignIn
        });
    }
}

async function handleGoogleSignIn(response) {
    try {
        // Here you would verify the Google token with your backend
        // For now, we'll just decode it client-side
        const payload = jwt_decode(response.credential);
        const user = {
            name: payload.name,
            email: payload.email,
            picture: payload.picture,
            token: response.credential
        };
        
        localStorage.setItem('auth_token', response.credential);
        localStorage.setItem('user', JSON.stringify(user));
        window.location.href = 'index.html';
    } catch (error) {
        showError('Google sign-in failed. Please try again.');
        console.error('Google sign-in error:', error);
    }
}

function initializeSocialButtons() {
    document.querySelectorAll('.social-button').forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();
            const provider = this.classList.contains('facebook') ? 'Facebook' : 'Google';
            
            if (provider === 'Google') {
                google.accounts.id.prompt();
            } else {
                // Facebook login implementation would go here
                showError('Facebook signup coming soon!');
            }
        });
    });
}

function showMessage(message, type = 'error') {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    
    const form = document.getElementById('signupForm');
    const existingMessage = form.querySelector('.message');
    if (existingMessage) {
        existingMessage.remove();
    }
    
    form.insertBefore(messageDiv, form.firstChild);
    
    if (type === 'success') {
        messageDiv.style.backgroundColor = '#d4edda';
        messageDiv.style.color = '#155724';
    } else if (type === 'error') {
        messageDiv.style.backgroundColor = '#f8d7da';
        messageDiv.style.color = '#721c24';
    }
    
    if (type !== 'info') {
        setTimeout(() => {
            messageDiv.remove();
        }, 5000);
    }
}

function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;
    
    const form = document.getElementById('signupForm');
    const existingError = form.querySelector('.error-message');
    if (existingError) {
        existingError.remove();
    }
    
    form.insertBefore(errorDiv, form.firstChild);
    
    setTimeout(() => {
        errorDiv.remove();
    }, 3000);
}