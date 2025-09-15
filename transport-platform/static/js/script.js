// ==========================================
// static/js/script.js - JavaScript Code
// ==========================================

// Enhanced search functionality
document.addEventListener('DOMContentLoaded', function() {
    // Auto-complete for locations (mock implementation)
    const locationInputs = document.querySelectorAll('input[name="from_location"], input[name="to_location"]');
    
    locationInputs.forEach(input => {
        input.addEventListener('input', function() {
            // Here you would implement Google Places Autocomplete
            // For now, this is just a placeholder
            console.log('Location input changed:', this.value);
        });
    });

    // Form validation
    const searchForm = document.getElementById('searchForm');
    if (searchForm) {
        searchForm.addEventListener('submit', function(e) {
            const fromLocation = document.getElementById('from_location').value.trim();
            const toLocation = document.getElementById('to_location').value.trim();
            const budget = document.getElementById('budget').value;

            if (!fromLocation || !toLocation) {
                e.preventDefault();
                alert('Please enter both pickup and destination locations.');
                return;
            }

            if (budget < 1 || budget > 1000) {
                e.preventDefault();
                alert('Please enter a budget between $1 and $1000.');
                return;
            }

            // Show loading state
            const searchBtn = document.getElementById('searchBtn');
            if (searchBtn) {
                searchBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Searching...';
                searchBtn.disabled = true;
            }
        });
    }

    // Mobile menu toggle
    const navToggle = document.getElementById('navToggle');
    const navLinks = document.querySelector('.nav-links');
    
    if (navToggle) {
        navToggle.addEventListener('click', function() {
            navLinks.classList.toggle('active');
        });
    }

    // Smooth scrolling for anchor links
    const anchorLinks = document.querySelectorAll('a[href^="#"]');
    anchorLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Auto-hide alerts after 5 seconds
    const alerts = document.querySelectorAll('.alert');
    alerts.forEach(alert => {
        setTimeout(() => {
            alert.style.opacity = '0';
            setTimeout(() => {
                alert.remove();
            }, 300);
        }, 5000);
    });

    // Initialize location autocomplete if Google Maps is loaded
    if (typeof google !== 'undefined' && google.maps && google.maps.places) {
        initializeAutocomplete();
    }
});

// Initialize Google Places Autocomplete
function initializeAutocomplete() {
    const fromInput = document.getElementById('from_location');
    const toInput = document.getElementById('to_location');
    
    if (fromInput) {
        const fromAutocomplete = new google.maps.places.Autocomplete(fromInput);
        fromAutocomplete.setFields(['place_id', 'geometry', 'name']);
    }
    
    if (toInput) {
        const toAutocomplete = new google.maps.places.Autocomplete(toInput);
        toAutocomplete.setFields(['place_id', 'geometry', 'name']);
    }
}

// AJAX search function (for real-time updates)
function performAjaxSearch(fromLocation, toLocation, budget) {
    fetch('/api/search', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            from_location: fromLocation,
            to_location: toLocation,
            budget: budget
        })
    })
    .then(response => response.json())
    .then(data => {
        displaySearchResults(data);
    })
    .catch(error => {
        console.error('Search error:', error);
        showErrorMessage('Failed to search transport options. Please try again.');
    });
}

// Display search results dynamically
function displaySearchResults(results) {
    const resultsContainer = document.getElementById('searchResults');
    const loadingSpinner = document.getElementById('loadingSpinner');
    
    if (loadingSpinner) {
        loadingSpinner.style.display = 'none';
    }

    if (!results.options || results.options.length === 0) {
        resultsContainer.innerHTML = `
            <div class="no-results">
                <i class="fas fa-exclamation-circle"></i>
                <h3>No Options Found</h3>
                <p>No transport options found within your budget.</p>
                <p>Try increasing your budget or checking different locations.</p>
            </div>
        `;
        return;
    }

    let resultsHTML = '<div class="results-grid">';
    
    results.options.forEach(option => {
        resultsHTML += `
            <div class="transport-card">
                <div class="transport-header">
                    <div class="provider-info">
                        <i class="fas fa-${option.icon}"></i>
                        <div>
                            <h3>${option.provider}</h3>
                            <p class="transport-type">${option.type}</p>
                        </div>
                    </div>
                    <div class="price">
                        <span class="amount">$${option.price.toFixed(2)}</span>
                    </div>
                </div>
                
                <div class="transport-details">
                    <div class="detail-item">
                        <i class="fas fa-clock"></i>
                        <span>${option.duration} minutes</span>
                    </div>
                </div>
                
                <div class="transport-actions">
                    <button class="btn btn-success btn-full" onclick="bookTransport('${option.provider}', '${option.type}')">
                        <i class="fas fa-ticket-alt"></i>
                        Book Now
                    </button>
                </div>
            </div>
        `;
    });
    
    resultsHTML += '</div>';
    resultsContainer.innerHTML = resultsHTML;
}

