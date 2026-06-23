// Login form handling
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const email = this.querySelector('input[type="email"]').value;
        const password = this.querySelector('input[type="password"]').value;
        
        // Add your login logic here
        console.log('Login attempt:', { email });
        
        // Example validation
        if (!email || !password) {
            alert('Please fill in all fields');
            return;
        }
        
        // You can add your authentication logic here
        // For now, just simulate a successful login
        alert('Login successful!');
    });
}

// Signup form handling
const signupForm = document.getElementById('signupForm');
if (signupForm) {
    signupForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const fullName = this.querySelector('input[type="text"]').value;
        const email = this.querySelector('input[type="email"]').value;
        const password = this.querySelector('input[type="password"]').value;
        const confirmPassword = this.querySelectorAll('input[type="password"]')[1].value;
        const termsAccepted = this.querySelector('input[type="checkbox"]').checked;
        
        // Add your signup validation logic here
        if (!fullName || !email || !password || !confirmPassword) {
            alert('Please fill in all fields');
            return;
        }
        
        if (password !== confirmPassword) {
            alert('Passwords do not match');
            return;
        }
        
        if (!termsAccepted) {
            alert('Please accept the Terms and Conditions');
            return;
        }
        
        // You can add your registration logic here
        // For now, just simulate a successful registration
        console.log('Registration attempt:', { fullName, email });
        alert('Registration successful!');
    });
}

// Social login buttons
document.querySelectorAll('.social-button').forEach(button => {
    button.addEventListener('click', function(e) {
        e.preventDefault();
        const provider = this.classList.contains('facebook') ? 'Facebook' : 'Google';
        console.log(`${provider} login clicked`);
        // Add your social login logic here
        alert(`${provider} login coming soon!`);
    });
});


// Google Sign-In configuration
function handleCredentialResponse(response) {
    const credential = response.credential;
    const decodedToken = jwt_decode(credential);
    
    // Access user details from decoded token
    const userId = decodedToken.sub;
    const email = decodedToken.email;
    const name = decodedToken.name;
    const picture = decodedToken.picture;

    // Handle the signed-in user
    console.log('Google Sign-In successful:', {
        userId,
        email,
        name,
        picture
    });
    
    // You can redirect or update UI here
    alert('Google Sign-In successful!');
}

// Initialize Google Sign-In
window.onload = function() {
    google.accounts.id.initialize({
        client_id: 'YOUR_GOOGLE_CLIENT_ID', // Replace with your actual client ID
        callback: handleCredentialResponse
    });
    
    google.accounts.id.renderButton(
        document.getElementById('googleSignInDiv'), // Add this div to your HTML
        { theme: 'outline', size: 'large' }
    );
}
