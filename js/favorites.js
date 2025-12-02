// Favorites Service
import { getAuthSync, getDbSync } from './firebase-config.js';
import { 
    collection, 
    query, 
    where, 
    getDocs, 
    onSnapshot,
    addDoc,
    deleteDoc,
    doc
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

let favorites = []; // Array of place objects
let favoriteIds = []; // Array of place IDs
let favoritesListener = null;
let placesListener = null;

export function initFavorites() {
    try {
        const auth = getAuthSync();
        const db = getDbSync();
        const user = auth.currentUser;
        
        if (!user) {
            favorites = [];
            favoriteIds = [];
            return;
        }

        // Clean up previous listener
        if (favoritesListener) {
            favoritesListener();
        }

        // Listen for favorites changes
        const q = query(
            collection(db, 'favorites'),
            where('userId', '==', user.uid)
        );

        favoritesListener = onSnapshot(q, async (snapshot) => {
            favoriteIds = [];
            snapshot.forEach((doc) => {
                favoriteIds.push(doc.data().placeId);
            });
            
            // Load place objects for favorite IDs
            if (favoriteIds.length > 0) {
                const { getPlaces } = await import('./places.js');
                const allPlaces = getPlaces();
                favorites = allPlaces.filter(p => favoriteIds.includes(p.id));
            } else {
                favorites = [];
            }
            
            console.log('Favorites loaded:', favorites.length);
            
            // Update favorites page if it's active
            if (window.initFavoritesPage) {
                window.initFavoritesPage();
            }
        }, (error) => {
            console.error('Error loading favorites:', error);
        });
    } catch (error) {
        console.error('Error initializing favorites:', error);
        favorites = [];
        favoriteIds = [];
    }
}

export function getFavorites() {
    return favorites; // Return place objects
}

export function getFavoriteIds() {
    return favoriteIds; // Return place IDs
}

export function isFavorite(placeId) {
    return favoriteIds.includes(placeId);
}

export async function addToFavorites(placeId) {
    try {
        const auth = getAuthSync();
        const db = getDbSync();
        const user = auth.currentUser;
        
        if (!user) {
            throw new Error('Kullanıcı giriş yapmamış');
        }

        // Check if already favorite
        const q = query(
            collection(db, 'favorites'),
            where('userId', '==', user.uid),
            where('placeId', '==', placeId)
        );
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
            // Already favorite, remove it
            const favoriteDoc = snapshot.docs[0];
            await deleteDoc(doc(db, 'favorites', favoriteDoc.id));
            return false;
        } else {
            // Add to favorites
            await addDoc(collection(db, 'favorites'), {
                userId: user.uid,
                placeId: placeId,
                createdAt: new Date()
            });
            return true;
        }
    } catch (error) {
        console.error('Error toggling favorite:', error);
        throw error;
    }
}

export async function removeFromFavorites(placeId) {
    try {
        const auth = getAuthSync();
        const db = getDbSync();
        const user = auth.currentUser;
        
        if (!user) {
            throw new Error('Kullanıcı giriş yapmamış');
        }

        const q = query(
            collection(db, 'favorites'),
            where('userId', '==', user.uid),
            where('placeId', '==', placeId)
        );
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
            const favoriteDoc = snapshot.docs[0];
            await deleteDoc(doc(db, 'favorites', favoriteDoc.id));
        }
    } catch (error) {
        console.error('Error removing favorite:', error);
        throw error;
    }
}

export async function removeManyFromFavorites(placeIds) {
    try {
        const auth = getAuthSync();
        const db = getDbSync();
        const user = auth.currentUser;
        
        if (!user) {
            throw new Error('Kullanıcı giriş yapmamış');
        }

        for (const placeId of placeIds) {
            const q = query(
                collection(db, 'favorites'),
                where('userId', '==', user.uid),
                where('placeId', '==', placeId)
            );
            const snapshot = await getDocs(q);
            
            if (!snapshot.empty) {
                const favoriteDoc = snapshot.docs[0];
                await deleteDoc(doc(db, 'favorites', favoriteDoc.id));
            }
        }
    } catch (error) {
        console.error('Error removing favorites:', error);
        throw error;
    }
}

export async function clearFavorites() {
    try {
        const auth = getAuthSync();
        const db = getDbSync();
        const user = auth.currentUser;
        
        if (!user) {
            throw new Error('Kullanıcı giriş yapmamış');
        }

        const q = query(
            collection(db, 'favorites'),
            where('userId', '==', user.uid)
        );
        const snapshot = await getDocs(q);
        
        const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
        await Promise.all(deletePromises);
    } catch (error) {
        console.error('Error clearing favorites:', error);
        throw error;
    }
}

// Make functions available globally
window.getFavorites = getFavorites;
window.isFavorite = isFavorite;
window.addToFavorites = addToFavorites;
window.removeFromFavorites = removeFromFavorites;
