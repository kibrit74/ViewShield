package expo.modules.overlay

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PixelFormat
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import androidx.core.app.NotificationCompat
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.sqrt

class OverlayService : Service(), SensorEventListener {
    
    companion object {
        const val ACTION_UPDATE = "expo.modules.overlay.UPDATE"
        const val ACTION_HIDE = "expo.modules.overlay.HIDE"
        const val ACTION_DEBUG = "expo.modules.overlay.DEBUG"
        const val ACTION_UPDATE_PROTECTED_APPS = "expo.modules.overlay.UPDATE_PROTECTED_APPS"
        const val ACTION_UPDATE_SETTINGS = "expo.modules.overlay.UPDATE_SETTINGS"
        const val ACTION_START_AUTONOMOUS = "expo.modules.overlay.START_AUTONOMOUS"
        const val ACTION_STOP_AUTONOMOUS = "expo.modules.overlay.STOP_AUTONOMOUS"
        
        const val EXTRA_OPACITY = "opacity"
        const val EXTRA_PATTERN = "pattern"
        const val EXTRA_COLOR = "color"
        const val EXTRA_DEBUG_ENABLED = "debug_enabled"
        const val EXTRA_DEBUG_TEXT = "debug_text"
        
        private const val CHANNEL_ID = "viewshield_overlay"
        private const val NOTIFICATION_ID = 1001
        private const val APP_CHECK_INTERVAL = 2000L // 2 saniye
    }
    
    private var windowManager: WindowManager? = null
    private var overlayView: OverlayView? = null
    private var isOverlayShowing = false
    
    // Autonomous mode için
    private var isAutonomousMode = false
    private var sensorManager: SensorManager? = null
    private var accelerometer: Sensor? = null
    private var protectedApps: Set<String> = emptySet()
    private var currentPattern = "black"
    private var currentColor = "#000000"
    private var currentOpacity = 0.5f
    private var isCurrentAppProtected = false
    
    // Smoothing için
    private var smoothedX = 0f
    private var smoothedY = 0f
    private var smoothedZ = 0f
    private val smoothFactor = 0.15f
    
    // App check handler
    private val handler = Handler(Looper.getMainLooper())
    private val appCheckRunnable = object : Runnable {
        override fun run() {
            if (isAutonomousMode) {
                checkCurrentApp()
                handler.postDelayed(this, APP_CHECK_INTERVAL)
            }
        }
    }
    
