# KitabeWeb - GitHub'a Yükleme Rehberi

## 📋 GitHub'a Yükleme Adımları

### 1. GitHub'da Yeni Repository Oluştur

1. GitHub'a giriş yap: https://github.com
2. Sağ üstteki "+" butonuna tıkla → "New repository"
3. Repository adı: **KitabeWeb**
4. Description: "Kitabe uygulamasının resmi web sitesi"
5. Public veya Private seç (önerilen: Public)
6. "Initialize this repository with a README" seçeneğini **işaretleme**
7. "Create repository" butonuna tıkla

### 2. Git Komutları (Terminal/Command Prompt)

KitabeWeb klasörüne gidin ve şu komutları çalıştırın:

```bash
# Git'i başlat
git init

# Tüm dosyaları ekle
git add .

# İlk commit
git commit -m "Initial commit: KitabeWeb - Privacy Policy and Legal Pages"

# GitHub repository'yi remote olarak ekle
# NOT: YOUR_USERNAME yerine kendi GitHub kullanıcı adınızı yazın
git remote add origin https://github.com/YOUR_USERNAME/KitabeWeb.git

# Ana branch'i main olarak ayarla
git branch -M main

# GitHub'a yükle
git push -u origin main
```

### 3. GitHub Pages ile Yayınlama (Opsiyonel)

1. GitHub repository sayfasına git
2. Settings → Pages
3. Source: "Deploy from a branch" seç
4. Branch: `main` / `/ (root)` seç
5. Save
6. Birkaç dakika sonra web siteniz şu adreste yayınlanır:
   `https://YOUR_USERNAME.github.io/KitabeWeb/`

### 4. Özel Domain ile Yayınlama

Eğer `www.kitabe.org` domain'iniz varsa:

1. GitHub Pages ayarlarından Custom domain ekle: `www.kitabe.org`
2. Domain sağlayıcınızda DNS ayarları:
   - Type: CNAME
   - Name: www
   - Value: YOUR_USERNAME.github.io

## 📁 Dosya Yapısı

```
KitabeWeb/
├── index.html              # Ana sayfa
├── privacy-policy.html    # Privacy Policy (Google Play & App Store için)
├── kvkk.html              # KVKK Aydınlatma Metni
├── consent.html           # Açık Rıza Metni
├── terms.html             # Kullanım Şartları
├── disclaimer.html        # Sorumluluk Reddi
├── styles.css             # CSS stilleri
├── js/                     # JavaScript dosyaları
├── .gitignore             # Git ignore dosyası
├── README.md              # Proje açıklaması
└── GITHUB_SETUP.md        # Bu dosya
```

## 🔗 Önemli URL'ler

Web sitesi yayınlandıktan sonra bu URL'ler çalışmalı:

- Privacy Policy: `https://www.kitabe.org/privacy-policy`
- KVKK: `https://www.kitabe.org/kvkk`
- Terms: `https://www.kitabe.org/terms`
- Disclaimer: `https://www.kitabe.org/disclaimer`

## ✅ Kontrol Listesi

- [ ] GitHub repository oluşturuldu
- [ ] Dosyalar GitHub'a yüklendi
- [ ] GitHub Pages aktif edildi (opsiyonel)
- [ ] Custom domain yapılandırıldı (www.kitabe.org)
- [ ] Tüm sayfalar erişilebilir
- [ ] Google Play Console'da Privacy Policy URL girildi
- [ ] App Store Connect'te Privacy Policy URL girildi

---

**Not:** GitHub'a yükledikten sonra, web hosting sağlayıcınızda bu dosyaları `www.kitabe.org` domain'ine yüklemeyi unutmayın!

