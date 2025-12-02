// Favorites Page
import { getFavorites, removeFromFavorites, clearFavorites, removeManyFromFavorites } from '../favorites.js';
import { getPlaces } from '../places.js';
import { getPlaceImageUrl } from '../utils/imageUtils.js';
import { filterPlaces } from '../places.js';
import { debounce, openModal, closeModal, CATEGORY_OPTIONS } from '../utils.js';
import { navigateToPage } from '../navigation.js';

let currentFilters = {
    city: '',
    district: '',
    categories: [],
    search: ''
};

let selectMode = false;
let selectedIds = [];

export function initFavoritesPage() {
    const container = document.getElementById('favorites-places-container');
    if (!container) return;

    const searchInput = document.getElementById('favorites-search');
    const cityFilter = document.getElementById('favorites-city-filter');
    const districtFilter = document.getElementById('favorites-district-filter');
    const categoryFilter = document.getElementById('favorites-category-filter');
    const resetFilter = document.getElementById('favorites-reset-filter');
    const clearAllBtn = document.getElementById('favorites-clear-all');
    const selectModeBtn = document.getElementById('favorites-select-mode');
    const removeSelectedBtn = document.getElementById('favorites-remove-selected');
    const cancelSelectBtn = document.getElementById('favorites-cancel-select');

    // Search
    if (searchInput) {
        searchInput.addEventListener('input', debounce((e) => {
            currentFilters.search = e.target.value;
            renderFavorites();
        }, 300));
    }

    // City filter
    if (cityFilter) {
        cityFilter.addEventListener('click', () => {
            openFavoritesCityFilter();
        });
    }

    // District filter
    if (districtFilter) {
        districtFilter.addEventListener('click', () => {
            if (!currentFilters.city) {
                alert('Önce bir şehir seçin');
                return;
            }
            openFavoritesDistrictFilter();
        });
    }

    // Category filter
    if (categoryFilter) {
        categoryFilter.addEventListener('click', () => {
            openFavoritesCategoryFilter();
        });
    }

    // Reset filter
    if (resetFilter) {
        resetFilter.addEventListener('click', () => {
            currentFilters = {
                city: '',
                district: '',
                categories: [],
                search: ''
            };
            if (searchInput) searchInput.value = '';
            updateFavoritesFilterLabels();
            renderFavorites();
        });
    }

    // Clear all
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', () => {
            if (confirm('Tüm favorileri temizlemek istediğinize emin misiniz?')) {
                clearFavorites();
                renderFavorites();
            }
        });
    }

    // Select mode
    if (selectModeBtn) {
        selectModeBtn.addEventListener('click', () => {
            selectMode = true;
            selectedIds = [];
            updateFavoritesActions();
            renderFavorites();
        });
    }

    // Remove selected
    if (removeSelectedBtn) {
        removeSelectedBtn.addEventListener('click', () => {
            if (selectedIds.length === 0) return;
            if (confirm(`${selectedIds.length} favoriyi silmek istediğinize emin misiniz?`)) {
                removeManyFromFavorites(selectedIds);
                selectMode = false;
                selectedIds = [];
                updateFavoritesActions();
                renderFavorites();
            }
        });
    }

    // Cancel select
    if (cancelSelectBtn) {
        cancelSelectBtn.addEventListener('click', () => {
            selectMode = false;
            selectedIds = [];
            updateFavoritesActions();
            renderFavorites();
        });
    }

    // Initial render
    renderFavorites();
}

