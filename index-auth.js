// Authentication Helper for Index Page
// This script ensures the login state is properly recognized and the UI is updated

document.addEventListener('DOMContentLoaded', function() {
    // Check authentication status immediately
    verifyAuthState();
});

function verifyAuthState() {
    // Get auth data from localStorage
    const token = localStorage.getItem('auth_token');
    const userStr = localStorage.getItem('user');
    
    if (!token || !userStr) {
        // User is not logged in
        return;
    }
    
    try {
        // Parse user data
        const userData = JSON.parse(userStr);
        
        if (!userData) {
            console.warn('Invalid user data in localStorage');
            return;
        }
        
        // Ensure global state variables are set
        if (typeof window.isAuthenticated !== 'undefined') {
            window.isAuthenticated = true;
        }
        
        if (typeof window.currentUser !== 'undefined') {
            window.currentUser = userData;
        }
        
        if (typeof window.authToken !== 'undefined') {
            window.authToken = token;
        }
        
        // Call updateAuthUI if it exists
        if (typeof window.updateAuthUI === 'function') {
            window.updateAuthUI();
        } else {
            // Otherwise directly update the navigation bar
            updateNavDirectly(userData);
        }
    } catch (e) {
        console.error('Error verifying auth state:', e);
    }
}

// Directly update the navigation bar if the main script's function isn't available
function updateNavDirectly(userData) {
    const navAuth = document.querySelector('.nav-auth');
    if (!navAuth) {
        return;
    }
    
    const userName = userData.name || 'User';
    
    // Update the navigation UI
    navAuth.innerHTML = `
        <span class="user-name">Welcome, ${userName}</span>
        <a href="#" class="nav-button logout-btn" onclick="handleLogout()">Log out</a>
        <a href="dashboard.html" class="nav-button dashboard-btn">Dashboard</a>
    `;
    
    // Define handleLogout if it doesn't exist
    if (typeof window.handleLogout !== 'function') {
        window.handleLogout = function() {
            localStorage.removeItem('auth_token');
            localStorage.removeItem('user');
            window.location.reload();
        };
    }
}

// Listen for storage changes to detect login/logout in other tabs
window.addEventListener('storage', function(e) {
    if (e.key === 'auth_token' || e.key === 'user') {
        verifyAuthState();
    }
}); 