// Route Service
let routePlaces = [];

// Load route from localStorage
export function loadRoute() {
    try {
        const saved = localStorage.getItem('kitabe_route');
        if (saved) {
            routePlaces = JSON.parse(saved);
        }
    } catch (error) {
        console.error('Error loading route:', error);
        routePlaces = [];
    }
}

// Save route to localStorage
function saveRoute() {
    try {
        localStorage.setItem('kitabe_route', JSON.stringify(routePlaces));
    } catch (error) {
        console.error('Error saving route:', error);
    }
}

// Initialize route
export function initRoute() {
    loadRoute();
}

// Get route places
export function getRoutePlaces() {
    return routePlaces;
}

// Check if place is in route
export function isInRoute(placeId) {
    return routePlaces.some(p => p.id === placeId);
}

// Add place to route
export function addToRoute(place) {
    // Check if already in route
    if (routePlaces.find(p => p.id === place.id)) {
        return false;
    }

    // Validate coordinates
    if (!place.latitude || !place.longitude) {
        console.error('Place missing coordinates');
        return false;
    }

    routePlaces.push({
        id: place.id,
        name: place.name,
        latitude: place.latitude,
        longitude: place.longitude,
        city: place.city,
        district: place.district
    });
    
    saveRoute();
    
    // Trigger UI update
    if (window.updateRouteUI) {
        window.updateRouteUI();
    }
    
    return true;
}

// Remove place from route
export function removeFromRoute(placeId) {
    routePlaces = routePlaces.filter(p => p.id !== placeId);
    saveRoute();
    
    // Trigger UI update
    if (window.updateRouteUI) {
        window.updateRouteUI();
    }
}

// Clear route
export function clearRoute() {
    routePlaces = [];
    saveRoute();
    
    // Trigger UI update
    if (window.updateRouteUI) {
        window.updateRouteUI();
    }
}

// Calculate total distance
export function calculateRouteDistance(userLocation) {
    if (routePlaces.length === 0) return 0;
    
    let totalDistance = 0;
    let currentLocation = userLocation;
    
    // Sort places by distance from current location (greedy algorithm)
    const sortedPlaces = [...routePlaces].sort((a, b) => {
        if (!currentLocation) return 0;
        const distA = calculateDistance(
            currentLocation.latitude,
            currentLocation.longitude,
            a.latitude,
            a.longitude
        );
        const distB = calculateDistance(
            currentLocation.latitude,
            currentLocation.longitude,
            b.latitude,
            b.longitude
        );
        return distA - distB;
    });
    
    // Calculate distance
    for (const place of sortedPlaces) {
        if (currentLocation) {
            totalDistance += calculateDistance(
                currentLocation.latitude,
                currentLocation.longitude,
                place.latitude,
                place.longitude
            );
        }
        currentLocation = {
            latitude: place.latitude,
            longitude: place.longitude
        };
    }
    
    return totalDistance;
}

// Haversine distance calculation
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

// Generate Google Maps URL
export function generateGoogleMapsRoute(userLocation) {
    if (routePlaces.length === 0) return null;
    
    // Sort places by distance (greedy algorithm)
    let sortedPlaces = [...routePlaces];
    if (userLocation) {
        sortedPlaces = sortedPlaces.sort((a, b) => {
            const distA = calculateDistance(
                userLocation.latitude,
                userLocation.longitude,
                a.latitude,
                a.longitude
            );
            const distB = calculateDistance(
                userLocation.latitude,
                userLocation.longitude,
                b.latitude,
                b.longitude
            );
            return distA - distB;
        });
    }
    
    // Build Google Maps URL
    let url = 'https://www.google.com/maps/dir/';
    
    if (userLocation) {
        url += `${userLocation.latitude},${userLocation.longitude}/`;
    }
    
    sortedPlaces.forEach((place, index) => {
        url += `${place.latitude},${place.longitude}`;
        if (index < sortedPlaces.length - 1) {
            url += '/';
        }
    });
    
    return url;
}

// Make functions available globally
window.getRoutePlaces = getRoutePlaces;
window.addToRoute = addToRoute;
window.removeFromRoute = removeFromRoute;
window.clearRoute = clearRoute;
window.calculateRouteDistance = calculateRouteDistance;
window.generateGoogleMapsRoute = generateGoogleMapsRoute;
window.isInRoute = isInRoute;

