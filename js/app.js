// Main App Initialization
import { initNavigation } from './navigation.js';
import { initAuth } from './auth.js';
import { initPlaces } from './places.js';

// Check if user has visited before
function hasVisitedBefore() {
    return localStorage.getItem('kitabe_visited') === 'true';
}

function markAsVisited() {
    localStorage.setItem('kitabe_visited', 'true');
}

// Continue to website function
window.continueToWebsite = function() {
    markAsVisited();
    const landingPage = document.getElementById('landing-page');
    if (landingPage) {
        landingPage.style.display = 'none';
    }
    const loadingScreen = document.getElementById('loading-screen');
    if (loadingScreen) {
        loadingScreen.classList.remove('hidden');
    }
    // Initialize app
    initializeApp();
};

// Show landing page if first visit
window.addEventListener('DOMContentLoaded', () => {
    if (!hasVisitedBefore()) {
        const landingPage = document.getElementById('landing-page');
        if (landingPage) {
            landingPage.style.display = 'flex';
        }
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen) {
            loadingScreen.classList.add('hidden');
        }
    } else {
        // Hide loading screen when app is ready
        setTimeout(() => {
            const loadingScreen = document.getElementById('loading-screen');
            if (loadingScreen) {
                loadingScreen.classList.add('hidden');
            }
        }, 1000);
        initializeApp();
    }
});

// Initialize app function
async function initializeApp() {
    try {
        // Wait for Firebase to be ready (max 10 seconds)
        let attempts = 0;
        const maxAttempts = 100;
        while (!window.firebaseReady && attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 100));
            attempts++;
        }
        
        if (!window.firebaseReady) {
            throw new Error('Firebase initialization timeout');
        }
        
        if (window.firebaseError) {
            throw window.firebaseError;
        }
        
        // Initialize navigation
        initNavigation();
        
        // Initialize auth
        initAuth();
        
        // Initialize places
        await initPlaces();
        
        // Initialize route
        const { initRoute } = await import('./route.js');
        initRoute();
        
        // Initialize favorites (will be reinitialized when user logs in)
        const { initFavorites } = await import('./favorites.js');
        initFavorites();
        
        // Hide loading screen
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen) {
            loadingScreen.classList.add('hidden');
        }
        
        console.log('App initialized successfully');
    } catch (error) {
        console.error('Error initializing app:', error);
        
        // Hide loading screen even on error
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen) {
            loadingScreen.innerHTML = `
                <div style="text-align: center; color: var(--color-highlight);">
                    <span class="material-icons" style="font-size: 48px; margin-bottom: 16px;">error</span>
                    <h3>Yükleme Hatası</h3>
                    <p>${error.message || 'Bir hata oluştu'}</p>
                    <p style="font-size: 12px; margin-top: 16px;">Lütfen sayfayı yenileyin</p>
                    <button class="btn btn-primary" onclick="location.reload()" style="margin-top: 16px;">Yeniden Dene</button>
                </div>
            `;
        }
    }
}

// Initialize Google Maps callback - This will be called by Google Maps API when it loads
window.initGoogleMaps = function() {
    console.log('Google Maps API loaded successfully');
    window.googleMapsReady = true;
    
    // Dispatch custom event for other scripts to listen
    window.dispatchEvent(new CustomEvent('googlemapsready'));
    
    // Trigger map initialization if pages are already loaded
    // Note: Individual page scripts will handle their own map initialization
    // This is just a fallback
    setTimeout(() => {
        const currentPage = window.getCurrentPage ? window.getCurrentPage() : 'home';
        if (currentPage === 'home' && window.initHomePage) {
            try {
                // Re-initialize home page to trigger map
                const homeMapContainer = document.getElementById('home-map');
                if (homeMapContainer && !homeMapContainer.querySelector('div[style*="width"]')) {
                    // Map not initialized yet
                    window.initHomePage();
                }
            } catch (e) {
                console.error('Error initializing home page maps:', e);
            }
        }
    }, 200);
};

// Handle Google Maps API loading errors
window.addEventListener('error', function(e) {
    if (e.message && e.message.includes('maps.googleapis.com')) {
        console.error('Google Maps API loading error:', e);
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen && !loadingScreen.classList.contains('hidden')) {
            loadingScreen.innerHTML = `
                <div style="text-align: center; color: var(--color-highlight);">
                    <span class="material-icons" style="font-size: 48px; margin-bottom: 16px;">map</span>
                    <h3>Google Maps Yüklenemedi</h3>
                    <p>Harita servisi yüklenirken bir hata oluştu.</p>
                    <p style="font-size: 12px; margin-top: 16px;">Lütfen sayfayı yenileyin veya internet bağlantınızı kontrol edin</p>
                    <button class="btn btn-primary" onclick="location.reload()" style="margin-top: 16px;">Yeniden Dene</button>
                </div>
            `;
        }
    }
}, true);

// Initialize app when DOM is ready (only if not showing landing page)
document.addEventListener('DOMContentLoaded', async () => {
    // Skip if landing page is showing
    if (!hasVisitedBefore()) {
        return;
    }

    try {
        // Wait for Firebase to be ready (max 10 seconds)
        let attempts = 0;
        const maxAttempts = 100;
        while (!window.firebaseReady && attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 100));
            attempts++;
        }
        
        if (!window.firebaseReady) {
            throw new Error('Firebase initialization timeout');
        }
        
        if (window.firebaseError) {
            throw window.firebaseError;
        }
        
        // Initialize navigation
        initNavigation();
        
        // Initialize auth
        initAuth();
        
        // Initialize places
        await initPlaces();
        
        // Initialize route
        const { initRoute } = await import('./route.js');
        initRoute();
        
        // Initialize favorites (will be reinitialized when user logs in)
        const { initFavorites } = await import('./favorites.js');
        initFavorites();
        
        // Hide loading screen
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen) {
            loadingScreen.classList.add('hidden');
        }
        
        console.log('App initialized successfully');
    } catch (error) {
        console.error('Error initializing app:', error);
        
        // Hide loading screen even on error
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen) {
            loadingScreen.innerHTML = `
                <div style="text-align: center; color: var(--color-highlight);">
                    <span class="material-icons" style="font-size: 48px; margin-bottom: 16px;">error</span>
                    <h3>Yükleme Hatası</h3>
                    <p>${error.message || 'Bir hata oluştu'}</p>
                    <p style="font-size: 12px; margin-top: 16px;">Lütfen sayfayı yenileyin</p>
                    <button class="btn btn-primary" onclick="location.reload()" style="margin-top: 16px;">Yeniden Dene</button>
                </div>
            `;
        }
    }
});
