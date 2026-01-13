package com.viewshield.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.Build
import android.os.IBinder
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.TextView
import androidx.core.app.NotificationCompat

class OverlayService : Service() {

    private var windowManager: WindowManager? = null
    private var overlayView: FrameLayout? = null
    private var debugTextView: TextView? = null
    
    // Default settings
    private var opacity: Float = 0.5f // 0.0 to 1.0
    private var color: Int = Color.BLACK
    private var isDebugEnabled: Boolean = false

    companion object {
        const val CHANNEL_ID = "ViewShieldOverlayChannel"
        const val EXTRA_OPACITY = "extra_opacity"
        const val EXTRA_COLOR = "extra_color"
        const val EXTRA_PATTERN = "extra_pattern" // Not fully implemented in native draft
        const val EXTRA_DEBUG_ENABLED = "extra_debug_enabled"
        const val EXTRA_DEBUG_TEXT = "extra_debug_text"
        const val ACTION_UPDATE = "com.viewshield.app.ACTION_UPDATE"
        const val ACTION_HIDE = "com.viewshield.app.ACTION_HIDE"
        const val ACTION_DEBUG = "com.viewshield.app.ACTION_DEBUG"
    }

    override fun onBind(intent: Intent?): IBinder? {
        return null
    }

    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        createNotificationChannel()
        
        // Start foreground service immediately to keep it alive
        val notification = createNotification()
        startForeground(1, notification)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent == null) return START_NOT_STICKY

        when (intent.action) {
            ACTION_UPDATE -> {
                val opacityVal = intent.getDoubleExtra(EXTRA_OPACITY, 0.5).toFloat()
                val colorStr = intent.getStringExtra(EXTRA_COLOR) ?: "#000000"
                
                try {
                    this.color = Color.parseColor(colorStr)
                } catch (e: Exception) {
                    this.color = Color.BLACK
                }
                this.opacity = opacityVal
                
                showOrUpdateOverlay()
            }
            ACTION_DEBUG -> {
                val enabled = intent.getBooleanExtra(EXTRA_DEBUG_ENABLED, false)
                val text = intent.getStringExtra(EXTRA_DEBUG_TEXT) ?: ""
                this.isDebugEnabled = enabled
                updateDebugText(text)
            }
            ACTION_HIDE -> {
                removeOverlay()
                stopSelf()
            }
        }

        return START_NOT_STICKY
    }

    private fun showOrUpdateOverlay() {
        if (overlayView == null) {
            createOverlayView()
        }
        
        overlayView?.setBackgroundColor(color)
        overlayView?.alpha = opacity
        
        if (overlayView?.parent == null) {
            val params = WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.MATCH_PARENT,
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
                    WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                else
                    WindowManager.LayoutParams.TYPE_PHONE,
                WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                        WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                        WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS,
                PixelFormat.TRANSLUCENT
            )
            
            // Cover everything including status bar
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                params.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }

            try {
                windowManager?.addView(overlayView, params)
            } catch (e: Exception) {
                e.printStackTrace()
            }
        } else {
             try {
                windowManager?.updateViewLayout(overlayView, overlayView?.layoutParams)
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }
    }

    private fun createOverlayView() {
        overlayView = FrameLayout(this)
        
        // Setup Debug TextView
        debugTextView = TextView(this)
        debugTextView?.setTextColor(Color.GREEN)
        debugTextView?.textSize = 14f
        debugTextView?.setPadding(20, 100, 20, 20) // Top padding for status bar
        debugTextView?.gravity = Gravity.TOP or Gravity.START
        
        val params = FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        )
        overlayView?.addView(debugTextView, params)
        debugTextView?.visibility = if (isDebugEnabled) View.VISIBLE else View.GONE
    }
    
    private fun updateDebugText(text: String) {
        if (overlayView == null) return
        
        debugTextView?.text = text
        debugTextView?.visibility = if (isDebugEnabled) View.VISIBLE else View.GONE
        
         // If only updating debug text, ensure view is attached only if it makes sense. 
         // But usually debug comes with overlay active.
    }

    private fun removeOverlay() {
        if (overlayView != null && overlayView?.parent != null) {
            try {
                windowManager?.removeView(overlayView)
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }
        overlayView = null
    }

    override fun onDestroy() {
        super.onDestroy()
        removeOverlay()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val serviceChannel = NotificationChannel(
                CHANNEL_ID,
                "ViewShield Protection Service",
                NotificationManager.IMPORTANCE_LOW
            )
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(serviceChannel)
        }
    }

    private fun createNotification(): Notification {
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("ViewShield Active")
            .setContentText("Your screen is currently protected.")
            .setSmallIcon(R.mipmap.ic_launcher) // Make sure this resource exists or use a default android one if strict
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build()
    }
}
