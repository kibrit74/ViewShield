package expo.modules.overlay

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class OverlayModule : Module() {
    
    override fun definition() = ModuleDefinition {
        Name("OverlayModule")

        // Overlay izni var mı kontrol et
        Function("checkPermission") {
            val context = appContext.reactContext
            if (context == null) {
                return@Function false
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Settings.canDrawOverlays(context)
            } else {
                true
            }
        }

        // Overlay izin ayarlarını aç
        AsyncFunction("requestPermission") {
            val context = appContext.reactContext ?: return@AsyncFunction null
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                val intent = Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:${context.packageName}")
                )
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(intent)
            }
            return@AsyncFunction null
        }

        // Overlay'i güncelle (opacity, pattern, color)
        AsyncFunction("updateOverlay") { opacity: Double, pattern: String, color: String ->
            val context = appContext.reactContext ?: return@AsyncFunction null
            
            val intent = Intent(context, OverlayService::class.java).apply {
                action = OverlayService.ACTION_UPDATE
                putExtra(OverlayService.EXTRA_OPACITY, opacity.toFloat())
                putExtra(OverlayService.EXTRA_PATTERN, pattern)
                putExtra(OverlayService.EXTRA_COLOR, color)
            }
            
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        // Debug bilgilerini güncelle
        AsyncFunction("updateDebug") { enabled: Boolean, text: String ->
            val context = appContext.reactContext ?: return@AsyncFunction null
            
            val intent = Intent(context, OverlayService::class.java).apply {
                action = OverlayService.ACTION_DEBUG
                putExtra(OverlayService.EXTRA_DEBUG_ENABLED, enabled)
                putExtra(OverlayService.EXTRA_DEBUG_TEXT, text)
            }
            
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        // Overlay'i gizle
        AsyncFunction("hideOverlay") {
            val context = appContext.reactContext ?: return@AsyncFunction null
            
            val intent = Intent(context, OverlayService::class.java).apply {
                action = OverlayService.ACTION_HIDE
            }
            context.stopService(intent)
            return@AsyncFunction null
        }

        // Korunan uygulamaları SharedPreferences'a kaydet
        AsyncFunction("setProtectedApps") { apps: List<String> ->
            val context = appContext.reactContext ?: return@AsyncFunction false
            val prefs = context.getSharedPreferences("viewshield", android.content.Context.MODE_PRIVATE)
            prefs.edit().putStringSet("protected_apps", apps.toSet()).apply()
            
            // Service'e de bildir
            val intent = Intent(context, OverlayService::class.java).apply {
                action = OverlayService.ACTION_UPDATE_PROTECTED_APPS
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
            return@AsyncFunction true
        }

        // Bağımsız koruma servisini başlat
        AsyncFunction("startProtectionService") {
            val context = appContext.reactContext ?: return@AsyncFunction false
            
            val intent = Intent(context, OverlayService::class.java).apply {
                action = OverlayService.ACTION_START_AUTONOMOUS
            }
            
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
            return@AsyncFunction true
        }

        // Koruma servisini durdur
        AsyncFunction("stopProtectionService") {
            val context = appContext.reactContext ?: return@AsyncFunction false
            
            val intent = Intent(context, OverlayService::class.java).apply {
                action = OverlayService.ACTION_STOP_AUTONOMOUS
            }
            context.stopService(intent)
            return@AsyncFunction true
        }

        // Pattern ve renk ayarlarını kaydet VE servise bildir
        AsyncFunction("setSettings") { pattern: String, color: String ->
            val context = appContext.reactContext ?: return@AsyncFunction false
            
            // SharedPreferences'a kaydet
            val prefs = context.getSharedPreferences("viewshield", android.content.Context.MODE_PRIVATE)
            prefs.edit()
                .putString("pattern", pattern)
                .putString("patternColor", color)
                .apply()
            
            // Çalışan servise de bildir - pattern hemen uygulansin!
            val intent = Intent(context, OverlayService::class.java).apply {
                action = OverlayService.ACTION_UPDATE_SETTINGS
                putExtra(OverlayService.EXTRA_PATTERN, pattern)
                putExtra(OverlayService.EXTRA_COLOR, color)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
            
            return@AsyncFunction true
        }
    }
}