function renderFavorites() {
    const container = document.getElementById('favorites-places-container');
    if (!container) return;

    let favorites = getFavorites();
    
    // If favorites are just IDs, convert to place objects
    if (favorites.length > 0 && typeof favorites[0] === 'string') {
        const allPlaces = getPlaces();
        favorites = allPlaces.filter(p => favorites.includes(p.id));
    }
    
    const filtered = filterPlaces({
        ...currentFilters,
        places: favorites
    });

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">favorite_border</span>
                <h3>Hiç favori yer bulunamadı</h3>
                <p>Arama kutusu ve filtreleri kullanarak favorileriniz arasında işlem yapabilirsiniz.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = '';

    filtered.forEach(place => {
        const card = document.createElement('div');
        card.className = 'place-card';
        const isSelected = selectMode && selectedIds.includes(place.id);
        
        card.innerHTML = `
            <div class="place-card-content ${isSelected ? 'selected' : ''}" 
                 onclick="${selectMode ? `toggleFavoriteSelect('${place.id}')` : `showPlaceDetail('${place.id}')`}"
                 oncontextmenu="event.preventDefault(); enterSelectMode('${place.id}');">
                <img src="${getPlaceImageUrl(place)}" 
                     alt="${place.name}" 
                     class="place-card-image"
                     onerror="this.src='./place_holder.png'">
                <div class="place-card-info">
                    <h3 class="place-card-title">${place.name || 'İsimsiz Yer'}</h3>
                    <div class="place-card-location">
                        <span class="material-icons" style="font-size: 16px;">location_on</span>
                        <span>${place.city || ''} / ${place.district || ''}</span>
                    </div>
                    <p class="place-card-description">${place.description || 'Açıklama yok'}</p>
                    ${place.category && place.category.length > 0 ? `
                        <div class="place-card-tags">
                            ${place.category.slice(0, 3).map(cat => `<span class="place-tag">${cat}</span>`).join('')}
                            ${place.category.length > 3 ? `<span class="place-tag">+${place.category.length - 3}</span>` : ''}
                        </div>
                    ` : ''}
                </div>
                <button class="favorite-btn" onclick="event.stopPropagation(); removeFromFavorites('${place.id}');">
                    <span class="material-icons" style="color: var(--color-accent);">favorite</span>
                </button>
                ${isSelected ? `
                    <div class="selected-indicator">
                        <span class="material-icons" style="color: #e2af36;">check-circle</span>
                    </div>
                ` : ''}
            </div>
        `;

        container.appendChild(card);
    });
}

function toggleFavoriteSelect(id) {
    if (!selectMode) return;
    if (selectedIds.includes(id)) {
        selectedIds = selectedIds.filter(i => i !== id);
    } else {
        selectedIds.push(id);
    }
    updateFavoritesActions();
    renderFavorites();
}

function enterSelectMode(id) {
    if (!selectMode) {
        selectMode = true;
        selectedIds = [id];
        updateFavoritesActions();
        renderFavorites();
    }
}

function updateFavoritesActions() {
    const selectModeBtn = document.getElementById('favorites-select-mode');
    const removeSelectedBtn = document.getElementById('favorites-remove-selected');
    const cancelSelectBtn = document.getElementById('favorites-cancel-select');
    const clearAllBtn = document.getElementById('favorites-clear-all');

    if (selectMode) {
        if (selectModeBtn) selectModeBtn.style.display = 'none';
        if (clearAllBtn) clearAllBtn.style.display = 'none';
        if (removeSelectedBtn) removeSelectedBtn.style.display = 'flex';
        if (cancelSelectBtn) cancelSelectBtn.style.display = 'flex';
        if (removeSelectedBtn) {
            removeSelectedBtn.innerHTML = `
                <span class="material-icons">delete</span>
                <span>Seçilenleri Sil (${selectedIds.length})</span>
            `;
        }
    } else {
        if (selectModeBtn) selectModeBtn.style.display = 'flex';
        if (clearAllBtn) clearAllBtn.style.display = 'flex';
        if (removeSelectedBtn) removeSelectedBtn.style.display = 'none';
        if (cancelSelectBtn) cancelSelectBtn.style.display = 'none';
    }
}

