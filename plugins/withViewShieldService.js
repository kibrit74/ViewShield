const { withAndroidManifest } = require('@expo/config-plugins');

const withViewShieldService = (config) => {
    return withAndroidManifest(config, async (config) => {
        const androidManifest = config.modResults;

        // 1. İzinleri kontrol et ve ekle
        if (!androidManifest.manifest['uses-permission']) {
            androidManifest.manifest['uses-permission'] = [];
        }

        const permissions = [
            'android.permission.FOREGROUND_SERVICE',
            'android.permission.FOREGROUND_SERVICE_SPECIAL_USE',
            'android.permission.WAKE_LOCK',
            'android.permission.SYSTEM_ALERT_WINDOW',
            'android.permission.PACKAGE_USAGE_STATS'
        ];

        permissions.forEach(permission => {
            if (!androidManifest.manifest['uses-permission'].some(p => p.$['android:name'] === permission)) {
                androidManifest.manifest['uses-permission'].push({
                    $: { 'android:name': permission }
                });
            }
        });

        // 2. Application tag'ini bul
        const mainApplication = androidManifest.manifest.application[0];

        // 3. Servis daha önce eklenmiş mi kontrol et
        let serviceExists = false;
        if (mainApplication.service) {
            serviceExists = mainApplication.service.some(
                (s) => s.$['android:name'] === 'expo.modules.overlay.OverlayService'
            );
        } else {
            mainApplication.service = [];
        }

        // 4. Servisi ekle (Eğer yoksa)
        if (!serviceExists) {
            mainApplication.service.push({
                $: {
                    'android:name': 'expo.modules.overlay.OverlayService',
                    'android:enabled': 'true',
                    'android:exported': 'false',
                    'android:foregroundServiceType': 'specialUse' // Android 14+ için kritik
                },
            });
        }

        return config;
    });
};

module.exports = withViewShieldService;
