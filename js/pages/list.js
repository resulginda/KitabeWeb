// List Page
import { getPlaces, filterPlaces } from '../places.js';
import { renderPlaceCardAsync } from '../components/placeCard.js';
import { debounce, openModal, closeModal } from '../utils.js';
import { CATEGORY_OPTIONS } from '../utils.js';

let currentFilters = {
    city: '',
    district: '',
    categories: [],
    search: ''
};

let sortBy = 'name'; // 'name', 'city', 'category'
let sortOrder = 'asc'; // 'asc', 'desc'

export function initListPage() {
    const searchInput = document.getElementById('list-search');
    const cityFilter = document.getElementById('list-city-filter');
    const districtFilter = document.getElementById('list-district-filter');
    const categoryFilter = document.getElementById('list-category-filter');
    const placesContainer = document.getElementById('list-places-container');

    // Add sort controls to the page if they don't exist
    addSortControls();

    // Search
    if (searchInput) {
        searchInput.addEventListener('input', debounce((e) => {
            currentFilters.search = e.target.value;
            updatePlaces();
        }, 300));
    }

    // City filter
    if (cityFilter) {
        cityFilter.addEventListener('click', () => {
            openCityFilterModal();
        });
    }

    // District filter
    if (districtFilter) {
        districtFilter.addEventListener('click', () => {
            if (!currentFilters.city) {
                alert('Önce bir şehir seçin');
                return;
            }
            openDistrictFilterModal();
        });
    }

    // Category filter
    if (categoryFilter) {
        categoryFilter.addEventListener('click', () => {
            openCategoryFilterModal();
        });
    }

    // Initial load
    updatePlaces();
}

function addSortControls() {
    const filterContainer = document.querySelector('#page-list .search-filter-container');
    if (!filterContainer) return;
    
    // Check if sort controls already exist
    if (document.getElementById('list-sort-container')) return;
    
    const sortContainer = document.createElement('div');
    sortContainer.id = 'list-sort-container';
    sortContainer.className = 'list-sort-container';
    sortContainer.innerHTML = `
        <div class="sort-controls">
            <span class="sort-label">Sırala:</span>
            <select id="list-sort-by" class="sort-select">
                <option value="name">İsme Göre</option>
                <option value="city">Şehre Göre</option>
                <option value="category">Kategoriye Göre</option>
            </select>
            <button id="list-sort-order" class="btn-icon sort-order-btn" title="Sıralama Yönü">
                <span class="material-icons">arrow_upward</span>
            </button>
        </div>
        <div class="list-stats" id="list-stats">
            <span id="list-count">0 yer</span>
        </div>
    `;
    
    filterContainer.appendChild(sortContainer);
    
    // Sort by change
    const sortBySelect = document.getElementById('list-sort-by');
    if (sortBySelect) {
        sortBySelect.value = sortBy;
        sortBySelect.addEventListener('change', (e) => {
            sortBy = e.target.value;
            updatePlaces();
        });
    }
    
    // Sort order toggle
    const sortOrderBtn = document.getElementById('list-sort-order');
    if (sortOrderBtn) {
        updateSortOrderIcon();
        sortOrderBtn.addEventListener('click', () => {
            sortOrder = sortOrder === 'asc' ? 'desc' : 'asc';
            updateSortOrderIcon();
            updatePlaces();
        });
    }
}

function updateSortOrderIcon() {
    const sortOrderBtn = document.getElementById('list-sort-order');
    if (sortOrderBtn) {
        const icon = sortOrderBtn.querySelector('.material-icons');
        if (icon) {
            icon.textContent = sortOrder === 'asc' ? 'arrow_upward' : 'arrow_downward';
        }
    }
}

