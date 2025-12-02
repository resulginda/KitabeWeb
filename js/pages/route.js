// Route Page
import { getRoutePlaces, removeFromRoute, clearRoute, calculateRouteDistance, generateGoogleMapsRoute, isInRoute } from '../route.js';
import { getUserLocation, formatDistance } from '../utils.js';
import { renderPlaceCardAsync } from '../components/placeCard.js';
import { getPlaceById } from '../places.js';

let userLocation = null;

export async function initRoutePage() {
    // Try to get user location
    try {
        userLocation = await getUserLocation();
    } catch (error) {
        console.log('User location not available');
    }

    updateRouteUI();
    
    // Clear route button
    const clearBtn = document.getElementById('clear-route');
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            if (confirm('Rotayı temizlemek istediğinize emin misiniz?')) {
                clearRoute();
            }
        });
    }

    // Open route in Google Maps
    const openMapsBtn = document.getElementById('open-route-maps');
    if (openMapsBtn) {
        openMapsBtn.addEventListener('click', async () => {
            const routePlaces = getRoutePlaces();
            if (routePlaces.length === 0) {
                alert('Rota boş');
                return;
            }

            // Try to get current location if not available
            if (!userLocation) {
                try {
                    userLocation = await getUserLocation();
                } catch (error) {
                    console.log('Location not available');
                }
            }

            const url = generateGoogleMapsRoute(userLocation);
            if (url) {
                window.open(url, '_blank');
            }
        });
    }
}

export function updateRouteUI() {
    const routePlaces = getRoutePlaces();
    const placesContainer = document.getElementById('route-places-container');
    const routeCount = document.getElementById('route-count');
    const routeDistance = document.getElementById('route-distance');

    // Update stats
    if (routeCount) {
        routeCount.textContent = `${routePlaces.length} nokta`;
    }

    if (routeDistance) {
        const distance = calculateRouteDistance(userLocation);
        routeDistance.textContent = formatDistance(distance);
    }

    // Render places
    if (placesContainer) {
        placesContainer.innerHTML = '';

        if (routePlaces.length === 0) {
            placesContainer.innerHTML = `
                <div class="empty-state">
                    <span class="material-icons">route</span>
                    <h3>Rota boş</h3>
                    <p>Yerleri rotaya eklemek için detay sayfasındaki "Rotaya Ekle" butonunu kullanın</p>
                </div>
            `;
            return;
        }

        // Render places
        const renderPromises = routePlaces.map(async (routePlace) => {
            const place = getPlaceById(routePlace.id);
            if (place) {
                const card = await renderPlaceCardAsync(place, {
                    showRemoveFromRoute: true
                });
                return card;
            }
            return null;
        });
        
        Promise.all(renderPromises).then(cards => {
            cards.forEach(card => {
                if (card) {
                    placesContainer.appendChild(card);
                }
            });
        });
    }
}

// Make functions available globally
window.initRoutePage = initRoutePage;
window.updateRouteUI = updateRouteUI;

