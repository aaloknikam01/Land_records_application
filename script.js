// Global state variables
let map;
let marker;
let currentLanguage = localStorage.getItem('language') || 'en';
let isAuthenticated = false;
let currentUser = null;
let authToken = null;

document.addEventListener('DOMContentLoaded', function() {
    // Check authentication status immediately when page loads
    checkAuthStatus();

    // Also check when storage changes (in case of login/logout in other tabs)
    window.addEventListener('storage', function(e) {
        if (e.key === 'auth_token' || e.key === 'user') {
            checkAuthStatus();
        }
    });

    // Initialize map if available - with a slight delay to ensure DOM is fully rendered
    setTimeout(() => {
        if (typeof L !== 'undefined') {
            console.log("Initializing map with delay to ensure DOM is ready");
            initMap();
            
            // Handle window resize events to update the map
            window.addEventListener('resize', function() {
                if (map) {
                    console.log("Window resized, updating map size");
                    map.invalidateSize();
                }
            });
            
            // Add a mutation observer to detect when the map becomes visible
            const mapContainer = document.getElementById('map');
            if (mapContainer) {
                const observer = new MutationObserver(function(mutations) {
                    mutations.forEach(function(mutation) {
                        if (mutation.type === 'attributes' && 
                            (mutation.attributeName === 'style' || 
                             mutation.attributeName === 'class')) {
                            console.log("Map container attributes changed, refreshing map");
                            if (map) map.invalidateSize();
                        }
                    });
                });
                
                observer.observe(mapContainer, { 
                    attributes: true, 
                    attributeFilter: ['style', 'class'] 
                });
                
                console.log("Map mutation observer attached");
            }
        } else {
            console.error('Leaflet is not loaded');
            document.getElementById('map').innerHTML = '<div class="map-error">Map service is currently unavailable.</div>';
        }
    }, 300);
    
    // Initialize other UI components
    initializeLanguage();
    setupFormHandlers();
    setupFAQHandlers();
});

// Initialize the map when document is loaded
function initMap() {
    try {
        console.log("Initializing map...");
        
        // Check if the map container exists
        const mapContainer = document.getElementById('map');
        if (!mapContainer) {
            console.error("Map container not found!");
            return;
        }
        
        // Ensure the map container has a height
        if (mapContainer.clientHeight === 0) {
            console.log("Map container has no height, setting default height");
            mapContainer.style.height = '500px';
        }
        
        // Initialize the map with Maharashtra center
        const maharashtraCenter = [19.7515, 75.7139];
        console.log(`Setting map center to: ${maharashtraCenter}`);
        
        // Remove any existing map instance
        if (map) {
            console.log("Cleaning up existing map instance");
            map.remove();
        }
        
        // Remove loading message if exists
        const loadingDiv = document.querySelector('.map-loading');
        if (loadingDiv) {
            loadingDiv.remove();
        }
        
        // Create fresh map instance
        map = L.map('map', {
            center: maharashtraCenter,
            zoom: 7,
            minZoom: 5,
            maxZoom: 18,
            zoomControl: true
        });
        
        console.log("Map object created");
        
        // Add the OpenStreetMap tile layer
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            maxZoom: 19
        }).addTo(map);
        
        console.log("Tile layer added to map");
        
        // Add a default marker for demonstration
        L.marker(maharashtraCenter)
            .addTo(map)
            .bindPopup("Maharashtra, India")
            .openPopup();
            
        console.log("Default marker added to map");
        
        // Force a map refresh after a short delay to handle any rendering issues
        setTimeout(() => {
            console.log("Invalidating map size after delay");
            map.invalidateSize();
        }, 500);
        
    } catch (error) {
        console.error('Map initialization error:', error);
        const mapContainer = document.getElementById('map');
        if (mapContainer) {
            mapContainer.innerHTML = `
                <div class="map-error">
                    <p>Failed to load map. Please refresh the page.</p>
                    <small>Error: ${error.message}</small>
                </div>
            `;
        }
    }
}

async function searchProperties(formData) {
    try {
        const resultsDiv = document.getElementById('results');
        resultsDiv.innerHTML = '<div class="loading">Searching properties...</div>';

        // Directly fetch from local data without trying API
        let data = await fetchLocalData(formData);

        if (data.length === 0) {
            resultsDiv.innerHTML = '<div class="no-results">No properties found matching your criteria.</div>';
            return;
        }

        displayResults(data);

        if (data.length > 0 && data[0].latitude && data[0].longitude) {
            showLocationOnMap(data[0]);
        } else if (formData.village) {
            geocodeAddress(`${formData.village}, ${formData.taluka}, ${formData.district}, Maharashtra`);
        }
    } catch (error) {
        console.error('Search error:', error);
        document.getElementById('results').innerHTML = `
            <div class="error-message">
                <p>Failed to fetch results. Please try again later.</p>
                <small>Error: ${error.message}</small>
            </div>
        `;
    }
}

