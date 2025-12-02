// Detail Page
import { getPlaceById, getPlaceByIdFromDB } from '../places.js';
import { addToRoute } from '../route.js';
import { addToFavorites, isFavorite } from '../favorites.js';
import { initDetailMap, updateDetailMapZoom } from '../map.js';
import { formatDate } from '../utils.js';
import { getCurrentUser, isAuthenticated, isEditor, isAdmin } from '../auth.js';
import { openModal, closeModal } from '../utils.js';
import { getPlaceImageUrl } from '../utils/imageUtils.js';
import { getDbSync, getStorageSync } from '../firebase-config.js';
import { collection, addDoc, serverTimestamp, query, where, getDocs, doc, updateDoc, deleteDoc } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { navigateToPage } from '../navigation.js';

export async function showPlaceDetail(placeId) {
    const modal = document.getElementById('modal-detail');
    const content = document.getElementById('detail-content');
    
    if (!modal || !content) return;

    // Show loading
    content.innerHTML = '<div class="text-center">Yükleniyor...</div>';

    // Open modal
    openModal('modal-detail');

    // Load place data
    let place = getPlaceById(placeId);
    if (!place) {
        place = await getPlaceByIdFromDB(placeId);
    }

    if (!place) {
        content.innerHTML = '<div class="text-center">Yer bulunamadı</div>';
        return;
    }
    
    // Store current place ID for image gallery
    window.currentDetailPlaceId = placeId;

    // Check if in route
    const { isInRoute } = await import('../route.js');
    const inRoute = isInRoute(placeId);
    const favorite = isFavorite(placeId);

    // Get all images
    const images = getPlaceImages(place);
    const mainImage = images.length > 0 ? images[0] : getPlaceImageUrl(place);

    // Render detail
    content.innerHTML = `
        <div class="detail-header">
            <h1 class="detail-title">${place.name}</h1>
            <div class="detail-location">
                <span class="material-icons">location_on</span>
                <span>${place.city} / ${place.district}</span>
            </div>
            ${place.category && place.category.length > 0 ? `
                <div class="detail-tags">
                    ${place.category.map(cat => `<span class="place-tag">${cat}</span>`).join('')}
                </div>
            ` : ''}
        </div>
        
        <!-- Image Gallery -->
        <div class="detail-image-gallery">
            ${images.length > 0 ? `
                <div class="detail-image-main" onclick="openImageGallery(0)">
                    <img src="${mainImage}" alt="${place.name}" class="detail-image" 
                         onerror="this.src='./place_holder.png'">
                    ${images.length > 1 ? `
                        <div class="image-gallery-indicator">
                            <span class="material-icons">collections</span>
                            <span>${images.length} fotoğraf</span>
                        </div>
                    ` : ''}
                </div>
                ${images.length > 1 ? `
                    <div class="detail-image-thumbnails">
                        ${images.slice(0, 5).map((img, idx) => `
                            <img src="${img}" alt="Fotoğraf ${idx + 1}" 
                                 class="thumbnail-image ${idx === 0 ? 'active' : ''}"
                                 onclick="openImageGallery(${idx})"
                                 onerror="this.src='./place_holder.png'">
                        `).join('')}
                        ${images.length > 5 ? `<div class="thumbnail-more">+${images.length - 5}</div>` : ''}
                    </div>
                ` : ''}
            ` : `
                <img src="${getPlaceImageUrl(place)}" alt="${place.name}" class="detail-image">
            `}
        </div>
        
        <div class="detail-section">
            <h3>Açıklama</h3>
            <p>${place.description || 'Açıklama bulunmamaktadır.'}</p>
        </div>
        
        ${place.story ? `
            <div class="detail-section">
                <h3>Hikaye</h3>
                <p>${place.story}</p>
            </div>
        ` : ''}
        
        ${place.visitTips && place.visitTips.length > 0 ? `
            <div class="detail-section">
                <h3>Ziyaret İpuçları</h3>
                <ul style="padding-left: 20px;">
                    ${place.visitTips.map(tip => `<li style="margin-bottom: 8px;">${tip}</li>`).join('')}
                </ul>
            </div>
        ` : ''}
        
        ${place.period ? `
            <div class="detail-section">
                <h3>Dönem</h3>
                <p>${place.period}</p>
            </div>
        ` : ''}
        
        ${place.isUnesco ? `
            <div class="detail-section">
                <span class="place-tag" style="background: #FFD700; color: #000;">UNESCO Dünya Mirası</span>
            </div>
        ` : ''}
        
        <!-- Map with Zoom Controls -->
        <div class="detail-section" style="margin-top: 24px;">
            <h3>Konum</h3>
            ${isAuthenticated() && !isEditor() ? `
                <p style="font-size: 12px; color: var(--color-subtext); margin-bottom: 8px;">
                    <span class="material-icons" style="font-size: 16px; vertical-align: middle;">info</span>
                    Haritaya tıklayarak konumu değiştirebilir ve düzenleme önerisi gönderebilirsiniz
                </p>
            ` : ''}
            <div id="detail-map" class="map-container" style="position: relative; margin-top: 12px;">
                <div class="map-zoom-controls">
                    <button class="map-zoom-btn" onclick="zoomInDetailMap()" title="Yakınlaştır">
                        <span class="material-icons">add</span>
                    </button>
                    <button class="map-zoom-btn" onclick="zoomOutDetailMap()" title="Uzaklaştır">
                        <span class="material-icons">remove</span>
                    </button>
                </div>
            </div>
        </div>
        
        <div class="detail-actions">
            <button class="btn btn-primary" onclick="handleAddToRoute('${place.id}')" ${inRoute ? 'disabled' : ''}>
                <span class="material-icons">${inRoute ? 'check' : 'add'}</span>
                ${inRoute ? 'Rotada' : 'Rotaya Ekle'}
            </button>
            ${isAuthenticated() ? `
                <button class="btn btn-secondary" onclick="handleToggleFavorite('${place.id}')">
                    <span class="material-icons">${favorite ? 'favorite' : 'favorite_border'}</span>
                    ${favorite ? 'Favorilerden Çıkar' : 'Favorilere Ekle'}
                </button>
            ` : ''}
            ${isAuthenticated() && !isEditor() ? `
                <button class="btn btn-secondary" onclick="handleSuggestEdit('${place.id}')">
                    <span class="material-icons">edit</span>
                    Düzenleme Öner
                </button>
            ` : ''}
            ${isEditor() ? `
                <button class="btn btn-secondary" onclick="handleEditPlace('${place.id}')">
                    <span class="material-icons">edit</span>
                    Düzenle
                </button>
            ` : ''}
            ${isAdmin() ? `
                <button class="btn btn-secondary" onclick="handleDeletePlace('${place.id}')" style="background: rgba(255, 87, 34, 0.1); color: var(--color-highlight);">
                    <span class="material-icons">delete</span>
                    Sil
                </button>
            ` : ''}
        </div>
    `;

    // Initialize map (allow location edit for authenticated non-editor users)
    const allowLocationEdit = isAuthenticated() && !isEditor();
    const initDetailMapWhenReady = () => {
        if (typeof google !== 'undefined' && google.maps) {
            initDetailMap(place.latitude, place.longitude, 15, allowLocationEdit);
        } else if (window.googleMapsReady) {
            setTimeout(() => {
                if (typeof google !== 'undefined' && google.maps) {
                    initDetailMap(place.latitude, place.longitude, 15, allowLocationEdit);
                }
            }, 100);
        }
    };
    
    if (typeof google !== 'undefined' && google.maps) {
        initDetailMapWhenReady();
    } else {
        // Wait for Google Maps
        const originalInitGoogleMaps = window.initGoogleMaps;
        window.initGoogleMaps = function() {
            if (originalInitGoogleMaps) {
                originalInitGoogleMaps();
            }
            setTimeout(initDetailMapWhenReady, 100);
        };
        
        // Also check periodically
        let checkCount = 0;
        const checkInterval = setInterval(() => {
            checkCount++;
            if (typeof google !== 'undefined' && google.maps) {
                clearInterval(checkInterval);
                initDetailMapWhenReady();
            } else if (checkCount > 50) {
                clearInterval(checkInterval);
            }
        }, 100);
    }
    
    // Store place data for location edit
    if (allowLocationEdit) {
        window.currentDetailPlace = place;
        window.detailMapNewLat = place.latitude;
        window.detailMapNewLng = place.longitude;
    }
}