// Book transport function
function bookTransport(provider, transportType) {
    // This would integrate with actual booking APIs
    alert(`Booking ${transportType} with ${provider} - Feature coming soon!`);
    
    // In a real implementation, you would:
    // 1. Send booking request to your backend
    // 2. Handle payment processing
    // 3. Integrate with transport provider APIs
    // 4. Show confirmation or redirect to booking page
}

// Show error message
function showErrorMessage(message) {
    const alertHTML = `
        <div class="alert alert-info">
            ${message}
        </div>
    `;
    
    const mainContent = document.querySelector('.main-content');
    if (mainContent) {
        mainContent.insertAdjacentHTML('afterbegin', alertHTML);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            const alert = mainContent.querySelector('.alert');
            if (alert) {
                alert.remove();
            }
        }, 5000);
    }
}

// Real-time price updates
function startPriceUpdates() {
    const priceElements = document.querySelectorAll('.price .amount');
    
    // Update prices every 30 seconds (in a real app)
    setInterval(() => {
        priceElements.forEach(element => {
            const currentPrice = parseFloat(element.textContent.replace('$', ''));
            // Simulate price fluctuation (±10%)
            const newPrice = currentPrice + (Math.random() - 0.5) * currentPrice * 0.2;
            element.textContent = `$${newPrice.toFixed(2)}`;
        });
    }, 30000);
}

// Form input enhancements
function enhanceFormInputs() {
    const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="number"]');
    
    inputs.forEach(input => {
        // Add focus/blur effects
        input.addEventListener('focus', function() {
            this.parentElement.classList.add('focused');
        });
        
        input.addEventListener('blur', function() {
            this.parentElement.classList.remove('focused');
        });
        
        // Add validation on input
        input.addEventListener('input', function() {
            validateInput(this);
        });
    });
}

// Input validation
function validateInput(input) {
    const value = input.value.trim();
    const type = input.type;
    const name = input.name;
    
    // Remove previous validation classes
    input.classList.remove('valid', 'invalid');
    
    // Validate based on input type/name
    let isValid = true;
    
    switch(type) {
        case 'email':
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            isValid = emailRegex.test(value);
            break;
        case 'number':
            const num = parseFloat(value);
            if (name === 'budget') {
                isValid = num >= 1 && num <= 1000;
            } else {
                isValid = !isNaN(num) && num > 0;
            }
            break;
        case 'text':
            if (name === 'from_location' || name === 'to_location') {
                isValid = value.length >= 3;
            } else {
                isValid = value.length > 0;
            }
            break;
    }
    
    // Add validation class
    input.classList.add(isValid ? 'valid' : 'invalid');
    
    return isValid;
}

// Initialize enhanced features when page loads
document.addEventListener('DOMContentLoaded', function() {
    enhanceFormInputs();
    
    // Start price updates if on results page
    if (document.querySelector('.results-grid')) {
        startPriceUpdates();
    }
});

// Utility functions
const TransportUtils = {
    // Format currency
    formatCurrency: function(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amount);
    },
    
    // Format duration
    formatDuration: function(minutes) {
        if (minutes < 60) {
            return `${minutes} min`;
        } else {
            const hours = Math.floor(minutes / 60);
            const mins = minutes % 60;
            return `${hours}h ${mins}m`;
        }
    },
    
    // Get transport icon
    getTransportIcon: function(provider) {
        const icons = {
            'Uber': 'fa-car',
            'Lyft': 'fa-car',
            'Public Transit': 'fa-bus',
            'Taxi': 'fa-taxi',
            'Metro': 'fa-subway',
            'Train': 'fa-train'
        };
        return icons[provider] || 'fa-car';
    },
    
    // Calculate estimated arrival time
    getArrivalTime: function(durationMinutes) {
        const now = new Date();
        const arrival = new Date(now.getTime() + (durationMinutes * 60000));
        return arrival.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });
    }
};

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TransportUtils;
}