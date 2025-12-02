// Home Page
import { getPlaces, filterPlaces } from '../places.js';
import { debounce, openModal, closeModal } from '../utils.js';
import { CATEGORY_OPTIONS } from '../utils.js';

let currentFilters = {
    city: '',
    district: '',
    categories: [],
    search: ''
};

let homeMap = null;
let homeMarkers = [];
let activePlaceId = null;
let currentPage = 1;
let itemsPerPage = 50; // Show 50 places per page on map
let totalFilteredPlaces = [];

export function initHomePage() {
    const searchInput = document.getElementById('home-search');
    const cityFilter = document.getElementById('home-city-filter');
    const districtFilter = document.getElementById('home-district-filter');
    const categoryFilter = document.getElementById('home-category-filter');
    const resetFilter = document.getElementById('home-reset-filter');

    // Initialize map
    if (window.google && window.google.maps) {
        initHomeMapInstance();
    } else if (window.googleMapsReady) {
        // Google Maps already loaded
        initHomeMapInstance();
    } else {
        // Wait for Google Maps to load
        const originalInitGoogleMaps = window.initGoogleMaps;
        window.initGoogleMaps = function() {
            // Call original callback if exists
            if (originalInitGoogleMaps) {
                originalInitGoogleMaps();
            }
            // Initialize home map
            setTimeout(() => {
                initHomeMapInstance();
            }, 100);
        };
        
        // Also check periodically in case callback was already called
        let checkCount = 0;
        const checkInterval = setInterval(() => {
            checkCount++;
            if (window.google && window.google.maps) {
                clearInterval(checkInterval);
                initHomeMapInstance();
            } else if (checkCount > 50) { // 5 seconds max
                clearInterval(checkInterval);
                console.warn('Google Maps loading timeout');
            }
        }, 100);
    }

    // Search
    if (searchInput) {
        searchInput.addEventListener('input', debounce((e) => {
            currentFilters.search = e.target.value;
            updateHomePage();
        }, 300));
    }

    // City filter
    if (cityFilter) {
        cityFilter.addEventListener('click', () => {
            openCityFilterModal('home');
        });
    }

    // District filter
    if (districtFilter) {
        districtFilter.addEventListener('click', () => {
            if (!currentFilters.city) {
                alert('Önce bir şehir seçin');
                return;
            }
            openDistrictFilterModal('home');
        });
    }

    // Category filter
    if (categoryFilter) {
        categoryFilter.addEventListener('click', () => {
            openCategoryFilterModal('home');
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
            updateFilterLabels();
            currentPage = 1;
            updateHomePage();
            if (homeMap) {
                homeMap.setCenter({ lat: 39.0, lng: 34.5 });
                homeMap.setZoom(6);
            }
        });
    }

    // Refresh button
    const refreshBtn = document.getElementById('home-refresh-btn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', async () => {
            refreshBtn.disabled = true;
            refreshBtn.innerHTML = '<span class="material-icons" style="animation: spin 1s linear infinite;">sync</span><span>Yenileniyor...</span>';
            
            // Reload places from Firestore
            const { refreshPlaces } = await import('../places.js');
            await refreshPlaces();
            
            currentPage = 1;
            updateHomePage();
            
            refreshBtn.disabled = false;
            refreshBtn.innerHTML = '<span class="material-icons">sync</span><span>Yenile</span>';
        });
    }

    // Pagination buttons
    const prevPageBtn = document.getElementById('home-prev-page');
    const nextPageBtn = document.getElementById('home-next-page');
    
    if (prevPageBtn) {
        prevPageBtn.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                updateHomePage();
            }
        });
    }
    
    if (nextPageBtn) {
        nextPageBtn.addEventListener('click', () => {
            const totalPages = Math.ceil(totalFilteredPlaces.length / itemsPerPage);
            if (currentPage < totalPages) {
                currentPage++;
                updateHomePage();
            }
        });
    }

    // Initial load
    updateHomePage();
}

