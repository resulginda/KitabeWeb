// Google Maps Service
let nearbyMap = null;
let detailMap = null;
let nearbyMarkers = [];
let detailMarker = null;

// Check if Google Maps is loaded
function checkGoogleMaps() {
    if (typeof google === 'undefined' || !google.maps) {
        console.warn('Google Maps API not loaded yet');
        return false;
    }
    return true;
}

// Initialize nearby map
export function initNearbyMap() {
    const mapContainer = document.getElementById('nearby-map');
    if (!mapContainer || nearbyMap) return;
    
    if (!checkGoogleMaps()) {
        console.error('Google Maps API not available');
        return;
    }

    nearbyMap = new google.maps.Map(mapContainer, {
        center: { lat: 39.0, lng: 34.5 }, // Turkey center
        zoom: 6,
        styles: [
            {
                featureType: 'poi',
                elementType: 'labels',
                stylers: [{ visibility: 'off' }]
            }
        ]
    });
}

// Detail map zoom level
let detailMapZoomLevel = 15;

// Initialize detail map
export function initDetailMap(latitude, longitude, zoom = 15, allowLocationEdit = false) {
    const mapContainer = document.getElementById('detail-map');
    if (!mapContainer) return;
    
    if (!checkGoogleMaps()) {
        console.error('Google Maps API not available');
        return;
    }

    // Remove existing map if any
    if (detailMap) {
        detailMap = null;
    }

    detailMapZoomLevel = zoom;

    detailMap = new google.maps.Map(mapContainer, {
        center: { lat: latitude, lng: longitude },
        zoom: zoom,
        styles: [
            {
                featureType: 'poi',
                elementType: 'labels',
                stylers: [{ visibility: 'off' }]
            }
        ],
        zoomControl: false, // We'll use custom zoom buttons
        streetViewControl: false,
        fullscreenControl: false
    });

    // Add marker
    if (detailMarker) {
        detailMarker.setMap(null);
    }
    
    detailMarker = new google.maps.Marker({
        position: { lat: latitude, lng: longitude },
        map: detailMap,
        title: 'Yer Konumu',
        animation: google.maps.Animation.DROP,
        draggable: allowLocationEdit
    });
    
    // Store for global access
    window.detailMapMarker = detailMarker;
    window.detailMapAllowEdit = allowLocationEdit;
    
    // If location editing is allowed, add click listener
    if (allowLocationEdit) {
        detailMap.addListener('click', (e) => {
            const newLat = e.latLng.lat();
            const newLng = e.latLng.lng();
            
            // Update marker position
            detailMarker.setPosition({ lat: newLat, lng: newLng });
            
            // Store new coordinates for suggestion
            window.detailMapNewLat = newLat;
            window.detailMapNewLng = newLng;
        });
        
        // Also handle marker drag
        detailMarker.addListener('dragend', (e) => {
            const newLat = e.latLng.lat();
            const newLng = e.latLng.lng();
            
            window.detailMapNewLat = newLat;
            window.detailMapNewLng = newLng;
        });
    }
}

// Update detail map zoom
export function updateDetailMapZoom(delta) {
    if (!detailMap) return;
    
    // Convert delta (0.01-0.5) to zoom level (approximately)
    // delta 0.04 ≈ zoom 15, delta 0.01 ≈ zoom 18, delta 0.5 ≈ zoom 10
    const zoom = Math.max(10, Math.min(18, 15 - Math.log10(delta / 0.04) * 2));
    detailMapZoomLevel = zoom;
    detailMap.setZoom(zoom);
}

