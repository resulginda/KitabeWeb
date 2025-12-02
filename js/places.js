// Places Service
import { getDbSync } from './firebase-config.js';
import { 
    collection, 
    query, 
    where, 
    getDocs, 
    onSnapshot,
    doc,
    getDoc,
    addDoc,
    updateDoc,
    deleteDoc,
    serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

let places = [];
let placesListener = null;

export async function initPlaces() {
    try {
        const db = getDbSync();
        // Listen for places changes
        const q = query(collection(db, 'places'));
        
        // Clean up previous listener
        if (placesListener) {
            placesListener();
        }
        
        placesListener = onSnapshot(q, (snapshot) => {
            places = [];
            snapshot.forEach((doc) => {
                places.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            console.log('Places loaded:', places.length);
            // Trigger UI update for all pages
            if (window.initHomePage) {
                window.initHomePage();
            }
            if (window.initListPage) {
                window.initListPage();
            }
            if (window.initNearbyPage) {
                window.initNearbyPage();
            }
        }, (error) => {
            console.error('Error loading places:', error);
        });
    } catch (error) {
        console.error('Error initializing places:', error);
    }
}

export function getPlaces() {
    return places;
}

export async function refreshPlaces() {
    try {
        const db = getDbSync();
        const q = query(collection(db, 'places'));
        const snapshot = await getDocs(q);
        
        places = [];
        snapshot.forEach((doc) => {
            places.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        console.log('Places refreshed:', places.length);
        return places;
    } catch (error) {
        console.error('Error refreshing places:', error);
        throw error;
    }
}

export function getPlaceById(placeId) {
    return places.find(p => p.id === placeId);
}

export function filterPlaces(filters) {
    // Use provided places array or default to all places
    const placesToFilter = filters.places || places;
    let filtered = [...placesToFilter];

    if (filters.city) {
        filtered = filtered.filter(p => p.city === filters.city);
    }

    if (filters.district) {
        filtered = filtered.filter(p => p.district === filters.district);
    }

    if (filters.categories && filters.categories.length > 0) {
        filtered = filtered.filter(p => 
            p.category && p.category.some(cat => filters.categories.includes(cat))
        );
    }

    if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        filtered = filtered.filter(p => 
            p.name.toLowerCase().includes(searchLower) ||
            p.city.toLowerCase().includes(searchLower) ||
            p.district.toLowerCase().includes(searchLower) ||
            (p.category && p.category.join(',').toLowerCase().includes(searchLower)) ||
            (p.description && p.description.toLowerCase().includes(searchLower))
        );
    }

    return filtered;
}

export async function getPlaceByIdFromDB(placeId) {
    try {
        const db = getDbSync();
        const placeDoc = await getDoc(doc(db, 'places', placeId));
        if (placeDoc.exists()) {
            return {
                id: placeDoc.id,
                ...placeDoc.data()
            };
        }
        return null;
    } catch (error) {
        console.error('Error getting place:', error);
        return null;
    }
}

// Make functions available globally
window.getPlaces = getPlaces;
window.getPlaceById = getPlaceById;
window.filterPlaces = filterPlaces;
