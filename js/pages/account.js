// Account Page
import { getCurrentUser, getUserProfile, logout, isAuthenticated, isEditor, isAdmin } from '../auth.js';
import { openModal } from '../utils.js';
import { navigateToPage } from '../navigation.js';

export function initAccountPage() {
    updateAccountPage();
}

export function updateAccountPage() {
    const container = document.getElementById('account-container');
    if (!container) return;

    const user = getCurrentUser();
    const profile = getUserProfile();

    if (!user || !profile) {
        // Not logged in
        container.innerHTML = `
            <div class="account-info">
                <h2>Giriş Yapın</h2>
                <p>Hesabınıza giriş yaparak tüm özelliklere erişebilirsiniz</p>
            </div>
            <div class="account-menu">
                <div class="account-menu-item" onclick="openModal('modal-login')">
                    <span class="material-icons">login</span>
                    <span>Giriş Yap</span>
                </div>
                <div class="account-menu-item" onclick="openModal('modal-register')">
                    <span class="material-icons">person_add</span>
                    <span>Kayıt Ol</span>
                </div>
            </div>
            <div class="legal-section" style="margin-top: 30px; padding-top: 20px; border-top: 2px solid var(--color-divider);">
                <h3 style="color: var(--color-primary); margin-bottom: 15px; font-size: 18px; display: flex; align-items: center; gap: 8px;">
                    <span class="material-icons" style="font-size: 20px;">gavel</span>
                    Yasal Belgeler
                </h3>
                <div class="legal-links" style="display: flex; flex-direction: column; gap: 8px;">
                    <a href="kvkk.html" target="_blank" class="legal-link" style="display: flex; align-items: center; gap: 10px; padding: 12px; background: var(--bg-surface); border-radius: 8px; text-decoration: none; color: var(--color-text); transition: background 0.2s;">
                        <span class="material-icons" style="font-size: 18px; color: var(--color-primary);">privacy-tip</span>
                        <span>KVKK Aydınlatma Metni</span>
                        <span class="material-icons" style="margin-left: auto; font-size: 18px; color: var(--color-subtext);">open_in_new</span>
                    </a>
                    <a href="consent.html" target="_blank" class="legal-link" style="display: flex; align-items: center; gap: 10px; padding: 12px; background: var(--bg-surface); border-radius: 8px; text-decoration: none; color: var(--color-text); transition: background 0.2s;">
                        <span class="material-icons" style="font-size: 18px; color: var(--color-primary);">verified-user</span>
                        <span>Açık Rıza Metni</span>
                        <span class="material-icons" style="margin-left: auto; font-size: 18px; color: var(--color-subtext);">open_in_new</span>
                    </a>
                    <a href="terms.html" target="_blank" class="legal-link" style="display: flex; align-items: center; gap: 10px; padding: 12px; background: var(--bg-surface); border-radius: 8px; text-decoration: none; color: var(--color-text); transition: background 0.2s;">
                        <span class="material-icons" style="font-size: 18px; color: var(--color-primary);">article</span>
                        <span>Kullanım Şartları</span>
                        <span class="material-icons" style="margin-left: auto; font-size: 18px; color: var(--color-subtext);">open_in_new</span>
                    </a>
                    <a href="disclaimer.html" target="_blank" class="legal-link" style="display: flex; align-items: center; gap: 10px; padding: 12px; background: var(--bg-surface); border-radius: 8px; text-decoration: none; color: var(--color-text); transition: background 0.2s;">
                        <span class="material-icons" style="font-size: 18px; color: var(--color-primary);">info</span>
                        <span>Sorumluluk Reddi</span>
                        <span class="material-icons" style="margin-left: auto; font-size: 18px; color: var(--color-subtext);">open_in_new</span>
                    </a>
                </div>
            </div>
        `;
        return;
    }

    // Logged in
    const displayName = `${profile.isim} ${profile.soyisim}`.trim() || profile.email;
    
    container.innerHTML = `
        <div class="account-info">
            <h2>${displayName}</h2>
            <p>${profile.email}</p>
            <p style="margin-top: 8px;">
                <span class="place-tag">${profile.rol === 'user' ? 'Kullanıcı' : profile.rol === 'editor' ? 'Editör' : 'Admin'}</span>
            </p>
        </div>
        <div class="account-menu">
            <div class="account-menu-item" onclick="navigateToAccountPage('favorites')">
                <span class="material-icons">favorite</span>
                <span>Favorilerim</span>
            </div>
            <div class="account-menu-item" onclick="navigateToAccountPage('suggestions')">
                <span class="material-icons">lightbulb</span>
                <span>Gönderdiğim Öneriler</span>
            </div>
            <div class="account-menu-item" onclick="navigateToAccountPage('suggestion')">
                <span class="material-icons">add_location</span>
                <span>Yeni Yer Öner</span>
            </div>
            <div class="account-menu-item" onclick="navigateToAccountPage('settings')">
                <span class="material-icons">settings</span>
                <span>Hesap Ayarları</span>
            </div>
            ${isEditor() ? `
            <div class="account-menu-item" onclick="navigateToAccountPage('editor-panel')">
                <span class="material-icons">edit</span>
                <span>Editör Paneli</span>
            </div>
            ` : ''}
            ${isAdmin() ? `
            <div class="account-menu-item" onclick="navigateToAccountPage('admin-panel')">
                <span class="material-icons">admin_panel_settings</span>
                <span>Admin Paneli</span>
            </div>
            <div class="account-menu-item" onclick="navigateToAccountPage('user-management')">
                <span class="material-icons">people</span>
                <span>Kullanıcı Yönetimi</span>
            </div>
            ` : ''}
            <div class="account-menu-item" onclick="handleLogout()" style="background: rgba(255, 87, 34, 0.1); color: var(--color-highlight);">
                <span class="material-icons">logout</span>
                <span>Çıkış Yap</span>
            </div>
        </div>
        <div class="legal-section" style="margin-top: 30px; padding-top: 20px; border-top: 2px solid var(--color-divider);">
            <h3 style="color: var(--color-primary); margin-bottom: 15px; font-size: 18px; display: flex; align-items: center; gap: 8px;">
                <span class="material-icons" style="font-size: 20px;">gavel</span>
                Yasal Belgeler
            </h3>
            <div class="legal-links" style="display: flex; flex-direction: column; gap: 8px;">
                <a href="kvkk.html" target="_blank" class="legal-link" style="display: flex; align-items: center; gap: 10px; padding: 12px; background: var(--bg-surface); border-radius: 8px; text-decoration: none; color: var(--color-text); transition: background 0.2s;">
                    <span class="material-icons" style="font-size: 18px; color: var(--color-primary);">privacy-tip</span>
                    <span>KVKK Aydınlatma Metni</span>
                    <span class="material-icons" style="margin-left: auto; font-size: 18px; color: var(--color-subtext);">open_in_new</span>
                </a>
                <a href="consent.html" target="_blank" class="legal-link" style="display: flex; align-items: center; gap: 10px; padding: 12px; background: var(--bg-surface); border-radius: 8px; text-decoration: none; color: var(--color-text); transition: background 0.2s;">
                    <span class="material-icons" style="font-size: 18px; color: var(--color-primary);">verified-user</span>
                    <span>Açık Rıza Metni</span>
                    <span class="material-icons" style="margin-left: auto; font-size: 18px; color: var(--color-subtext);">open_in_new</span>
                </a>
                <a href="terms.html" target="_blank" class="legal-link" style="display: flex; align-items: center; gap: 10px; padding: 12px; background: var(--bg-surface); border-radius: 8px; text-decoration: none; color: var(--color-text); transition: background 0.2s;">
                    <span class="material-icons" style="font-size: 18px; color: var(--color-primary);">article</span>
                    <span>Kullanım Şartları</span>
                    <span class="material-icons" style="margin-left: auto; font-size: 18px; color: var(--color-subtext);">open_in_new</span>
                </a>
                <a href="disclaimer.html" target="_blank" class="legal-link" style="display: flex; align-items: center; gap: 10px; padding: 12px; background: var(--bg-surface); border-radius: 8px; text-decoration: none; color: var(--color-text); transition: background 0.2s;">
                    <span class="material-icons" style="font-size: 18px; color: var(--color-primary);">info</span>
                    <span>Sorumluluk Reddi</span>
                    <span class="material-icons" style="margin-left: auto; font-size: 18px; color: var(--color-subtext);">open_in_new</span>
                </a>
            </div>
        </div>
    `;
}

async function handleLogout() {
    if (confirm('Çıkış yapmak istediğinize emin misiniz?')) {
        await logout();
        updateAccountPage();
    }
}

function navigateToAccountPage(page) {
    if (page === 'editor-panel') {
        navigateToPage('editor-panel');
    } else if (page === 'admin-panel') {
        navigateToPage('admin-panel');
    } else if (page === 'user-management') {
        navigateToPage('user-management');
    } else if (page === 'favorites') {
        navigateToPage('favorites');
    } else if (page === 'suggestions') {
        navigateToPage('my-suggestions');
    } else if (page === 'suggestion') {
        navigateToPage('suggestion');
    } else if (page === 'settings') {
        navigateToPage('account-settings');
    } else {
        alert(`${page} sayfası yakında eklenecek`);
    }
}

// Make navigateToAccountPage available globally
window.navigateToAccountPage = navigateToAccountPage;

// Make functions available globally
window.initAccountPage = initAccountPage;
window.updateAccountPage = updateAccountPage;
window.handleLogout = handleLogout;

