// Utility Functions

// Haversine formula for distance calculation
export function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

// Format distance
export function formatDistance(km) {
    if (km < 1) {
        return Math.round(km * 1000) + ' m';
    }
    return km.toFixed(1) + ' km';
}

// Format date
export function formatDate(timestamp) {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('tr-TR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Debounce function
export function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Show error message
export function showError(elementId, message) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = message;
        element.classList.add('show');
        setTimeout(() => {
            element.classList.remove('show');
        }, 5000);
    }
}

// Show success message
export function showSuccess(elementId, message) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = message;
        element.classList.add('show');
        setTimeout(() => {
            element.classList.remove('show');
        }, 3000);
    }
}

// Close modal
export function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
    }
}

// Open modal
export function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('active');
    }
}

// Get user location
export function getUserLocation() {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error('Geolocation is not supported'));
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (position) => {
                resolve({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                });
            },
            (error) => {
                reject(error);
            }
        );
    });
}

// Category options
export const CATEGORY_OPTIONS = [
    { value: 'Doğal Alan', icon: 'landscape', color: '#5ab596' },
    { value: 'Antik Çağ', icon: 'history-edu', color: '#d1a34e' },
    { value: 'UNESCO', icon: 'public', color: '#50b557' },
    { value: 'Müze', icon: 'museum', color: '#c98546' },
    { value: 'Cami', icon: 'mosque', color: '#82acd9' },
    { value: 'Anıt', icon: 'park', color: '#8d63c9' },
    { value: 'Modern', icon: 'apartment', color: '#ba79b0' },
    { value: 'Kule', icon: 'location-city', color: '#7b9fc7' },
    { value: 'Kale', icon: 'fort', color: '#7e6e4a' },
    { value: 'Saray', icon: 'account-balance', color: '#c0907b' },
    { value: 'Tarihi Alan', icon: 'history', color: '#c6ad8f' },
    { value: 'Manastır', icon: 'filter-vintage', color: '#a9b7ae' },
    { value: 'Medrese', icon: 'school', color: '#a69050' },
    { value: 'Antik Kent', icon: 'account-balance', color: '#907b4a' },
    { value: 'Kilise', icon: 'church', color: '#9b9b9b' },
    { value: 'Hamam', icon: 'pool', color: '#6b9bd1' },
    { value: 'Köprü', icon: 'bridge', color: '#8b7355' },
    { value: 'Kervansaray', icon: 'hotel', color: '#a67c52' },
    { value: 'Türbe', icon: 'temple-buddhist', color: '#b8860b' },
    { value: 'Kütüphane', icon: 'local-library', color: '#8b4513' },
    { value: 'Arkeolojik Alan', icon: 'terrain', color: '#cd853f' },
    { value: 'Tarihi Yer', icon: 'place', color: '#8b7355' },
    { value: 'Doğal Güzellik', icon: 'nature', color: '#228b22' }
];

// Turkey cities
export const TURKIYE_ILLER = [
    "Adana","Adıyaman","Afyonkarahisar","Ağrı","Amasya","Ankara","Antalya","Artvin","Aydın","Balıkesir",
    "Bilecik","Bingöl","Bitlis","Bolu","Burdur","Bursa","Çanakkale","Çankırı","Çorum","Denizli",
    "Diyarbakır","Edirne","Elazığ","Erzincan","Erzurum","Eskişehir","Gaziantep","Giresun","Gümüşhane",
    "Hakkari","Hatay","Isparta","Mersin","İstanbul","İzmir","Kars","Kastamonu","Kayseri","Kırklareli",
    "Kırşehir","Kocaeli","Konya","Kütahya","Malatya","Manisa","Kahramanmaraş","Mardin","Muğla","Muş",
    "Nevşehir","Niğde","Ordu","Rize","Sakarya","Samsun","Siirt","Sinop","Sivas","Tekirdağ",
    "Tokat","Trabzon","Tunceli","Şanlıurfa","Uşak","Van","Yozgat","Zonguldak","Aksaray","Bayburt",
    "Karaman","Kırıkkale","Batman","Şırnak","Bartın","Ardahan","Iğdır","Yalova","Karabük","Kilis","Osmaniye","Düzce"
];

// Turkey districts (simplified - you can expand this)
export const TURKIYE_ILCELER = {
    "İstanbul": ["Adalar", "Bakırköy", "Beşiktaş", "Beykoz", "Beyoğlu", "Çatalca", "Eyüp", "Fatih", "Gaziosmanpaşa", "Kadıköy", "Kartal", "Sarıyer", "Silivri", "Şile", "Şişli", "Üsküdar", "Zeytinburnu"],
    "Ankara": ["Altındağ", "Ayaş", "Bala", "Beypazarı", "Çamlıdere", "Çankaya", "Çubuk", "Elmadağ", "Güdül", "Haymana", "Kalecik", "Kızılcahamam", "Nallıhan", "Polatlı", "Şereflikoçhisar", "Yenimahalle"],
    "İzmir": ["Aliağa", "Bayındır", "Bergama", "Bornova", "Çeşme", "Dikili", "Foça", "Karaburun", "Karşıyaka", "Kemalpaşa", "Kınık", "Kiraz", "Menemen", "Ödemiş", "Seferihisar", "Selçuk", "Tire", "Torbalı", "Urla"],
    "Bursa": ["Büyükorhan", "Gemlik", "Gürsu", "Harmancık", "İnegöl", "İznik", "Karacabey", "Keles", "Kestel", "Mudanya", "Mustafakemalpaşa", "Nilüfer", "Orhaneli", "Orhangazi", "Osmangazi", "Yenişehir", "Yıldırım"],
    "Antalya": ["Akseki", "Alanya", "Elmalı", "Finike", "Gazipaşa", "Gündoğmuş", "İbradı", "Kaş", "Kemer", "Korkuteli", "Kumluca", "Manavgat", "Muratpaşa", "Serik"],
    // Add more cities as needed
};

// Make functions available globally for inline event handlers
window.closeModal = closeModal;
window.openModal = openModal;

