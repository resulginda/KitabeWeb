// Editor Panel Page
import { getDbSync } from '../firebase-config.js';
import { getPlaces } from '../places.js';
import { isEditor, getUserProfile } from '../auth.js';
import { 
    collection, 
    query, 
    where, 
    onSnapshot,
    doc,
    updateDoc,
    serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { approvePlaceSuggestionByEditor, rejectPlaceSuggestion } from '../utils/placeSuggestionUtils.js';
import { renderPlaceCardAsync } from '../components/placeCard.js';
import { CATEGORY_OPTIONS } from '../utils.js';

let pendingPlaces = [];
let waitingAdminPlaces = [];
let approvedPlaces = [];
let placeSuggestions = [];
let editorApprovedSuggestions = [];
let adminApprovedSuggestions = [];
let placesListener = null;
let suggestionsListener = null;
let editorApprovedListener = null;
let adminApprovedListener = null;

const TABS = [
    { key: 'pending', label: 'Düzenlenecekler' },
    { key: 'waiting', label: 'Onaya Gönderilenler' },
    { key: 'approved', label: 'Onaylananlar' },
];

export function initEditorPanelPage() {
    const container = document.getElementById('page-editor-panel');
    if (!container) {
        // Create container if doesn't exist
        const accountPage = document.getElementById('page-account');
        if (accountPage) {
            const newContainer = document.createElement('div');
            newContainer.id = 'page-editor-panel';
            newContainer.className = 'page';
            accountPage.parentNode.insertBefore(newContainer, accountPage.nextSibling);
        } else {
            return;
        }
    }
    
    const contentDiv = container.querySelector('#editor-panel-content') || container;

    if (!isEditor()) {
        contentDiv.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">lock</span>
                <h3>Yetki Gerekli</h3>
                <p>Bu sayfaya erişmek için editör yetkisine sahip olmanız gerekiyor</p>
            </div>
        `;
        return;
    }

    let currentTab = 'pending';
    const profile = getUserProfile();
    const editorId = profile?.id;

    // Load data
    loadEditorData(editorId);

    // Render UI
    renderEditorPanel(contentDiv, currentTab, editorId);
}

function renderEditorPanel(container, tab, editorId) {
    container.innerHTML = `
        <div class="page-header">
            <h1>Editör Paneli</h1>
        </div>
        <div class="tabs-container">
            ${TABS.map(t => `
                <button class="tab-btn ${tab === t.key ? 'active' : ''}" data-tab="${t.key}">
                    ${t.label} (${getTabCount(t.key)})
                </button>
            `).join('')}
        </div>
        <div class="places-container" id="editor-places-container">
            <div class="text-center">Yükleniyor...</div>
        </div>
    `;

    // Tab click handlers
    container.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const newTab = btn.dataset.tab;
            renderEditorPanel(container, newTab, editorId);
        });
    });

    // Render places
    renderEditorPlaces(tab);
}

function getTabCount(tabKey) {
    if (tabKey === 'pending') return pendingPlaces.length;
    if (tabKey === 'waiting') return waitingAdminPlaces.length;
    if (tabKey === 'approved') return approvedPlaces.length;
    return 0;
}

function renderEditorPlaces(tab) {
    const container = document.getElementById('editor-places-container');
    if (!container) return;

    const currentList = tab === 'pending' ? pendingPlaces : tab === 'waiting' ? waitingAdminPlaces : approvedPlaces;

    if (currentList.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">inbox</span>
                <h3>${tab === 'pending' ? 'Düzenlenecek öneri yok' : tab === 'waiting' ? 'Onaya gönderilmiş öneri yok' : 'Onaylanmış öneri yok'}</h3>
            </div>
        `;
        return;
    }

    container.innerHTML = '';

    const renderPromises = currentList.map(async (item) => {
        const card = document.createElement('div');
        card.className = 'place-card';
        
        const isPlaceSuggestion = item._isPlaceSuggestion;
        const suggestionData = item._suggestionData;
        const isUpdateRequest = item.requestType === 'updateRequest';

        card.innerHTML = `
            <div class="place-card-content">
                <h3 class="place-card-title">${item.name || 'İsimsiz Yer'}</h3>
                <div class="place-card-location">
                    <span class="material-icons" style="font-size: 16px;">location_on</span>
                    <span>${item.city || ''} / ${item.district || ''}</span>
                </div>
                <p class="place-card-description">${item.description || 'Açıklama yok'}</p>
                <div style="display: flex; align-items: center; gap: 8px; margin-top: 8px;">
                    <div class="user-avatar">
                        ${getInitials(item.owner?.name || '?')}
                    </div>
                    <span style="font-weight: 500; color: var(--color-subtext);">${item.owner?.name || 'Bilinmiyor'}</span>
                    ${isUpdateRequest ? `
                        <span class="status-badge" style="background: #fff3cd; color: #856404;">
                            <span class="material-icons" style="font-size: 14px;">update</span>
                            Güncelleme Talebi
                        </span>
                    ` : `
                        <span class="status-badge" style="background: #a3f6c9; color: #2a5;">
                            <span class="material-icons" style="font-size: 14px;">fiber_new</span>
                            Yeni
                        </span>
                    `}
                </div>
                ${item.requestReason ? `
                    <div style="margin-top: 8px; padding: 8px; background: #f8f9fa; border-radius: 6px;">
                        <p style="font-size: 12px; color: var(--color-subtext); font-style: italic;">
                            Talep Sebebi: ${item.requestReason}
                        </p>
                    </div>
                ` : ''}
                ${tab === 'pending' ? `
                    <div class="place-card-actions" style="margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--color-divider);">
                        <button class="btn btn-secondary" onclick="showEditorItemDetail('${item.id}', '${tab}')">
                            <span class="material-icons">search</span>
                            İncele
                        </button>
                        ${!isUpdateRequest ? `
                            <button class="btn btn-primary" onclick="handleEditorApprove('${item.id}', false)">
                                <span class="material-icons">check</span>
                                Admin Onayına Gönder
                            </button>
                        ` : `
                            <button class="btn btn-secondary" onclick="handleEditorReject('${item.id}')" style="background: rgba(255, 87, 34, 0.1); color: var(--color-highlight);">
                                <span class="material-icons">close</span>
                                Reddet
                            </button>
                            <button class="btn btn-primary" onclick="handleEditorApprove('${item.id}', true)">
                                <span class="material-icons">check</span>
                                Onayla
                            </button>
                        `}
                    </div>
                ` : `
                    <div class="place-card-actions" style="margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--color-divider);">
                        <button class="btn btn-secondary" onclick="showEditorItemDetail('${item.id}', '${tab}')">
                            <span class="material-icons">search</span>
                            İncele
                        </button>
                    </div>
                `}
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

function getInitials(name) {
    if (!name) return '?';
    const parts = name.split(' ');
    return parts.map(p => p?.charAt(0)?.toUpperCase()).join('').slice(0, 2) || '?';
}

async function loadEditorData(editorId) {
    if (!editorId) return;

    const db = getDbSync();
    const allPlaces = getPlaces();

    // Load places (pending/needsFix)
    const qPlaces = query(collection(db, 'places'));
    
    if (placesListener) placesListener();
    
    placesListener = onSnapshot(qPlaces, (snapshot) => {
        const list = [];
        snapshot.forEach((doc) => {
            const data = doc.data();
            list.push({
                id: doc.id,
                ...data,
                category: Array.isArray(data.category) ? data.category : (data.category ? [data.category] : []),
            });
        });

        // Normal pending/needsFix
        const normalPending = list.filter(p => {
            const isUpdateRequest = p.requestType === 'updateRequest';
            return (p.status === 'pending' || p.status === 'needsFix') && !isUpdateRequest;
        });

        // UpdateRequest
        const updateRequests = list.filter(p => p.requestType === 'updateRequest' && p.status === 'pending');

        pendingPlaces = [...normalPending, ...updateRequests];

        // Waiting admin places
        const waitingPlaces = list.filter(p => p.status === 'editorReview' && p.editorId === editorId);
        waitingAdminPlaces = waitingPlaces;

        // Approved places
        const approvedPlacesList = list.filter(p => p.status === 'published' && p.editorId === editorId);
        approvedPlaces = approvedPlacesList;

        // Update UI
        const container = document.getElementById('editor-places-container');
        if (container && container.innerHTML !== '<div class="text-center">Yükleniyor...</div>') {
            const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab || 'pending';
            renderEditorPlaces(activeTab);
        }
    });

    // Load pending_editor suggestions
    const qSuggestions = query(
        collection(db, 'placeSuggestions'),
        where('status', '==', 'pending_editor')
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

        // Convert suggestions to places format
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
                description: sug.type === 'EDIT' && targetPlace
                    ? (sug.changes.description || targetPlace.description)
                    : (sug.changes.description || ''),
                status: 'pending',
                owner: sug.createdBy,
                requestReason: sug.requestReason,
                _isPlaceSuggestion: true,
                _suggestionData: sug,
            };
        });

        pendingPlaces = [...pendingPlaces.filter(p => !p._isPlaceSuggestion), ...suggestionsAsPlaces];

        // Update UI
        const container = document.getElementById('editor-places-container');
        if (container && container.innerHTML !== '<div class="text-center">Yükleniyor...</div>') {
            const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab || 'pending';
            renderEditorPlaces(activeTab);
        }
    });

    // Load editor_approved suggestions
    const qEditorApproved = query(
        collection(db, 'placeSuggestions'),
        where('status', '==', 'editor_approved'),
        where('editorId', '==', editorId)
    );

    if (editorApprovedListener) editorApprovedListener();

    editorApprovedListener = onSnapshot(qEditorApproved, (snapshot) => {
        editorApprovedSuggestions = [];
        snapshot.forEach((doc) => {
            editorApprovedSuggestions.push({
                id: doc.id,
                ...doc.data()
            });
        });

        // Convert to places format
        const suggestionsAsPlaces = editorApprovedSuggestions.map(sug => {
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
                status: 'editorReview',
                owner: sug.createdBy,
                requestReason: sug.requestReason,
                _isPlaceSuggestion: true,
                _suggestionData: sug,
            };
        });

        waitingAdminPlaces = [...waitingAdminPlaces.filter(p => !p._isPlaceSuggestion || p._suggestionData?.status !== 'editor_approved'), ...suggestionsAsPlaces];

        // Update UI
        const container = document.getElementById('editor-places-container');
        if (container && container.innerHTML !== '<div class="text-center">Yükleniyor...</div>') {
            const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab || 'waiting';
            renderEditorPlaces(activeTab);
        }
    });

    // Load admin_approved suggestions
    const qAdminApproved = query(
        collection(db, 'placeSuggestions'),
        where('status', '==', 'admin_approved'),
        where('editorId', '==', editorId)
    );

    if (adminApprovedListener) adminApprovedListener();

    adminApprovedListener = onSnapshot(qAdminApproved, (snapshot) => {
        adminApprovedSuggestions = [];
        snapshot.forEach((doc) => {
            adminApprovedSuggestions.push({
                id: doc.id,
                ...doc.data()
            });
        });

        // Convert to places format
        const suggestionsAsPlaces = adminApprovedSuggestions.map(sug => {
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
                    : (sug.changes.district || ''),
                district: sug.type === 'EDIT' && targetPlace 
                    ? targetPlace.district 
                    : (sug.changes.district || ''),
                description: sug.type === 'EDIT' && targetPlace
                    ? (sug.changes.description || targetPlace.description)
                    : (sug.changes.description || ''),
                status: 'published',
                owner: sug.createdBy,
                requestReason: sug.requestReason,
                _isPlaceSuggestion: true,
                _suggestionData: sug,
            };
        });

        approvedPlaces = [...approvedPlaces.filter(p => !p._isPlaceSuggestion || p._suggestionData?.status !== 'admin_approved'), ...suggestionsAsPlaces];

        // Update UI
        const container = document.getElementById('editor-places-container');
        if (container && container.innerHTML !== '<div class="text-center">Yükleniyor...</div>') {
            const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab || 'approved';
            renderEditorPlaces(activeTab);
        }
    });
}

async function handleEditorApprove(itemId, isUpdateRequest) {
    const profile = getUserProfile();
    if (!profile) {
        alert('Kullanıcı bilgisi bulunamadı');
        return;
    }

    const item = [...pendingPlaces].find(p => p.id === itemId);
    if (!item) return;

    const editorNote = prompt('Editör notu (opsiyonel):') || '';

    try {
        if (item._isPlaceSuggestion && item._suggestionData) {
            const result = await approvePlaceSuggestionByEditor(
                itemId,
                profile.id,
                `${profile.isim} ${profile.soyisim}`,
                editorNote || 'Hızlı onay - düzenlemeden onaylandı'
            );
            if (!result.success) {
                alert('Hata: ' + (result.error || 'Öneri onaylanamadı'));
            } else {
                alert('Öneri editör onayından geçti ve admin onayına gönderildi');
            }
        } else {
            // Eski sistem - place status güncelle
            const db = getDbSync();
            const placeRef = doc(db, 'places', itemId);
            await updateDoc(placeRef, {
                status: 'editorReview',
                editorId: profile.id,
                editorName: `${profile.isim} ${profile.soyisim}`,
                updatedAt: serverTimestamp(),
            });
            alert('Place admin onayına gönderildi');
        }
    } catch (error) {
        console.error('Onaylama hatası:', error);
        alert('Hata: ' + error.message);
    }
}

async function handleEditorReject(itemId) {
    const profile = getUserProfile();
    if (!profile) {
        alert('Kullanıcı bilgisi bulunamadı');
        return;
    }

    const item = [...pendingPlaces].find(p => p.id === itemId);
    if (!item) return;

    const rejectionNote = prompt('Reddetme sebebi (opsiyonel):') || 'Güncelleme talebi reddedildi';

    try {
        if (item._isPlaceSuggestion && item._suggestionData) {
            const result = await rejectPlaceSuggestion(
                itemId,
                profile.id,
                `${profile.isim} ${profile.soyisim}`,
                rejectionNote
            );
            if (!result.success) {
                alert('Hata: ' + (result.error || 'Öneri reddedilemedi'));
            } else {
                alert('Öneri reddedildi');
            }
        } else {
            // Eski sistem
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

function showEditorItemDetail(itemId, tab) {
    const currentList = tab === 'pending' ? pendingPlaces : tab === 'waiting' ? waitingAdminPlaces : approvedPlaces;
    const item = currentList.find(p => p.id === itemId);
    
    if (!item) {
        alert('Öğe bulunamadı');
        return;
    }

    // Show detail modal
    const modal = document.getElementById('modal-editor-detail');
    if (!modal) {
        // Create modal if doesn't exist
        const modalHTML = `
            <div class="modal" id="modal-editor-detail">
                <div class="modal-content" style="max-width: 800px;">
                    <button class="modal-close" onclick="closeModal('modal-editor-detail')">
                        <span class="material-icons">close</span>
                    </button>
                    <div id="editor-detail-content"></div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);
    }

    const content = document.getElementById('editor-detail-content');
    const allPlaces = getPlaces();
    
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
                <div style="margin-top: 12px;">
                    <div class="user-avatar" style="display: inline-flex; width: 40px; height: 40px; border-radius: 50%; background: #f0e8d6; align-items: center; justify-content: center; margin-right: 8px;">
                        <span style="font-weight: 700; color: #a26426;">${getInitials(item.owner?.name || '?')}</span>
                    </div>
                    <span style="font-weight: 600;">${item.owner?.name || 'Bilinmiyor'}</span>
                    ${item.owner?.email ? `<div style="color: #b6a; font-size: 13px; margin-top: 4px;">${item.owner.email}</div>` : ''}
                </div>
            </div>
    `;

    // PlaceSuggestion için eski/yeni değer karşılaştırması
    if (isPlaceSuggestion && suggestionData) {
        const changes = suggestionData.changes || {};
        const hasChanges = Object.keys(changes).length > 0;

        if (hasChanges) {
            detailHTML += `
                <div style="background: #fff3cd; padding: 12px; border-radius: 10px; margin-bottom: 15px; border-left: 4px solid #ffc107;">
                    <div style="display: flex; align-items: center; margin-bottom: 6px;">
                        <span class="material-icons" style="font-size: 16px; color: #856404;">info</span>
                        <span style="font-weight: bold; color: #856404; font-size: 15px; margin-left: 4px;">
                            ${suggestionData.type === 'EDIT' ? 'Düzenleme Önerisi' : 'Yeni Yer Önerisi'}
                        </span>
                    </div>
                    <p style="color: #856404; font-size: 13px;">${suggestionData.requestReason || 'Sebep belirtilmemiş'}</p>
                </div>
            `;

            if (suggestionData.type === 'EDIT' && targetPlace) {
                detailHTML += `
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
        }
    } else {
        detailHTML += `
            <div class="detail-section">
                <h3>Açıklama</h3>
                <p>${item.description || 'Açıklama yok'}</p>
            </div>
        `;
    }

    detailHTML += `
            <div class="detail-actions">
                <button class="btn btn-secondary" onclick="closeModal('modal-editor-detail')">Kapat</button>
                ${tab === 'pending' ? `
                    <button class="btn btn-primary" onclick="handleEditorApprove('${item.id}', false); closeModal('modal-editor-detail');">
                        <span class="material-icons">done</span>
                        Admin Onayına Gönder
                    </button>
                ` : ''}
            </div>
        </div>
    `;

    content.innerHTML = detailHTML;
    openModal('modal-editor-detail');
}

// Make functions available globally
window.initEditorPanelPage = initEditorPanelPage;
window.handleEditorApprove = handleEditorApprove;
window.handleEditorReject = handleEditorReject;
window.showEditorItemDetail = showEditorItemDetail;