// Function to fetch local data when API is unavailable
async function fetchLocalData(formData) {
    try {
        console.log("Fetching local data with criteria:", formData);
        
        // Fetch properties data using an absolute path that works with our server
        let propertiesUrl = '/data/properties.json';
        console.log("Fetching properties from:", propertiesUrl);
        const response = await fetch(propertiesUrl);
        
        if (!response.ok) {
            console.error(`Failed to load properties: Status ${response.status}`);
            throw new Error(`Failed to load properties: Status ${response.status}`);
        }
        
        let properties = await response.json();
        console.log("Total properties loaded:", properties.length);
        
        // Filter properties based on search criteria
        if (formData.propertyId && formData.propertyId.trim()) {
            const searchId = formData.propertyId.toLowerCase().trim();
            properties = properties.filter(p => 
                p.property_id && p.property_id.toLowerCase().includes(searchId));
            console.log("After property ID filter:", properties.length);
        }
        
        if (formData.ownerName && formData.ownerName.trim()) {
            try {
                // Fetch owners data
                let ownersUrl = '/data/owners.json';
                console.log("Fetching owners from:", ownersUrl);
                const ownerResponse = await fetch(ownersUrl);
                
                if (!ownerResponse.ok) {
                    console.error(`Failed to load owners: Status ${ownerResponse.status}`);
                    throw new Error(`Failed to load owners: Status ${ownerResponse.status}`);
                }
                
                const owners = await ownerResponse.json();
                console.log("Total owners loaded:", owners.length);
                
                const searchName = formData.ownerName.toLowerCase().trim();
                console.log("Searching for owner name:", searchName);
                
                // First find matching owner IDs based on the search name
                const matchingOwners = owners.filter(owner => 
                    owner.owner_name.toLowerCase().includes(searchName));
                
                console.log("Matching owners:", matchingOwners);
                
                const matchingOwnerIds = matchingOwners.map(owner => owner.owner_id);
                console.log("Matching owner IDs:", matchingOwnerIds);
                
                if (matchingOwnerIds.length === 0) {
                    console.log("No matching owners found");
                    return []; // Return empty array if no matching owners
                }
                
                // Then filter properties that have any of these matching owner IDs
                properties = properties.filter(property => {
                    if (!property.owner_ids || !Array.isArray(property.owner_ids)) {
                        return false;
                    }
                    
                    // Check if any owner ID of the property matches any of our matching owner IDs
                    const matches = property.owner_ids.some(id => matchingOwnerIds.includes(id));
                    console.log(`Property ${property.property_id} has owners ${property.owner_ids}, matches: ${matches}`);
                    return matches;
                });
                
                console.log("After owner name filter:", properties.length);
            } catch (error) {
                console.error("Error during owner search:", error);
                alert(`Owner search failed: ${error.message}`);
                throw new Error(`Owner search failed: ${error.message}`);
            }
        }
        
        if (formData.regNumber && formData.regNumber.trim()) {
            const searchReg = formData.regNumber.toLowerCase().trim();
            properties = properties.filter(p => 
                p.registration_number && p.registration_number.toLowerCase().includes(searchReg));
        }
        
        // Enhanced location-based filtering
        if (formData.district && formData.district.trim()) {
            const districtName = formData.district.toLowerCase().trim();
            properties = properties.filter(p => {
                if (!p.address) return false;
                const address = p.address.toLowerCase();
                // Split address into parts and check if district exists in any part
                const addressParts = address.split(',').map(part => part.trim());
                return addressParts.some(part => part.includes(districtName));
            });
        }

        if (formData.taluka && formData.taluka.trim()) {
            const talukaName = formData.taluka.toLowerCase().trim();
            properties = properties.filter(p => {
                if (!p.address) return false;
                const address = p.address.toLowerCase();
                const addressParts = address.split(',').map(part => part.trim());
                return addressParts.some(part => part.includes(talukaName));
            });
        }

        if (formData.village && formData.village.trim()) {
            const villageName = formData.village.toLowerCase().trim();
            properties = properties.filter(p => {
                if (!p.address) return false;
                const address = p.address.toLowerCase();
                const addressParts = address.split(',').map(part => part.trim());
                return addressParts.some(part => part.includes(villageName));
            });
        }
        
        if (formData.surveyNumber && formData.surveyNumber.trim()) {
            const searchSurvey = formData.surveyNumber.toLowerCase().trim();
            properties = properties.filter(p => 
                p.survey_number && p.survey_number.toLowerCase().includes(searchSurvey));
        }
        
        if (formData.gatNumber && formData.gatNumber.trim()) {
            const searchGat = formData.gatNumber.toLowerCase().trim();
            properties = properties.filter(p => 
                p.gat_number && p.gat_number.toLowerCase().includes(searchGat));
        }
        
        return properties;
    } catch (error) {
        console.error('Error fetching local data:', error);
        return []; // Return empty array if local data fetch fails
    }
}

