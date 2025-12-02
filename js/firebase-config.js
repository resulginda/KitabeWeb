// Firebase Configuration
// Firebase is initialized in index.html and exposed as window.firebaseAuth, window.firebaseDb, window.firebaseStorage

// Export getters that ensure Firebase is ready
export function getAuth() {
    if (!window.firebaseReady || !window.firebaseAuth) {
        throw new Error('Firebase Auth not initialized yet. Please wait for Firebase to load.');
    }
    return window.firebaseAuth;
}

export function getDb() {
    if (!window.firebaseReady || !window.firebaseDb) {
        throw new Error('Firebase Firestore not initialized yet. Please wait for Firebase to load.');
    }
    return window.firebaseDb;
}

export function getStorage() {
    if (!window.firebaseReady || !window.firebaseStorage) {
        throw new Error('Firebase Storage not initialized yet. Please wait for Firebase to load.');
    }
    return window.firebaseStorage;
}

// Sync versions (for use in non-async contexts)
export function getAuthSync() {
    return getAuth();
}

export function getDbSync() {
    return getDb();
}

export function getStorageSync() {
    return getStorage();
}