function initHomeMapInstance() {
    const mapContainer = document.getElementById('home-map');
    if (!mapContainer || homeMap) return;
    
    // Check if Google Maps is loaded
    if (typeof google === 'undefined' || !google.maps) {
        console.warn('Google Maps not ready, will retry...');
        // Retry after a short delay
        setTimeout(() => {
            if (typeof google !== 'undefined' && google.maps) {
                initHomeMapInstance();
            }
        }, 500);
        return;
    }

    try {
        homeMap = new google.maps.Map(mapContainer, {
            center: { lat: 39.0, lng: 34.5 }, // Turkey center
            zoom: 6,
            styles: [
                {
                    featureType: 'poi',
                    elementType: 'labels',
                    stylers: [{ visibility: 'off' }]
                }
            ]
        });
    } catch (error) {
        console.error('Error creating Google Maps instance:', error);
        return;
    }

    // Callout close button
    const calloutClose = document.getElementById('home-callout-close');
    if (calloutClose) {
        calloutClose.addEventListener('click', () => {
            const callout = document.getElementById('home-map-callout');
            if (callout) callout.style.display = 'none';
            activePlaceId = null;
        });
    }

    // Callout button
    const calloutButton = document.getElementById('home-callout-button');
    if (calloutButton) {
        calloutButton.addEventListener('click', () => {
            if (activePlaceId && window.showPlaceDetail) {
                window.showPlaceDetail(activePlaceId);
            }
        });
    }

    updateHomePage();
}

function updateHomePage() {
    const places = getPlaces();
    const filtered = filterPlaces({
        ...currentFilters,
        places: places
    });

    // Store total filtered places for pagination
    totalFilteredPlaces = filtered;

    // Calculate pagination
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedPlaces = filtered.slice(startIndex, endIndex);

    // Update map markers (show only current page)
    updateHomeMapMarkers(paginatedPlaces);

    // Update category chips
    updateCategoryChips();
    
    // Show featured places count or summary
    updateHomeSummary(filtered);
    
    // Update pagination controls
    updatePaginationControls(totalPages, filtered.length);
}

function updateHomeSummary(filteredPlaces) {
    // Home page shows map-focused view, no full list
    // Just update any summary info if needed
    const summaryElement = document.getElementById('home-summary');
    if (summaryElement) {
        const totalPages = Math.ceil(filteredPlaces.length / itemsPerPage);
        if (totalPages > 1) {
            summaryElement.textContent = `${filteredPlaces.length} yer bulundu (Sayfa ${currentPage}/${totalPages})`;
        } else {
            summaryElement.textContent = `${filteredPlaces.length} yer bulundu`;
        }
    }
}

function updatePaginationControls(totalPages, totalPlaces) {
    const paginationContainer = document.getElementById('home-pagination');
    const prevBtn = document.getElementById('home-prev-page');
    const nextBtn = document.getElementById('home-next-page');
    const pageInfo = document.getElementById('home-page-info');
    
    if (!paginationContainer || !prevBtn || !nextBtn || !pageInfo) return;
    
    if (totalPages > 1) {
        paginationContainer.style.display = 'block';
        
        prevBtn.disabled = currentPage === 1;
        nextBtn.disabled = currentPage === totalPages;
        
        const startIndex = (currentPage - 1) * itemsPerPage + 1;
        const endIndex = Math.min(currentPage * itemsPerPage, totalPlaces);
        pageInfo.textContent = `${startIndex}-${endIndex} / ${totalPlaces}`;
    } else {
        paginationContainer.style.display = 'none';
    }
}

function updateHomeMapMarkers(places) {
    if (!homeMap) {
        if (window.google && window.google.maps) {
            initHomeMapInstance();
            // After initialization, update markers
            setTimeout(() => {
                if (homeMap) {
                    updateHomeMapMarkers(places);
                }
            }, 100);
        } else {
            // Wait for Google Maps
            setTimeout(() => updateHomeMapMarkers(places), 500);
        }
        return;
    }
    
    // Double check Google Maps is available
    if (typeof google === 'undefined' || !google.maps) {
        console.warn('Google Maps not available for markers');
        return;
    }

    // Clear existing markers
    homeMarkers.forEach(marker => marker.setMap(null));
    homeMarkers = [];

    if (places.length === 0) return;

    // Add markers for places with valid coordinates
    const validPlaces = places.filter(p => 
        typeof p.latitude === 'number' && 
        typeof p.longitude === 'number' &&
        p.latitude !== 0 && 
        p.longitude !== 0
    );

    validPlaces.forEach(place => {
        try {
            const marker = new google.maps.Marker({
                position: { lat: place.latitude, lng: place.longitude },
                map: homeMap,
                title: place.name,
                animation: google.maps.Animation.DROP
            });

            marker.addListener('click', () => {
                activePlaceId = place.id;
                showMapCallout(place, marker);
                
                // Zoom to marker
                homeMap.setCenter({ lat: place.latitude, lng: place.longitude });
                homeMap.setZoom(12);
            });

            homeMarkers.push(marker);
        } catch (error) {
            console.error('Error creating marker for place:', place.name, error);
        }
    });

    // Fit bounds to show all markers
    if (validPlaces.length > 0) {
        const bounds = new google.maps.LatLngBounds();
        validPlaces.forEach(place => {
            bounds.extend(new google.maps.LatLng(place.latitude, place.longitude));
        });
        
        if (validPlaces.length === 1) {
            homeMap.setCenter({ lat: validPlaces[0].latitude, lng: validPlaces[0].longitude });
            homeMap.setZoom(12);
        } else if (currentFilters.city) {
            // If city filter is active, fit to bounds
            homeMap.fitBounds(bounds);
        } else {
            // Default view for Turkey
            homeMap.setCenter({ lat: 39.0, lng: 34.5 });
            homeMap.setZoom(6);
        }
    }
}