function handleAddToRoute(placeId) {
    const place = getPlaceById(placeId);
    if (place) {
        addToRoute(place);
        // Update UI
        showPlaceDetail(placeId);
    }
}

async function handleToggleFavorite(placeId) {
    if (!isAuthenticated()) {
        openModal('modal-login');
        return;
    }
    
    try {
        await addToFavorites(placeId);
        // Update UI
        showPlaceDetail(placeId);
    } catch (error) {
        alert('Hata: ' + error.message);
    }
}

async function handleSuggestEdit(placeId) {
    if (!isAuthenticated()) {
        openModal('modal-login');
        return;
    }
    
    // Get new location if user clicked on map
    const newLat = window.detailMapNewLat;
    const newLng = window.detailMapNewLng;
    const place = window.currentDetailPlace;
    
    // Navigate to suggestion page with edit mode and new location if changed
    navigateToPage('suggestion', { 
        placeId: placeId, 
        mode: 'edit',
        newLat: newLat !== place?.latitude ? newLat : null,
        newLng: newLng !== place?.longitude ? newLng : null
    });
    closeModal('modal-detail');
}

async function handleEditPlace(placeId) {
    if (!isEditor() && !isAdmin()) {
        alert('Bu işlem için yetkiniz yok');
        return;
    }
    
    // Navigate to admin panel or editor panel to edit
    if (isAdmin()) {
        navigateToPage('admin-panel', { editPlaceId: placeId });
    } else {
        navigateToPage('editor-panel', { editPlaceId: placeId });
    }
    closeModal('modal-detail');
}