    override fun onBind(intent: Intent?): IBinder? = null
    
    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        sensorManager = getSystemService(Context.SENSOR_SERVICE) as SensorManager
        accelerometer = sensorManager?.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
        createNotificationChannel()
        startForeground(NOTIFICATION_ID, createNotification())
        loadProtectedApps()
    }
    
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_UPDATE -> {
                val opacity = intent.getFloatExtra(EXTRA_OPACITY, 0f)
                val pattern = intent.getStringExtra(EXTRA_PATTERN) ?: "black"
                val color = intent.getStringExtra(EXTRA_COLOR) ?: "#000000"
                currentPattern = pattern
                currentColor = color
                updateOverlay(opacity, pattern, color)
            }
            ACTION_HIDE -> {
                hideOverlay()
                if (!isAutonomousMode) {
                    stopSelf()
                }
            }
            ACTION_DEBUG -> {
                val enabled = intent.getBooleanExtra(EXTRA_DEBUG_ENABLED, false)
                val text = intent.getStringExtra(EXTRA_DEBUG_TEXT) ?: ""
                updateDebug(enabled, text)
            }
            ACTION_UPDATE_PROTECTED_APPS -> {
                loadProtectedApps()
            }
            ACTION_UPDATE_SETTINGS -> {
                // Pattern ve renk ayarlarını hemen uygula
                val pattern = intent.getStringExtra(EXTRA_PATTERN) ?: currentPattern
                val color = intent.getStringExtra(EXTRA_COLOR) ?: currentColor
                currentPattern = pattern
                currentColor = color
                android.util.Log.d("OverlayService", "Settings updated: pattern=$pattern, color=$color")
                // Eğer overlay gösteriliyorsa hemen güncelle
                overlayView?.let {
                    it.pattern = pattern
                    it.overlayColor = Color.parseColor(color)
                    it.invalidate()
                }
            }
            ACTION_START_AUTONOMOUS -> {
                startAutonomousMode()
            }
            ACTION_STOP_AUTONOMOUS -> {
                stopAutonomousMode()
                stopSelf()
            }
        }
        return START_STICKY
    }
    
    private fun startAutonomousMode() {
        if (isAutonomousMode) return
        
        isAutonomousMode = true
        loadProtectedApps()
        loadSettings()
        
        // Sensör dinlemeyi başlat
        accelerometer?.let {
            sensorManager?.registerListener(this, it, SensorManager.SENSOR_DELAY_UI)
        }
        
        // App kontrolünü başlat
        handler.post(appCheckRunnable)
        
        android.util.Log.d("OverlayService", "Autonomous mode started. Protected apps: $protectedApps, Pattern: $currentPattern")
    }
    
    private fun stopAutonomousMode() {
        isAutonomousMode = false
        
        // Sensör dinlemeyi durdur
        sensorManager?.unregisterListener(this)
        
        // App kontrolünü durdur
        handler.removeCallbacks(appCheckRunnable)
        
        // Overlay'i gizle
        hideOverlay()
        
        android.util.Log.d("OverlayService", "Autonomous mode stopped")
    }
    
    private fun loadProtectedApps() {
        val prefs = getSharedPreferences("viewshield", Context.MODE_PRIVATE)
        protectedApps = prefs.getStringSet("protected_apps", emptySet()) ?: emptySet()
        android.util.Log.d("OverlayService", "Loaded protected apps: $protectedApps")
    }
    
    private fun loadSettings() {
        val prefs = getSharedPreferences("viewshield", Context.MODE_PRIVATE)
        currentPattern = prefs.getString("pattern", "black") ?: "black"
        currentColor = prefs.getString("patternColor", "#000000") ?: "#000000"
        android.util.Log.d("OverlayService", "Loaded settings - Pattern: $currentPattern, Color: $currentColor")
    }
    
    private fun checkCurrentApp() {
        try {
            val foregroundApp = getCurrentForegroundApp()
            val wasProtected = isCurrentAppProtected
            
            // ViewShield'in kendi paketi de korunan olarak say
            // Bu sayede uygulama içindeyken overlay kapanmaz
            val ownPackage = packageName
            val isOwnApp = foregroundApp == ownPackage
            isCurrentAppProtected = foregroundApp != null && (protectedApps.contains(foregroundApp) || isOwnApp)
            
            // Durum değiştiyse log yaz
            if (wasProtected != isCurrentAppProtected) {
                android.util.Log.d("OverlayService", "App changed: $foregroundApp, Protected: $isCurrentAppProtected, IsOwnApp: $isOwnApp")
            }
            
            // Korunan uygulamadaysa overlay'i göster, değilse gizle (ama kendi uygulamamız hariç)
            if (isCurrentAppProtected && !isOverlayShowing) {
                // Korunan uygulamaya geçildi, overlay'i göster
                showOverlay(currentOpacity, currentPattern, currentColor)
            } else if (!isCurrentAppProtected && isOverlayShowing) {
                // Korunmayan uygulamaya geçildi, overlay'i gizle
                hideOverlay()
            }
        } catch (e: Exception) {
            android.util.Log.e("OverlayService", "Error checking current app", e)
        }
    }
    
    private fun getCurrentForegroundApp(): String? {
        try {
            val usageStatsManager = getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager
                ?: return null
            
            val time = System.currentTimeMillis()
            val usageEvents = usageStatsManager.queryEvents(time - 10000, time)
            val event = UsageEvents.Event()
            var foregroundApp: String? = null
            
            while (usageEvents.hasNextEvent()) {
                usageEvents.getNextEvent(event)
                if (event.eventType == UsageEvents.Event.MOVE_TO_FOREGROUND) {
                    foregroundApp = event.packageName
                }
            }
            
            return foregroundApp
        } catch (e: Exception) {
            android.util.Log.e("OverlayService", "Error getting foreground app", e)
            return null
        }
    }
    
    // SensorEventListener implementation
    override fun onSensorChanged(event: SensorEvent) {
        if (!isAutonomousMode || !isCurrentAppProtected) return
        
        if (event.sensor.type == Sensor.TYPE_ACCELEROMETER) {
            val x = event.values[0]
            val y = event.values[1]
            val z = event.values[2]
            
            // EMA smoothing
            smoothedX += smoothFactor * (x - smoothedX)
            smoothedY += smoothFactor * (y - smoothedY)
            smoothedZ += smoothFactor * (z - smoothedZ)
            
            // Açı hesapla
            val opacity = calculateOpacity(smoothedX, smoothedY, smoothedZ)
            
            // Overlay güncelle
            if (opacity > 0.01f) {
                updateOverlay(opacity, currentPattern, currentColor)
            } else if (isOverlayShowing) {
                hideOverlay()
            }
        }
    }
    
    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {
        // Not used
    }
    
    private fun calculateOpacity(x: Float, y: Float, z: Float): Float {
        // X ekseni eğimi (sağ-sol)
        val tiltThreshold = 0.25f  // ~15 derece
        val maxTilt = 0.6f         // ~35 derece için maksimum
        
        val absX = abs(x)
        
        // Eşik altındaysa koruma yok
        if (absX < tiltThreshold) return 0f
        
        // Opacity hesapla (0-1 arası)
        val slope = 3.5f
        val opacity = ((absX - tiltThreshold) * slope).coerceIn(0f, 1f)
        
        return opacity
    }
    
    private fun updateOverlay(opacity: Float, pattern: String, color: String) {
        if (opacity <= 0.01f) {
            hideOverlay()
            return
        }
        
        if (!isOverlayShowing) {
            showOverlay()
        }
        
        overlayView?.apply {
            this.opacity = opacity
            this.pattern = pattern
            this.overlayColor = parseColor(color)
            invalidate()
        }
    }
    
    private fun showOverlay(opacity: Float = currentOpacity, pattern: String = currentPattern, color: String = currentColor) {
        if (isOverlayShowing) return
        
        val layoutType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }
        
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            layoutType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        )
        params.gravity = Gravity.TOP or Gravity.START
        
        overlayView = OverlayView(this).apply {
            this.opacity = opacity
            this.pattern = pattern
            this.overlayColor = Color.parseColor(color)
        }
        
        android.util.Log.d("OverlayService", "showOverlay: opacity=$opacity, pattern=$pattern, color=$color")
        
        try {
            windowManager?.addView(overlayView, params)
            isOverlayShowing = true
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }
    
    private fun hideOverlay() {
        if (!isOverlayShowing) return
        
        try {
            overlayView?.let { windowManager?.removeView(it) }
            overlayView = null
            isOverlayShowing = false
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }
    
    private fun updateDebug(enabled: Boolean, text: String) {
        overlayView?.apply {
            this.debugEnabled = enabled
            this.debugText = text
            invalidate()
        }
    }
    
    private fun parseColor(colorStr: String): Int {
        return try {
            Color.parseColor(colorStr)
        } catch (e: Exception) {
            Color.BLACK
        }
    }
    
    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "ViewShield Protection",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Active screen privacy protection"
                setShowBadge(false)
            }
            
            val notificationManager = getSystemService(NotificationManager::class.java)
            notificationManager.createNotificationChannel(channel)
        }
    }
    
    private fun createNotification(): Notification {
        val pendingIntent = packageManager.getLaunchIntentForPackage(packageName)?.let {
            PendingIntent.getActivity(
                this, 0, it,
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
            )
        }
        
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("ViewShield Active")
            .setContentText("Screen privacy protection is running")
            .setSmallIcon(android.R.drawable.ic_lock_lock)
            .setOngoing(true)
            .setContentIntent(pendingIntent)
            .build()
    }
    
    override fun onDestroy() {
        stopAutonomousMode()
        hideOverlay()
        super.onDestroy()
    }
    
    // Inner class for the overlay view
    inner class OverlayView(context: Context) : View(context) {
        var opacity: Float = 0f
        var pattern: String = "black"
        var overlayColor: Int = Color.BLACK
        var debugEnabled: Boolean = false
        var debugText: String = ""
        
        private val paint = Paint().apply {
            isAntiAlias = true
        }
        
        private val debugPaint = Paint().apply {
            color = Color.WHITE
            textSize = 32f
            isAntiAlias = true
        }
        
        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            
            val alpha = (opacity * 255).toInt().coerceIn(0, 255)
            
            when (pattern) {
                "black" -> {
                    paint.color = Color.argb(alpha, 0, 0, 0)
                    canvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), paint)
                }
                "lines" -> {
                    drawLinesPattern(canvas, alpha)
                }
                "dots" -> {
                    drawDotsPattern(canvas, alpha)
                }
                "gradient" -> {
                    drawGradientPattern(canvas, alpha)
                }
                "privacy_lines" -> {
                    drawPrivacyLinesPattern(canvas, alpha)
                }
                "privacy_gradient" -> {
                    drawPrivacyGradientPattern(canvas, alpha)
                }
                "frosted_privacy" -> {
                    drawFrostedPrivacyPattern(canvas, alpha)
                }
                else -> {
                    // Default solid color
                    val r = Color.red(overlayColor)
                    val g = Color.green(overlayColor)
                    val b = Color.blue(overlayColor)
                    paint.color = Color.argb(alpha, r, g, b)
                    canvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), paint)
                }
            }
            
            // Debug overlay
            if (debugEnabled && debugText.isNotEmpty()) {
                paint.color = Color.argb(200, 0, 0, 0)
                canvas.drawRect(0f, 0f, width.toFloat(), 200f, paint)
                
                var y = 40f
                for (line in debugText.split("\n")) {
                    canvas.drawText(line, 20f, y, debugPaint)
                    y += 35f
                }
            }
        }
        
        private fun drawLinesPattern(canvas: Canvas, alpha: Int) {
            paint.color = Color.argb(alpha, 0, 0, 0)
            paint.strokeWidth = 4f
            
            val spacing = 12f
            var x = 0f
            while (x < width) {
                canvas.drawLine(x, 0f, x, height.toFloat(), paint)
                x += spacing
            }
        }
        
        private fun drawDotsPattern(canvas: Canvas, alpha: Int) {
            paint.color = Color.argb(alpha, 0, 0, 0)
            
            val spacing = 16f
            val radius = 3f
            var x = spacing / 2
            while (x < width) {
                var y = spacing / 2
                while (y < height) {
                    canvas.drawCircle(x, y, radius, paint)
                    y += spacing
                }
                x += spacing
            }
        }
        
        private fun drawGradientPattern(canvas: Canvas, alpha: Int) {
            // Simple vertical gradient
            val steps = 20
            val stepHeight = height / steps
            
            for (i in 0 until steps) {
                val stepAlpha = (alpha * (i.toFloat() / steps)).toInt()
                paint.color = Color.argb(stepAlpha, 0, 0, 0)
                canvas.drawRect(
                    0f, 
                    (i * stepHeight).toFloat(), 
                    width.toFloat(), 
                    ((i + 1) * stepHeight).toFloat(), 
                    paint
                )
            }
        }
        
        // Privacy Lines - Thick vertical stripes that block side view
        // Yandan bakınca çizgiler birleşip tek renk görünür
        // Karşıdan bakınca aralıklar görünür
        private fun drawPrivacyLinesPattern(canvas: Canvas, alpha: Int) {
            paint.color = Color.argb(alpha, 0, 0, 0)
            
            // Thick lines (6px) with equal gaps (6px)
            // This creates a 50% coverage that blocks side viewing
            val lineWidth = 6f
            val gapWidth = 6f
            val totalWidth = lineWidth + gapWidth
            
            var x = 0f
            while (x < width) {
                canvas.drawRect(x, 0f, x + lineWidth, height.toFloat(), paint)
                x += totalWidth
            }
        }
        
        // Privacy Gradient - Horizontal gradient that's darker on edges
        // Yanlardan koyu, ortadan açık - yandan bakana karanlık görünür
        private fun drawPrivacyGradientPattern(canvas: Canvas, alpha: Int) {
            val centerX = width / 2f
            val maxDistance = width / 2f
            
            // Draw from edges toward center with decreasing alpha
            val steps = 30
            val stepWidth = width / steps
            
            for (i in 0 until steps) {
                // Calculate distance from center (0 = center, 1 = edge)
                val distanceFromCenter = kotlin.math.abs((i.toFloat() / steps) - 0.5f) * 2f
                // More alpha at edges, less at center
                val stepAlpha = (alpha * (0.3f + distanceFromCenter * 0.7f)).toInt().coerceIn(0, 255)
                
                paint.color = Color.argb(stepAlpha, 0, 0, 0)
                canvas.drawRect(
                    (i * stepWidth).toFloat(), 
                    0f, 
                    ((i + 1) * stepWidth).toFloat(), 
                    height.toFloat(), 
                    paint
                )
            }
        }
        
        // Frosted Privacy - Premium cam efekti + lines kombinasyonu
        // Samsung bildirim paneli gibi görünüm + omuz izleme koruması
        private fun drawFrostedPrivacyPattern(canvas: Canvas, alpha: Int) {
            // 1. Arka plan - Buzlu cam efekti (frost layer)
            // Gaussian blur simülasyonu - ince gradientler
            val frostAlpha = (alpha * 0.6f).toInt().coerceIn(0, 255)
            
            // Yatay gradientler - kenarlar daha koyu (privacy)
            val horizontalSteps = 40
            val stepWidth = width.toFloat() / horizontalSteps
            for (i in 0 until horizontalSteps) {
                // Kenarlardan merkeze azalan yoğunluk
                val distFromEdge = kotlin.math.abs((i.toFloat() / horizontalSteps) - 0.5f) * 2f
                val layerAlpha = (frostAlpha * (0.4f + distFromEdge * 0.6f)).toInt().coerceIn(0, 255)
                
                // Hafif mavi-gri ton (cam efekti)
                paint.color = Color.argb(layerAlpha, 20, 30, 40)
                canvas.drawRect(
                    i * stepWidth, 0f,
                    (i + 1) * stepWidth, height.toFloat(),
                    paint
                )
            }
            
            // 2. İnce dikey çizgiler - Gerçek koruma katmanı
            val lineAlpha = (alpha * 0.7f).toInt().coerceIn(0, 255)
            paint.color = Color.argb(lineAlpha, 0, 0, 0)
            paint.strokeWidth = 2f
            
            val spacing = 8f // Sık çizgiler = daha iyi koruma
            var x = 0f
            while (x < width) {
                canvas.drawLine(x, 0f, x, height.toFloat(), paint)
                x += spacing
            }
            
            // 3. Hafif noise efekti - Realitik cam görünümü
            val noiseAlpha = (alpha * 0.15f).toInt().coerceIn(0, 100)
            paint.color = Color.argb(noiseAlpha, 255, 255, 255)
            val random = java.util.Random(42) // Sabit seed = tutarlı noise
            for (i in 0 until 200) {
                val rx = random.nextFloat() * width
                val ry = random.nextFloat() * height
                canvas.drawCircle(rx, ry, 1f, paint)
            }
        }
    }
}
