package com.viewshield.app

import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.Build
import android.os.IBinder
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.FrameLayout
import android.graphics.Canvas
import android.graphics.Paint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager

class OverlayService : Service() {

    private var windowManager: WindowManager? = null
    private var overlayView: FrameLayout? = null
    private var patternView: PatternView? = null
    private var debugMode = false
    private var debugText = ""

    override fun onBind(intent: Intent): IBinder? {
        return null
    }

    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        
        // FOREGROUND SERVICE REQUIREMENT
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channelId = "ViewShieldOverlayChannel"
            val channelName = "ViewShield Privacy Service"
            val channel = NotificationChannel(channelId, channelName, NotificationManager.IMPORTANCE_LOW)
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
            
            val notification = Notification.Builder(this, channelId)
                .setContentTitle("ViewShield Active")
                .setContentText("Privacy protection is running.")
                .setSmallIcon(android.R.drawable.ic_menu_view)
                .build()
            
            startForeground(1337, notification)
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent == null) return START_STICKY

        val action = intent.action
        when (action) {
            "SHOW_OVERLAY" -> {
                val opacity = intent.getDoubleExtra("opacity", 0.0)
                val pattern = intent.getStringExtra("pattern") ?: "lines"
                val color = intent.getStringExtra("color") ?: "#000000"
                showOverlay(opacity, pattern, color)
            }
            "UPDATE_DEBUG" -> {
                debugMode = intent.getBooleanExtra("enabled", false)
                debugText = intent.getStringExtra("text") ?: ""
                patternView?.updateDebug(debugMode, debugText)
                if (debugMode && overlayView == null) {
                    // Force show overlay container if debug is on but overlay is hidden (0 opacity)
                    // We call showOverlay with 0 opacity so it creates the view but keeps pattern invisible
                    showOverlay(0.001, "lines", "#000000") 
                }
            }
            "HIDE_OVERLAY" -> {
                hideOverlay()
            }
        }

        return START_STICKY
    }

    private fun showOverlay(opacity: Double, patternType: String, colorHex: String) {
        if (opacity <= 0.05 && !debugMode) {
            hideOverlay()
            return
        }

        if (Settings.canDrawOverlays(this)) {
            if (overlayView == null) {
                val layoutFlag = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                } else {
                    WindowManager.LayoutParams.TYPE_PHONE
                }

                val params = WindowManager.LayoutParams(
                    WindowManager.LayoutParams.MATCH_PARENT,
                    WindowManager.LayoutParams.MATCH_PARENT,
                    layoutFlag,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                    WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
                    WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                    WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                    PixelFormat.TRANSLUCENT
                )
                
                params.gravity = Gravity.TOP or Gravity.START
                params.x = 0
                params.y = 0

                overlayView = FrameLayout(this)
                patternView = PatternView(this)
                overlayView?.addView(patternView)
                
                try {
                    windowManager?.addView(overlayView, params)
                } catch (e: Exception) {
                    e.printStackTrace()
                }
            }
            
            val finalOpacity = opacity.toFloat()
            patternView?.updateProperties(finalOpacity, patternType, colorHex)
        }
    }

    private fun hideOverlay() {
        if (overlayView != null) {
            try {
                windowManager?.removeView(overlayView)
            } catch (e: Exception) {
                // View might already be removed
            }
            overlayView = null
            patternView = null
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        hideOverlay()
    }
    
    // Custom View to draw patterns
    inner class PatternView(context: Context) : View(context) {
        private val paint = Paint()
        private val textPaint = Paint()
        private var patternType = "lines"
        private var opacity = 0f
        private var color = Color.BLACK
        private var isDebug = false
        private var debugInfo = ""

        init {
            textPaint.color = Color.RED
            textPaint.textSize = 40f
            textPaint.style = Paint.Style.FILL
            textPaint.setShadowLayer(5f, 0f, 0f, Color.WHITE)
        }

        fun updateDebug(enabled: Boolean, text: String) {
            this.isDebug = enabled
            this.debugInfo = text
            invalidate()
        }

        fun updateProperties(op: Float, type: String, col: String) {
            this.opacity = op
            this.patternType = type
            try {
                this.color = Color.parseColor(col)
            } catch (e: Exception) {
                this.color = Color.BLACK
            }
            invalidate() // Redraw
        }

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            paint.color = color
            paint.alpha = (opacity * 255).toInt()
            paint.strokeWidth = 5f
            paint.style = Paint.Style.STROKE

            val w = width.toFloat()
            val h = height.toFloat()

            if (patternType == "lines" || patternType == "glitch") {
                var i = 0f
                val step = 20f 
                while (i < w + h) {
                    canvas.drawLine(i, 0f, 0f, i, paint)
                    i += step
                }
            } else if (patternType == "dots" || patternType == "noise") {
                 var x = 0f
                 val step = 15f
                 paint.style = Paint.Style.FILL
                 while (x < w) {
                     var y = 0f
                     while (y < h) {
                         if ((x.toInt()+y.toInt())%3 == 0) canvas.drawCircle(x, y, 4f, paint)
                         y += step
                     }
                     x += step
                 }
            } else {
                paint.style = Paint.Style.FILL
                canvas.drawRect(0f, 0f, w, h, paint)
            }

            if (isDebug) {
                val lines = debugInfo.split("\n")
                var receiveY = 100f
                for (line in lines) {
                    canvas.drawText(line, 50f, receiveY, textPaint)
                    receiveY += 50f
                }
            }
        }
        }
    }
}
