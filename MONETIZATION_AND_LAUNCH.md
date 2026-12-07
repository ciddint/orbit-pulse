# Orbit Pulse — Android Yayın & AdMob Gelir Rehberi

Bu proje, tarayıcıda anında test edilebilen ve **Capacitor + Google AdMob** ile doğrudan Google Play Store'a `.aab` (Android App Bundle) olarak yüklenebilen **hyper-casual arcade** mobil oyun MVP'sidir.

---

## 1. Hemen Yerelde Oyna ve Test Et

PowerShell veya terminalde proje klasörüne girip şu komutu çalıştır:

```powershell
cd C:\Users\cem\Desktop\Antigravity\Projects\orbit-pulse
node dev-server.mjs
```

Ardından tarayıcıdan `http://127.0.0.1:5173` adresini aç.
- **Kontroller:** Ekrana dokun / tıkla veya `Space` tuşuna bas.
- **Reklam Testi:** Tarayıcıda tüm reklam akışları (Ödüllü Devam Et, 2x Kristal, Kalkanla Başla, Mağazada +50 Kristal, Geçiş Reklamı ve Alt Banner) yerleşik **AdMob Simülatörü** ile çalışır.
- **Gelir Paneli:** Ana ekranda sağ üstteki `📊` ikonuna tıklayarak farklı pazarlardaki (TR / EU / US) tahmini aylık geliri DAU kaydırıcısıyla görebilirsin.

---

## 2. Oyundaki Reklam Mimarisi (Neden Bu Yerleşimler?)

| Reklam Türü | Yerleşim | Amaç |
|---|---|---|
| **Rewarded Video** | **Devam Et (Second Chance)** — Skor ≥ 3 olunca 5 sn geri sayım | En yüksek dönüşüm (%25–40 izlenme), en yüksek eCPM |
| **Rewarded Video** | **2x Kristal** — Oyun sonu ekranında | Oyuncu kazanımını katlar, mağaza döngüsünü besler |
| **Rewarded Video** | **Kalkanla Başla** — Ana ekranda tek dokunuş | İlk oyundan itibaren ödüllü reklam alışkanlığı |
| **Rewarded Video** | **Mağazada +50 Kristal & 3 Reklamla Özel Kostüm (Kara Delik)** | Kristal harcamak istemeyen oyuncuyu monetize eder |
| **Interstitial** | Oyun sonu (en az 3 oyun & 45 sn bekleme + ödüllü izlendiyse atlanır) | Oyuncuyu sıkmadan sabit gelir üretir |
| **Banner (320×50)** | Oyun sahnesinin altında ayrılmış sabit şerit | Yanlış tıklama yok → AdMob politika uyumlu |

---

## 3. Gerçek Google AdMob & Android (.AAB) Paketleme

### Adım A: Capacitor Paketlerini Kur ve Android Projesini Oluştur

> Windows PowerShell'de `npm.ps1` kısıtlıysa komutları `npm.cmd` / `npx.cmd` olarak çalıştır.

```powershell
cd C:\Users\cem\Desktop\Antigravity\Projects\orbit-pulse
npm.cmd install
npx.cmd cap add android
npx.cmd cap sync android
```

### Adım B: `AndroidManifest.xml` İçine AdMob App ID Ekle

`android/app/src/main/AndroidManifest.xml` dosyasını aç ve `<application>` etiketinin içine AdMob **App ID**'ni ekle (test aşamasında Google'ın test App ID'sini kullanabilirsin):

```xml
<meta-data
    android:name="com.google.android.gms.ads.APPLICATION_ID"
    android:value="ca-app-pub-3940256099942544~3347511713" />
```

### Adım C: Canlı AdMob Birim ID'lerini Gir (Yayın Öncesi)

