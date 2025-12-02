// Nearby Page
import { getPlaces } from '../places.js';
import { calculateDistance, formatDistance, getUserLocation } from '../utils.js';
import { renderPlaceCardAsync } from '../components/placeCard.js';
import { initNearbyMap, updateNearbyMap } from '../map.js';

let userLocation = null;
let nearbyPlaces = [];
let currentRadius = 25; // Default radius in km

export function setNearbyRadius(radius) {
    currentRadius = radius;
    
    // Update active button
    document.querySelectorAll('.radius-btn').forEach(btn => {
        if (parseInt(btn.dataset.radius) === radius) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    // Reload nearby places
    loadNearbyPlaces();
}

export async function initNearbyPage() {
    const placesContainer = document.getElementById('nearby-places-container');
    
    // Request user location
    try {
        userLocation = await getUserLocation();
        console.log('User location:', userLocation);
        loadNearbyPlaces();
    } catch (error) {
        console.error('Error getting location:', error);
        placesContainer.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">location_off</span>
                <h3>Konum izni gerekli</h3>
                <p>Yakındaki yerleri görmek için konum izni vermeniz gerekiyor</p>
                <button class="btn btn-primary mt-2" onclick="initNearbyPage()">Tekrar Dene</button>
            </div>
        `;
        return;
    }

    // Initialize map
    const initMapWhenReady = () => {
        if (typeof google !== 'undefined' && google.maps) {
            initNearbyMap();
            if (nearbyPlaces.length > 0) {
                updateNearbyMap(nearbyPlaces, userLocation);
            }
        } else if (window.googleMapsReady) {
            // Google Maps already loaded, try again
            setTimeout(() => {
                if (typeof google !== 'undefined' && google.maps) {
                    initNearbyMap();
                    if (nearbyPlaces.length > 0) {
                        updateNearbyMap(nearbyPlaces, userLocation);
                    }
                }
            }, 100);
        }
    };
    
    if (typeof google !== 'undefined' && google.maps) {
        initMapWhenReady();
    } else {
        // Wait for Google Maps to load
        const originalInitGoogleMaps = window.initGoogleMaps;
        window.initGoogleMaps = function() {
            if (originalInitGoogleMaps) {
                originalInitGoogleMaps();
            }
            setTimeout(initMapWhenReady, 100);
        };
        
        // Also check periodically
        let checkCount = 0;
        const checkInterval = setInterval(() => {
            checkCount++;
            if (typeof google !== 'undefined' && google.maps) {
                clearInterval(checkInterval);
                initMapWhenReady();
            } else if (checkCount > 50) {
                clearInterval(checkInterval);
            }
        }, 100);
    }
}

function loadNearbyPlaces() {
    const places = getPlaces();
    const placesContainer = document.getElementById('nearby-places-container');
    
    if (!userLocation) {
        placesContainer.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">location_off</span>
                <h3>Konum bilgisi alınamadı</h3>
            </div>
        `;
        return;
    }

    // Calculate distances and filter by radius
    nearbyPlaces = places
        .map(place => {
            const distance = calculateDistance(
                userLocation.latitude,
                userLocation.longitude,
                place.latitude,
                place.longitude
            );
            return {
                ...place,
                distance
            };
        })
        .filter(place => place.distance <= currentRadius) // Filter by radius
        .sort((a, b) => a.distance - b.distance);

    // Update map
    if (typeof google !== 'undefined' && google.maps && nearbyPlaces.length > 0) {
        updateNearbyMap(nearbyPlaces, userLocation);
    }

    // Render places
    placesContainer.innerHTML = '';

    if (nearbyPlaces.length === 0) {
        placesContainer.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">location_off</span>
                <h3>Yakında yer bulunamadı</h3>
            </div>
        `;
        return;
    }

    // Render places
    const renderPromises = nearbyPlaces.map(async (place) => {
        const card = await renderPlaceCardAsync(place, {
            showDistance: true,
            distance: place.distance
        });
        return card;
    });
    
    Promise.all(renderPromises).then(cards => {
        cards.forEach(card => {
            placesContainer.appendChild(card);
        });
    });
}

export function setNearbyRadius(radius) {
    currentRadius = radius;
    
    // Update active button
    document.querySelectorAll('.radius-btn').forEach(btn => {
        btn.classList.remove('active');
        if (parseInt(btn.dataset.radius) === radius) {
            btn.classList.add('active');
        }
    });
    
    // Reload nearby places
    loadNearbyPlaces();
}

// Make function available globally
window.setNearbyRadius = setNearbyRadius;

// Make initNearbyPage available globally
window.initNearbyPage = initNearbyPage;