function openFavoritesCityFilter() {
    const list = document.getElementById('city-filter-list');
    if (!list) return;

    list.innerHTML = '';
    
    let favorites = getFavorites();
    if (favorites.length > 0 && typeof favorites[0] === 'string') {
        const allPlaces = getPlaces();
        favorites = allPlaces.filter(p => favorites.includes(p.id));
    }
    const cities = [...new Set(favorites.map(p => p.city))].sort();

    const allItem = document.createElement('div');
    allItem.className = `filter-item ${!currentFilters.city ? 'active' : ''}`;
    allItem.textContent = 'Tümü';
    allItem.addEventListener('click', () => {
        currentFilters.city = '';
        currentFilters.district = '';
        updateFavoritesFilterLabels();
        renderFavorites();
        closeModal('modal-city-filter');
    });
    list.appendChild(allItem);

    cities.forEach(city => {
        const item = document.createElement('div');
        item.className = `filter-item ${currentFilters.city === city ? 'active' : ''}`;
        item.textContent = city;
        item.addEventListener('click', () => {
            currentFilters.city = city;
            currentFilters.district = '';
            updateFavoritesFilterLabels();
            renderFavorites();
            closeModal('modal-city-filter');
        });
        list.appendChild(item);
    });

    openModal('modal-city-filter');
}

function openFavoritesDistrictFilter() {
    const list = document.getElementById('district-filter-list');
    if (!list || !currentFilters.city) return;

    list.innerHTML = '';
    
    let favorites = getFavorites();
    if (favorites.length > 0 && typeof favorites[0] === 'string') {
        const allPlaces = getPlaces();
        favorites = allPlaces.filter(p => favorites.includes(p.id));
    }
    const districts = [...new Set(
        favorites.filter(p => p.city === currentFilters.city).map(p => p.district)
    )].sort();

    const allItem = document.createElement('div');
    allItem.className = `filter-item ${!currentFilters.district ? 'active' : ''}`;
    allItem.textContent = 'Tümü';
    allItem.addEventListener('click', () => {
        currentFilters.district = '';
        updateFavoritesFilterLabels();
        renderFavorites();
        closeModal('modal-district-filter');
    });
    list.appendChild(allItem);

    districts.forEach(district => {
        const item = document.createElement('div');
        item.className = `filter-item ${currentFilters.district === district ? 'active' : ''}`;
        item.textContent = district;
        item.addEventListener('click', () => {
            currentFilters.district = district;
            updateFavoritesFilterLabels();
            renderFavorites();
            closeModal('modal-district-filter');
        });
        list.appendChild(item);
    });

    openModal('modal-district-filter');
}

function openFavoritesCategoryFilter() {
    const list = document.getElementById('category-filter-list');
    if (!list) return;

    list.innerHTML = '';

    CATEGORY_OPTIONS.forEach(category => {
        const item = document.createElement('div');
        item.className = 'filter-item';
        const checkbox = document.createElement('div');
        checkbox.className = 'filter-item-checkbox';
        checkbox.innerHTML = `
            <input type="checkbox" id="fav-cat-${category}" ${currentFilters.categories.includes(category) ? 'checked' : ''}>
            <label for="fav-cat-${category}">${category}</label>
        `;
        item.appendChild(checkbox);
        
        const checkboxInput = checkbox.querySelector('input');
        checkboxInput.addEventListener('change', (e) => {
            if (e.target.checked) {
                if (!currentFilters.categories.includes(category)) {
                    currentFilters.categories.push(category);
                }
            } else {
                currentFilters.categories = currentFilters.categories.filter(c => c !== category);
            }
            updateFavoritesFilterLabels();
            renderFavorites();
        });
        
        list.appendChild(item);
    });

    openModal('modal-category-filter');
}

function updateFavoritesFilterLabels() {
    const cityLabel = document.getElementById('favorites-city-label');
    const districtLabel = document.getElementById('favorites-district-label');
    const categoryLabel = document.getElementById('favorites-category-label');

    if (cityLabel) cityLabel.textContent = currentFilters.city || 'Şehir';
    if (districtLabel) districtLabel.textContent = currentFilters.district || 'İlçe';
    if (categoryLabel) {
        categoryLabel.textContent = currentFilters.categories.length > 0 
            ? `${currentFilters.categories.length} kategori` 
            : 'Kategori';
    }
}

// Make functions available globally
window.initFavoritesPage = initFavoritesPage;
window.toggleFavoriteSelect = toggleFavoriteSelect;
window.enterSelectMode = enterSelectMode;
window.removeFromFavorites = removeFromFavorites;

