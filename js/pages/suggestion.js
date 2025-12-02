// Suggestion Page (New Place Suggestion)
import { getDbSync } from '../firebase-config.js';
import { getStorageSync } from '../firebase-config.js';
import { getCurrentUser, getUserProfile } from '../auth.js';
import { getPlaceById, getPlaceByIdFromDB } from '../places.js';
import { TURKIYE_ILLER, TURKIYE_ILCELER } from '../utils.js';
import { CATEGORY_OPTIONS } from '../utils.js';
import { getCurrentPageParams } from '../navigation.js';
import { 
    collection, 
    addDoc, 
    serverTimestamp,
    doc,
    getDoc,
    updateDoc
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { ref, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js';
// Map initialization will be done in setupSuggestionForm - no import needed

let suggestionMap = null;
let suggestionMarker = null;

export function initSuggestionPage(params = {}) {
    // Get params from navigation if not provided
    if (!params || Object.keys(params).length === 0) {
        params = getCurrentPageParams() || {};
    }

    console.log('initSuggestionPage called with params:', params);

    // Wait a bit for DOM to be ready
    setTimeout(() => {
        const container = document.getElementById('suggestion-content');
        if (!container) {
            console.error('suggestion-content container not found');
            return;
        }

        const user = getCurrentUser();
        if (!user) {
            container.innerHTML = `
                <div class="empty-state">
                    <span class="material-icons">lock</span>
                    <h3>Giriş Gerekli</h3>
                    <p>Yer önermek için lütfen giriş yapın</p>
                </div>
            `;
            // Update page header
            updateSuggestionPageHeader(false);
            return;
        }

        // Update page header based on mode
        const isEditMode = !!(params.placeId || params.mode === 'edit');
        console.log('Edit mode:', isEditMode, 'placeId:', params.placeId);
        updateSuggestionPageHeader(isEditMode);

        // Check if edit mode
        if (isEditMode) {
            if (!params.placeId) {
                console.error('Edit mode but no placeId provided');
                container.innerHTML = `
                    <div class="empty-state">
                        <span class="material-icons">error</span>
                        <h3>Hata</h3>
                        <p>Yer ID bulunamadı</p>
                        <button class="btn btn-primary" onclick="navigateToPage('suggestion')">Yeni Öneri Oluştur</button>
                    </div>
                `;
                updateSuggestionPageHeader(false);
                return;
            }
            renderEditSuggestionForm(params.placeId, params);
        } else {
            console.log('Rendering new suggestion form');
            renderSuggestionForm();
        }
    }, 200);
}

function updateSuggestionPageHeader(isEditMode) {
    const pageHeader = document.querySelector('#page-suggestion .page-header h1');
    if (pageHeader) {
        pageHeader.textContent = isEditMode ? 'Düzenleme Öner' : 'Yeni Yer Öner';
    }
}

async function renderEditSuggestionForm(placeId, params = {}) {
    const container = document.getElementById('suggestion-content');
    if (!container) return;

    console.log('renderEditSuggestionForm called with placeId:', placeId, 'params:', params);

    // Update page header
    updateSuggestionPageHeader(true);

    // Show loading
    container.innerHTML = '<div class="text-center">Yükleniyor...</div>';

    if (!placeId) {
        console.error('No placeId provided for edit suggestion');
        container.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">error</span>
                <h3>Yer ID bulunamadı</h3>
                <button class="btn btn-primary" onclick="navigateToPage('suggestion')">Yeni Öneri Oluştur</button>
            </div>
        `;
        updateSuggestionPageHeader(false);
        return;
    }

    // Load place data
    let place = getPlaceById(placeId);
    if (!place) {
        console.log('Place not in cache, loading from DB...');
        place = await getPlaceByIdFromDB(placeId);
    }

    if (!place) {
        console.error('Place not found:', placeId);
        container.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">error</span>
                <h3>Yer bulunamadı</h3>
                <p>Yer ID: ${placeId}</p>
                <button class="btn btn-primary" onclick="navigateToPage('suggestion')">Yeni Öneri Oluştur</button>
            </div>
        `;
        updateSuggestionPageHeader(false);
        return;
    }

    console.log('Place loaded:', place.name);

    // Update location if new coordinates provided
    if (params.newLat && params.newLng) {
        place.latitude = params.newLat;
        place.longitude = params.newLng;
    }

    // Render form with place data
    renderSuggestionForm(place);
}

function renderSuggestionForm(placeData = null) {
    const container = document.getElementById('suggestion-content');
    if (!container) {
        console.error('suggestion-content container not found in renderSuggestionForm');
        return;
    }

    console.log('renderSuggestionForm called with placeData:', placeData ? placeData.name : 'null');

    const isEditMode = !!placeData;
    
    // Update page header
    updateSuggestionPageHeader(isEditMode);
    const name = placeData?.name || '';
    const city = placeData?.city || '';
    const district = placeData?.district || '';
    const description = placeData?.description || '';
    const story = placeData?.story || '';
    const period = placeData?.period || '';
    const isUnesco = placeData?.isUnesco || false;
    const categories = Array.isArray(placeData?.category) ? placeData.category : (placeData?.category ? [placeData.category] : []);
    const latitude = (placeData?.latitude && typeof placeData.latitude === 'number') ? placeData.latitude : 39.9;
    const longitude = (placeData?.longitude && typeof placeData.longitude === 'number') ? placeData.longitude : 32.85;
    const visitTips = Array.isArray(placeData?.visitTips) ? placeData.visitTips : [];
    const photos = Array.isArray(placeData?.photos) ? placeData.photos : (placeData?.imageUrl ? [placeData.imageUrl] : []);

    console.log('Rendering form HTML to container');
    container.innerHTML = `
        <div class="suggestion-form">
            ${isEditMode ? `
                <div class="alert alert-info" style="margin-bottom: 16px;">
                    <span class="material-icons">info</span>
                    <span>Bu yeri düzenlemek için öneri gönderiyorsunuz. Değişiklikler editör tarafından incelenecektir.</span>
                </div>
            ` : ''}
            <div class="form-group">
                <label>Yer Adı *</label>
                <input type="text" id="suggestion-name" placeholder="Yer adını girin" value="${name}" required style="padding: 10px 12px; font-size: 14px;">
            </div>
            <div class="form-row">
                <div class="form-group" style="flex: 1;">
                    <label>Şehir *</label>
                    <button class="form-select" id="suggestion-city-select">
                        <span id="suggestion-city-label">${city || 'Şehir Seç'}</span>
                        <span class="material-icons">keyboard_arrow_down</span>
                    </button>
                </div>
                <div class="form-group" style="flex: 1;">
                    <label>İlçe *</label>
                    <button class="form-select" id="suggestion-district-select" ${!city ? 'disabled' : ''}>
                        <span id="suggestion-district-label">${district || 'İlçe Seç'}</span>
                        <span class="material-icons">keyboard_arrow_down</span>
                    </button>
                </div>
            </div>
            <div class="form-group">
                <label>Açıklama * (Maksimum 200 karakter)</label>
                <textarea id="suggestion-description" placeholder="Bu yer hakkında kısa bir açıklama yazın" rows="2" maxlength="200" required style="padding: 10px 12px; font-size: 14px; resize: vertical;">${description}</textarea>
                <div style="text-align: right; font-size: 12px; color: var(--color-subtext); margin-top: 4px;">
                    <span id="suggestion-description-count">0</span>/200 karakter
                </div>
            </div>
            <div class="form-group">
                <label>Kategoriler</label>
                <div id="suggestion-categories" style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px;"></div>
            </div>
            <div class="form-group">
                <label>Fotoğraflar (Maksimum 5)</label>
                <div id="suggestion-photos" style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px;"></div>
                <input type="file" id="suggestion-photo-input" accept="image/*" multiple style="display: none;">
                <button type="button" class="btn btn-secondary" id="suggestion-add-photo" style="margin-top: 8px;">
                    <span class="material-icons">add_photo_alternate</span>
                    Fotoğraf Ekle
                </button>
            </div>
            <div class="form-group">
                <label>Konum (Haritada işaretleyin)</label>
                <div id="suggestion-map" style="width: 100%; height: 300px; border-radius: 8px; overflow: hidden; margin-top: 8px;"></div>
                <div style="display: flex; gap: 8px; margin-top: 8px;">
                    <div class="form-group" style="flex: 1;">
                        <label>Enlem</label>
                        <input type="number" id="suggestion-latitude" step="any" value="${latitude}">
                    </div>
                    <div class="form-group" style="flex: 1;">
                        <label>Boylam</label>
                        <input type="number" id="suggestion-longitude" step="any" value="${longitude}">
                    </div>
                </div>
            </div>
            <div class="form-group">
                <label>Tarihsel Dönem</label>
                <input type="text" id="suggestion-period" placeholder="Örn: Osmanlı, Roma" value="${period}">
            </div>
            <div class="form-group">
                <label>UNESCO Dünya Mirası</label>
                <select id="suggestion-unesco" class="form-select" style="padding: 10px 12px; font-size: 14px; border: 1px solid var(--color-divider); border-radius: 8px; background: var(--bg-surface); color: var(--color-text); width: 100%;">
                    <option value="false" ${!isUnesco ? 'selected' : ''}>Hayır</option>
                    <option value="true" ${isUnesco ? 'selected' : ''}>Evet</option>
                </select>
            </div>
            <div class="form-group">
                <label>Hikâye / Tarihçe</label>
                <textarea id="suggestion-story" placeholder="Yer hakkında hikâye veya tarihçe (isteğe bağlı)" rows="3">${story}</textarea>
            </div>
            <div class="form-group">
                <label>Ziyaret İpuçları</label>
                <div style="display: flex; gap: 8px; margin-top: 8px;">
                    <input type="text" id="suggestion-visit-tip-input" placeholder="İpucu ekle" style="flex: 1;">
                    <button type="button" class="btn btn-secondary" id="suggestion-add-tip">
                        <span class="material-icons">add</span>
                        Ekle
                    </button>
                </div>
                <div id="suggestion-visit-tips" style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px;"></div>
            </div>
            <div class="form-group">
                <label>Öneri Sebebi</label>
                <textarea id="suggestion-reason" placeholder="${isEditMode ? 'Bu düzenlemeyi neden yaptığınızı açıklayın (isteğe bağlı)' : 'Bu yeri neden önerdiğinizi açıklayın (isteğe bağlı)'}" rows="2"></textarea>
            </div>
            <div class="form-actions">
                <button class="btn btn-secondary" onclick="navigateToPage('account')">
                    <span class="material-icons">close</span>
                    İptal
                </button>
                <button class="btn btn-primary" id="suggestion-submit">
                    <span class="material-icons">send</span>
                    ${isEditMode ? 'Düzenleme Önerisini Gönder' : 'Öneriyi Gönder'}
                </button>
            </div>
        </div>
    `;

    // Initialize form handlers
    // Use setTimeout to ensure DOM is ready and page is visible
    setTimeout(() => {
        console.log('Setting up suggestion form...');
        try {
            setupSuggestionForm(placeData);
            console.log('Suggestion form setup completed');
        } catch (error) {
            console.error('Error setting up suggestion form:', error);
            container.innerHTML = `
                <div class="empty-state">
                    <span class="material-icons">error</span>
                    <h3>Form Yüklenirken Hata</h3>
                    <p>${error.message}</p>
                    <button class="btn btn-primary" onclick="location.reload()">Sayfayı Yenile</button>
                </div>
            `;
        }
    }, 150);
}

function setupSuggestionForm(placeData = null) {
    console.log('setupSuggestionForm called');
    
    // Check if page is visible
    const page = document.getElementById('page-suggestion');
    if (!page || !page.classList.contains('active')) {
        console.warn('Suggestion page is not visible, retrying...');
        setTimeout(() => setupSuggestionForm(placeData), 100);
        return;
    }
    
    const citySelect = document.getElementById('suggestion-city-select');
    const districtSelect = document.getElementById('suggestion-district-select');
    const photoInput = document.getElementById('suggestion-photo-input');
    const addPhotoBtn = document.getElementById('suggestion-add-photo');
    const addTipBtn = document.getElementById('suggestion-add-tip');
    const submitBtn = document.getElementById('suggestion-submit');
    const latitudeInput = document.getElementById('suggestion-latitude');
    const longitudeInput = document.getElementById('suggestion-longitude');

    console.log('Form elements check:', {
        citySelect: !!citySelect,
        districtSelect: !!districtSelect,
        submitBtn: !!submitBtn,
        photoInput: !!photoInput,
        addPhotoBtn: !!addPhotoBtn
    });

    if (!citySelect || !districtSelect || !submitBtn) {
        console.error('Required form elements not found, retrying...');
        setTimeout(() => setupSuggestionForm(placeData), 100);
        return;
    }

    let selectedCity = placeData?.city || '';
    let selectedDistrict = placeData?.district || '';
    let selectedCategories = Array.isArray(placeData?.category) ? placeData.category : (placeData?.category ? [placeData.category] : []);
    let photos = [];
    let visitTips = Array.isArray(placeData?.visitTips) ? placeData.visitTips : [];

    // Description character counter
    const descriptionInput = document.getElementById('suggestion-description');
    const descriptionCount = document.getElementById('suggestion-description-count');
    if (descriptionInput && descriptionCount) {
        // Set initial count
        descriptionCount.textContent = descriptionInput.value.length;
        
        // Update count on input
        descriptionInput.addEventListener('input', () => {
            const length = descriptionInput.value.length;
            descriptionCount.textContent = length;
            if (length > 200) {
                descriptionCount.style.color = 'var(--color-highlight)';
            } else {
                descriptionCount.style.color = 'var(--color-subtext)';
            }
        });
    }

    // Load existing photos
    if (placeData) {
        const existingPhotos = Array.isArray(placeData.photos) ? placeData.photos : (placeData.imageUrl ? [placeData.imageUrl] : []);
        existingPhotos.forEach(photoUrl => {
            if (typeof photoUrl === 'string' && photoUrl.startsWith('http')) {
                photos.push({ url: photoUrl, isExisting: true });
            } else if (typeof photoUrl === 'object' && photoUrl.uri && photoUrl.uri.startsWith('http')) {
                photos.push({ url: photoUrl.uri, isExisting: true });
            }
        });
    }

    // City select
    if (citySelect) {
        citySelect.addEventListener('click', () => {
            openSuggestionCityModal();
        });
    }

    // District select
    if (districtSelect) {
        districtSelect.addEventListener('click', () => {
            if (!selectedCity) {
                alert('Önce bir şehir seçin');
                return;
            }
            openSuggestionDistrictModal();
        });
    }

    // Categories
    renderSuggestionCategories();

    // Photo input
    if (addPhotoBtn && photoInput) {
        addPhotoBtn.addEventListener('click', () => {
            photoInput.click();
        });

        photoInput.addEventListener('change', (e) => {
            const files = Array.from(e.target.files).slice(0, 5 - photos.length);
            files.forEach(file => {
                if (photos.length >= 5) return;
                const reader = new FileReader();
                reader.onload = (event) => {
                    photos.push({ file, preview: event.target.result, isExisting: false });
                    renderSuggestionPhotos();
                };
                reader.readAsDataURL(file);
            });
        });
    }

    // Visit tip
    if (addTipBtn) {
        addTipBtn.addEventListener('click', () => {
            const input = document.getElementById('suggestion-visit-tip-input');
            if (input && input.value.trim()) {
                visitTips.push(input.value.trim());
                input.value = '';
                renderSuggestionVisitTips();
            }
        });
    }

    // Map
    if (window.google && window.google.maps) {
        initSuggestionMapInstance();
    } else {
        window.initGoogleMaps = () => {
            initSuggestionMapInstance();
        };
    }

    // Submit
    if (submitBtn) {
        submitBtn.addEventListener('click', async () => {
            await handleSuggestionSubmit(placeData?.id);
        });
    }

    function openSuggestionCityModal() {
        const list = document.getElementById('city-filter-list');
        if (!list) return;
        
        list.innerHTML = TURKIYE_ILLER.map(city => `
            <div class="filter-item ${selectedCity === city ? 'active' : ''}" 
                 onclick="selectSuggestionCity('${city}')">
                ${city}
            </div>
        `).join('');
        
        openModal('modal-city-filter');
    }

    function openSuggestionDistrictModal() {
        if (!selectedCity) return;
        
        const districts = TURKIYE_ILCELER[selectedCity] || [];
        const list = document.getElementById('district-filter-list');
        if (!list) return;
        
        list.innerHTML = districts.map(district => `
            <div class="filter-item ${selectedDistrict === district ? 'active' : ''}" 
                 onclick="selectSuggestionDistrict('${district}')">
                ${district}
            </div>
        `).join('');
        
        openModal('modal-district-filter');
    }

    window.selectSuggestionCity = (city) => {
        selectedCity = city;
        selectedDistrict = '';
        document.getElementById('suggestion-city-label').textContent = city;
        document.getElementById('suggestion-district-label').textContent = 'İlçe Seç';
        document.getElementById('suggestion-district-select').disabled = false;
        closeModal('modal-city-filter');
    };

    window.selectSuggestionDistrict = (district) => {
        selectedDistrict = district;
        document.getElementById('suggestion-district-label').textContent = district;
        closeModal('modal-district-filter');
    };

    function renderSuggestionCategories() {
        const container = document.getElementById('suggestion-categories');
        if (!container) return;

        if (!CATEGORY_OPTIONS || !Array.isArray(CATEGORY_OPTIONS) || CATEGORY_OPTIONS.length === 0) {
            console.error('CATEGORY_OPTIONS is not available');
            container.innerHTML = '<p style="color: var(--color-subtext); font-size: 14px;">Kategoriler yükleniyor...</p>';
            return;
        }

        container.innerHTML = CATEGORY_OPTIONS
            .filter(opt => opt && opt.value && opt.value !== 'undefined')
            .map(opt => {
                const selected = selectedCategories.includes(opt.value);
                const color = opt.color || '#8D6E63';
                const icon = opt.icon || 'category';
                const value = opt.value || '';
                
                return `
                    <button type="button" 
                            class="category-chip ${selected ? 'active' : ''}"
                            onclick="toggleSuggestionCategory('${value}')"
                            style="display: inline-flex; 
                                   align-items: center; 
                                   gap: 6px; 
                                   padding: 8px 14px; 
                                   border-radius: 20px; 
                                   border: 1.5px solid ${selected ? color : 'var(--color-divider)'}; 
                                   background: ${selected ? color + '20' : 'var(--bg-surface)'}; 
                                   color: ${selected ? color : 'var(--color-text)'}; 
                                   font-size: 14px; 
                                   font-weight: ${selected ? '500' : '400'}; 
                                   cursor: pointer; 
                                   transition: all 0.2s ease;
                                   white-space: nowrap;">
                        <span class="material-icons" style="font-size: 18px; color: ${color};">${icon}</span>
                        <span>${value}</span>
                        ${selected ? `<span class="material-icons" style="font-size: 16px; margin-left: 4px; color: ${color};">check_circle</span>` : ''}
                    </button>
                `;
            }).join('');
    }

    window.toggleSuggestionCategory = (category) => {
        if (selectedCategories.includes(category)) {
            selectedCategories = selectedCategories.filter(c => c !== category);
        } else {
            selectedCategories.push(category);
        }
        renderSuggestionCategories();
    };

    function renderSuggestionPhotos() {
        const container = document.getElementById('suggestion-photos');
        if (!container) return;

        container.innerHTML = photos.map((photo, index) => `
            <div style="position: relative; width: 100px; height: 100px;">
                <img src="${photo.preview || photo.url}" 
                     style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px;">
                <button type="button" 
                        onclick="removeSuggestionPhoto(${index})"
                        style="position: absolute; top: 4px; right: 4px; 
                               background: rgba(255, 87, 34, 0.9); 
                               border: none; border-radius: 50%; 
                               width: 24px; height: 24px; 
                               display: flex; align-items: center; justify-content: center; 
                               cursor: pointer; color: white;">
                    <span class="material-icons" style="font-size: 16px;">close</span>
                </button>
            </div>
        `).join('');

        if (photos.length >= 5) {
            if (addPhotoBtn) addPhotoBtn.style.display = 'none';
        } else {
            if (addPhotoBtn) addPhotoBtn.style.display = 'block';
        }
    }

    function renderSuggestionVisitTips() {
        const container = document.getElementById('suggestion-visit-tips');
        if (!container) return;

        container.innerHTML = visitTips.map((tip, index) => `
            <div class="visit-tip-chip">
                <span>${tip}</span>
                <button type="button" onclick="removeSuggestionVisitTip(${index})" 
                        style="background: none; border: none; cursor: pointer; 
                               color: var(--color-subtext); padding: 0; margin-left: 4px;">
                    <span class="material-icons" style="font-size: 16px;">close</span>
                </button>
            </div>
        `).join('');
    }

    // Initialize photos and tips
    renderSuggestionPhotos();
    renderSuggestionVisitTips();

    // Map coordinate inputs
    if (latitudeInput && longitudeInput) {
        latitudeInput.addEventListener('input', (e) => {
            const lat = parseFloat(e.target.value);
            if (!isNaN(lat) && suggestionMap) {
                suggestionMap.setCenter({ lat, lng: suggestionMap.getCenter().lng() });
                if (suggestionMarker) {
                    suggestionMarker.setPosition({ lat, lng: suggestionMap.getCenter().lng() });
                }
            }
        });

        longitudeInput.addEventListener('input', (e) => {
            const lng = parseFloat(e.target.value);
            if (!isNaN(lng) && suggestionMap) {
                suggestionMap.setCenter({ lat: suggestionMap.getCenter().lat(), lng });
                if (suggestionMarker) {
                    suggestionMarker.setPosition({ lat: suggestionMap.getCenter().lat(), lng });
                }
            }
        });
    }

    function initSuggestionMapInstance() {
        const mapContainer = document.getElementById('suggestion-map');
        if (!mapContainer || !window.google || !window.google.maps) return;

        const initialLat = parseFloat(latitudeInput?.value || '39.9');
        const initialLng = parseFloat(longitudeInput?.value || '32.85');

        suggestionMap = new google.maps.Map(mapContainer, {
            center: { lat: initialLat, lng: initialLng },
            zoom: 12,
            mapTypeControl: false,
            streetViewControl: false
        });

        suggestionMarker = new google.maps.Marker({
            position: { lat: initialLat, lng: initialLng },
            map: suggestionMap,
            draggable: true
        });

        suggestionMarker.addListener('dragend', (e) => {
            const pos = e.latLng;
            if (latitudeInput) latitudeInput.value = pos.lat().toFixed(6);
            if (longitudeInput) longitudeInput.value = pos.lng().toFixed(6);
        });

        suggestionMap.addListener('click', (e) => {
            const pos = e.latLng;
            if (suggestionMarker) {
                suggestionMarker.setPosition(pos);
            }
            if (latitudeInput) latitudeInput.value = pos.lat().toFixed(6);
            if (longitudeInput) longitudeInput.value = pos.lng().toFixed(6);
        });
    }

    async function handleSuggestionSubmit(placeId = null) {
        const name = document.getElementById('suggestion-name')?.value.trim();
        const description = document.getElementById('suggestion-description')?.value.trim();
        const period = document.getElementById('suggestion-period')?.value.trim();
        const isUnesco = document.getElementById('suggestion-unesco')?.value === 'true' || false;
        const story = document.getElementById('suggestion-story')?.value.trim();
        const reason = document.getElementById('suggestion-reason')?.value.trim();
        const latitude = parseFloat(document.getElementById('suggestion-latitude')?.value || '39.9');
        const longitude = parseFloat(document.getElementById('suggestion-longitude')?.value || '32.85');

        if (!name || !description || !selectedCity || !selectedDistrict) {
            alert('Lütfen tüm zorunlu alanları doldurun');
            return;
        }

        if (isNaN(latitude) || isNaN(longitude)) {
            alert('Geçerli koordinatlar girin');
            return;
        }

        const submitBtn = document.getElementById('suggestion-submit');
        if (!submitBtn) return;

        const user = getCurrentUser();
        const profile = getUserProfile();
        if (!user || !profile) {
            alert('Kullanıcı bilgisi bulunamadı');
            return;
        }

        try {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span class="material-icons">hourglass_empty</span> Gönderiliyor...';

            const db = getDbSync();
            const storage = getStorageSync();

            // Upload new photos (only files, not existing URLs)
            const newPhotos = photos.filter(p => !p.isExisting && p.file);
            const uploadedPhotos = [...photos.filter(p => p.isExisting).map(p => p.url)];
            
            for (let i = 0; i < newPhotos.length; i++) {
                const photo = newPhotos[i];
                const photoRef = ref(storage, `places/temp/${Date.now()}_${i}.jpg`);
                await uploadBytes(photoRef, photo.file);
                const url = await getDownloadURL(photoRef);
                uploadedPhotos.push(url);
            }

            // Create place suggestion
            const suggestionData = {
                type: placeId ? 'EDIT' : 'NEW',
                placeId: placeId || null,
                changes: {
                    name,
                    city: selectedCity,
                    district: selectedDistrict,
                    description,
                    category: selectedCategories.length > 0 ? selectedCategories : null,
                    latitude,
                    longitude,
                    period: period || null,
                    isUnesco,
                    story: story || null,
                    visitTips: visitTips.length > 0 ? visitTips : null,
                    imageUrl: uploadedPhotos.length > 0 ? uploadedPhotos[0] : null,
                    photos: uploadedPhotos.length > 0 ? uploadedPhotos : null
                },
                status: 'pending_editor',
                createdBy: {
                    id: user.uid,
                    name: `${profile.isim} ${profile.soyisim}`,
                    email: profile.email
                },
                requestReason: reason || null,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp()
            };

            await addDoc(collection(db, 'placeSuggestions'), suggestionData);

            alert(placeId ? 'Düzenleme öneriniz başarıyla gönderildi!' : 'Öneriniz başarıyla gönderildi!');
            navigateToPage('account');
        } catch (error) {
            console.error('Suggestion submit error:', error);
            alert('Hata: ' + error.message);
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<span class="material-icons">send</span> ${placeId ? 'Düzenleme Önerisini Gönder' : 'Öneriyi Gönder'}`;
        }
    }

    // Make functions available globally
    window.removeSuggestionPhoto = (index) => {
        photos.splice(index, 1);
        renderSuggestionPhotos();
    };

    window.removeSuggestionVisitTip = (index) => {
        visitTips.splice(index, 1);
        renderSuggestionVisitTips();
    };
}

// Make functions available globally
window.initSuggestionPage = initSuggestionPage;
