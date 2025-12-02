// Image Utilities
// Placeholder image - using the same image as React Native app
const PLACEHOLDER_IMAGE = './place_holder.png';

/**
 * URL'nin geçerli olup olmadığını kontrol eder
 */
function isValidImageUrl(url) {
    if (!url || typeof url !== 'string' || url.trim() === '') {
        return false;
    }
    
    // Wikimedia Commons wiki sayfa linklerini filtrele (resim URL'i değil)
    if (url.includes('commons.wikimedia.org/wiki/')) {
        return false;
    }
    
    // HTTP/HTTPS URL kontrolü
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        // Local file URI'ler geçerli (file://, content://, ph://)
        if (url.startsWith('file://') || url.startsWith('content://') || url.startsWith('ph://')) {
            return true;
        }
        return false;
    }
    
    return true;
}

/**
 * Place objesinden güvenli bir image URL döndürür
 * Eğer fotoğraf yoksa placeholder görsel kullanır
 */
export function getPlaceImageUrl(place) {
    if (!place) {
        return PLACEHOLDER_IMAGE;
    }

    // Önce photos array'inden ilk geçerli fotoğrafı bul
    if (Array.isArray(place.photos) && place.photos.length > 0) {
        for (const photo of place.photos) {
            let photoUrl = '';
            
            if (typeof photo === 'string' && photo.trim() !== '') {
                photoUrl = photo;
            } else if (typeof photo === 'object' && photo?.uri && photo.uri.trim() !== '') {
                photoUrl = photo.uri;
            } else if (typeof photo === 'object' && photo?.url && photo.url.trim() !== '') {
                photoUrl = photo.url;
            }
            
            // Geçerli URL ise kullan
            if (isValidImageUrl(photoUrl)) {
                return photoUrl;
            }
        }
    }

    // imageUrl varsa ve geçerliyse onu kullan
    if (place.imageUrl && typeof place.imageUrl === 'string' && isValidImageUrl(place.imageUrl)) {
        return place.imageUrl;
    }

    // Hiçbir fotoğraf yoksa placeholder kullan
    return PLACEHOLDER_IMAGE;
}

/**
 * Place objesinden image source object döndürür (React Native uyumlu)
 */
export function getPlaceImageSource(place) {
    return {
        uri: getPlaceImageUrl(place)
    };
}