1. [Google AdMob](https://admob.google.com) hesabı aç → Yeni Android uygulaması ekle.
2. 3 reklam birimi oluştur: **Banner**, **Interstitial**, **Rewarded**.
3. `www/js/config.js` dosyasındaki `ADMOB_CONFIG` bölümünde:
   - `testingMode: false` yap.
   - `android.bannerId`, `android.interstitialId`, `android.rewardedId` değerlerini kendi gerçek ID'lerinle değiştir.
4. `capacitor.config.json` içinde `"initializeForTesting": false` yap.
5. `npx.cmd cap sync android` çalıştır.

> **KRİTİK KURAL:** Canlı ID'lere geçtikten sonra **kendi telefonundan kendi reklamlarına asla tıklama** — Google AdMob geçersiz tıklama nedeniyle hesabı kapatabilir. Test cihazını AdMob panelinden *Test Device* olarak tanımla.

### Adım D: Android APK / Google Play `.aab` Oluşturma (2 Yol)

#### Yol 1 — Android Studio Kurmadan Bulutta Ücretsiz Derleme (Önerilen)
Projede hazır `.github/workflows/build-android.yml` iş akışı vardır:
1. Bu klasörü yeni bir **GitHub** reposuna yükle (`git init`, `git add .`, `git commit`, `git push`).
2. GitHub → **Actions** sekmesinde **Build Android APK & AAB** otomatik çalışır ve 2 dakikada telefonuna direkt kurabileceğin `orbit-pulse-debug-apk` dosyasını üretir.
3. Google Play için imzalı `.aab` üretmek istediğinde GitHub repo **Settings → Secrets → Actions** içine `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` değerlerini ekle → `orbit-pulse-release-aab` otomatik hazır olur!

#### Yol 2 — Yerel Android Studio ile Derleme
```powershell
npx.cmd cap open android
```

Android Studio açıldığında:
- `Build` → `Generate Signed Bundle / APK` → **Android App Bundle (.aab)** seç.
- Keystore oluştur (şifresini ve `.jks` dosyasını güvenli yedekle!).
- Çıkan `app-release.aab` dosyasını **Google Play Console** (tek seferlik \$25 geliştirici hesabı) üzerinden yükle.

---

## 3.5. Hazır Mağaza & Hukuki Dosyalar (`store-kit/`)
- `store-kit/assets/app-icon-512x512.png` — Play Store uygulama ikonu (`512×512`)
- `store-kit/assets/feature-graphic-1024x500.png` — Play Store vitrin görseli (`1024×500`)
- `store-kit/PLAY_STORE_LISTING_EN.md` — Global (İngilizce) ASO metni + AdMob **Data Safety** kesin cevapları
- `store-kit/PLAY_STORE_LISTING_TR.md` — Türkçe mağaza yerelleştirmesi
- `store-kit/app-ads.txt` — AdMob doğrulama dosyası
- `store-kit/MARKETING_VIRAL_SCRIPTS.md` — $0 bütçeli TikTok/Reels/Shorts viral video senaryoları
- `www/privacy.html` — Google Play & AdMob uyumlu çift dilli gizlilik politikası

---

## 4. Para Kazanmak İçin Büyüme Stratejisi (En Kritik Kısım)

Kod tek başına para getirmez; **indirme + oyuncu tutma (retention)** para getirir:

1. **Global (İngilizce) Öncelikli Yayınla:** Oyun zaten **TR / EN** çift dilli hazır. ABD/İngiltere/Kanada/Almanya (Tier-1) oyuncusu başına reklam geliri Türkiye'nin **5–10 katıdır**. Play Store mağaza sayfanı mutlaka İngilizce başlık & açıklamayla aç (*"Orbit Pulse: One-Tap Arcade"*).
2. **Sıfır Bütçeyle İlk 10.000 İndirme (Kısa Video Döngüsü):**
   - Oyun içinde "FEVER MODU" ve "PERFECT x5" anlarını 10–15 saniyelik dikey video çek.
   - TikTok, Instagram Reels ve YouTube Shorts'ta *"Sadece %1'lik kesim 30 skoru geçebiliyor"* tarzı kısa videolarla paylaş.
3. **app-ads.txt Kur:** Ücretsiz bir GitHub Pages / Netlify sitesine `app-ads.txt` dosyanı koyup Play Console web sitesi alanına ekle; doğrulanmış envanter eCPM'i %15–30 artırır.
4. **D1 Retention Takibi:** İlk 100–500 oyuncudan sonra Firebase Analytics ekleyip insanların hangi skorda bıraktığına bak; zorluk eğrisini `www/js/game.js` içinden ince ayar yap.