async function getOwnerNames(ownerIds) {
    try {
        console.log("Getting owner names for IDs:", ownerIds);
        
        if (!ownerIds || !Array.isArray(ownerIds) || ownerIds.length === 0) {
            console.log("No owner IDs provided");
            return "No owner information";
        }
        
        // Use absolute path for owners.json
        const response = await fetch('/data/owners.json');
        if (!response.ok) {
            console.error(`Failed to load owners: Status ${response.status}`);
            throw new Error('Failed to load owners data');
        }
        
        const owners = await response.json();
        console.log(`Loaded ${owners.length} owners for lookup`);
        
        const ownerNames = ownerIds.map(id => {
            const owner = owners.find(o => o.owner_id === id);
            const name = owner ? owner.owner_name : 'Unknown Owner';
            console.log(`Owner ID ${id} maps to: ${name}`);
            return name;
        }).filter(name => name !== 'Unknown Owner'); // Filter out unknown owners
        
        if (ownerNames.length === 0) {
            return "No known owners";
        }
        
        return ownerNames.join(', ');
    } catch (error) {
        console.error('Error fetching owners:', error);
        return 'Owner information unavailable';
    }
}

async function displayResults(properties) {
    const resultsContainer = document.getElementById('results');
    resultsContainer.innerHTML = '';

    if (properties.length === 0) {
        resultsContainer.innerHTML = '<div class="no-results">No properties found matching your criteria.</div>';
        return;
    }

    const resultsGrid = document.createElement('div');
    resultsGrid.className = 'results-grid';

    for (const property of properties) {
        const propertyCard = document.createElement('div');
        propertyCard.className = 'property-card';
        
        // Ensure all required filter properties are present
        const propertyData = {
            zone_type: property.zone_type || '',
            property_type: property.property_type || '',
            ownership: property.ownership || '',
            land_use: property.land_use || '',
            development_status: property.development_status || '',
            survey_number: property.survey_number || '',
            gat_number: property.gat_number || '',
            ...property // preserve all other properties
        };
        
        // Store the complete property data for filtering
        propertyCard.dataset.property = JSON.stringify(propertyData);

        // Get owner names for this property
        const ownerNames = await getOwnerNames(property.owner_ids || []);

        propertyCard.innerHTML = `
            <h3>${propertyData.property_type || 'Unknown'} Property - ${propertyData.property_id}</h3>
            <div class="owner-section">
                <p><strong>Owners:</strong> ${ownerNames}</p>
            </div>
            <div class="property-details">
                <p><strong>Location:</strong> ${propertyData.address || 'N/A'}</p>
                <p><strong>Area:</strong> ${propertyData.area_sqft || 'N/A'} sq ft</p>
                <p><strong>Zone:</strong> ${propertyData.zone_type || 'N/A'}</p>
                <p><strong>Land Use:</strong> ${propertyData.land_use || 'N/A'}</p>
                <p><strong>Development:</strong> ${propertyData.development_status || 'N/A'}</p>
                <p><strong>Registration:</strong> ${propertyData.registration_number || 'N/A'}</p>
                ${propertyData.survey_number ? `<p><strong>Survey Number:</strong> ${propertyData.survey_number}</p>` : ''}
                ${propertyData.gat_number ? `<p><strong>Gat Number:</strong> ${propertyData.gat_number}</p>` : ''}
            </div>
        `;

        resultsGrid.appendChild(propertyCard);
    }

    resultsContainer.appendChild(resultsGrid);
}

function showLocationOnMap(property) {
    if (!map) {
        console.error("Map is not initialized!");
        return;
    }
    
    console.log("Showing location on map for property:", property.property_id);
    
    // Parse coordinates, with error handling
    const lat = parseFloat(property.latitude);
    const lon = parseFloat(property.longitude);
    
    if (isNaN(lat) || isNaN(lon)) {
        console.error(`Invalid coordinates for property ${property.property_id}: lat=${lat}, lon=${lon}`);
        
        // If we have an address, try to geocode it
        if (property.address) {
            console.log(`Attempting to geocode address: ${property.address}`);
            geocodeAddress(`${property.address}, Maharashtra, India`);
        } else {
            alert("This property doesn't have valid coordinates.");
        }
        return;
    }
    
    console.log(`Setting marker at coordinates: ${lat}, ${lon}`);
    
    // Remove existing marker if any
    if (marker) {
        map.removeLayer(marker);
    }
    
    // Create marker with popup
    marker = L.marker([lat, lon])
        .addTo(map)
        .bindPopup(`
            <div class="map-popup">
                <strong>${property.property_id}</strong><br>
                <div style="margin-top: 5px;">${property.address || 'No address provided'}</div>
                <div style="margin-top: 5px;">
                    <strong>Type:</strong> ${property.property_type || 'N/A'}<br>
                    <strong>Area:</strong> ${property.area_sqft ? property.area_sqft + ' sq ft' : 'N/A'}
                </div>
            </div>
        `);
    
    // Center map on the location with animation
    map.setView([lat, lon], 15, {
        animate: true,
        duration: 1
    });
    
    // Open popup
    marker.openPopup();
    
    // Add a circle to show the approximate property boundary
    const circle = L.circle([lat, lon], {
        color: 'blue',
        fillColor: '#3388ff',
        fillOpacity: 0.1,
        radius: Math.sqrt(property.area_sqft || 1000) * 0.3 // Approximate radius based on area
    }).addTo(map);
    
    console.log("Map updated with property location");
}