// Update nearby map with places
export function updateNearbyMap(places, userLocation) {
    if (!nearbyMap) {
        initNearbyMap();
    }

    // Clear existing markers
    nearbyMarkers.forEach(marker => marker.setMap(null));
    nearbyMarkers = [];

    if (places.length === 0) return;

    // Add markers for places
    places.forEach(place => {
        const marker = new google.maps.Marker({
            position: { lat: place.latitude, lng: place.longitude },
            map: nearbyMap,
            title: place.name,
            icon: {
                url: 'http://maps.google.com/mapfiles/ms/icons/red-dot.png'
            }
        });

        const infoWindow = new google.maps.InfoWindow({
            content: `
                <div style="padding: 8px;">
                    <strong>${place.name}</strong><br>
                    ${place.city} / ${place.district}
                </div>
            `
        });

        marker.addListener('click', () => {
            infoWindow.open(nearbyMap, marker);
            // Navigate to detail
            if (window.showPlaceDetail) {
                window.showPlaceDetail(place.id);
            }
        });

        nearbyMarkers.push(marker);
    });

    // Fit bounds to show all markers
    if (places.length > 0) {
        const bounds = new google.maps.LatLngBounds();
        
        // Add user location if available
        if (userLocation) {
            bounds.extend(new google.maps.LatLng(userLocation.latitude, userLocation.longitude));
        }
        
        places.forEach(place => {
            bounds.extend(new google.maps.LatLng(place.latitude, place.longitude));
        });
        
        nearbyMap.fitBounds(bounds);
    }
}

// Home map functions
let homeMap = null;
let homeMarkers = [];

export function initHomeMap() {
    const mapContainer = document.getElementById('home-map');
    if (!mapContainer || homeMap) return;
    
    if (!checkGoogleMaps()) {
        console.error('Google Maps API not available');
        return;
    }

    homeMap = new google.maps.Map(mapContainer, {
        center: { lat: 39.0, lng: 34.5 }, // Turkey center
        zoom: 6,
        styles: [
            {
                featureType: 'poi',
                elementType: 'labels',
                stylers: [{ visibility: 'off' }]
            }
        ]
    });
}

export function updateHomeMap(places) {
    if (!homeMap) {
        initHomeMap();
    }

    // Clear existing markers
    homeMarkers.forEach(marker => marker.setMap(null));
    homeMarkers = [];

    if (places.length === 0) return;

    // Add markers for places with valid coordinates
    const validPlaces = places.filter(p => 
        typeof p.latitude === 'number' && 
        typeof p.longitude === 'number' &&
        p.latitude !== 0 && 
        p.longitude !== 0
    );

    validPlaces.forEach(place => {
        const marker = new google.maps.Marker({
            position: { lat: place.latitude, lng: place.longitude },
            map: homeMap,
            title: place.name,
            animation: google.maps.Animation.DROP
        });

        marker.addListener('click', () => {
            // Show info window or navigate to detail
            if (window.showPlaceDetail) {
                window.showPlaceDetail(place.id);
            }
        });

        homeMarkers.push(marker);
    });

    // Fit bounds to show all markers
    if (validPlaces.length > 0) {
        const bounds = new google.maps.LatLngBounds();
        validPlaces.forEach(place => {
            bounds.extend(new google.maps.LatLng(place.latitude, place.longitude));
        });
        
        if (validPlaces.length === 1) {
            homeMap.setCenter({ lat: validPlaces[0].latitude, lng: validPlaces[0].longitude });
            homeMap.setZoom(12);
        } else {
            homeMap.fitBounds(bounds);
        }
    }
}

// Detail map zoom functions
export function zoomInDetailMap() {
    if (!detailMap || !checkGoogleMaps()) {
        console.warn('Detail map not available for zoom');
        return;
    }
    detailMapZoomLevel = Math.min(detailMapZoomLevel + 1, 20);
    detailMap.setZoom(detailMapZoomLevel);
}

export function zoomOutDetailMap() {
    if (!detailMap || !checkGoogleMaps()) {
        console.warn('Detail map not available for zoom');
        return;
    }
    detailMapZoomLevel = Math.max(detailMapZoomLevel - 1, 1);
    detailMap.setZoom(detailMapZoomLevel);
}

// Make functions available globally
window.initNearbyMap = initNearbyMap;
window.initDetailMap = initDetailMap;
window.updateNearbyMap = updateNearbyMap;
window.initHomeMap = initHomeMap;
window.updateHomeMap = updateHomeMap;
window.zoomInDetailMap = zoomInDetailMap;
window.zoomOutDetailMap = zoomOutDetailMap;

