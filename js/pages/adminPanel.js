// Admin Panel Page
import { getDbSync } from '../firebase-config.js';
import { getPlaces, filterPlaces } from '../places.js';
import { isAdmin, getUserProfile } from '../auth.js';
import { 
    collection, 
    query, 
    where, 
    onSnapshot,
    doc,
    updateDoc,
    deleteDoc,
    serverTimestamp,
    getDoc
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { approvePlaceSuggestion, rejectPlaceSuggestion } from '../utils/placeSuggestionUtils.js';
import { renderPlaceCardAsync } from '../components/placeCard.js';
import { CATEGORY_OPTIONS, TURKIYE_ILLER } from '../utils.js';
import { openModal, closeModal } from '../utils.js';

// Make openModal and closeModal available globally
window.openModal = openModal;
window.closeModal = closeModal;

let allPlaces = [];
let placeSuggestions = [];
let placesListener = null;
let suggestionsListener = null;

const TABS = [
    { key: 'all', label: 'Tüm Yerler' },
    { key: 'pending', label: 'Bekleyenler' },
    { key: 'published', label: 'Yayındakiler' },
    { key: 'rejected', label: 'Reddedilenler' }
];

const statusProps = {
    pending: { label: 'Bekliyor', color: '#fbbf24', icon: 'hourglass-empty' },
    editorReview: { label: 'Editör İnceleme', color: '#60a5fa', icon: 'verified' },
    published: { label: 'Yayında', color: '#34d399', icon: 'check-circle' },
    rejected: { label: 'Reddedildi', color: '#ef4444', icon: 'block' },
    needsFix: { label: 'Düzeltme Gerekli', color: '#f59e0b', icon: 'build' },
    pending_editor: { label: 'Editör İncelemesinde', color: '#fbbf24', icon: 'hourglass-empty' },
    editor_approved: { label: 'Admin Onayı Bekleniyor', color: '#60a5fa', icon: 'verified' },
    admin_approved: { label: 'Onaylandı', color: '#34d399', icon: 'check-circle' }
};

export function initAdminPanelPage() {
    const container = document.getElementById('page-admin-panel');
    if (!container) {
        // Create container if doesn't exist
        const accountPage = document.getElementById('page-account');
        if (accountPage) {
            const newContainer = document.createElement('div');
            newContainer.id = 'page-admin-panel';
            newContainer.className = 'page';
            accountPage.parentNode.insertBefore(newContainer, accountPage.nextSibling);
        } else {
            return;
        }
    }
    
    const contentDiv = container.querySelector('#admin-panel-content') || container;

    if (!isAdmin()) {
        contentDiv.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">lock</span>
                <h3>Yetki Gerekli</h3>
                <p>Bu sayfaya erişmek için admin yetkisine sahip olmanız gerekiyor</p>
            </div>
        `;
        return;
    }

    let currentTab = 'all';
    let currentFilters = {
        city: '',
        district: '',
        categories: [],
        search: ''
    };

    // Load data
    loadAdminData();

    // Render UI
    renderAdminPanel(contentDiv, currentTab, currentFilters);
}

function renderAdminPanel(container, tab, filters) {
    container.innerHTML = `
        <div class="page-header">
            <h1>Admin Paneli</h1>
        </div>
        <div class="tabs-container">
            ${TABS.map(t => `
                <button class="tab-btn ${tab === t.key ? 'active' : ''}" data-tab="${t.key}">
                    ${t.label} (${getTabCount(t.key)})
                </button>
            `).join('')}
        </div>
        <div class="search-filter-container">
            <div class="search-box">
                <span class="material-icons">search</span>
                <input type="text" id="admin-search" placeholder="Ara (ad, şehir, kategori...)" value="${filters.search}">
            </div>
            <div class="filter-buttons">
                <button class="filter-btn ${filters.city ? 'active' : ''}" id="admin-city-filter">
                    <span class="material-icons">location_city</span>
                    <span id="admin-city-label">${filters.city || 'Şehir'}</span>
                </button>
                <button class="filter-btn ${filters.district ? 'active' : ''}" id="admin-district-filter" ${!filters.city ? 'disabled' : ''}>
                    <span class="material-icons">place</span>
                    <span id="admin-district-label">${filters.district || 'İlçe'}</span>
                </button>
                <button class="filter-btn ${filters.categories.length > 0 ? 'active' : ''}" id="admin-category-filter">
                    <span class="material-icons">category</span>
                    <span id="admin-category-label">${filters.categories.length > 0 ? `${filters.categories.length} kategori` : 'Kategori'}</span>
                </button>
                <button class="filter-btn" onclick="resetAdminFilters()">
                    <span class="material-icons">refresh</span>
                    <span>Sıfırla</span>
                </button>
            </div>
        </div>
        <div style="padding: 0 20px; margin-bottom: 8px;">
            <span style="color: var(--color-accent); font-weight: bold; font-size: 15px;">
                Bulunan yer adedi: <span id="admin-filtered-count">0</span>
            </span>
        </div>
        <div class="places-container" id="admin-places-container">
            <div class="text-center">Yükleniyor...</div>
        </div>
    `;

    // Tab click handlers
    container.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const newTab = btn.dataset.tab;
            renderAdminPanel(container, newTab, filters);
        });
    });

    // Search
    const searchInput = document.getElementById('admin-search');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            filters.search = e.target.value;
            renderAdminPlaces(tab, filters);
        });
    }

    // Filter buttons
    setupAdminFilters(filters);

    // Render places
    renderAdminPlaces(tab, filters);
}

function setupAdminFilters(filters) {
    const cityFilter = document.getElementById('admin-city-filter');
    const districtFilter = document.getElementById('admin-district-filter');
    const categoryFilter = document.getElementById('admin-category-filter');

    if (cityFilter) {
        cityFilter.addEventListener('click', () => {
            openAdminCityFilter(filters);
        });
    }

    if (districtFilter) {
        districtFilter.addEventListener('click', () => {
            if (!filters.city) {
                alert('Önce bir şehir seçin');
                return;
            }
            openAdminDistrictFilter(filters);
        });
    }

    if (categoryFilter) {
        categoryFilter.addEventListener('click', () => {
            openAdminCategoryFilter(filters);
        });
    }
}

function openAdminCityFilter(filters) {
    const list = document.getElementById('city-filter-list');
    if (!list) return;

    list.innerHTML = '';
    
    const cities = [...new Set(allPlaces.map(p => p.city))].sort();

    const allItem = document.createElement('div');
    allItem.className = `filter-item ${!filters.city ? 'active' : ''}`;
    allItem.textContent = 'Tümü';
    allItem.addEventListener('click', () => {
        filters.city = '';
        filters.district = '';
        updateAdminFilterLabels(filters);
        renderAdminPlaces(getCurrentAdminTab(), filters);
        closeModal('modal-city-filter');
    });
    list.appendChild(allItem);

    cities.forEach(city => {
        const item = document.createElement('div');
        item.className = `filter-item ${filters.city === city ? 'active' : ''}`;
        item.textContent = city;
        item.addEventListener('click', () => {
            filters.city = city;
            filters.district = '';
            updateAdminFilterLabels(filters);
            renderAdminPlaces(getCurrentAdminTab(), filters);
            closeModal('modal-city-filter');
        });
        list.appendChild(item);
    });

    openModal('modal-city-filter');
}

function openAdminDistrictFilter(filters) {
    const list = document.getElementById('district-filter-list');
    if (!list || !filters.city) return;

    list.innerHTML = '';
    
    const districts = [...new Set(
        allPlaces.filter(p => p.city === filters.city).map(p => p.district)
    )].sort();

    const allItem = document.createElement('div');
    allItem.className = `filter-item ${!filters.district ? 'active' : ''}`;
    allItem.textContent = 'Tümü';
    allItem.addEventListener('click', () => {
        filters.district = '';
        updateAdminFilterLabels(filters);
        renderAdminPlaces(getCurrentAdminTab(), filters);
        closeModal('modal-district-filter');
    });
    list.appendChild(allItem);

    districts.forEach(district => {
        const item = document.createElement('div');
        item.className = `filter-item ${filters.district === district ? 'active' : ''}`;
        item.textContent = district;
        item.addEventListener('click', () => {
            filters.district = district;
            updateAdminFilterLabels(filters);
            renderAdminPlaces(getCurrentAdminTab(), filters);
            closeModal('modal-district-filter');
        });
        list.appendChild(item);
    });

    openModal('modal-district-filter');
}

function openAdminCategoryFilter(filters) {
    const list = document.getElementById('category-filter-list');
    if (!list) return;

    list.innerHTML = '';

    CATEGORY_OPTIONS.forEach(category => {
        const item = document.createElement('div');
        item.className = 'filter-item';
        const checkbox = document.createElement('div');
        checkbox.className = 'filter-item-checkbox';
        checkbox.innerHTML = `
            <input type="checkbox" id="admin-cat-${category}" ${filters.categories.includes(category) ? 'checked' : ''}>
            <label for="admin-cat-${category}">${category}</label>
        `;
        item.appendChild(checkbox);
        
        const checkboxInput = checkbox.querySelector('input');
        checkboxInput.addEventListener('change', (e) => {
            if (e.target.checked) {
                if (!filters.categories.includes(category)) {
                    filters.categories.push(category);
                }
            } else {
                filters.categories = filters.categories.filter(c => c !== category);
            }
            updateAdminFilterLabels(filters);
            renderAdminPlaces(getCurrentAdminTab(), filters);
        });
        
        list.appendChild(item);
    });

    openModal('modal-category-filter');
}

function updateAdminFilterLabels(filters) {
    const cityLabel = document.getElementById('admin-city-label');
    const districtLabel = document.getElementById('admin-district-label');
    const categoryLabel = document.getElementById('admin-category-label');

    if (cityLabel) cityLabel.textContent = filters.city || 'Şehir';
    if (districtLabel) districtLabel.textContent = filters.district || 'İlçe';
    if (categoryLabel) {
        categoryLabel.textContent = filters.categories.length > 0 
            ? `${filters.categories.length} kategori` 
            : 'Kategori';
    }
}

function getCurrentAdminTab() {
    const activeTab = document.querySelector('#page-admin-panel .tab-btn.active');
    return activeTab ? activeTab.dataset.tab : 'all';
}

function getTabCount(tabKey) {
    const suggestionsAsPlaces = placeSuggestions.map(sug => {
        let targetPlace = null;
        if (sug.type === 'EDIT' && sug.targetPlaceId) {
            targetPlace = allPlaces.find(p => p.id === sug.targetPlaceId);
        }
        return {
            id: sug.id,
            status: sug.status === 'editor_approved' ? 'editorReview' : sug.status,
            _isPlaceSuggestion: true,
            _suggestionData: sug,
        };
    });

    const allItems = [...allPlaces, ...suggestionsAsPlaces];

    if (tabKey === 'pending') {
        return allItems.filter(p => p.status === 'editorReview' || p.status === 'pending_editor').length;
    }
    if (tabKey === 'published') {
        return allItems.filter(p => p.status === 'published' || p.status === 'admin_approved').length;
    }
    if (tabKey === 'rejected') {
        return allItems.filter(p => p.status === 'rejected').length;
    }
    return allItems.length;
}

function renderAdminPlaces(tab, filters) {
    const container = document.getElementById('admin-places-container');
    if (!container) return;

    // Get all items (places + suggestions)
    const suggestionsAsPlaces = placeSuggestions.map(sug => {
        let targetPlace = null;
        if (sug.type === 'EDIT' && sug.targetPlaceId) {
            targetPlace = allPlaces.find(p => p.id === sug.targetPlaceId);
        }

        return {
            id: sug.id,
            name: sug.type === 'EDIT' && targetPlace 
                ? targetPlace.name 
                : (sug.changes.name || 'Yeni Yer Önerisi'),
            city: sug.type === 'EDIT' && targetPlace 
                ? targetPlace.city 
                : (sug.changes.city || ''),
            district: sug.type === 'EDIT' && targetPlace 
                ? targetPlace.district 
                : (sug.changes.district || ''),
            category: sug.type === 'EDIT' && targetPlace
                ? [...(Array.isArray(targetPlace.category) ? targetPlace.category : []), ...(Array.isArray(sug.changes.category) ? sug.changes.category : [])]
                : (sug.changes.category || []),
            description: sug.type === 'EDIT' && targetPlace
                ? (sug.changes.description || targetPlace.description)
                : (sug.changes.description || ''),
            latitude: sug.type === 'EDIT' && targetPlace
                ? (sug.changes.latitude ?? targetPlace.latitude)
                : (sug.changes.latitude || 0),
            longitude: sug.type === 'EDIT' && targetPlace
                ? (sug.changes.longitude ?? targetPlace.longitude)
                : (sug.changes.longitude || 0),
            status: sug.status === 'editor_approved' ? 'editorReview' : sug.status,
            _isPlaceSuggestion: true,
            _suggestionData: sug,
        };
    });

    let allItems = [...allPlaces, ...suggestionsAsPlaces];

    // Apply tab filter
    if (tab === 'pending') {
        allItems = allItems.filter(p => p.status === 'editorReview' || p.status === 'pending_editor');
    } else if (tab === 'published') {
        allItems = allItems.filter(p => p.status === 'published' || p.status === 'admin_approved');
    } else if (tab === 'rejected') {
        allItems = allItems.filter(p => p.status === 'rejected');
    }

    // Apply other filters
    const filtered = filterPlaces({
        ...filters,
        places: allItems
    });

    // Update count
    const countEl = document.getElementById('admin-filtered-count');
    if (countEl) {
        countEl.textContent = filtered.length;
    }

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">search_off</span>
                <h3>Sonuç bulunamadı</h3>
                <p>Arama kriterlerinizi değiştirerek tekrar deneyin</p>
            </div>
        `;
        return;
    }

    container.innerHTML = '';

    const renderPromises = filtered.map(async (item) => {
        const card = document.createElement('div');
        card.className = 'place-card';
        
        const status = statusProps[item.status] || { label: item.status, color: '#999', icon: 'help' };
        const isPlaceSuggestion = item._isPlaceSuggestion;

        card.innerHTML = `
            ${item.imageUrl ? `
                <img src="${item.imageUrl}" alt="${item.name}" class="place-card-image" 
                     onerror="this.src='./place_holder.png'">
            ` : `<div class="place-card-image" style="background: var(--color-divider); display: flex; align-items: center; justify-content: center;">
                <span class="material-icons" style="font-size: 48px; color: var(--color-subtext);">image</span>
            </div>`}
            <div class="place-card-content">
                <h3 class="place-card-title">${item.name || 'İsimsiz Yer'}</h3>
                <div class="place-card-location">
                    <span class="material-icons" style="font-size: 16px;">location_on</span>
                    <span>${item.city || ''} / ${item.district || ''}</span>
                </div>
                <p class="place-card-description">${item.description || 'Açıklama yok'}</p>
                ${item.category && item.category.length > 0 ? `
                    <div class="place-card-tags">
                        ${item.category.slice(0, 3).map(cat => `<span class="place-tag">${cat}</span>`).join('')}
                        ${item.category.length > 3 ? `<span class="place-tag">+${item.category.length - 3}</span>` : ''}
                    </div>
                ` : ''}
                <div style="display: flex; align-items: center; gap: 8px; margin-top: 8px;">
                    <span class="status-badge" style="background: ${status.color}22; color: ${status.color}; padding: 4px 8px; border-radius: 6px; font-size: 12px; font-weight: 500;">
                        <span class="material-icons" style="font-size: 14px; vertical-align: middle;">${status.icon}</span>
                        ${status.label}
                    </span>
                    ${item.editorName ? `
                        <span style="font-size: 11px; color: var(--color-subtext);">
                            Editör: ${item.editorName}
                        </span>
                    ` : ''}
                </div>
                <div class="place-card-actions" style="margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--color-divider);">
                    <button class="btn btn-secondary" onclick="showAdminItemDetail('${item.id}')">
                        <span class="material-icons">search</span>
                        İncele
                    </button>
                    ${item.status === 'editorReview' ? `
                        <button class="btn btn-primary" onclick="handleAdminApprove('${item.id}')">
                            <span class="material-icons">check</span>
                            Onayla
                        </button>
                        <button class="btn btn-secondary" onclick="handleAdminReject('${item.id}')" style="background: rgba(255, 87, 34, 0.1); color: var(--color-highlight);">
                            <span class="material-icons">block</span>
                            Reddet
                        </button>
                        <button class="btn btn-secondary" onclick="handleAdminSendToEditor('${item.id}')" style="background: rgba(251, 191, 36, 0.1); color: #f59e0b;">
                            <span class="material-icons">redo</span>
                            Editöre Geri Gönder
                        </button>
                    ` : ''}
                    <button class="btn btn-secondary" onclick="handleAdminEdit('${item.id}')">
                        <span class="material-icons">edit</span>
                        Düzenle
                    </button>
                    ${!isPlaceSuggestion ? `
                        <button class="btn btn-secondary" onclick="handleAdminDelete('${item.id}')" style="background: rgba(255, 87, 34, 0.1); color: var(--color-highlight);">
                            <span class="material-icons">delete</span>
                            Sil
                        </button>
                    ` : ''}
                </div>
            </div>
        `;

        return card;
    });

    Promise.all(renderPromises).then(cards => {
        cards.forEach(card => {
            container.appendChild(card);
        });
    });
}

async function loadAdminData() {
    const db = getDbSync();

    // Load all places
    const qPlaces = query(collection(db, 'places'));
    
    if (placesListener) placesListener();
    
    placesListener = onSnapshot(qPlaces, (snapshot) => {
        allPlaces = [];
        snapshot.forEach((doc) => {
            allPlaces.push({
                id: doc.id,
                ...doc.data(),
                category: Array.isArray(doc.data().category) ? doc.data().category : (doc.data().category ? [doc.data().category] : []),
            });
        });

        // Update UI
        const container = document.getElementById('admin-places-container');
        if (container && container.innerHTML !== '<div class="text-center">Yükleniyor...</div>') {
            const activeTab = getCurrentAdminTab();
            const filters = getCurrentAdminFilters();
            renderAdminPlaces(activeTab, filters);
        }
    });

    // Load editor_approved suggestions
    const qSuggestions = query(
        collection(db, 'placeSuggestions'),
        where('status', '==', 'editor_approved')
    );

    if (suggestionsListener) suggestionsListener();

    suggestionsListener = onSnapshot(qSuggestions, (snapshot) => {
        placeSuggestions = [];
        snapshot.forEach((doc) => {
            placeSuggestions.push({
                id: doc.id,
                ...doc.data()
            });
        });

        // Update UI
        const container = document.getElementById('admin-places-container');
        if (container && container.innerHTML !== '<div class="text-center">Yükleniyor...</div>') {
            const activeTab = getCurrentAdminTab();
            const filters = getCurrentAdminFilters();
            renderAdminPlaces(activeTab, filters);
        }
    });
}

function getCurrentAdminFilters() {
    return {
        city: document.getElementById('admin-city-label')?.textContent === 'Şehir' ? '' : document.getElementById('admin-city-label')?.textContent || '',
        district: document.getElementById('admin-district-label')?.textContent === 'İlçe' ? '' : document.getElementById('admin-district-label')?.textContent || '',
        categories: [],
        search: document.getElementById('admin-search')?.value || ''
    };
}

async function handleAdminApprove(itemId) {
    const profile = getUserProfile();
    if (!profile) {
        alert('Kullanıcı bilgisi bulunamadı');
        return;
    }

    const allItems = [...allPlaces, ...placeSuggestions.map(sug => ({
        id: sug.id,
        _isPlaceSuggestion: true,
        _suggestionData: sug
    }))];
    const item = allItems.find(p => p.id === itemId);
    
    if (!item) return;

    const adminNote = prompt('Admin notu (opsiyonel):') || '';

    try {
        if (item._isPlaceSuggestion && item._suggestionData) {
            const result = await approvePlaceSuggestion(
                itemId,
                profile.id,
                `${profile.isim} ${profile.soyisim}`,
                adminNote || undefined
            );
            if (!result.success) {
                alert('Hata: ' + (result.error || 'Öneri onaylanamadı'));
            } else {
                alert('Öneri onaylandı ve place güncellendi');
            }
        } else {
            // Normal place onayı
            const db = getDbSync();
            const placeRef = doc(db, 'places', itemId);
            await updateDoc(placeRef, {
                status: 'published',
                updatedAt: serverTimestamp(),
            });
            alert('Place onaylandı');
        }
    } catch (error) {
        console.error('Onaylama hatası:', error);
        alert('Hata: ' + error.message);
    }
}

async function handleAdminReject(itemId) {
    const profile = getUserProfile();
    if (!profile) {
        alert('Kullanıcı bilgisi bulunamadı');
        return;
    }

    const allItems = [...allPlaces, ...placeSuggestions.map(sug => ({
        id: sug.id,
        _isPlaceSuggestion: true,
        _suggestionData: sug
    }))];
    const item = allItems.find(p => p.id === itemId);
    
    if (!item) return;

    const rejectionNote = prompt('Reddetme sebebi (opsiyonel):') || '';

    try {
        if (item._isPlaceSuggestion && item._suggestionData) {
            const result = await rejectPlaceSuggestion(
                itemId,
                profile.id,
                `${profile.isim} ${profile.soyisim}`,
                rejectionNote || undefined
            );
            if (!result.success) {
                alert('Hata: ' + (result.error || 'Öneri reddedilemedi'));
            } else {
                alert('Öneri reddedildi');
            }
        } else {
            const db = getDbSync();
            const placeRef = doc(db, 'places', itemId);
            await updateDoc(placeRef, {
                status: 'rejected',
                updatedAt: serverTimestamp(),
            });
            alert('Place reddedildi');
        }
    } catch (error) {
        console.error('Reddetme hatası:', error);
        alert('Hata: ' + error.message);
    }
}

async function handleAdminSendToEditor(itemId) {
    const profile = getUserProfile();
    if (!profile) {
        alert('Kullanıcı bilgisi bulunamadı');
        return;
    }

    const adminNote = prompt('Admin notu (opsiyonel):') || 'Admin editöre geri gönderdi.';

    try {
        const db = getDbSync();
        const placeRef = doc(db, 'places', itemId);
        await updateDoc(placeRef, {
            status: 'needsFix',
            updatedAt: serverTimestamp(),
        });
        alert('Place editöre geri gönderildi');
    } catch (error) {
        console.error('Geri gönderme hatası:', error);
        alert('Hata: ' + error.message);
    }
}

async function handleAdminEdit(itemId) {
    alert('Düzenleme özelliği yakında eklenecek');
}

async function handleAdminDelete(itemId) {
    if (!confirm('Bu yeri silmek istediğinize emin misiniz?')) {
        return;
    }

    try {
        const db = getDbSync();
        await deleteDoc(doc(db, 'places', itemId));
        alert('Yer silindi');
    } catch (error) {
        console.error('Silme hatası:', error);
        alert('Hata: ' + error.message);
    }
}

function showAdminItemDetail(itemId) {
    const allItems = [...allPlaces, ...placeSuggestions.map(sug => {
        let targetPlace = null;
        if (sug.type === 'EDIT' && sug.targetPlaceId) {
            targetPlace = allPlaces.find(p => p.id === sug.targetPlaceId);
        }
        return {
            id: sug.id,
            name: sug.type === 'EDIT' && targetPlace 
                ? targetPlace.name 
                : (sug.changes.name || 'Yeni Yer Önerisi'),
            city: sug.type === 'EDIT' && targetPlace 
                ? targetPlace.city 
                : (sug.changes.city || ''),
            district: sug.type === 'EDIT' && targetPlace 
                ? targetPlace.district 
                : (sug.changes.district || ''),
            description: sug.type === 'EDIT' && targetPlace
                ? (sug.changes.description || targetPlace.description)
                : (sug.changes.description || ''),
            _isPlaceSuggestion: true,
            _suggestionData: sug,
        };
    })];
    
    const item = allItems.find(p => p.id === itemId);
    
    if (!item) {
        alert('Öğe bulunamadı');
        return;
    }

    // Show detail modal (similar to editor panel)
    const modal = document.getElementById('modal-admin-detail');
    if (!modal) {
        const modalHTML = `
            <div class="modal" id="modal-admin-detail">
                <div class="modal-content" style="max-width: 900px;">
                    <button class="modal-close" onclick="closeModal('modal-admin-detail')">
                        <span class="material-icons">close</span>
                    </button>
                    <div id="admin-detail-content"></div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);
    }

    const content = document.getElementById('admin-detail-content');
    const isPlaceSuggestion = item._isPlaceSuggestion;
    const suggestionData = item._suggestionData;
    const targetPlace = suggestionData && suggestionData.type === 'EDIT' && suggestionData.targetPlaceId
        ? allPlaces.find(p => p.id === suggestionData.targetPlaceId)
        : null;

    let detailHTML = `
        <div class="detail-content">
            <div class="detail-header">
                <h1 class="detail-title">${item.name || 'İsimsiz Yer'}</h1>
                <div class="detail-location">
                    <span class="material-icons">location_on</span>
                    <span>${item.city || ''} / ${item.district || ''}</span>
                </div>
            </div>
    `;

    // PlaceSuggestion için eski/yeni değer karşılaştırması
    if (isPlaceSuggestion && suggestionData) {
        const changes = suggestionData.changes || {};
        const status = statusProps[suggestionData.status] || { label: suggestionData.status, color: '#999' };

        detailHTML += `
            <div style="margin-bottom: 15px;">
                <span class="status-badge" style="background: ${status.color}22; color: ${status.color}; padding: 6px 12px; border-radius: 8px; font-weight: 500;">
                    ${status.label}
                </span>
            </div>
            <div style="margin-bottom: 15px;">
                <p><strong>Öneren:</strong> ${suggestionData.createdBy?.name || 'Bilinmiyor'}</p>
                ${suggestionData.editorName ? `<p><strong>Gönderen Editör:</strong> ${suggestionData.editorName}</p>` : ''}
                ${suggestionData.requestReason ? `<p style="color: #76a; font-size: 13px; margin-top: 8px;"><strong>Öneri Sebebi:</strong> ${suggestionData.requestReason}</p>` : ''}
                ${suggestionData.editorNote ? `<p style="color: #60a5fa; font-size: 13px; margin-top: 4px;"><strong>Editör Notu:</strong> ${suggestionData.editorNote}</p>` : ''}
            </div>
        `;

        if (suggestionData.type === 'EDIT' && targetPlace && Object.keys(changes).length > 0) {
            detailHTML += `
                <div style="background: #fff3cd; padding: 12px; border-radius: 10px; margin-bottom: 15px; border-left: 4px solid #ffc107;">
                    <div style="display: flex; align-items: center; margin-bottom: 6px;">
                        <span class="material-icons" style="font-size: 16px; color: #856404;">info</span>
                        <span style="font-weight: bold; color: #856404; font-size: 15px; margin-left: 4px;">Düzenleme Önerisi</span>
                    </div>
                    <p style="color: #856404; font-size: 13px;">${suggestionData.requestReason || 'Sebep belirtilmemiş'}</p>
                </div>
                <h3 style="font-weight: bold; color: var(--color-primary); margin-bottom: 8px; font-size: 16px;">Mevcut Değerler</h3>
                <div style="background: #f8f9fa; padding: 12px; border-radius: 8px; margin-bottom: 15px;">
                    ${changes.name !== undefined ? `
                        <div style="display: flex; align-items: center; margin-bottom: 4px;">
                            <span class="material-icons" style="font-size: 15px; color: var(--color-primary);">place</span>
                            <span style="font-weight: bold; color: var(--color-primary); margin-left: 4px;">İsim</span>
                        </div>
                        <p style="margin-bottom: 8px; padding: 8px; background: #fff; border-radius: 6px;">${targetPlace.name || 'Yok'}</p>
                    ` : ''}
                    ${changes.description !== undefined ? `
                        <div style="display: flex; align-items: center; margin-bottom: 4px;">
                            <span class="material-icons" style="font-size: 15px; color: var(--color-primary);">description</span>
                            <span style="font-weight: bold; color: var(--color-primary); margin-left: 4px;">Açıklama</span>
                        </div>
                        <p style="margin-bottom: 8px; padding: 8px; background: #fff; border-radius: 6px;">${targetPlace.description || 'Yok'}</p>
                    ` : ''}
                    ${changes.category !== undefined ? `
                        <div style="display: flex; align-items: center; margin-bottom: 4px;">
                            <span class="material-icons" style="font-size: 15px; color: var(--color-primary);">category</span>
                            <span style="font-weight: bold; color: var(--color-primary); margin-left: 4px;">Kategoriler</span>
                        </div>
                        <div style="display: flex; flex-wrap: wrap; margin-bottom: 8px;">
                            ${(Array.isArray(targetPlace.category) ? targetPlace.category : []).map(cat => 
                                `<span class="place-tag">${cat}</span>`
                            ).join('')}
                        </div>
                    ` : ''}
                </div>
                <h3 style="font-weight: bold; color: var(--color-accent); margin-bottom: 8px; font-size: 16px;">Talep Edilen Yeni Değerler</h3>
                <div style="background: #e7f5e7; padding: 12px; border-radius: 8px; margin-bottom: 15px;">
                    ${changes.name !== undefined ? `
                        <div style="display: flex; align-items: center; margin-bottom: 4px;">
                            <span class="material-icons" style="font-size: 15px; color: var(--color-primary);">place</span>
                            <span style="font-weight: bold; color: var(--color-primary); margin-left: 4px;">İsim</span>
                        </div>
                        <p style="margin-bottom: 8px; padding: 8px; background: #fff; border-radius: 6px;">${changes.name || 'Yok'}</p>
                    ` : ''}
                    ${changes.description !== undefined ? `
                        <div style="display: flex; align-items: center; margin-bottom: 4px;">
                            <span class="material-icons" style="font-size: 15px; color: var(--color-primary);">description</span>
                            <span style="font-weight: bold; color: var(--color-primary); margin-left: 4px;">Açıklama</span>
                        </div>
                        <p style="margin-bottom: 8px; padding: 8px; background: #fff; border-radius: 6px;">${changes.description || 'Yok'}</p>
                    ` : ''}
                    ${changes.category !== undefined ? `
                        <div style="display: flex; align-items: center; margin-bottom: 4px;">
                            <span class="material-icons" style="font-size: 15px; color: var(--color-primary);">category</span>
                            <span style="font-weight: bold; color: var(--color-primary); margin-left: 4px;">Kategoriler</span>
                        </div>
                        <div style="display: flex; flex-wrap: wrap; margin-bottom: 8px;">
                            ${(Array.isArray(changes.category) ? changes.category : []).map(cat => 
                                `<span class="place-tag">${cat}</span>`
                            ).join('')}
                        </div>
                    ` : ''}
                </div>
            `;
        }
    } else {
        const status = statusProps[item.status] || { label: item.status, color: '#999' };
        detailHTML += `
            <div style="margin-bottom: 15px;">
                <span class="status-badge" style="background: ${status.color}22; color: ${status.color}; padding: 6px 12px; border-radius: 8px; font-weight: 500;">
                    ${status.label}
                </span>
            </div>
            <div class="detail-section">
                <h3>Açıklama</h3>
                <p>${item.description || 'Açıklama yok'}</p>
            </div>
        `;
    }

    detailHTML += `
            <div class="detail-actions">
                <button class="btn btn-secondary" onclick="closeModal('modal-admin-detail')">Kapat</button>
                ${item.status === 'editorReview' ? `
                    <button class="btn btn-primary" onclick="handleAdminApprove('${item.id}'); closeModal('modal-admin-detail');">
                        <span class="material-icons">check</span>
                        Onayla
                    </button>
                    <button class="btn btn-secondary" onclick="handleAdminReject('${item.id}'); closeModal('modal-admin-detail');" style="background: rgba(255, 87, 34, 0.1); color: var(--color-highlight);">
                        <span class="material-icons">block</span>
                        Reddet
                    </button>
                    <button class="btn btn-secondary" onclick="handleAdminSendToEditor('${item.id}'); closeModal('modal-admin-detail');" style="background: rgba(251, 191, 36, 0.1); color: #f59e0b;">
                        <span class="material-icons">redo</span>
                        Editöre Geri Gönder
                    </button>
                ` : ''}
                <button class="btn btn-secondary" onclick="handleAdminEdit('${item.id}')">
                    <span class="material-icons">edit</span>
                    Düzenle
                </button>
            </div>
        </div>
    `;

    content.innerHTML = detailHTML;
    openModal('modal-admin-detail');
}

function resetAdminFilters() {
    const filters = {
        city: '',
        district: '',
        categories: [],
        search: ''
    };
    const searchInput = document.getElementById('admin-search');
    if (searchInput) searchInput.value = '';
    updateAdminFilterLabels(filters);
    renderAdminPlaces(getCurrentAdminTab(), filters);
}

// Make functions available globally
window.initAdminPanelPage = initAdminPanelPage;
window.handleAdminApprove = handleAdminApprove;
window.handleAdminReject = handleAdminReject;
window.handleAdminSendToEditor = handleAdminSendToEditor;
window.handleAdminEdit = handleAdminEdit;
window.handleAdminDelete = handleAdminDelete;
window.showAdminItemDetail = showAdminItemDetail;
window.resetAdminFilters = resetAdminFilters;