function updatePlaces() {
    const placesContainer = document.getElementById('list-places-container');
    if (!placesContainer) return;

    const places = getPlaces();
    let filtered = filterPlaces({
        ...currentFilters,
        places: places
    });

    // Sort places
    filtered = sortPlaces(filtered);

    // Update stats
    updateListStats(filtered.length);

    placesContainer.innerHTML = '';

    if (filtered.length === 0) {
        placesContainer.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">search_off</span>
                <h3>Sonuç bulunamadı</h3>
                <p>Arama kriterlerinizi değiştirerek tekrar deneyin</p>
            </div>
        `;
        return;
    }

    // Render places
    const renderPromises = filtered.map(async (place) => {
        const card = await renderPlaceCardAsync(place);
        return card;
    });
    
    Promise.all(renderPromises).then(cards => {
        cards.forEach(card => {
            placesContainer.appendChild(card);
        });
    });
}

function sortPlaces(places) {
    const sorted = [...places];
    
    sorted.sort((a, b) => {
        let aValue, bValue;
        
        switch (sortBy) {
            case 'name':
                aValue = (a.name || '').toLowerCase();
                bValue = (b.name || '').toLowerCase();
                break;
            case 'city':
                aValue = (a.city || '').toLowerCase();
                bValue = (b.city || '').toLowerCase();
                // If cities are equal, sort by district
                if (aValue === bValue) {
                    aValue = (a.district || '').toLowerCase();
                    bValue = (b.district || '').toLowerCase();
                }
                break;
            case 'category':
                aValue = Array.isArray(a.category) ? a.category.join(', ').toLowerCase() : (a.category || '').toLowerCase();
                bValue = Array.isArray(b.category) ? b.category.join(', ').toLowerCase() : (b.category || '').toLowerCase();
                break;
            default:
                return 0;
        }
        
        if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
        return 0;
    });
    
    return sorted;
}

function updateListStats(count) {
    const statsElement = document.getElementById('list-count');
    if (statsElement) {
        statsElement.textContent = `${count} yer`;
    }
}

function openCityFilterModal() {
    const list = document.getElementById('city-filter-list');
    if (!list) return;

    list.innerHTML = '';
    
    const places = getPlaces();
    const cities = [...new Set(places.map(p => p.city))].sort();

    const allItem = document.createElement('div');
    allItem.className = `filter-item ${!currentFilters.city ? 'active' : ''}`;
    allItem.textContent = 'Tümü';
    allItem.addEventListener('click', () => {
        currentFilters.city = '';
        currentFilters.district = '';
        updateFilterLabels();
        updatePlaces();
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
            updateFilterLabels();
            updatePlaces();
            closeModal('modal-city-filter');
        });
        list.appendChild(item);
    });

    openModal('modal-city-filter');
}

function openDistrictFilterModal() {
    const list = document.getElementById('district-filter-list');
    if (!list || !currentFilters.city) return;

    list.innerHTML = '';
    
    const places = getPlaces();
    const districts = [...new Set(
        places.filter(p => p.city === currentFilters.city).map(p => p.district)
    )].sort();

    const allItem = document.createElement('div');
    allItem.className = `filter-item ${!currentFilters.district ? 'active' : ''}`;
    allItem.textContent = 'Tümü';
    allItem.addEventListener('click', () => {
        currentFilters.district = '';
        updateFilterLabels();
        updatePlaces();
        closeModal('modal-district-filter');
    });
    list.appendChild(allItem);

    districts.forEach(district => {
        const item = document.createElement('div');
        item.className = `filter-item ${currentFilters.district === district ? 'active' : ''}`;
        item.textContent = district;
        item.addEventListener('click', () => {
            currentFilters.district = district;
            updateFilterLabels();
            updatePlaces();
            closeModal('modal-district-filter');
        });
        list.appendChild(item);
    });

    openModal('modal-district-filter');
}

function openCategoryFilterModal() {
    const list = document.getElementById('category-filter-list');
    if (!list) return;

    list.innerHTML = '';

    CATEGORY_OPTIONS.forEach(category => {
        const item = document.createElement('div');
        item.className = 'filter-item';
        const checkbox = document.createElement('div');
        checkbox.className = 'filter-item-checkbox';
        checkbox.innerHTML = `
            <input type="checkbox" id="list-cat-${category}" ${currentFilters.categories.includes(category) ? 'checked' : ''}>
            <label for="list-cat-${category}">${category}</label>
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
            updateFilterLabels();
            updatePlaces();
        });
        
        list.appendChild(item);
    });

    openModal('modal-category-filter');
}

function updateFilterLabels() {
    const cityLabel = document.getElementById('list-city-label');
    const districtLabel = document.getElementById('list-district-label');
    const categoryLabel = document.getElementById('list-category-label');

    if (cityLabel) {
        cityLabel.textContent = currentFilters.city || 'Şehir';
    }
    if (districtLabel) {
        districtLabel.textContent = currentFilters.district || 'İlçe';
    }
    if (categoryLabel) {
        categoryLabel.textContent = currentFilters.categories.length > 0 
            ? `${currentFilters.categories.length} kategori` 
            : 'Kategori';
    }
}

// Make initListPage available globally
window.initListPage = initListPage;

