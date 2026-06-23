document.addEventListener('DOMContentLoaded', function() {
    // Check if user is authenticated by directly accessing localStorage
    const token = localStorage.getItem('auth_token');
    const userStr = localStorage.getItem('user');
    
    if (!token || !userStr) {
        // Redirect to login page if not authenticated
        window.location.href = 'login.html?requiresAuth=true';
        return;
    }
    
    try {
        // Parse user data
        window.currentUser = JSON.parse(userStr);
        window.isAuthenticated = true;
        window.authToken = token;
        
        // Update user info
        updateUserInfo();
        
        // Initialize dashboard menu
        initDashboardMenu();
        
        // Update the navigation bar name
        if (typeof updateAuthUI === 'function') {
            updateAuthUI(); // Update the navigation bar name
        }
    } catch (error) {
        console.error('Error parsing user data:', error);
        window.location.href = 'login.html?requiresAuth=true';
    }
});

function updateUserInfo() {
    const userNameElement = document.getElementById('user-fullname');
    if (userNameElement && window.currentUser) {
        // Get user name from possibly nested object
        const userName = window.currentUser.name || 
                       (window.currentUser.user && window.currentUser.user.name) || 
                       'User';
        userNameElement.textContent = `Welcome, ${userName}`;
    }
}

function initDashboardMenu() {
    const menuItems = document.querySelectorAll('.dashboard-menu li a');
    const sections = document.querySelectorAll('.dashboard-section');

    if (!menuItems.length) return;

    menuItems.forEach(item => {
        item.addEventListener('click', function(e) {
            if (this.getAttribute('href').startsWith('#') && 
                this.getAttribute('href') !== '#' &&
                !this.getAttribute('onclick')) {
                e.preventDefault();

                // Remove active class from all menu items
                menuItems.forEach(m => m.parentElement.classList.remove('active'));
                
                // Add active class to clicked menu item
                this.parentElement.classList.add('active');

                // Hide all sections
                sections.forEach(section => section.classList.remove('active'));

                // Show selected section
                const targetId = this.getAttribute('href').substring(1);
                const targetSection = document.getElementById(targetId);
                if (targetSection) {
                    targetSection.classList.add('active');
                }
            }
        });
    });
}

// This function would load saved properties from API or local storage
function loadSavedProperties() {
    // Demo implementation - would be replaced with actual API call
    const savedProperties = JSON.parse(localStorage.getItem('saved_properties') || '[]');
    const container = document.querySelector('#saved-properties .property-list');
    
    if (!container) return;
    
    if (savedProperties.length === 0) {
        container.innerHTML = '<div class="no-data">No saved properties yet.</div>';
        return;
    }
    
    container.innerHTML = savedProperties.map(property => `
        <div class="property-card">
            <h3>${property.title || 'Property'}</h3>
            <p>${property.address || 'No address'}</p>
            <div class="property-actions">
                <button class="view-btn" onclick="viewProperty('${property.id}')">View</button>
                <button class="remove-btn" onclick="removeProperty('${property.id}')">Remove</button>
            </div>
        </div>
    `).join('');
}

// This function would load recent searches from API or local storage
function loadRecentSearches() {
    // Demo implementation
    const recentSearches = JSON.parse(localStorage.getItem('recent_searches') || '[]');
    const container = document.querySelector('#recent-searches .search-list');
    
    if (!container) return;
    
    if (recentSearches.length === 0) {
        container.innerHTML = '<div class="no-data">No recent searches.</div>';
        return;
    }
    
    container.innerHTML = recentSearches.map(search => `
        <div class="search-item">
            <div class="search-details">
                <p class="search-query">${search.query || 'Search'}</p>
                <p class="search-date">${new Date(search.date).toLocaleString()}</p>
            </div>
            <div class="search-actions">
                <button onclick="repeatSearch('${search.id}')">Search Again</button>
            </div>
        </div>
    `).join('');
}