// Wait for DOM to be fully loaded and Leaflet to be available
document.addEventListener('DOMContentLoaded', function() {
    checkAuthStatus();
    if (typeof L !== 'undefined') {
        initMap();
    } else {
        console.error('Leaflet is not loaded');
        document.getElementById('map').innerHTML = '<div class="map-error">Map service is currently unavailable.</div>';
    }
    
    // Form submission handler
    const lookupForm = document.getElementById('lookupForm');
    if (lookupForm) {
        lookupForm.addEventListener('submit', handleFormSubmit);
    }

    // Add reset functionality
    const resetButton = document.querySelector('.reset-button');
    if (resetButton) {
        resetButton.addEventListener('click', handleReset);
    }
    
    // FAQ Functionality
    const faqItems = document.querySelectorAll('.faq-item');
    
    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        
        question.addEventListener('click', () => {
            // Close other items
            faqItems.forEach(otherItem => {
                if (otherItem !== item && otherItem.classList.contains('active')) {
                    otherItem.classList.remove('active');
                }
            });
            
            // Toggle current item
            item.classList.toggle('active');
        });
    });

    // FAQ Toggle Functionality
    const showMoreBtn = document.querySelector('.faq-show-more');
    const hiddenFaqs = document.querySelector('.faq-hidden');
    
    // Handle individual FAQ toggles
    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        
        question.addEventListener('click', () => {
            // Close other items
            faqItems.forEach(otherItem => {
                if (otherItem !== item && otherItem.classList.contains('active')) {
                    otherItem.classList.remove('active');
                }
            });
            
            // Toggle current item
            item.classList.toggle('active');
        });
    });
    
    // Handle Show More/Less button
    if (showMoreBtn && hiddenFaqs) {
        showMoreBtn.addEventListener('click', () => {
            hiddenFaqs.classList.toggle('show');
            showMoreBtn.textContent = hiddenFaqs.classList.contains('show') ? 'Show Less FAQs' : 'Show More FAQs';
        });
    }

    // Filter functionality
    const filterInputs = document.querySelectorAll('.filter-options input[type="checkbox"], .filter-options input[type="radio"]');
    const clearFiltersBtn = document.querySelector('.clear-filters-button');
    let activeFilters = {
        zone_type: [],
        property_type: [],
        ownership: [],
        land_use: [],
        development_status: [],
        land_rating: []
    };

    // Initialize filter change handlers
    filterInputs.forEach(input => {
        input.addEventListener('change', handleFilterChange);
    });

    // Clear filters button handler
    clearFiltersBtn.addEventListener('click', clearFilters);

    function handleFilterChange(e) {
        const filterType = e.target.name;
        const filterValue = e.target.value;
        
        if (e.target.type === 'radio') {
            // For radio buttons, clear previous value and set new one
            activeFilters[filterType] = [filterValue];
        } else {
            if (e.target.checked) {
                activeFilters[filterType].push(filterValue);
            } else {
                const index = activeFilters[filterType].indexOf(filterValue);
                if (index > -1) {
                    activeFilters[filterType].splice(index, 1);
                }
            }
        }
        
        applyFilters();
    }

    function clearFilters() {
        filterInputs.forEach(input => {
            input.checked = false;
        });
        
        activeFilters = {
            zone_type: [],
            property_type: [],
            ownership: [],
            land_use: [],
            development_status: [],
            land_rating: []
        };
        
        applyFilters();
    }

    function applyFilters() {
        const searchResults = document.querySelectorAll('.property-card');
        let visibleCount = 0;
        
        searchResults.forEach(result => {
            try {
                const propertyData = JSON.parse(result.dataset.property);
                const isVisible = isPropertyVisible(propertyData);
                result.style.display = isVisible ? 'block' : 'none';
                if (isVisible) visibleCount++;
            } catch (error) {
                console.error('Error parsing property data:', error);
                result.style.display = 'none';
            }
        });

        // Show message if no results are visible after filtering
        const resultsContainer = document.getElementById('results');
        const noResultsMsg = resultsContainer.querySelector('.no-filtered-results');
        
        if (visibleCount === 0 && searchResults.length > 0) {
            if (!noResultsMsg) {
                const message = document.createElement('div');
                message.className = 'no-filtered-results';
                message.textContent = 'No properties match the selected filters. Try adjusting your filter criteria.';
                resultsContainer.prepend(message);
            }
        } else if (noResultsMsg) {
            noResultsMsg.remove();
        }
    }

    function isPropertyVisible(property) {
        // If no filters are active, show all properties
        if (Object.values(activeFilters).every(arr => arr.length === 0)) {
            return true;
        }

        // Check each filter category
        for (const [filterType, values] of Object.entries(activeFilters)) {
            // Skip if this filter type has no active values
            if (values.length === 0) continue;
            
            // If property doesn't have this property or value isn't in the filter list, hide it
            if (!property[filterType] || !values.includes(property[filterType])) {
                return false;
            }
        }
        
        return true;
    }

    initializeLanguage();
});

