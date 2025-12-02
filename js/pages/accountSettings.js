// Account Settings Page
import { getAuthSync, getDbSync } from '../firebase-config.js';
import { getCurrentUser, getUserProfile, updateUserProfile } from '../auth.js';
import { 
    updatePassword,
    reauthenticateWithCredential,
    EmailAuthProvider,
    deleteUser
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { doc, updateDoc, deleteDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { navigateToPage } from '../navigation.js';

export function initAccountSettingsPage() {
    const container = document.getElementById('account-settings-content');
    if (!container) return;

    const user = getCurrentUser();
    const profile = getUserProfile();
    
    if (!user || !profile) {
        container.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">lock</span>
                <h3>Giriş Gerekli</h3>
                <p>Hesap ayarlarını görüntülemek için lütfen giriş yapın</p>
            </div>
        `;
        return;
    }

    renderAccountSettingsForm(profile);
}

function renderAccountSettingsForm(profile) {
    const container = document.getElementById('account-settings-content');
    if (!container) return;

    container.innerHTML = `
        <div class="account-settings-form">
            <div class="form-section">
                <h2>Profil Bilgileri</h2>
                <div class="form-group">
                    <label>Ad *</label>
                    <input type="text" id="settings-firstname" value="${profile.isim || ''}" placeholder="Adınız">
                </div>
                <div class="form-group">
                    <label>Soyad *</label>
                    <input type="text" id="settings-lastname" value="${profile.soyisim || profile.soyad || ''}" placeholder="Soyadınız">
                </div>
                <div class="form-group">
                    <label>E-posta</label>
                    <input type="email" id="settings-email" value="${profile.email || ''}" disabled>
                    <small style="color: var(--color-subtext);">E-posta adresi değiştirilemez</small>
                </div>
                <button class="btn btn-primary" id="settings-save-profile">
                    <span class="material-icons">save</span>
                    Bilgilerimi Kaydet
                </button>
            </div>

            <div class="form-section">
                <h2>Şifre Güncelleme</h2>
                <div class="form-group">
                    <label>Eski Şifre *</label>
                    <div style="position: relative;">
                        <input type="password" id="settings-old-password" placeholder="Eski şifrenizi girin">
                        <button type="button" class="btn-icon" id="toggle-old-password" style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%);">
                            <span class="material-icons">visibility</span>
                        </button>
                    </div>
                </div>
                <div class="form-group">
                    <label>Yeni Şifre *</label>
                    <div style="position: relative;">
                        <input type="password" id="settings-new-password" placeholder="Yeni şifrenizi girin">
                        <button type="button" class="btn-icon" id="toggle-new-password" style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%);">
                            <span class="material-icons">visibility</span>
                        </button>
                    </div>
                </div>
                <div class="form-group">
                    <label>Yeni Şifre (Tekrar) *</label>
                    <div style="position: relative;">
                        <input type="password" id="settings-confirm-password" placeholder="Yeni şifrenizi tekrar girin">
                        <button type="button" class="btn-icon" id="toggle-confirm-password" style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%);">
                            <span class="material-icons">visibility</span>
                        </button>
                    </div>
                </div>
                <button class="btn btn-primary" id="settings-update-password">
                    <span class="material-icons">vpn_key</span>
                    Şifremi Güncelle
                </button>
            </div>

            <div class="form-section" style="border-top: 2px solid var(--color-highlight); padding-top: 20px;">
                <h2 style="color: var(--color-highlight);">Tehlikeli Bölge</h2>
                <p style="color: var(--color-subtext); margin-bottom: 16px;">
                    Hesabınızı silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
                </p>
                <button class="btn" id="settings-delete-account" style="background: var(--color-highlight); color: white;">
                    <span class="material-icons">delete_forever</span>
                    Hesabımı Sil
                </button>
            </div>
        </div>
    `;

    setupAccountSettingsHandlers();
}

function setupAccountSettingsHandlers() {
    const saveProfileBtn = document.getElementById('settings-save-profile');
    const updatePasswordBtn = document.getElementById('settings-update-password');
    const deleteAccountBtn = document.getElementById('settings-delete-account');

    // Password visibility toggles
    ['old', 'new', 'confirm'].forEach(type => {
        const toggle = document.getElementById(`toggle-${type}-password`);
        const input = document.getElementById(`settings-${type}-password`);
        if (toggle && input) {
            toggle.addEventListener('click', () => {
                const isPassword = input.type === 'password';
                input.type = isPassword ? 'text' : 'password';
                toggle.querySelector('.material-icons').textContent = isPassword ? 'visibility_off' : 'visibility';
            });
        }
    });

    // Save profile
    if (saveProfileBtn) {
        saveProfileBtn.addEventListener('click', async () => {
            const firstName = document.getElementById('settings-firstname')?.value.trim();
            const lastName = document.getElementById('settings-lastname')?.value.trim();

            if (!firstName || !lastName) {
                showError('settings-error', 'Lütfen ad ve soyad alanlarını doldurun');
                return;
            }

            try {
                saveProfileBtn.disabled = true;
                saveProfileBtn.innerHTML = '<span class="material-icons">hourglass_empty</span> Kaydediliyor...';

                await updateUserProfile({
                    isim: firstName,
                    soyisim: lastName,
                    displayName: `${firstName} ${lastName}`
                });

                showSuccess('settings-success', 'Bilgileriniz başarıyla güncellendi');
                
                // Clear password fields
                document.getElementById('settings-old-password').value = '';
                document.getElementById('settings-new-password').value = '';
                document.getElementById('settings-confirm-password').value = '';
            } catch (error) {
                alert('Hata: ' + error.message);
            } finally {
                saveProfileBtn.disabled = false;
                saveProfileBtn.innerHTML = '<span class="material-icons">save</span> Bilgilerimi Kaydet';
            }
        });
    }

    // Update password
    if (updatePasswordBtn) {
        updatePasswordBtn.addEventListener('click', async () => {
            const oldPassword = document.getElementById('settings-old-password')?.value;
            const newPassword = document.getElementById('settings-new-password')?.value;
            const confirmPassword = document.getElementById('settings-confirm-password')?.value;

            if (!oldPassword || !newPassword || !confirmPassword) {
                alert('Lütfen tüm şifre alanlarını doldurun');
                return;
            }

            if (newPassword !== confirmPassword) {
                alert('Yeni şifre ve tekrar alanları eşleşmiyor');
                return;
            }

            if (newPassword.length < 6) {
                alert('Yeni şifre en az 6 karakter olmalıdır');
                return;
            }

            try {
                updatePasswordBtn.disabled = true;
                updatePasswordBtn.innerHTML = '<span class="material-icons">hourglass_empty</span> Güncelleniyor...';

                const auth = getAuthSync();
                const user = auth.currentUser;
                
                if (!user || !user.email) {
                    throw new Error('Kullanıcı bilgisi bulunamadı');
                }

                // Reauthenticate
                const credential = EmailAuthProvider.credential(user.email, oldPassword);
                await reauthenticateWithCredential(user, credential);

                // Update password
                await updatePassword(user, newPassword);

                alert('Şifreniz başarıyla güncellendi');
                
                // Clear password fields
                document.getElementById('settings-old-password').value = '';
                document.getElementById('settings-new-password').value = '';
                document.getElementById('settings-confirm-password').value = '';
            } catch (error) {
                let errorMessage = 'Şifre güncellenirken bir hata oluştu';
                if (error.code === 'auth/wrong-password') {
                    errorMessage = 'Eski şifre yanlış';
                } else if (error.code === 'auth/weak-password') {
                    errorMessage = 'Yeni şifre çok zayıf';
                } else if (error.code === 'auth/requires-recent-login') {
                    errorMessage = 'Güvenlik nedeniyle lütfen tekrar giriş yapın';
                }
                showError('settings-error', errorMessage);
            } finally {
                updatePasswordBtn.disabled = false;
                updatePasswordBtn.innerHTML = '<span class="material-icons">vpn_key</span> Şifremi Güncelle';
            }
        });
    }

    // Delete account
    if (deleteAccountBtn) {
        deleteAccountBtn.addEventListener('click', async () => {
            if (!confirm('Hesabınızı silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.')) {
                return;
            }

            const password = prompt('Devam etmek için şifrenizi girin:');
            if (!password) return;

            try {
                deleteAccountBtn.disabled = true;
                deleteAccountBtn.innerHTML = '<span class="material-icons">hourglass_empty</span> Siliniyor...';

                const auth = getAuthSync();
                const db = getDbSync();
                const user = auth.currentUser;
                const profile = getUserProfile();
                
                if (!user || !user.email || !profile) {
                    throw new Error('Kullanıcı bilgisi bulunamadı');
                }

                // Reauthenticate
                const credential = EmailAuthProvider.credential(user.email, password);
                await reauthenticateWithCredential(user, credential);

                // Delete from Firestore
                const userRef = doc(db, 'users', profile.id);
                await deleteDoc(userRef);

                // Delete from Auth
                await deleteUser(user);

                alert('Hesabınız başarıyla silindi');
                window.location.reload();
            } catch (error) {
                let errorMessage = 'Hesap silinirken bir hata oluştu';
                if (error.code === 'auth/wrong-password') {
                    errorMessage = 'Şifre yanlış';
                } else if (error.code === 'auth/requires-recent-login') {
                    errorMessage = 'Güvenlik nedeniyle lütfen tekrar giriş yapın';
                }
                alert(errorMessage);
            } finally {
                deleteAccountBtn.disabled = false;
                deleteAccountBtn.innerHTML = '<span class="material-icons">delete_forever</span> Hesabımı Sil';
            }
        });
    }
}

// Make function available globally
window.initAccountSettingsPage = initAccountSettingsPage;

