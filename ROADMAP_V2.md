# ViewShield v2.0 - Roadmap: Gerçek "Casus Koruma" (True Anti-Spy)

Bu belge, ViewShield projesinin bir sonraki büyük güncellemesi (v2.0) için teknik yol haritasını içerir.

## 🎯 Hedef
Mevcut "Varlık Sensörü"nü (biri var mı?), gerçek bir **"Casus Koruma"** (Anti-Spy / Shoulder Surfing Protection) sistemine dönüştürmek.

## 🚧 Mevcut Teknik Engel (v1.0)
Şu anki `expo-camera` kütüphanesi, yeni Expo sürümlerinde yüz takibi (FaceDetector) özelliğini sınırlı veya işlenemez (no live data) olarak sunmaktadır. Bu nedenle v1.0'da sadece "Varlık Algılama" (Kamera açık mı/kapalı mı) simülasyonu kullanılmaktadır.

## 🛠️ Çözüm: Vision Camera Mimarisi

v2.0 için uygulama altyapısının **`react-native-vision-camera`** kütüphanesine geçirilmesi gerekmektedir.

### 1. Yeni Özellikler
*   **Çoklu Yüz Algılama (Multi-Face Detection):**
    *   Kamerada 1'den fazla yüz algılandığında (Siz + Arkanızdaki Kişi).
    *   Eğer yüz sayısı > 1 ise -> **PANİK MODU** veya **EKRANI KARART**.
*   **Bakış Yönü Analizi (Gaze Tracking):**
    *   Algılanan 2. kişi ekrana mı bakıyor? Yoksa başka yere mi?
    *   `yawAngle` ve `rollAngle` verileri analiz edilerek "Yan Bakış" ile "Doğrudan Bakış" ayırt edilecek.
    *   Sadece **doğrudan bakışlarda** koruma devreye girecek (False Positive engelleme).

### 2. Teknik Gereksinimler & Maliyet
*   **Prebuild Zorunluluğu:** Expo Go kullanılamaz. Proje `npx expo prebuild` ile native moda geçirilmelidir.
*   **Frame Processors:** Görüntü işleme (Image Processing) JavaScript tarafında değil, C++ seviyesinde (Worklets) saniyede 60 kare hızla yapılmalıdır.
*   **Kütüphaneler:**
    *   `react-native-vision-camera`
    *   `react-native-worklets-core`
    *   `vision-camera-face-detector` (veya MLKit entegrasyonu)

## 📅 Uygulama Planı

1.  **v1.0 Yayını:** Mevcut "Safe" sürüm ile mağazaya çıkış.
2.  **Ar-Ge:** Vision Camera entegrasyonu için ayrı bir `feature/vision-camera` dalı (branch) açılması.
3.  **Test:** Sadece fiziksel cihazlarda (Development Build ile) test edilmesi.
