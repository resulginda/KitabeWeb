// My Suggestions Page
import { getDbSync } from '../firebase-config.js';
import { getCurrentUser } from '../auth.js';
import { getPlaceImageUrl } from '../utils/imageUtils.js';
import { 
    collection, 
    query, 
    where, 
    onSnapshot,
    orderBy,
    doc,
    deleteDoc
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { navigateToPage } from '../navigation.js';

let suggestions = [];
let suggestionsListener = null;
let placesListener = null;

const statusInfo = {
    pending: { label: 'Taslak / Editör İncelemesinde', description: 'İçeriğiniz şu anda editör incelemesinde, isterseniz düzenleyebilirsiniz.', color: '#fbbf24', bgColor: '#fef3c7' },
    editorReview: { label: 'Editör Onayladı', description: 'Editör içeriğinizi onayladı, şu anda admin onayı bekleniyor.', color: '#60a5fa', bgColor: '#dbeafe' },
    published: { label: 'Yayınlandı', description: 'İçeriğiniz yayınlanmıştır. Artık tüm kullanıcılar tarafından görülebilir.', color: '#34d399', bgColor: '#d1fae5' },
    rejected: { label: 'Reddedildi', description: 'İçeriğiniz admin tarafından reddedilmiştir.', color: '#ef4444', bgColor: '#fee2e2' },
    needsFix: { label: 'Düzenleme Gerekiyor', description: 'İçeriğinizin üzerinde düzenleme yapmanız gerekiyor.', color: '#f59e0b', bgColor: '#fef3c7' },
    pending_editor: { label: 'Düzenleme Önerisi - Editör İncelemesinde', description: 'Düzenleme öneriniz şu anda editör incelemesinde.', color: '#fbbf24', bgColor: '#fef3c7' },
    editor_approved: { label: 'Düzenleme Önerisi - Admin Onayı Bekleniyor', description: 'Editör önerinizi onayladı, şu anda admin onayı bekleniyor.', color: '#60a5fa', bgColor: '#dbeafe' },
    admin_approved: { label: 'Düzenleme Önerisi - Onaylandı', description: 'Düzenleme öneriniz onaylandı ve uygulandı.', color: '#34d399', bgColor: '#d1fae5' }
};

export function initMySuggestionsPage() {
    const container = document.getElementById('my-suggestions-container');
    if (!container) return;

    const user = getCurrentUser();
    if (!user) {
        container.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">lock</span>
                <h3>Giriş Gerekli</h3>
                <p>Önerilerinizi görmek için lütfen giriş yapın</p>
            </div>
        `;
        return;
    }

    loadMySuggestions(user.uid);
}

function loadMySuggestions(userId) {
    const db = getDbSync();
    const container = document.getElementById('my-suggestions-container');
    if (!container) return;

    // Load places created by user
    const qPlaces = query(
        collection(db, 'places'),
        where('createdBy', '==', userId),
        orderBy('createdAt', 'desc')
    );

    if (placesListener) placesListener();

    placesListener = onSnapshot(qPlaces, (snapshot) => {
        const placesList = [];
        snapshot.forEach((doc) => {
            const data = doc.data();
            placesList.push({
                id: doc.id,
                ...data,
                category: Array.isArray(data.category) ? data.category : (data.category ? [data.category] : []),
                _isPlaceSuggestion: false
            });
        });

        // Load placeSuggestions created by user
        const qPlaceSuggestions = query(
            collection(db, 'placeSuggestions'),
            where('createdBy.id', '==', userId),
            orderBy('createdAt', 'desc')
        );

        if (suggestionsListener) suggestionsListener();

        suggestionsListener = onSnapshot(qPlaceSuggestions, (snapshot) => {
            const placeSuggestionsList = [];
            snapshot.forEach((doc) => {
                const data = doc.data();
                placeSuggestionsList.push({
                    id: doc.id,
                    name: data.type === 'EDIT' 
                        ? `Düzenleme: ${data.changes.name || 'Yer adı'}`
                        : (data.changes.name || 'Yeni Yer Önerisi'),
                    description: data.changes.description || '',
                    city: data.changes.city || '',
                    district: data.changes.district || '',
                    category: Array.isArray(data.changes.category) ? data.changes.category : [],
                    imageUrl: data.changes.imageUrl || '',
                    status: data.status,
                    createdAt: data.createdAt,
                    _isPlaceSuggestion: true,
                    _suggestionData: data
                });
            });

            // Combine and sort
            suggestions = [...placesList, ...placeSuggestionsList].sort((a, b) => {
                const aTime = a.createdAt?.toMillis?.() || a.createdAt || 0;
                const bTime = b.createdAt?.toMillis?.() || b.createdAt || 0;
                return bTime - aTime;
            });

            renderMySuggestions();
        }, (error) => {
            console.error('MySuggestions placeSuggestions error:', error);
        });
    }, (error) => {
        console.error('MySuggestions places error:', error);
    });
}

function renderMySuggestions() {
    const container = document.getElementById('my-suggestions-container');
    if (!container) return;

    if (suggestions.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">lightbulb_outline</span>
                <h3>Henüz bir yer önermediniz</h3>
                <p>Yeni yer önermek için hesap sayfasından "Yeni Yer Öner" butonuna tıklayın</p>
            </div>
        `;
        return;
    }

    container.innerHTML = '';

    suggestions.forEach(item => {
        const status = statusInfo[item.status] || { 
            label: item.status, 
            description: 'Durum bilinmiyor', 
            color: '#6b7280', 
            bgColor: '#f3f4f6' 
        };

        const card = document.createElement('div');
        card.className = 'place-card';
        
        card.innerHTML = `
            <div class="place-card-content">
                <img src="${getPlaceImageUrl(item)}" 
                     alt="${item.name}" 
                     class="place-card-image"
                     onerror="this.src='./place_holder.png'">
                <div class="place-card-info">
                    <h3 class="place-card-title">${item.name || 'İsimsiz Yer'}</h3>
                    <div class="place-card-location">
                        <span class="material-icons" style="font-size: 16px;">location_on</span>
                        <span>${item.city || ''} / ${item.district || ''}</span>
                    </div>
                    <div class="status-badge" style="background: ${status.bgColor}; color: ${status.color}; padding: 6px 12px; border-radius: 8px; margin-top: 8px; display: inline-block;">
                        ${status.label}
                    </div>
                    <p style="color: var(--color-subtext); font-size: 13px; margin-top: 8px;">${status.description}</p>
                </div>
                ${(item.status === 'pending' || item.status === 'pending_editor') ? `
                    <div class="place-card-actions" style="margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--color-divider);">
                        <button class="btn btn-primary" onclick="editSuggestion('${item.id}', ${item._isPlaceSuggestion})">
                            <span class="material-icons">edit</span>
                            Düzenle
                        </button>
                        <button class="btn btn-secondary" onclick="deleteSuggestion('${item.id}', ${item._isPlaceSuggestion})" style="background: rgba(255, 87, 34, 0.1); color: var(--color-highlight);">
                            <span class="material-icons">delete</span>
                            Sil
                        </button>
                    </div>
                ` : ''}
                ${item.status === 'admin_approved' ? `
                    <div style="margin-top: 8px; padding: 10px; background: #d1fae5; border-radius: 8px;">
                        <p style="color: #34d399; font-weight: bold; font-size: 13px; text-align: center;">
                            Öneriniz onaylandı ve uygulandı
                        </p>
                    </div>
                ` : ''}
            </div>
        `;

        container.appendChild(card);
    });
}

async function editSuggestion(id, isPlaceSuggestion) {
    if (isPlaceSuggestion) {
        // Navigate to suggestion page with suggestion ID
        navigateToPage('suggestion');
        // TODO: Load suggestion data
    } else {
        // Navigate to suggestion page with place ID
        navigateToPage('suggestion');
        // TODO: Load place data for editing
    }
}

async function deleteSuggestion(id, isPlaceSuggestion) {
    if (!confirm('Bu öneriyi silmek istediğinize emin misiniz?')) {
        return;
    }

    try {
        const db = getDbSync();
        if (isPlaceSuggestion) {
            await deleteDoc(doc(db, 'placeSuggestions', id));
        } else {
            // For places, we might want to just mark as deleted or actually delete
            // For now, we'll just delete the document
            await deleteDoc(doc(db, 'places', id));
        }
        alert('Öneri silindi');
    } catch (error) {
        console.error('Öneri silme hatası:', error);
        alert('Hata: ' + error.message);
    }
}

// Make functions available globally
window.initMySuggestionsPage = initMySuggestionsPage;
window.editSuggestion = editSuggestion;
window.deleteSuggestion = deleteSuggestion;

