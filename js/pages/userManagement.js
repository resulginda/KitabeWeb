// User Management Page (Admin only)
import { getDbSync } from '../firebase-config.js';
import { getCurrentUser, getUserProfile, isAdmin } from '../auth.js';
import { 
    collection, 
    onSnapshot,
    doc,
    updateDoc,
    deleteDoc,
    serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
// Note: showError and showSuccess are not used, using alert instead

let users = [];
let usersListener = null;

export function initUserManagementPage() {
    const container = document.getElementById('user-management-content');
    if (!container) return;

    const user = getCurrentUser();
    const profile = getUserProfile();
    
    if (!user || !profile) {
        container.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">lock</span>
                <h3>Giriş Gerekli</h3>
                <p>Kullanıcı yönetimini görüntülemek için lütfen giriş yapın</p>
            </div>
        `;
        return;
    }

    if (!isAdmin()) {
        container.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">admin_panel_settings</span>
                <h3>Yetki Gerekli</h3>
                <p>Bu sayfaya erişmek için admin yetkisine sahip olmanız gerekiyor</p>
            </div>
        `;
        return;
    }

    loadUsers();
}

function loadUsers() {
    const db = getDbSync();
    const container = document.getElementById('user-management-content');
    if (!container) return;

    const usersRef = collection(db, 'users');

    if (usersListener) usersListener();

    usersListener = onSnapshot(usersRef, (snapshot) => {
        users = [];
        snapshot.forEach((doc) => {
            const data = doc.data();
            users.push({
                id: doc.id,
                email: data.email || '',
                isim: data.isim || '',
                soyisim: data.soyisim || data.soyad || '',
                rol: data.rol || 'user',
                kayitTarihi: data.kayitTarihi
            });
        });

        renderUsers();
    }, (error) => {
        console.error('Users load error:', error);
        alert('Kullanıcılar yüklenemedi');
    });
}

function renderUsers() {
    const container = document.getElementById('user-management-content');
    if (!container) return;

    if (users.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">people</span>
                <h3>Henüz kullanıcı bulunmuyor</h3>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="users-list">
            <div class="users-header">
                <h3>Toplam ${users.length} Kullanıcı</h3>
                <div class="search-box" style="max-width: 300px;">
                    <span class="material-icons">search</span>
                    <input type="text" id="user-search" placeholder="Kullanıcı ara...">
                </div>
            </div>
            <div id="users-list-container">
                ${users.map(user => renderUserCard(user)).join('')}
            </div>
        </div>
    `;

    // Search functionality
    const searchInput = document.getElementById('user-search');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const filtered = users.filter(u => 
                u.email.toLowerCase().includes(searchTerm) ||
                u.isim.toLowerCase().includes(searchTerm) ||
                u.soyisim.toLowerCase().includes(searchTerm) ||
                u.rol.toLowerCase().includes(searchTerm)
            );
            const listContainer = document.getElementById('users-list-container');
            if (listContainer) {
                listContainer.innerHTML = filtered.map(user => renderUserCard(user)).join('');
            }
        });
    }
}

function renderUserCard(user) {
    const roleColors = {
        admin: { bg: '#fee2e2', color: '#dc2626' },
        editor: { bg: '#dbeafe', color: '#2563eb' },
        user: { bg: '#f3f4f6', color: '#6b7280' }
    };

    const roleColor = roleColors[user.rol] || roleColors.user;

    return `
        <div class="user-card">
            <div class="user-card-header">
                <div class="user-avatar">
                    <span class="material-icons">person</span>
                </div>
                <div class="user-info">
                    <h4>${user.isim} ${user.soyisim}</h4>
                    <p>${user.email}</p>
                </div>
                <div class="user-role-badge" style="background: ${roleColor.bg}; color: ${roleColor.color}; padding: 6px 12px; border-radius: 8px; font-weight: bold;">
                    ${user.rol === 'admin' ? 'Admin' : user.rol === 'editor' ? 'Editör' : 'Kullanıcı'}
                </div>
            </div>
            <div class="user-card-actions">
                <div class="form-group" style="flex: 1;">
                    <label>Rol Değiştir</label>
                    <select class="form-select" id="role-select-${user.id}" onchange="changeUserRole('${user.id}', this.value)">
                        <option value="user" ${user.rol === 'user' ? 'selected' : ''}>Kullanıcı</option>
                        <option value="editor" ${user.rol === 'editor' ? 'selected' : ''}>Editör</option>
                        <option value="admin" ${user.rol === 'admin' ? 'selected' : ''}>Admin</option>
                    </select>
                </div>
                <button class="btn btn-secondary" onclick="deleteUserAccount('${user.id}')" style="background: rgba(255, 87, 34, 0.1); color: var(--color-highlight);">
                    <span class="material-icons">delete</span>
                    Sil
                </button>
            </div>
        </div>
    `;
}

async function changeUserRole(userId, newRole) {
    if (!confirm(`Kullanıcının rolünü "${newRole}" olarak değiştirmek istediğinize emin misiniz?`)) {
        // Reset select
        const select = document.getElementById(`role-select-${userId}`);
        if (select) {
            const user = users.find(u => u.id === userId);
            if (user) select.value = user.rol;
        }
        return;
    }

    try {
        const db = getDbSync();
        const userRef = doc(db, 'users', userId);
        await updateDoc(userRef, {
            rol: newRole,
            updatedAt: serverTimestamp()
        });

        alert('Rol başarıyla güncellendi');
    } catch (error) {
        console.error('Change role error:', error);
        alert('Rol güncellenemedi: ' + error.message);
        
        // Reset select
        const select = document.getElementById(`role-select-${userId}`);
        if (select) {
            const user = users.find(u => u.id === userId);
            if (user) select.value = user.rol;
        }
    }
}

async function deleteUserAccount(userId) {
    const user = users.find(u => u.id === userId);
    if (!user) return;

    if (!confirm(`"${user.email}" kullanıcısını silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`)) {
        return;
    }

    try {
        const db = getDbSync();
        const userRef = doc(db, 'users', userId);
        await deleteDoc(userRef);

        alert('Kullanıcı başarıyla silindi');
    } catch (error) {
        console.error('Delete user error:', error);
        alert('Kullanıcı silinemedi: ' + error.message);
    }
}

// Make functions available globally
window.initUserManagementPage = initUserManagementPage;
window.changeUserRole = changeUserRole;
window.deleteUserAccount = deleteUserAccount;

