package com.viewshield.app

import android.content.Intent
import android.net.Uri
import android.provider.Settings
import android.os.Build
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.Promise

class ViewShieldOverlayModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String {
        return "ViewShieldOverlay"
    }

    @ReactMethod
    fun checkPermission(promise: Promise) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            promise.resolve(Settings.canDrawOverlays(reactApplicationContext))
        } else {
            promise.resolve(true)
        }
    }

    @ReactMethod
    fun requestPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            if (!Settings.canDrawOverlays(reactApplicationContext)) {
                val intent = Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:${reactApplicationContext.packageName}")
                )
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                reactApplicationContext.startActivity(intent)
            }
        }
    }

    @ReactMethod
    fun updateOverlay(opacity: Double, pattern: String, color: String) {
        val context = reactApplicationContext
        val intent = Intent(context, OverlayService::class.java)
        intent.action = OverlayService.ACTION_UPDATE
        intent.putExtra(OverlayService.EXTRA_OPACITY, opacity)
        intent.putExtra(OverlayService.EXTRA_COLOR, color)
        intent.putExtra(OverlayService.EXTRA_PATTERN, pattern)
        
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.startForegroundService(intent)
        } else {
            context.startService(intent)
        }
    }

    @ReactMethod
    fun updateDebug(enabled: Boolean, text: String) {
        val context = reactApplicationContext
        val intent = Intent(context, OverlayService::class.java)
        intent.action = OverlayService.ACTION_DEBUG
        intent.putExtra(OverlayService.EXTRA_DEBUG_ENABLED, enabled)
        intent.putExtra(OverlayService.EXTRA_DEBUG_TEXT, text)
        
        // We assume service is running if we update debug, but start it just in case
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.startForegroundService(intent)
        } else {
            context.startService(intent)
        }
    }

    @ReactMethod
    fun hideOverlay() {
        val context = reactApplicationContext
        val intent = Intent(context, OverlayService::class.java)
        intent.action = OverlayService.ACTION_HIDE
        context.stopService(intent)
    }
}