async function handleDeletePlace(placeId) {
    if (!isAdmin()) {
        alert('Bu işlem için admin yetkisi gereklidir');
        return;
    }
    
    if (!confirm('Bu yeri silmek istediğinize emin misiniz? Bu işlem geri alınamaz.')) {
        return;
    }
    
    try {
        const db = getDbSync();
        await deleteDoc(doc(db, 'places', placeId));
        alert('Yer başarıyla silindi');
        closeModal('modal-detail');
        
        // Refresh places list
        if (window.initHomePage) window.initHomePage();
        if (window.initListPage) window.initListPage();
        if (window.initAdminPanelPage) window.initAdminPanelPage();
    } catch (error) {
        console.error('Delete place error:', error);
        alert('Yer silinirken bir hata oluştu: ' + error.message);
    }
}

// Image gallery functions
function getPlaceImages(place) {
    const images = [];
    
    // Get photos array
    if (Array.isArray(place.photos) && place.photos.length > 0) {
        place.photos.forEach(photo => {
            let photoUrl = '';
            if (typeof photo === 'string' && photo.trim() !== '') {
                photoUrl = photo;
            } else if (typeof photo === 'object' && photo?.uri && photo.uri.trim() !== '') {
                photoUrl = photo.uri;
            } else if (typeof photo === 'object' && photo?.url && photo.url.trim() !== '') {
                photoUrl = photo.url;
            }
            
            // Filter out invalid URLs
            if (photoUrl && photoUrl.startsWith('http') && !photoUrl.includes('commons.wikimedia.org/wiki/')) {
                images.push(photoUrl);
            }
        });
    }
    
    // Add imageUrl if not already in photos
    if (place.imageUrl && typeof place.imageUrl === 'string' && 
        place.imageUrl.startsWith('http') && 
        !images.includes(place.imageUrl) &&
        !place.imageUrl.includes('commons.wikimedia.org/wiki/')) {
        images.unshift(place.imageUrl); // Add to beginning
    }
    
    return images;
}

let currentImageGallery = [];
let currentImageIndex = 0;

function openImageGallery(index) {
    const modal = document.getElementById('modal-image-gallery');
    if (!modal) return;
    
    const place = getPlaceById(window.currentDetailPlaceId);
    if (!place) return;
    
    currentImageGallery = getPlaceImages(place);
    if (currentImageGallery.length === 0) {
        currentImageGallery = ['./place_holder.png'];
    }
    currentImageIndex = index;
    
    const galleryContent = document.getElementById('image-gallery-content');
    if (galleryContent) {
        galleryContent.innerHTML = `
            <div class="image-gallery-main">
                <img src="${currentImageGallery[currentImageIndex]}" 
                     alt="Fotoğraf ${currentImageIndex + 1}" 
                     id="gallery-main-image"
                     onerror="this.src='./place_holder.png'">
                ${currentImageGallery.length > 1 ? `
                    <button class="gallery-nav-btn gallery-prev" onclick="navigateGallery(-1)">
                        <span class="material-icons">chevron_left</span>
                    </button>
                    <button class="gallery-nav-btn gallery-next" onclick="navigateGallery(1)">
                        <span class="material-icons">chevron_right</span>
                    </button>
                    <div class="gallery-counter">${currentImageIndex + 1} / ${currentImageGallery.length}</div>
                ` : ''}
            </div>
        `;
    }
    
    openModal('modal-image-gallery');
}

function navigateGallery(direction) {
    currentImageIndex += direction;
    if (currentImageIndex < 0) currentImageIndex = currentImageGallery.length - 1;
    if (currentImageIndex >= currentImageGallery.length) currentImageIndex = 0;
    
    const mainImage = document.getElementById('gallery-main-image');
    if (mainImage) {
        mainImage.src = currentImageGallery[currentImageIndex];
    }
    
    const counter = document.querySelector('.gallery-counter');
    if (counter) {
        counter.textContent = `${currentImageIndex + 1} / ${currentImageGallery.length}`;
    }
}

// Map zoom functions
let detailMapZoom = 0.04;

function zoomInDetailMap() {
    detailMapZoom = Math.max(0.01, detailMapZoom * 0.7);
    updateDetailMapZoom(detailMapZoom);
}

function zoomOutDetailMap() {
    detailMapZoom = Math.min(0.5, detailMapZoom * 1.4);
    updateDetailMapZoom(detailMapZoom);
}

// Close modal handler
document.addEventListener('DOMContentLoaded', () => {
    const closeBtn = document.getElementById('detail-close');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            closeModal('modal-detail');
        });
    }
    
    // Close on outside click
    const modal = document.getElementById('modal-detail');
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal('modal-detail');
            }
        });
    }
});

// Make functions available globally
window.showPlaceDetail = showPlaceDetail;
window.handleAddToRoute = handleAddToRoute;
window.handleToggleFavorite = handleToggleFavorite;
window.handleSuggestEdit = handleSuggestEdit;
window.handleEditPlace = handleEditPlace;
window.handleDeletePlace = handleDeletePlace;
window.openImageGallery = openImageGallery;
window.navigateGallery = navigateGallery;
window.zoomInDetailMap = zoomInDetailMap;
window.zoomOutDetailMap = zoomOutDetailMap;