// FAQ Section Functionality
document.addEventListener('DOMContentLoaded', function() {
    const faqItems = document.querySelectorAll('.faq-item');
    
    faqItems.forEach(item => {
        item.addEventListener('click', () => {
            // Close other items
            faqItems.forEach(otherItem => {
                if (otherItem !== item && otherItem.classList.contains('active')) {
                    otherItem.classList.remove('active');
                }
            });
            
            // Toggle current item
            item.classList.toggle('active');
        });
    });
});

async function handleFormSubmit(e) {
    e.preventDefault();

    // Remove authentication check to allow anyone to search
    // if (!isAuthenticated) {
    //     showAuthError();
    //     return;
    // }

    const formData = {
        propertyId: document.getElementById('propertyId').value,
        ownerName: document.getElementById('ownerName').value,
        district: document.getElementById('district').value,
        taluka: document.getElementById('taluka').value,
        village: document.getElementById('village').value,
        surveyNumber: document.getElementById('surveyNumber').value,
        gatNumber: document.getElementById('gatNumber').value,
        regNumber: document.getElementById('regNumber').value
    };

    if (!Object.values(formData).some(value => value)) {
        alert('Please enter at least one search criteria');
        return;
    }

    searchProperties(formData);
}

function handleReset() {
    document.getElementById('lookupForm').reset();
    document.getElementById('results').innerHTML = '';
    if (marker) map.removeLayer(marker);
}

function showAuthError() {
    const resultsDiv = document.getElementById('results');
    resultsDiv.innerHTML = `
        <div class="error-message">
            <p>Please <a href="login.html">log in</a> or <a href="signup.html">sign up</a> to search properties.</p>
        </div>
    `;
}

// Geocode the address and place a marker on the map using Nominatim
function geocodeAddress(address) {
    if (!map) {
        console.error("Map is not initialized!");
        return;
    }
    
    console.log(`Geocoding address: ${address}`);
    
    // Show loading indicator on the map
    const mapContainer = document.getElementById('map');
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'geocoding-loading';
    loadingDiv.innerHTML = `<div style="position: absolute; top: 10px; left: 50%; transform: translateX(-50%); background: white; padding: 10px; border-radius: 5px; box-shadow: 0 2px 5px rgba(0,0,0,0.2); z-index: 1000;">
        Locating address: ${address.substring(0, 30)}${address.length > 30 ? '...' : ''}
    </div>`;
    mapContainer.appendChild(loadingDiv);
    
    // Clean address and ensure it includes Maharashtra, India
    const searchAddress = address.includes('Maharashtra') ? address : `${address}, Maharashtra, India`;
    const encodedAddress = encodeURIComponent(searchAddress);
    
    console.log(`Encoded address for geocoding: ${encodedAddress}`);
    
    fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodedAddress}&limit=1`, {
        headers: {
            'User-Agent': 'MaharashtraLandRecords/1.0',
            'Accept-Language': 'en'
        }
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`Network response was not ok: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        // Remove loading indicator
        const loadingElement = document.querySelector('.geocoding-loading');
        if (loadingElement) loadingElement.remove();
        
        console.log("Geocoding results:", data);
        
        if (data && data.length > 0) {
            const lat = parseFloat(data[0].lat);
            const lon = parseFloat(data[0].lon);
            
            if (isNaN(lat) || isNaN(lon)) {
                throw new Error(`Invalid coordinates received: lat=${data[0].lat}, lon=${data[0].lon}`);
            }
            
            console.log(`Found coordinates: ${lat}, ${lon}`);
            
            // Remove existing marker if any
            if (marker) {
                map.removeLayer(marker);
            }
            
            // Add new marker
            marker = L.marker([lat, lon])
                .addTo(map)
                .bindPopup(`
                    <div>
                        <strong>Address:</strong> ${data[0].display_name}
                    </div>
                `);
            
            // Center map on the location with animation
            map.setView([lat, lon], 15, {
                animate: true,
                duration: 1
            });

            // Open popup
            marker.openPopup();
            
            console.log("Map updated with geocoded location");
        } else {
            console.warn("No geocoding results found");
            throw new Error('No results found for this address');
        }
    })
    .catch(error => {
        // Remove loading indicator
        const loadingElement = document.querySelector('.geocoding-loading');
        if (loadingElement) loadingElement.remove();
        
        console.error("Geocoding error:", error);
        
        // Show error message on the map
        const errorDiv = document.createElement('div');
        errorDiv.className = 'geocoding-error';
        errorDiv.innerHTML = `<div style="position: absolute; top: 10px; left: 50%; transform: translateX(-50%); background: #fff3f3; color: #d32f2f; padding: 10px; border-radius: 5px; box-shadow: 0 2px 5px rgba(0,0,0,0.2); z-index: 1000;">
            Failed to find the location. Please check the address.
        </div>`;
        mapContainer.appendChild(errorDiv);
        
        // Remove error message after 5 seconds
        setTimeout(() => {
            const errorElement = document.querySelector('.geocoding-error');
            if (errorElement) errorElement.remove();
        }, 5000);
    });
}

