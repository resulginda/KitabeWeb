# 📱 KitabeApp - Kapsamlı Proje Dokümantasyonu

## 📋 İçindekiler

1. [Proje Hakkında](#proje-hakkında)
2. [Teknoloji Stack](#teknoloji-stack)
3. [Proje Yapısı](#proje-yapısı)
4. [Sayfalar ve Özellikler](#sayfalar-ve-özellikler)
5. [Navigation Yapısı](#navigation-yapısı)
6. [Context API ve State Yönetimi](#context-api-ve-state-yönetimi)
7. [Firebase Entegrasyonu](#firebase-entegrasyonu)
8. [Veri Modelleri](#veri-modelleri)
9. [Güvenlik](#güvenlik)
10. [Özellikler ve İşlevler](#özellikler-ve-işlevler)
11. [Kullanım Senaryoları](#kullanım-senaryoları)
12. [Proje Amacı](#proje-amacı)

---

## 🎯 Proje Hakkında

**KitabeApp**, Türkiye'deki tarihi ve kültürel yerleri keşfetmek, listelemek, rota oluşturmak ve paylaşmak için geliştirilmiş bir React Native mobil uygulamasıdır.

### Temel Özellikler
- 📍 Tarihi ve kültürel yerleri keşfetme
- 🗺️ Harita üzerinde yerleri görüntüleme
- 🛣️ Kişisel rota oluşturma ve Google Maps entegrasyonu
- ⭐ Favori yerleri kaydetme
- 📝 Yeni yer önerme ve düzenleme sistemi
- 👥 Çok seviyeli kullanıcı rolleri (User, Editor, Admin)
- 🔍 Gelişmiş filtreleme ve arama

---

## 🛠️ Teknoloji Stack

### Frontend
- **React Native** (0.81.5)
- **React** (19.1.0)
- **TypeScript** (5.9.2)
- **Expo** (54.0.25)
- **React Navigation** (7.x)
  - Bottom Tabs Navigator
  - Stack Navigator

### Backend & Veritabanı
- **Firebase**
  - Authentication
  - Firestore (NoSQL Database)
  - Storage (Resim depolama)

### Harita ve Konum
- **react-native-maps** (1.20.1)
- **Google Maps API**
- **expo-location** (19.0.7)

### Diğer Kütüphaneler
- **@react-native-async-storage/async-storage** (2.2.0) - Yerel veri saklama
- **expo-image-picker** (17.0.8) - Resim seçme
- **expo-linear-gradient** (15.0.7) - Gradient efektleri
- **expo-blur** (15.0.7) - Blur efektleri

### Development Tools
- **ESLint** - Kod kalitesi
- **TypeScript** - Tip güvenliği
- **EAS Build** - APK/IPA build

---

## 📁 Proje Yapısı

```
Kitabe-rn/
├── screens/              # Tüm ekranlar
│   ├── HomeScreen.tsx
│   ├── ListScreen.tsx
│   ├── NearbyScreen.tsx
│   ├── DetailScreen.tsx
│   ├── TripRouteScreen.tsx
│   ├── AccountScreen.tsx
│   ├── LoginScreen.tsx
│   ├── RegisterScreen.tsx
│   ├── FavoritesScreen.tsx
│   ├── SuggestionScreen.tsx
│   ├── MySuggestionsScreen.tsx
│   ├── EditorPanelScreen.tsx
│   ├── AdminPanelScreen.tsx
│   ├── AccountSettingsScreen.tsx
│   └── UserManagementScreen.tsx
│
├── contexts/            # Global state yönetimi
│   ├── AuthContext.tsx
│   ├── PlacesContext.tsx
│   ├── RouteContext.tsx
│   ├── FavoritesContext.tsx
│   ├── FiltreContext.tsx
│   └── SuggestionContext.tsx
│
├── navigation/          # Navigasyon yapısı
│   ├── TabNavigator.tsx
│   └── stacks/
│       ├── HomeStack.tsx
│       ├── ListStack.tsx
│       ├── NearbyStack.tsx
│       ├── TripRouteStack.tsx
│       └── AccountStack.tsx
│
├── src/
│   ├── components/      # Yeniden kullanılabilir bileşenler
│   │   ├── AppButton.tsx
│   │   ├── AppText.tsx
│   │   ├── PlaceCard.tsx
│   │   ├── PlaceTag.tsx
│   │   ├── Header.tsx
│   │   ├── ScreenContainer.tsx
│   │   ├── EmptyState.tsx
│   │   └── LocationFilterBar.tsx
│   │
│   ├── types/           # TypeScript tipleri
│   │   ├── place.ts
│   │   ├── user.ts
│   │   ├── placeSuggestion.ts
│   │   └── favorite.ts
│   │
│   ├── utils/           # Yardımcı fonksiyonlar
│   │   ├── imageUtils.ts
│   │   ├── locationUtils.ts
│   │   └── placeSuggestionUtils.ts
│   │
│   ├── theme/           # Tema ve renkler
│   │   └── colors.ts
│   │
│   └── data/            # Statik veriler
│       └── turkiyeIllerIlceler.ts
│
├── assets/              # Resimler ve ikonlar
├── firebase.ts          # Firebase konfigürasyonu
├── firestore.rules      # Firestore güvenlik kuralları
├── app.json             # Expo konfigürasyonu
├── package.json         # Bağımlılıklar
└── App.tsx              # Ana uygulama bileşeni
```

---

## 📱 Sayfalar ve Özellikler

### 1. **Ana Sayfa (HomeScreen)**
**Dosya:** `screens/HomeScreen.tsx`

**Özellikler:**
- Tüm yerlerin listesi
- Arama çubuğu (isim, şehir, ilçe, kategori)
- Şehir, ilçe, kategori filtreleri
- PlaceCard bileşenleri ile görsel liste
- Detay sayfasına yönlendirme
- Pull-to-refresh
- Sayfalama (pagination)

**Navigasyon:**
- `HomeStack` içinde
- Tab Navigator'da "Ana Sayfa" sekmesi

---

### 2. **Liste Sayfası (ListScreen)**
**Dosya:** `screens/ListScreen.tsx`

**Özellikler:**
- Ana sayfa ile benzer özellikler
- Filtreleme ve arama
- Liste görünümü
- Detay sayfasına yönlendirme

**Navigasyon:**
- `ListStack` içinde
- Tab Navigator'da "Liste" sekmesi

---

### 3. **Yakındakiler (NearbyScreen)**
**Dosya:** `screens/NearbyScreen.tsx`

**Özellikler:**
- Kullanıcının konumuna göre yakındaki yerleri gösterir
- Harita görünümü (react-native-maps)
- Konum izni ister
- Mesafe hesaplama (Haversine formülü)
- En yakından en uzağa sıralama
- Marker'lar ile harita üzerinde gösterim
- Detay sayfasına yönlendirme

**Navigasyon:**
- `NearbyStack` içinde
- Tab Navigator'da "Yakındakiler" sekmesi

---

### 4. **Detay Sayfası (DetailScreen)**
**Dosya:** `screens/DetailScreen.tsx`

**Özellikler:**
- Yer bilgilerinin tam görüntülenmesi
  - İsim, şehir, ilçe, kategori
  - Açıklama
  - Hikaye (story)
  - Ziyaret ipuçları (visitTips)
  - Dönem bilgisi
  - UNESCO durumu
- Harita görünümü (yerin konumu)
- Zoom butonları (+/-)
- Resim galerisi
- "Rotaya Ekle" butonu
- "Favorilere Ekle" butonu
- "Düzenleme Öner" butonu (kullanıcılar için)
- "Düzenle" butonu (editor/admin için)
- "Sil" butonu (admin için)

**Navigasyon:**
- Tüm stack'lerden erişilebilir
- Parametre: `placeId` veya `place` objesi

---

### 5. **Rota Sayfası (TripRouteScreen)**
**Dosya:** `screens/TripRouteScreen.tsx`

**Özellikler:**
- Kullanıcının rotasındaki yerlerin listesi
- Toplam mesafe hesaplama (Haversine)
- Nokta sayısı gösterimi
- "Rotadan Çıkar" butonu
- "Rotayı Temizle" butonu
- "Rotayı Haritalarda Aç" butonu
  - Google Maps entegrasyonu
  - Konum izni ister
  - Rota optimizasyonu (Greedy algoritma)
  - Kullanıcı konumundan başlayarak en yakın noktaları sıralar
- Giriş yapmamış kullanıcılar için uyarı

**Rota Optimizasyonu:**
- Kuş uçuşu mesafe (Haversine formülü)
- Greedy algoritma ile en yakın nokta seçimi
- Kullanıcı konumu varsa: [Kullanıcı → En yakın nokta → En yakın nokta → ...]
- Kullanıcı konumu yoksa: İlk 10 nokta sırayla

**Navigasyon:**
- `TripRouteStack` içinde
- Tab Navigator'da "Rota" sekmesi

---

### 6. **Hesap Sayfası (AccountScreen)**
**Dosya:** `screens/AccountScreen.tsx`

**Özellikler:**
- Kullanıcı bilgileri gösterimi
- Giriş yapmamış kullanıcılar için:
  - "Giriş Yap" butonu
  - "Kayıt Ol" butonu
- Giriş yapmış kullanıcılar için:
  - "Favorilerim" butonu
  - "Gönderdiğim Öneriler" butonu
  - "Hesap Bilgilerini Düzenle" butonu
  - "Çıkış Yap" butonu
- Editor rolü için:
  - "Editör Paneli" butonu
- Admin rolü için:
  - "Admin Paneli" butonu
  - "Kullanıcı Yönetimi" butonu

**Navigasyon:**
- `AccountStack` içinde
- Tab Navigator'da "Hesap" sekmesi

---

### 7. **Giriş Sayfası (LoginScreen)**
**Dosya:** `screens/LoginScreen.tsx`

**Özellikler:**
- Email ve şifre ile giriş
- "Şifremi Unuttum" özelliği
- "Kayıt Ol" sayfasına yönlendirme
- Hata mesajları
- Loading durumu

**Navigasyon:**
- `AccountStack` içinde
- `AccountScreen`'den erişilir

---

### 8. **Kayıt Sayfası (RegisterScreen)**
**Dosya:** `screens/RegisterScreen.tsx`

**Özellikler:**
- Email, şifre, ad, soyad ile kayıt
- Şifre doğrulama
- Firebase Authentication ile kayıt
- Firestore'da kullanıcı dokümanı oluşturma
- Hata mesajları
- Loading durumu

**Navigasyon:**
- `AccountStack` içinde
- `AccountScreen` veya `LoginScreen`'den erişilir

---

### 9. **Favoriler Sayfası (FavoritesScreen)**
**Dosya:** `screens/FavoritesScreen.tsx`

**Özellikler:**
- Kullanıcının favori yerlerinin listesi
- Arama çubuğu
- Favorilerden çıkarma
- Detay sayfasına yönlendirme
- Boş durum mesajı

**Navigasyon:**
- `AccountStack` içinde
- `AccountScreen`'den erişilir

---

### 10. **Yeni Yer Öner Sayfası (SuggestionScreen)**
**Dosya:** `screens/SuggestionScreen.tsx`

**Özellikler:**
- Yeni yer önerme formu
- Alanlar:
  - İsim
  - Şehir, İlçe
  - Kategori (çoklu seçim)
  - Açıklama
  - Koordinatlar (harita üzerinden seçim)
  - Hikaye
  - Ziyaret ipuçları
  - Dönem
  - UNESCO durumu
  - Resimler (galeri veya kamera)
- Harita ile konum seçimi
- Zoom butonları
- Form validasyonu
- Firestore'a kayıt (`placeSuggestions` koleksiyonu)

**Navigasyon:**
- `AccountStack` içinde
- `AccountScreen`'den erişilir

---

### 11. **Gönderdiğim Öneriler (MySuggestionsScreen)**
**Dosya:** `screens/MySuggestionsScreen.tsx`

**Özellikler:**
- Kullanıcının gönderdiği önerilerin listesi
- Durum gösterimi:
  - `pending_editor` - Editör incelemesinde
  - `editor_approved` - Editör onayladı, admin bekleniyor
  - `admin_approved` - Onaylandı
  - `rejected` - Reddedildi
- "Düzenle" butonu (sadece `pending_editor` durumunda)
- "Sil" butonu (sadece `pending_editor` durumunda)
- Detay sayfasına yönlendirme

**Navigasyon:**
- `AccountStack` içinde
- `AccountScreen`'den erişilir

---

### 12. **Editör Paneli (EditorPanelScreen)**
**Dosya:** `screens/EditorPanelScreen.tsx`

**Özellikler:**
- Editör rolü için özel panel
- 3 sekme:
  - **Düzenlenecekler:** `pending_editor` durumundaki öneriler
  - **Onaya Gönderilenler:** `editor_approved` durumundaki öneriler
  - **Onaylananlar:** `admin_approved` durumundaki öneriler
- Her öneri için:
  - Detay görüntüleme
  - Eski vs. yeni değerler karşılaştırması (EDIT önerileri için)
  - Kullanıcı email adresi
  - "Onayla" butonu
  - "Reddet" butonu
  - Not ekleme
- Sayaçlar (her sekme için öneri sayısı)

**Navigasyon:**
- `AccountStack` içinde
- Sadece `editor` veya `admin` rolü erişebilir

---

### 13. **Admin Paneli (AdminPanelScreen)**
**Dosya:** `screens/AdminPanelScreen.tsx`

**Özellikler:**
- Admin rolü için özel panel
- 3 sekme:
  - **Bekleyenler:** `editor_approved` durumundaki öneriler
  - **Yayındakiler:** `published` veya `admin_approved` durumundaki yerler
  - **Tüm Yerler:** Tüm yerlerin listesi
- Filtreleme:
  - Şehir
  - İlçe
  - Kategori
  - Arama
- Her öğe için:
  - Detay görüntüleme
  - Eski vs. yeni değerler karşılaştırması (EDIT önerileri için)
  - "Onayla" butonu (öneriler için)
  - "Reddet" butonu (öneriler için)
  - "Düzenle" butonu (yerler için)
  - "Sil" butonu (yerler için)
- Sayaçlar

**Navigasyon:**
- `AccountStack` içinde
- Sadece `admin` rolü erişebilir

---

### 14. **Hesap Bilgilerim (AccountSettingsScreen)**
**Dosya:** `screens/AccountSettingsScreen.tsx`

**Özellikler:**
- Profil bilgileri düzenleme:
  - Ad (firstName)
  - Soyad (lastName)
  - E-posta (readonly)
- Şifre değiştirme:
  - Eski şifre
  - Yeni şifre
  - Yeni şifre (tekrar)
- "Bilgilerimi Kaydet" butonu
- "Şifremi Güncelle" butonu
- "Hesabımı Sil" butonu
  - Onay modalı
  - Şifre doğrulama
  - Firestore ve Firebase Auth'tan silme

**Navigasyon:**
- `AccountStack` içinde
- `AccountScreen`'den erişilir

---

### 15. **Kullanıcı Yönetimi (UserManagementScreen)**
**Dosya:** `screens/UserManagementScreen.tsx`

**Özellikler:**
- Tüm kullanıcıların listesi
- Kullanıcı rolleri:
  - `user` - Normal kullanıcı
  - `editor` - Editör
  - `admin` - Admin
- Rol değiştirme
- Kullanıcı arama

**Navigasyon:**
- `AccountStack` içinde
- Sadece `admin` rolü erişebilir

---

## 🧭 Navigation Yapısı

### Tab Navigator
Ana navigasyon yapısı 5 sekmeden oluşur:

1. **Ana Sayfa** → `HomeStack`
2. **Liste** → `ListStack`
3. **Yakındakiler** → `NearbyStack`
4. **Rota** → `TripRouteStack`
5. **Hesap** → `AccountStack`

### Stack Navigators

#### HomeStack
```
AnaSayfa → Detay
```

#### ListStack
```
Liste → Detay
```

#### NearbyStack
```
Yakındakiler → Detay
```

#### TripRouteStack
```
Rota → Detay
```

#### AccountStack
```
Hesabım
├── HesapAyarları
├── Giriş
├── Kayıt
├── Favoriler → Detay
├── Öneri
├── MySuggestions → Detay
├── EditorPanel
├── AdminPanel
└── KullanıcıYönetimi
```

---

## 🔄 Context API ve State Yönetimi

### 1. **AuthContext**
**Dosya:** `contexts/AuthContext.tsx`

**Görevler:**
- Kullanıcı kimlik doğrulama
- Giriş/çıkış işlemleri
- Kullanıcı bilgilerini yönetme
- Şifre sıfırlama
- Rol yönetimi
- Kullanıcı silme

**State:**
- `kullanici`: Mevcut kullanıcı bilgileri
- `yukleniyor`: Loading durumu
- `users`: Tüm kullanıcılar (admin için)

**Fonksiyonlar:**
- `girisYap(email, sifre)`
- `cikisYap()`
- `kayitOl(email, sifre, firstName, lastName)`
- `resetPassword(email)`
- `updateUser(updates)`
- `changeRole(userId, newRole)`
- `deleteUser()`

---

### 2. **PlacesContext**
**Dosya:** `contexts/PlacesContext.tsx`

**Görevler:**
- Tüm yerlerin listesini yönetme
- Firestore'dan yerleri çekme
- Real-time güncellemeler (onSnapshot)

**State:**
- `places`: Tüm yerlerin listesi

**Fonksiyonlar:**
- Otomatik Firestore dinleme

---

### 3. **RouteContext**
**Dosya:** `contexts/RouteContext.tsx`

**Görevler:**
- Kullanıcının rotasındaki yerleri yönetme
- AsyncStorage ile kalıcı saklama
- Kullanıcı bazlı rota listesi

**State:**
- `routePlaces`: Rota listesi

**Fonksiyonlar:**
- `addToRoute(place)`: Rota ekleme (koordinat validasyonu ile)
- `removeFromRoute(placeId)`: Rota çıkarma
- `clearRoute()`: Tüm rotayı temizleme

**Önemli:**
- Sadece `place.latitude` ve `place.longitude` kullanılır
- `region`, `mapCenter` gibi değerler kullanılmaz

---

### 4. **FavoritesContext**
**Dosya:** `contexts/FavoritesContext.tsx`

**Görevler:**
- Kullanıcının favori yerlerini yönetme
- Firestore'da `favorites` koleksiyonu
- Real-time güncellemeler

**State:**
- `favorites`: Favori yerlerin listesi

**Fonksiyonlar:**
- `addToFavorites(placeId)`
- `removeFromFavorites(placeId)`
- `isFavorite(placeId)`

---

### 5. **FiltreContext**
**Dosya:** `contexts/FiltreContext.tsx`

**Görevler:**
- Filtreleme state'ini yönetme
- Şehir, ilçe, kategori filtreleri
- Arama metni

**State:**
- `selectedCity`
- `selectedDistrict`
- `selectedCategory`
- `searchText`

**Fonksiyonlar:**
- `setSelectedCity(city)`
- `setSelectedDistrict(district)`
- `setSelectedCategory(category)`
- `setSearchText(text)`
- `clearFilters()`

---

### 6. **SuggestionContext**
**Dosya:** `contexts/SuggestionContext.tsx`

**Görevler:**
- Öneri state'ini yönetme
- Geçici öneri verileri

**State:**
- `suggestionData`: Öneri form verileri

**Fonksiyonler:**
- `setSuggestionData(data)`
- `clearSuggestionData()`

---

## 🔥 Firebase Entegrasyonu

### Firebase Konfigürasyonu
**Dosya:** `firebase.ts`

```typescript
const firebaseConfig = {
  apiKey: "...",
  authDomain: "kitabeapp-eadd6.firebaseapp.com",
  projectId: "kitabeapp-eadd6",
  storageBucket: "kitabeapp-eadd6.firebasestorage.app",
  messagingSenderId: "306650499924",
  appId: "...",
  measurementId: "..."
};
```

### Koleksiyonlar

#### 1. **users**
Kullanıcı bilgileri

**Yapı:**
```typescript
{
  id: string;              // Firebase Auth UID
  email: string;
  firstName: string;
  lastName: string;
  displayName: string;      // firstName + lastName
  rol: 'user' | 'editor' | 'admin';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

#### 2. **places**
Yer bilgileri

**Yapı:**
```typescript
{
  id: string;              // Firestore document ID
  name: string;
  city: string;
  district: string;
  category: string[];
  description: string;
  latitude: number;
  longitude: number;
  story?: string;
  visitTips?: string[];
  period?: string;
  isUnesco?: boolean;
  imageUrl?: string;
  photos?: string[];
  status: 'published' | 'pending' | 'needsFix';
  createdBy: string;        // User UID
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

#### 3. **placeSuggestions**
Yer önerileri

**Yapı:**
```typescript
{
  id: string;
  type: 'NEW' | 'EDIT';
  targetPlaceId?: string;  // EDIT için
  changes: PlaceChanges;
  status: 'pending_editor' | 'editor_approved' | 'admin_approved' | 'rejected';
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  editorId?: string;
  editorName?: string;
  adminId?: string;
  adminName?: string;
  requestReason?: string;
  editorNote?: string;
  adminNote?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  editorApprovedAt?: Timestamp;
  adminApprovedAt?: Timestamp;
  rejectedAt?: Timestamp;
}
```

#### 4. **favorites**
Favori yerler

**Yapı:**
```typescript
{
  id: string;
  userId: string;
  placeId: string;
  createdAt: Timestamp;
}
```

### Firebase Storage
- Resim depolama
- Yer fotoğrafları
- Kullanıcı profil resimleri (gelecekte)

---

## 🔐 Güvenlik

### Firestore Security Rules
**Dosya:** `firestore.rules`

#### Users Koleksiyonu
- Kullanıcılar kendi dokümanlarını okuyup/yazabilir
- Admin herkesin dokümanını okuyup/yazabilir

#### Places Koleksiyonu
- Herkes okuyabilir (anonim kullanıcı bile)
- Giriş yapmış kullanıcılar yeni yer oluşturabilir
- Admin/Editor her yeri güncelleyebilir
- Normal kullanıcı sadece kendi pending yerini güncelleyebilir
- Sadece admin silebilir

#### PlaceSuggestions Koleksiyonu
- Kullanıcılar kendi önerilerini okuyabilir
- Editör/Admin tüm önerileri okuyabilir
- Giriş yapmış kullanıcılar yeni öneri oluşturabilir
- Kullanıcılar kendi önerilerini düzenleyebilir (sadece `pending_editor` veya `editor_approved` durumunda)
- Editör/Admin önerileri güncelleyebilir
- Kullanıcılar kendi önerilerini silebilir (sadece onaylanmadan önce)
- Admin her öneriyi silebilir

---

## 📊 Veri Modelleri

### Place
```typescript
type Place = {
  id: string;
  name: string;
  city: string;
  district: string;
  category: string[];
  description: string;
  latitude: number;
  longitude: number;
  story?: string;
  visitTips?: string[];
  period?: string;
  isUnesco?: boolean;
  imageUrl?: string;
  photos?: string[];
  status?: string;
  createdBy?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
};
```

### User
```typescript
type UserRole = 'user' | 'editor' | 'admin';

interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
}
```

### PlaceSuggestion
```typescript
type PlaceSuggestionType = 'NEW' | 'EDIT';
type PlaceSuggestionStatus = 
  | 'pending_editor' 
  | 'editor_approved' 
  | 'admin_approved' 
  | 'rejected';

interface PlaceSuggestion {
  id: string;
  type: PlaceSuggestionType;
  targetPlaceId?: string;
  changes: PlaceChanges;
  status: PlaceSuggestionStatus;
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  // ... diğer alanlar
}
```

---

## ⚙️ Özellikler ve İşlevler

### 1. **Yer Keşfetme**
- Tüm yerlerin listesi
- Harita görünümü
- Yakındaki yerler
- Detaylı bilgi görüntüleme

### 2. **Filtreleme ve Arama**
- Şehir filtreleme
- İlçe filtreleme
- Kategori filtreleme
- Metin arama (isim, şehir, ilçe, kategori)
- Çoklu filtre kombinasyonu

### 3. **Rota Oluşturma**
- Yerleri rotaya ekleme
- Rota listesi görüntüleme
- Toplam mesafe hesaplama
- Google Maps entegrasyonu
- Rota optimizasyonu (Greedy algoritma)
- Kuş uçuşu mesafe hesaplama (Haversine)

### 4. **Favoriler**
- Yerleri favorilere ekleme
- Favori listesi görüntüleme
- Favorilerden çıkarma

### 5. **Yer Önerme Sistemi**
- Yeni yer önerme
- Mevcut yerleri düzenleme önerme
- Çok seviyeli onay sistemi:
  1. Editör incelemesi (`pending_editor`)
  2. Editör onayı (`editor_approved`)
  3. Admin onayı (`admin_approved`)
- Kullanıcılar kendi önerilerini düzenleyebilir/silebilir (onaylanmadan önce)

### 6. **Kullanıcı Rolleri**
- **User:** Normal kullanıcı
  - Yer keşfetme
  - Rota oluşturma
  - Favori ekleme
  - Yer önerme
- **Editor:** Editör
  - User özellikleri +
  - Önerileri inceleme
  - Önerileri onaylama/reddetme
- **Admin:** Yönetici
  - Editor özellikleri +
  - Tüm yerleri yönetme
  - Kullanıcı yönetimi
  - Rol değiştirme
  - Yer silme

### 7. **Harita Özellikleri**
- Google Maps entegrasyonu
- Marker'lar ile yer gösterimi
- Zoom butonları (+/-)
- Konum seçimi (uzun basma)
- Yakınlaştırma/uzaklaştırma

### 8. **Resim Yönetimi**
- Galeri'den resim seçme
- Kamera ile fotoğraf çekme
- Çoklu resim yükleme
- Firebase Storage'a kayıt
- Placeholder resimler

---

## 🎯 Kullanım Senaryoları

### Senaryo 1: Yeni Kullanıcı - Yer Keşfetme
1. Uygulamayı aç
2. Ana sayfada yerleri görüntüle
3. Filtreleme yap (şehir, kategori)
4. Bir yere tıkla → Detay sayfası
5. Haritada konumu gör
6. "Rotaya Ekle" butonuna bas
7. Rota sekmesine git → Yer rotada görünür

### Senaryo 2: Rota Oluşturma
1. Birkaç yeri rotaya ekle
2. Rota sekmesine git
3. Toplam mesafeyi gör
4. "Rotayı Haritalarda Aç" butonuna bas
5. Konum izni ver
6. Google Maps açılır → Optimize rota gösterilir

### Senaryo 3: Yer Önerme
1. Hesap sekmesine git
2. "Yeni Yer Öner" butonuna bas
3. Formu doldur:
   - İsim, şehir, ilçe
   - Kategori seç
   - Açıklama yaz
   - Haritada konum seç
   - Resim ekle
4. "Gönder" butonuna bas
5. Öneri editör incelemesine gider

### Senaryo 4: Editör - Öneri İnceleme
1. Editör olarak giriş yap
2. Hesap → Editör Paneli
3. "Düzenlenecekler" sekmesine git
4. Bir öneriye tıkla
5. Eski vs. yeni değerleri gör
6. "Onayla" veya "Reddet" butonuna bas
7. Not ekle (opsiyonel)
8. Öneri admin onayına gider

### Senaryo 5: Admin - Final Onay
1. Admin olarak giriş yap
2. Hesap → Admin Paneli
3. "Bekleyenler" sekmesine git
4. Bir öneriye tıkla
5. Eski vs. yeni değerleri gör
6. "Onayla" butonuna bas
7. Öneri `places` koleksiyonuna eklenir veya güncellenir

---

## 🎯 Proje Amacı

### Ana Amaç
**KitabeApp**, Türkiye'nin zengin tarihi ve kültürel mirasını dijital platformda toplamak, organize etmek ve kullanıcılara sunmak için geliştirilmiş bir mobil uygulamadır.

### Hedef Kitle
1. **Turistler:** Türkiye'yi ziyaret eden yerli ve yabancı turistler
2. **Tarih Meraklıları:** Tarihi yerleri keşfetmek isteyenler
3. **Seyahat Planlayıcıları:** Rota oluşturup seyahat planlayanlar
4. **Eğitimciler:** Öğrencilerine tarihi yerleri göstermek isteyenler
5. **Yerel Halk:** Kendi bölgelerindeki tarihi yerleri öğrenmek isteyenler

### Kullanım Alanları

#### 1. **Turizm Sektörü**
- Turistler için rehber uygulaması
- Rota planlama aracı
- Yerel turizm tanıtımı

#### 2. **Eğitim**
- Tarih dersleri için görsel materyal
- Öğrenciler için interaktif öğrenme
- Kültürel miras eğitimi

#### 3. **Kültürel Miras Koruma**
- Tarihi yerlerin dijital envanteri
- Kültürel mirasın kayıt altına alınması
- Gelecek nesillere aktarım

#### 4. **Yerel Yönetimler**
- Şehir tanıtımı
- Turizm stratejisi geliştirme
- Kültürel etkinlik planlama

#### 5. **Araştırma**
- Tarihi yerlerin kataloglanması
- Kültürel miras araştırmaları
- Veri toplama ve analiz

### Projenin Değeri

#### Kullanıcılar İçin
- ✅ Kolay yer keşfetme
- ✅ Kişisel rota oluşturma
- ✅ Detaylı bilgi erişimi
- ✅ Favori yerleri kaydetme
- ✅ Topluluk katkısı (yer önerme)

#### Toplum İçin
- ✅ Kültürel mirasın korunması
- ✅ Tarihi bilgilerin paylaşımı
- ✅ Turizmin desteklenmesi
- ✅ Eğitim materyali sağlama
- ✅ Dijital kültürel envanter

#### Teknik Değer
- ✅ Modern teknoloji stack
- ✅ Ölçeklenebilir mimari
- ✅ Güvenli veri yönetimi
- ✅ Kullanıcı dostu arayüz
- ✅ Cross-platform (Android/iOS)

### Gelecek Geliştirmeler
- 🌍 Çoklu dil desteği
- 📸 Kullanıcı fotoğrafları
- 💬 Yorum ve değerlendirme sistemi
- 🔔 Bildirimler
- 📊 İstatistikler ve analitik
- 🎧 Sesli rehber
- 🗺️ Offline harita desteği
- 🔗 Sosyal medya paylaşımı

---

## 📝 Sonuç

**KitabeApp**, Türkiye'nin tarihi ve kültürel zenginliğini dijital dünyaya taşıyan, kullanıcı dostu, ölçeklenebilir ve güvenli bir mobil uygulamadır. Modern teknolojiler kullanılarak geliştirilmiş, çok seviyeli kullanıcı rolleri ve onay sistemi ile topluluk katkısına açık bir platformdur.

Proje, turizmden eğitime, kültürel miras korumadan yerel yönetimlere kadar geniş bir kullanım alanına sahiptir ve sürekli geliştirilmeye açıktır.

---

**Versiyon:** 1.0.0  
**Son Güncelleme:** 2025  
**Geliştirici:** Resul GND  
**Platform:** React Native (Expo)  
**Backend:** Firebase

