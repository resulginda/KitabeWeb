// Place Suggestion Utility Functions
import { getDbSync } from '../firebase-config.js';
import { 
    collection, 
    doc, 
    getDoc, 
    updateDoc, 
    setDoc, 
    runTransaction,
    serverTimestamp 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

/**
 * Categories array'lerini birleştirir (duplicate'leri kaldırır)
 */
export function mergeCategories(existingCategories, newCategories) {
    const existing = Array.isArray(existingCategories) ? existingCategories : [];
    const newOnes = Array.isArray(newCategories) ? newCategories : [];
    return [...new Set([...existing, ...newOnes])];
}

/**
 * Place değişikliklerini mevcut place'e uygular
 */
export function applyPlaceChanges(existingPlace, changes) {
    const updated = {
        ...existingPlace,
        updatedAt: serverTimestamp(),
    };

    // Categories merge et
    if (changes.category !== undefined) {
        updated.category = mergeCategories(existingPlace.category, changes.category);
    }

    // Diğer alanları override et
    if (changes.name !== undefined) updated.name = changes.name;
    if (changes.city !== undefined) updated.city = changes.city;
    if (changes.district !== undefined) updated.district = changes.district;
    if (changes.description !== undefined) updated.description = changes.description;
    if (changes.latitude !== undefined) updated.latitude = changes.latitude;
    if (changes.longitude !== undefined) updated.longitude = changes.longitude;
    if (changes.story !== undefined) updated.story = changes.story;
    if (changes.visitTips !== undefined) updated.visitTips = changes.visitTips;
    if (changes.period !== undefined) updated.period = changes.period;
    if (changes.isUnesco !== undefined) updated.isUnesco = changes.isUnesco;
    if (changes.imageUrl !== undefined) updated.imageUrl = changes.imageUrl;
    if (changes.photos !== undefined) {
        updated.photos = Array.isArray(changes.photos) 
            ? changes.photos.map(p => typeof p === 'string' ? p : p.uri)
            : [];
    }

    return updated;
}

/**
 * Place suggestion'ı admin onayıyla onayla
 */
export async function approvePlaceSuggestion(suggestionId, adminId, adminName, adminNote) {
    try {
        const db = getDbSync();
        const suggestionRef = doc(db, 'placeSuggestions', suggestionId);
        
        await runTransaction(db, async (transaction) => {
            // Suggestion dokümanını oku
            const suggestionDoc = await transaction.get(suggestionRef);
            if (!suggestionDoc.exists()) {
                throw new Error('Suggestion bulunamadı');
            }

            const suggestion = suggestionDoc.data();
            
            if (suggestion.status !== 'editor_approved') {
                throw new Error('Suggestion editör onayı bekliyor');
            }

            // EDIT tipindeyse target place'i de oku
            let existingPlace = null;
            
            if (suggestion.type === 'EDIT' && suggestion.targetPlaceId) {
                const targetPlaceRef = doc(db, 'places', suggestion.targetPlaceId);
                const targetPlaceDoc = await transaction.get(targetPlaceRef);
                
                if (!targetPlaceDoc.exists()) {
                    throw new Error(`Hedef place bulunamadı (ID: ${suggestion.targetPlaceId})`);
                }

                existingPlace = { 
                    id: targetPlaceDoc.id, 
                    ...targetPlaceDoc.data() 
                };
            }

            // Suggestion status'unu güncelle
            transaction.update(suggestionRef, {
                status: 'admin_approved',
                adminId,
                adminName,
                adminNote: adminNote || null,
                adminApprovedAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            });

            // Type'a göre işlem yap
            if (suggestion.type === 'NEW') {
                // Yeni place oluştur
                const newPlaceRef = doc(collection(db, 'places'));
                const newPlace = {
                    name: suggestion.changes.name || '',
                    city: suggestion.changes.city || '',
                    district: suggestion.changes.district || '',
                    category: suggestion.changes.category || [],
                    description: suggestion.changes.description || '',
                    latitude: suggestion.changes.latitude || 0,
                    longitude: suggestion.changes.longitude || 0,
                    story: suggestion.changes.story,
                    visitTips: suggestion.changes.visitTips,
                    period: suggestion.changes.period,
                    isUnesco: suggestion.changes.isUnesco || false,
                    imageUrl: suggestion.changes.imageUrl,
                    photos: Array.isArray(suggestion.changes.photos)
                        ? suggestion.changes.photos.map(p => typeof p === 'string' ? p : p.uri)
                        : [],
                    status: 'published',
                    createdBy: suggestion.createdBy.id,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                };
                transaction.set(newPlaceRef, newPlace);
            } else if (suggestion.type === 'EDIT' && suggestion.targetPlaceId && existingPlace) {
                // Mevcut place'i güncelle
                const targetPlaceRef = doc(db, 'places', suggestion.targetPlaceId);
                const updatedPlace = applyPlaceChanges(existingPlace, suggestion.changes);
                updatedPlace.status = 'published';
                transaction.update(targetPlaceRef, updatedPlace);
            } else {
                throw new Error('Geçersiz suggestion tipi veya targetPlaceId eksik');
            }
        });

        return { success: true };
    } catch (error) {
        console.error('[approvePlaceSuggestion] Hata:', error);
        return { 
            success: false, 
            error: error.message || 'Bilinmeyen hata' 
        };
    }
}

/**
 * Place suggestion'ı reddet
 */
export async function rejectPlaceSuggestion(suggestionId, adminId, adminName, rejectionNote) {
    try {
        const db = getDbSync();
        const suggestionRef = doc(db, 'placeSuggestions', suggestionId);
        await updateDoc(suggestionRef, {
            status: 'rejected',
            adminId,
            adminName,
            adminNote: rejectionNote || null,
            rejectedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        });
        return { success: true };
    } catch (error) {
        console.error('[rejectPlaceSuggestion] Hata:', error);
        return { 
            success: false, 
            error: error.message || 'Bilinmeyen hata' 
        };
    }
}

/**
 * Place suggestion'ı editör onayına gönder
 */
export async function approvePlaceSuggestionByEditor(suggestionId, editorId, editorName, editorNote) {
    try {
        const db = getDbSync();
        const suggestionRef = doc(db, 'placeSuggestions', suggestionId);
        await updateDoc(suggestionRef, {
            status: 'editor_approved',
            editorId,
            editorName,
            editorNote: editorNote || null,
            editorApprovedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        });
        return { success: true };
    } catch (error) {
        console.error('[approvePlaceSuggestionByEditor] Hata:', error);
        return { 
            success: false, 
            error: error.message || 'Bilinmeyen hata' 
        };
    }
}