async function view712Extract(propertyId) {
    try {
        // Add timeout to fetch to prevent hanging requests
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000); // 8 second timeout
        
        const response = await fetch(`http://localhost:3000/api/properties/${propertyId}/712`, {
            headers: {
                'Authorization': `Bearer ${authToken || 'dummy-token'}`
            },
            signal: controller.signal
        }).catch(error => {
            // Clear the timeout if fetch fails
            clearTimeout(timeoutId);
            
            // Handle network errors specifically
            if (error.name === 'AbortError') {
                throw new Error('Request timed out. Server might be down.');
            } else if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
                throw new Error('Cannot connect to the server. Using local data instead.');
            }
            throw error;
        });
        
        // Clear the timeout if fetch succeeds
        clearTimeout(timeoutId);
        
        if (!response.ok) {
            if (response.status === 401) {
                handleAuthenticationError();
                return;
            }
            throw new Error('Failed to fetch 7/12 extract');
        }
        
        const data = await response.json();
        showModal(generateExtractModal(data, propertyId));
    } catch (error) {
        console.error('Error fetching 7/12 extract:', error);
        // Fallback to local data
        try {
            const propertiesResponse = await fetch('data/properties.json');
            if (!propertiesResponse.ok) throw new Error('Failed to load local data');
            
            const properties = await propertiesResponse.json();
            const property = properties.find(p => p.property_id === propertyId);
            
            if (property) {
                // Create sample extract data if not available
                const extractData = property.extract_712 || {
                    surveyNumber: 'Sample-' + Math.floor(Math.random() * 1000),
                    area: property.area_sqft + ' sq.ft.',
                    assessment: 'Sample assessment data',
                    cultivableArea: 'Sample cultivable area data'
                };
                showModal(generateExtractModal(extractData, propertyId));
            } else {
                throw new Error('Property not found in local data');
            }
        } catch (fallbackError) {
            alert('Failed to fetch 7/12 extract. Please try again later.');
        }
    }
}

async function viewMutations(propertyId) {
    try {
        // Add timeout to fetch to prevent hanging requests
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000); // 8 second timeout
        
        const response = await fetch(`http://localhost:3000/api/properties/${propertyId}/mutations`, {
            headers: {
                'Authorization': `Bearer ${authToken || 'dummy-token'}`
            },
            signal: controller.signal
        }).catch(error => {
            // Clear the timeout if fetch fails
            clearTimeout(timeoutId);
            
            // Handle network errors specifically
            if (error.name === 'AbortError') {
                throw new Error('Request timed out. Server might be down.');
            } else if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
                throw new Error('Cannot connect to the server. Using sample data instead.');
            }
            throw error;
        });
        
        // Clear the timeout if fetch succeeds
        clearTimeout(timeoutId);
        
        if (!response.ok) {
            if (response.status === 401) {
                handleAuthenticationError();
                return;
            }
            throw new Error('Failed to fetch mutations');
        }
        
        const data = await response.json();
        showModal(generateMutationsModal(data, propertyId));
    } catch (error) {
        console.error('Error fetching mutations:', error);
        // Fallback to sample mutation data
        const sampleMutations = [
            {
                date: new Date().toISOString(),
                type: 'Ownership Transfer',
                description: 'Sample mutation data (API unavailable)'
            }
        ];
        showModal(generateMutationsModal(sampleMutations, propertyId));
    }
}

function showModal(content) {
    // Remove existing modal if any
    const existingModal = document.querySelector('.modal-overlay');
    if (existingModal) existingModal.remove();
    
    // Create and show new modal
    const modalOverlay = document.createElement('div');
    modalOverlay.className = 'modal-overlay';
    modalOverlay.innerHTML = `
        <div class="modal">
            ${content}
            <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">Close</button>
        </div>
    `;
    
    document.body.appendChild(modalOverlay);
}

// Check if user is authenticated
function checkAuthStatus() {
    const token = localStorage.getItem('auth_token');
    const userStr = localStorage.getItem('user');
    
    if (token && userStr) {
        try {
            const userData = JSON.parse(userStr);
            if (userData) { 
                // More flexible user data check - some objects might have nested structures
                const userName = userData.name || (userData.user && userData.user.name);
                if (userName) {
                    authToken = token;
                    currentUser = userData;
                    isAuthenticated = true;
                    updateAuthUI();
                    return; // Successfully authenticated
                }
            }
            // If we get here, the user data is invalid
            handleAuthenticationError(); 
        } catch (error) {
            console.error('Error parsing user data:', error);
            handleAuthenticationError(); // Clear invalid data
        }
    } else {
        // Reset auth state if no token/user found
        isAuthenticated = false;
        currentUser = null;
        authToken = null;
        updateAuthUI();
    }
}

