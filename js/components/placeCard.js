// Place Card Component
import { isFavorite } from '../favorites.js';
import { formatDistance } from '../utils.js';
import { getPlaceImageUrl } from '../utils/imageUtils.js';

export function renderPlaceCard(place, options = {}) {
    const card = document.createElement('div');
    card.className = 'place-card';
    
    const favorite = isFavorite(place.id);
    // isInRoute will be checked dynamically when needed
    
    const imageUrl = getPlaceImageUrl(place);
    
    card.innerHTML = `
        <img src="${imageUrl}" alt="${place.name}" class="place-card-image" 
             onerror="this.src='./place_holder.png'">
        <div class="place-card-content">
            <h3 class="place-card-title">${place.name}</h3>
            <div class="place-card-location">
                <span class="material-icons" style="font-size: 16px;">location_on</span>
                <span>${place.city} / ${place.district}</span>
                ${options.showDistance && options.distance !== undefined ? `
                    <span style="margin-left: 8px; color: var(--color-accent); font-weight: 500;">
                        • ${formatDistance(options.distance)}
                    </span>
                ` : ''}
            </div>
            <p class="place-card-description">${place.description || 'Açıklama bulunmamaktadır.'}</p>
            ${place.category && place.category.length > 0 ? `
                <div class="place-card-tags">
                    ${place.category.slice(0, 3).map(cat => `<span class="place-tag">${cat}</span>`).join('')}
                    ${place.category.length > 3 ? `<span class="place-tag">+${place.category.length - 3}</span>` : ''}
                </div>
            ` : ''}
            <div class="place-card-actions">
                <button class="btn-icon" onclick="showPlaceDetail('${place.id}')" title="Detayları Gör">
                    <span class="material-icons">info</span>
                </button>
                ${options.showRemoveFromRoute ? `
                    <button class="btn-icon" onclick="removeFromRoute('${place.id}')" title="Rotadan Çıkar" style="color: var(--color-highlight);">
                        <span class="material-icons">remove_circle</span>
                    </button>
                ` : ''}
            </div>
        </div>
    `;
    
    // Add click handler to card
    card.addEventListener('click', (e) => {
        // Don't trigger if clicking on buttons
        if (!e.target.closest('.btn-icon') && !e.target.closest('button')) {
            showPlaceDetail(place.id);
        }
    });
    
    return card;
}

// Async version for when we need to check route status
export async function renderPlaceCardAsync(place, options = {}) {
    const { isInRoute } = await import('../route.js');
    const inRoute = isInRoute(place.id);
    const favorite = isFavorite(place.id);
    
    const card = document.createElement('div');
    card.className = 'place-card';
    
    const imageUrl = getPlaceImageUrl(place);
    
    card.innerHTML = `
        <img src="${imageUrl}" alt="${place.name}" class="place-card-image" 
             onerror="this.src='./place_holder.png'">
        <div class="place-card-content">
            <h3 class="place-card-title">${place.name}</h3>
            <div class="place-card-location">
                <span class="material-icons" style="font-size: 16px;">location_on</span>
                <span>${place.city} / ${place.district}</span>
                ${options.showDistance && options.distance !== undefined ? `
                    <span style="margin-left: 8px; color: var(--color-accent); font-weight: 500;">
                        • ${formatDistance(options.distance)}
                    </span>
                ` : ''}
            </div>
            <p class="place-card-description">${place.description || 'Açıklama bulunmamaktadır.'}</p>
            ${place.category && place.category.length > 0 ? `
                <div class="place-card-tags">
                    ${place.category.slice(0, 3).map(cat => `<span class="place-tag">${cat}</span>`).join('')}
                    ${place.category.length > 3 ? `<span class="place-tag">+${place.category.length - 3}</span>` : ''}
                </div>
            ` : ''}
            <div class="place-card-actions">
                <button class="btn-icon" onclick="showPlaceDetail('${place.id}')" title="Detayları Gör">
                    <span class="material-icons">info</span>
                </button>
                ${options.showRemoveFromRoute ? `
                    <button class="btn-icon" onclick="removeFromRoute('${place.id}')" title="Rotadan Çıkar" style="color: var(--color-highlight);">
                        <span class="material-icons">remove_circle</span>
                    </button>
                ` : ''}
            </div>
        </div>
    `;
    
    // Add click handler to card
    card.addEventListener('click', (e) => {
        // Don't trigger if clicking on buttons
        if (!e.target.closest('.btn-icon') && !e.target.closest('button')) {
            showPlaceDetail(place.id);
        }
    });
    
    return card;
}