function showMapCallout(place, marker) {
    const callout = document.getElementById('home-map-callout');
    const title = document.getElementById('home-callout-title');
    const subtitle = document.getElementById('home-callout-subtitle');
    const button = document.getElementById('home-callout-button');
    const closeBtn = document.getElementById('home-callout-close');

    if (!callout || !title || !subtitle) return;

    title.textContent = place.name || 'İsimsiz Yer';
    subtitle.textContent = `${place.city || ''} / ${place.district || ''} • ${Array.isArray(place.category) ? place.category.join(', ') : (place.category || '')}`;
    
    if (button) {
        button.onclick = () => {
            if (window.showPlaceDetail) {
                window.showPlaceDetail(place.id);
            }
            callout.style.display = 'none';
        };
    }

    if (closeBtn) {
        closeBtn.onclick = () => {
            callout.style.display = 'none';
            activePlaceId = null;
        };
    }

    callout.style.display = 'block';
}

function updateCategoryChips() {
    const chipsContainer = document.getElementById('home-category-chips');
    if (!chipsContainer) return;

    if (currentFilters.categories.length === 0) {
        chipsContainer.innerHTML = '';
        return;
    }

    chipsContainer.innerHTML = currentFilters.categories.map(cat => {
        const opt = CATEGORY_OPTIONS.find(o => o === cat);
        return `<span class="place-tag" style="margin-right: 8px; margin-bottom: 4px;">${cat}</span>`;
    }).join('');
}

function openCityFilterModal(page) {
    const modal = document.getElementById('modal-city-filter');
    const list = document.getElementById('city-filter-list');
    
    if (!list) return;

    list.innerHTML = '';
    
    const places = getPlaces();
    const cities = [...new Set(places.map(p => p.city))].sort();

    // Add "Tümü" option
    const allItem = document.createElement('div');
    allItem.className = `filter-item ${!currentFilters.city ? 'active' : ''}`;
    allItem.textContent = 'Tümü';
    allItem.addEventListener('click', () => {
        currentFilters.city = '';
        currentFilters.district = '';
        updateFilterLabels();
        updateHomePage();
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
        updateHomePage();
        closeModal('modal-city-filter');
        });
        list.appendChild(item);
    });

    openModal('modal-city-filter');
}

function openDistrictFilterModal(page) {
    const modal = document.getElementById('modal-district-filter');
    const list = document.getElementById('district-filter-list');
    
    if (!list || !currentFilters.city) return;

    list.innerHTML = '';
    
    const places = getPlaces();
    const districts = [...new Set(
        places.filter(p => p.city === currentFilters.city).map(p => p.district)
    )].sort();

    // Add "Tümü" option
    const allItem = document.createElement('div');
    allItem.className = `filter-item ${!currentFilters.district ? 'active' : ''}`;
    allItem.textContent = 'Tümü';
    allItem.addEventListener('click', () => {
        currentFilters.district = '';
        updateFilterLabels();
        updateHomePage();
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
        updateHomePage();
        closeModal('modal-district-filter');
        });
        list.appendChild(item);
    });

    openModal('modal-district-filter');
}

function openCategoryFilterModal(page) {
    const modal = document.getElementById('modal-category-filter');
    const list = document.getElementById('category-filter-list');
    
    if (!list) return;

    list.innerHTML = '';

    CATEGORY_OPTIONS.forEach(category => {
        const item = document.createElement('div');
        item.className = 'filter-item';
        const checkbox = document.createElement('div');
        checkbox.className = 'filter-item-checkbox';
        checkbox.innerHTML = `
            <input type="checkbox" id="cat-${category}" ${currentFilters.categories.includes(category) ? 'checked' : ''}>
            <label for="cat-${category}">${category}</label>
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
            updateHomePage();
        });
        
        list.appendChild(item);
    });

    openModal('modal-category-filter');
}

function updateFilterLabels() {
    const cityLabel = document.getElementById('home-city-label');
    const districtLabel = document.getElementById('home-district-label');
    const categoryLabel = document.getElementById('home-category-label');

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

// Make initHomePage available globally
window.initHomePage = initHomePage;