// Update UI based on authentication state
function updateAuthUI() {
    const navAuth = document.querySelector('.nav-auth');
    if (navAuth) {
        if (isAuthenticated && currentUser) {
            // Get user name safely from possibly nested objects
            const userName = currentUser.name || (currentUser.user && currentUser.user.name) || 'User';
            
            // Make sure translations are available before accessing them
            let welcomeText = 'Welcome';
            let logoutText = 'Log out';
            let dashboardText = 'Dashboard';
            
            // Only try to access translations if they're defined
            if (typeof translations !== 'undefined' && translations && translations[currentLanguage]) {
                welcomeText = translations[currentLanguage].welcome || welcomeText;
                logoutText = translations[currentLanguage].logout || logoutText;
                dashboardText = translations[currentLanguage].dashboard || dashboardText;
            }
            
            navAuth.innerHTML = `
                <span class="user-name">${welcomeText}, ${userName}</span>
                <a href="#" class="nav-button logout-btn" onclick="handleLogout()">${logoutText}</a>
                <a href="dashboard.html" class="nav-button dashboard-btn">${dashboardText}</a>
            `;
        } else {
            // Make sure translations are available before accessing them
            let loginText = 'Log in';
            let signupText = 'Sign up';
            
            // Only try to access translations if they're defined
            if (typeof translations !== 'undefined' && translations && translations[currentLanguage]) {
                loginText = translations[currentLanguage].login || loginText;
                signupText = translations[currentLanguage].signup || signupText;
            }
            
            navAuth.innerHTML = `
                <a href="login.html" class="nav-button login-btn">${loginText}</a>
                <a href="signup.html" class="nav-button signup-btn">${signupText}</a>
            `;
        }
    }
}

