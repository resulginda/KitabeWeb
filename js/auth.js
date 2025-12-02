// Authentication Service
import { getAuth, getDb } from './firebase-config.js';
import { 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword,
    signOut,
    sendPasswordResetEmail,
    onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { 
    doc, 
    setDoc, 
    getDoc, 
    updateDoc, 
    serverTimestamp,
    collection,
    query,
    getDocs
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { showError, closeModal, openModal } from './utils.js';

let currentUser = null;
let userProfile = null;

export function initAuth() {
    const authInstance = getAuth();
    const dbInstance = getDb();
    
    // Login form
    const loginSubmit = document.getElementById('login-submit');
    const loginEmail = document.getElementById('login-email');
    const loginPassword = document.getElementById('login-password');
    const loginError = document.getElementById('login-error');
    const loginClose = document.getElementById('login-close');
    const loginToRegister = document.getElementById('login-to-register');
    const loginForgotPassword = document.getElementById('login-forgot-password');

    if (loginSubmit) {
        loginSubmit.addEventListener('click', async () => {
            const email = loginEmail.value.trim();
            const password = loginPassword.value;

            if (!email || !password) {
                showError('login-error', 'Lütfen tüm alanları doldurun');
                return;
            }

            try {
                loginSubmit.disabled = true;
                loginSubmit.textContent = 'Giriş yapılıyor...';
                await signInWithEmailAndPassword(authInstance, email, password);
                closeModal('modal-login');
                loginEmail.value = '';
                loginPassword.value = '';
            } catch (error) {
                let errorMessage = 'Giriş yapılamadı';
                if (error.code === 'auth/user-not-found') {
                    errorMessage = 'Kullanıcı bulunamadı';
                } else if (error.code === 'auth/wrong-password') {
                    errorMessage = 'Şifre hatalı';
                } else if (error.code === 'auth/invalid-email') {
                    errorMessage = 'Geçersiz e-posta adresi';
                }
                showError('login-error', errorMessage);
            } finally {
                loginSubmit.disabled = false;
                loginSubmit.innerHTML = '<span class="material-icons">login</span> Giriş Yap';
            }
        });
    }

    if (loginClose) {
        loginClose.addEventListener('click', () => closeModal('modal-login'));
    }

    if (loginToRegister) {
        loginToRegister.addEventListener('click', () => {
            closeModal('modal-login');
            openModal('modal-register');
        });
    }

    if (loginForgotPassword) {
        loginForgotPassword.addEventListener('click', async () => {
            const email = loginEmail.value.trim();
            if (!email) {
                showError('login-error', 'Lütfen e-posta adresinizi girin');
                return;
            }
            try {
                await sendPasswordResetEmail(authInstance, email);
                showError('login-error', 'Şifre sıfırlama e-postası gönderildi');
            } catch (error) {
                showError('login-error', 'E-posta gönderilemedi');
            }
        });
    }

    // Register form
    const registerSubmit = document.getElementById('register-submit');
    const registerEmail = document.getElementById('register-email');
    const registerPassword = document.getElementById('register-password');
    const registerPasswordConfirm = document.getElementById('register-password-confirm');
    const registerFirstname = document.getElementById('register-firstname');
    const registerLastname = document.getElementById('register-lastname');
    const registerError = document.getElementById('register-error');
    const registerClose = document.getElementById('register-close');
    const registerToLogin = document.getElementById('register-to-login');

    if (registerSubmit) {
        registerSubmit.addEventListener('click', async () => {
            const email = registerEmail.value.trim();
            const password = registerPassword.value;
            const passwordConfirm = registerPasswordConfirm.value;
            const firstName = registerFirstname.value.trim();
            const lastName = registerLastname.value.trim();

            if (!email || !password || !firstName || !lastName) {
                showError('register-error', 'Lütfen tüm alanları doldurun');
                return;
            }

            if (password.length < 6) {
                showError('register-error', 'Şifre en az 6 karakter olmalıdır');
                return;
            }

            if (password !== passwordConfirm) {
                showError('register-error', 'Şifreler eşleşmiyor');
                return;
            }

            try {
                registerSubmit.disabled = true;
                registerSubmit.textContent = 'Kayıt yapılıyor...';
                
                // Create user
                const userCredential = await createUserWithEmailAndPassword(authInstance, email, password);
                const user = userCredential.user;

                // Create user profile in Firestore
                await setDoc(doc(dbInstance, 'users', user.uid), {
                    email: email,
                    isim: firstName,
                    soyisim: lastName,
                    rol: 'user',
                    kayitTarihi: serverTimestamp()
                });

                closeModal('modal-register');
                registerEmail.value = '';
                registerPassword.value = '';
                registerPasswordConfirm.value = '';
                registerFirstname.value = '';
                registerLastname.value = '';
            } catch (error) {
                let errorMessage = 'Kayıt yapılamadı';
                if (error.code === 'auth/email-already-in-use') {
                    errorMessage = 'Bu e-posta adresi zaten kullanılıyor';
                } else if (error.code === 'auth/invalid-email') {
                    errorMessage = 'Geçersiz e-posta adresi';
                } else if (error.code === 'auth/weak-password') {
                    errorMessage = 'Şifre çok zayıf';
                }
                showError('register-error', errorMessage);
            } finally {
                registerSubmit.disabled = false;
                registerSubmit.innerHTML = '<span class="material-icons">person_add</span> Kayıt Ol';
            }
        });
    }

    if (registerClose) {
        registerClose.addEventListener('click', () => closeModal('modal-register'));
    }

    if (registerToLogin) {
        registerToLogin.addEventListener('click', () => {
            closeModal('modal-register');
            openModal('modal-login');
        });
    }

    // Listen for auth state changes
    onAuthStateChanged(authInstance, async (user) => {
        currentUser = user;
        if (user) {
            // Load user profile
            const userDoc = await getDoc(doc(dbInstance, 'users', user.uid));
            if (userDoc.exists()) {
                userProfile = {
                    id: user.uid,
                    email: userDoc.data().email || user.email,
                    isim: userDoc.data().isim || '',
                    soyisim: userDoc.data().soyisim || '',
                    rol: userDoc.data().rol || 'user',
                    kayitTarihi: userDoc.data().kayitTarihi
                };
            }
            // Reinitialize favorites when user logs in
            const { initFavorites } = await import('./favorites.js');
            initFavorites();
        } else {
            userProfile = null;
        }
        // Update UI
        if (window.updateAccountPage) {
            window.updateAccountPage();
        }
    });
}

export async function logout() {
    try {
        const authInstance = getAuth();
        await signOut(authInstance);
        return true;
    } catch (error) {
        console.error('Logout error:', error);
        return false;
    }
}

export function getCurrentUser() {
    return currentUser;
}

export function getUserProfile() {
    return userProfile;
}

export function isAuthenticated() {
    return currentUser !== null;
}

export function hasRole(role) {
    return userProfile && userProfile.rol === role;
}

export function isEditor() {
    return hasRole('editor') || hasRole('admin');
}

export function isAdmin() {
    return hasRole('admin');
}

export async function updateUserProfile(updates) {
    try {
        const authInstance = getAuth();
        const dbInstance = getDb();
        const user = authInstance.currentUser;
        
        if (!user || !userProfile) {
            throw new Error('Kullanıcı bilgisi bulunamadı');
        }

        const userRef = doc(dbInstance, 'users', userProfile.id);
        await updateDoc(userRef, {
            ...updates,
            updatedAt: serverTimestamp()
        });

        // Update local profile
        userProfile = { ...userProfile, ...updates };
        
        return true;
    } catch (error) {
        console.error('Update user profile error:', error);
        throw error;
    }
}

// Make functions available globally
window.logout = logout;
window.getCurrentUser = getCurrentUser;
window.getUserProfile = getUserProfile;
window.isAuthenticated = isAuthenticated;
window.updateUserProfile = updateUserProfile;