// Handle logout
async function handleLogout() {
    try {
        // Add timeout to fetch to prevent hanging requests
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
        
        const response = await fetch('http://localhost:3000/api/auth/logout', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`
            },
            signal: controller.signal
        }).catch(error => {
            // Clear the timeout if fetch fails
            clearTimeout(timeoutId);
            
            // Handle network errors specifically
            if (error.name === 'AbortError') {
                console.warn('Logout request timed out. Server might be down.');
            } else if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
                console.warn('Cannot connect to the server during logout.');
            }
            throw error;
        });

        // Clear the timeout if fetch succeeds
        clearTimeout(timeoutId);

        if (!response || !response.ok) {
            throw new Error('Logout failed');
        }
    } catch (error) {
        console.error('Logout error:', error);
        // Continue with logout process even if API call fails
    } finally {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user');
        localStorage.removeItem('remember_user');
        isAuthenticated = false;
        currentUser = null;
        authToken = null;
        updateAuthUI();
        
        // Show logout message
        const resultsDiv = document.getElementById('results');
        if (resultsDiv) {
            resultsDiv.innerHTML = `
                <div class="success-message">
                    <p>You have been successfully logged out.</p>
                </div>
            `;
        }
        
        // Redirect to home page after a short delay
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    }
}

function handleAuthenticationError() {
    // Clear invalid auth data
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    
    // Reset auth state
    isAuthenticated = false;
    currentUser = null;
    authToken = null;
    
    // Update UI
    updateAuthUI();
    
    // Provide feedback to user if on a page that requires authentication
    const resultsDiv = document.getElementById('results');
    if (resultsDiv) {
        resultsDiv.innerHTML = `
            <div class="error-message">
                <p>Your session has expired or is invalid. Please <a href="login.html">log in</a> again.</p>
            </div>
        `;
    }
}

function generateExtractModal(data, propertyId) {
    return `
        <div class="modal-content">
            <h3>7/12 Extract - ${propertyId}</h3>
            <div class="extract-details">
                ${Object.entries(data).map(([key, value]) => `
                    <p><strong>${key}:</strong> ${value || 'N/A'}</p>
                `).join('')}
            </div>
        </div>
    `;
}

function generateMutationsModal(data, propertyId) {
    return `
        <div class="modal-content">
            <h3>Mutation History - ${propertyId}</h3>
            <div class="mutations-list">
                ${data.map(mutation => `
                    <div class="mutation-entry">
                        <p><strong>Date:</strong> ${new Date(mutation.date).toLocaleDateString()}</p>
                        <p><strong>Type:</strong> ${mutation.type}</p>
                        <p><strong>Description:</strong> ${mutation.description}</p>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

// Language Management
function initializeLanguage() {
    const languageSelect = document.querySelector('.language-select');
    if (languageSelect) {
        languageSelect.value = currentLanguage;
        languageSelect.addEventListener('change', (e) => {
            currentLanguage = e.target.value;
            localStorage.setItem('language', currentLanguage);
            updatePageLanguage();
        });
    }
    updatePageLanguage();
}

function updatePageLanguage() {
    const elements = document.querySelectorAll('[data-translate]');
    elements.forEach(element => {
        const key = element.dataset.translate;
        if (translations[currentLanguage] && translations[currentLanguage][key]) {
            if (element.tagName === 'INPUT' && element.getAttribute('placeholder')) {
                element.placeholder = translations[currentLanguage][key];
            } else {
                element.textContent = translations[currentLanguage][key];
            }
        }
    });

    // Update the HTML lang attribute
    document.documentElement.lang = currentLanguage;

    // Special handling for welcome message when user is logged in
    if (currentUser) {
        const userNameSpan = document.querySelector('.user-name');
        if (userNameSpan) {
            userNameSpan.textContent = `${translations[currentLanguage].welcome}, ${currentUser.name}`;
        }
    }
}

document.addEventListener('DOMContentLoaded', function() {
    // ...existing event listeners...
    
    initializeLanguage();
});

// Setup form handlers for search and filtering
function setupFormHandlers() {
    // Form submission handler
    const lookupForm = document.getElementById('lookupForm');
    if (lookupForm) {
        lookupForm.addEventListener('submit', function(e) {
            e.preventDefault();
            console.log("Form submit event caught in setupFormHandlers");
            handleFormSubmit(e);
            return false;
        });
    }

    // Add a direct click handler to the search button as well for extra safety
    const searchButton = document.querySelector('.search-button');
    if (searchButton) {
        searchButton.addEventListener('click', function(e) {
            e.preventDefault();
            console.log("Search button clicked directly");
            
            const formData = {
                propertyId: document.getElementById('propertyId').value,
                ownerName: document.getElementById('ownerName').value,
                district: document.getElementById('district').value,
                taluka: document.getElementById('taluka').value,
                village: document.getElementById('village').value,
                surveyNumber: document.getElementById('surveyNumber').value,
                gatNumber: document.getElementById('gatNumber').value,
                regNumber: document.getElementById('regNumber').value
            };

            if (!Object.values(formData).some(value => value)) {
                alert('Please enter at least one search criteria');
                return;
            }

            searchProperties(formData);
            return false;
        });
    }

    // Reset button handler
    const resetButton = document.querySelector('.reset-button');
    if (resetButton) {
        resetButton.addEventListener('click', handleReset);
    }

    // Setup filter handlers
    const filterCheckboxes = document.querySelectorAll('.filter-options input[type="checkbox"], .filter-options input[type="radio"]');
    filterCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', handleFilterChange);
    });

    // Clear filters button
    const clearFiltersButton = document.querySelector('.clear-filters-button');
    if (clearFiltersButton) {
        clearFiltersButton.addEventListener('click', clearFilters);
    }

    console.log("Form handlers initialized successfully");
}

// --- AI Assistant Ball & Chat Logic ---
document.addEventListener('DOMContentLoaded', function() {
  const ball = document.getElementById('ai-assistant-ball');
  const chatWindow = document.getElementById('ai-chat-window');
  const chatClose = document.getElementById('ai-chat-close');
  const chatForm = document.getElementById('ai-chat-form');
  const chatInput = document.getElementById('ai-chat-input');
  const chatMessages = document.getElementById('ai-chat-messages');

  if (!ball || !chatWindow || !chatClose || !chatForm || !chatInput || !chatMessages) return;

  // Replace with your actual Mistral API key
  const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
  const MISTRAL_API_URL = 'http://localhost:5000/api/ai-chat';
  const MISTRAL_MODEL = 'mistral-7b-instruct';

  // Open chat
  ball.addEventListener('click', () => {
    chatWindow.classList.remove('ai-chat-closed');
    setTimeout(() => chatInput.focus(), 200);
  });
  // Close chat
  chatClose.addEventListener('click', () => {
    chatWindow.classList.add('ai-chat-closed');
  });
  // Escape key closes chat
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && !chatWindow.classList.contains('ai-chat-closed')) {
      chatWindow.classList.add('ai-chat-closed');
    }
  });
  // Send message
  chatForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    const userMsg = chatInput.value.trim();
    if (!userMsg) return;
    appendMessage('user', userMsg);
    chatInput.value = '';
    chatInput.disabled = true;
    await sendToMistral(userMsg);
    chatInput.disabled = false;
    chatInput.focus();
  });
  // Append message to chat
  function appendMessage(sender, text) {
    const msgDiv = document.createElement('div');
    msgDiv.className = 'ai-chat-message ' + sender;
    const bubble = document.createElement('div');
    bubble.className = 'ai-chat-bubble';
    bubble.textContent = text;
    msgDiv.appendChild(bubble);
    chatMessages.appendChild(msgDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
  // Show loading indicator
  function showLoading() {
    const msgDiv = document.createElement('div');
    msgDiv.className = 'ai-chat-message ai';
    msgDiv.id = 'ai-loading-msg';
    const bubble = document.createElement('div');
    bubble.className = 'ai-chat-bubble';
    bubble.innerHTML = '<span class="ai-typing">...</span>';
    msgDiv.appendChild(bubble);
    chatMessages.appendChild(msgDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
  // Remove loading indicator
  function removeLoading() {
    const loading = document.getElementById('ai-loading-msg');
    if (loading) loading.remove();
  }
  // Send message to Mistral API
  async function sendToMistral(userMsg) {
    showLoading();
    try {
      const response = await fetch(MISTRAL_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ message: userMsg })
      });
      removeLoading();
      if (!response.ok) {
        appendMessage('ai', 'Sorry, I could not connect to the AI service.');
        return;
      }
      const data = await response.json();
      const aiMsg = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content
        ? data.choices[0].message.content.trim()
        : 'Sorry, I could not understand the response.';
      appendMessage('ai', aiMsg);
    } catch (err) {
      removeLoading();
      appendMessage('ai', 'Sorry, there was an error connecting to the AI.');
    }
  }
});
