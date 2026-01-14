package expo.modules.appmonitor

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.provider.Settings
import android.os.Process
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class AppMonitorModule : Module() {
  
  private fun hasUsageStatsPermission(context: Context): Boolean {
      val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
      val mode = appOps.checkOpNoThrow(
          AppOpsManager.OPSTR_GET_USAGE_STATS,
          Process.myUid(),
          context.packageName
      )
      return mode == AppOpsManager.MODE_ALLOWED
  }

  override fun definition() = ModuleDefinition {
    Name("AppMonitor")

    Function("getCurrentApp") {
      val context = appContext.reactContext
      if (context == null) {
        return@Function null
      }
      
      if (!hasUsageStatsPermission(context)) {
          return@Function null
      }

      val usageStatsManager = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
      val time = System.currentTimeMillis()
      
      // FIX: queryEvents kullanarak gerçek ön plan uygulamasını tespit et
      // queryUsageStats sadece "lastTimeUsed" döndürüyor, bu her zaman doğru değil
      // queryEvents ile MOVE_TO_FOREGROUND eventlerini takip ediyoruz
      val usageEvents = usageStatsManager.queryEvents(time - 10000, time) // Son 10 saniye
      val event = UsageEvents.Event()
      var foregroundApp: String? = null
      
      while (usageEvents.hasNextEvent()) {
          usageEvents.getNextEvent(event)
          // MOVE_TO_FOREGROUND = 1, ön plana geçen uygulama
          if (event.eventType == UsageEvents.Event.MOVE_TO_FOREGROUND) {
              foregroundApp = event.packageName
          }
      }
      
      // Eğer event bulunamazsa, fallback olarak eski yöntemi kullan
      if (foregroundApp == null) {
          val stats = usageStatsManager.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, time - 1000 * 60, time)
          if (stats != null && stats.isNotEmpty()) {
              var lastRunApp: android.app.usage.UsageStats? = null
              for (usageStats in stats) {
                  if (lastRunApp == null || usageStats.lastTimeUsed > lastRunApp.lastTimeUsed) {
                      lastRunApp = usageStats
                  }
              }
              foregroundApp = lastRunApp?.packageName
          }
      }

      return@Function foregroundApp
    }

    Function("hasPermission") {
      val context = appContext.reactContext
      if (context == null) {
        return@Function false
      }
      return@Function hasUsageStatsPermission(context)
    }

    Function("requestPermission") {
       val context = appContext.reactContext
       if (context != null) {
           val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
           intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
           context.startActivity(intent)
       }
    }

    // Yüklü uygulamaları listele (sadece launcher'da görünenler)
    Function("getInstalledApps") {
      val context = appContext.reactContext ?: return@Function null
      val pm = context.packageManager
      
      val intent = Intent(Intent.ACTION_MAIN, null)
      intent.addCategory(Intent.CATEGORY_LAUNCHER)
      
      val resolveInfoList = pm.queryIntentActivities(intent, 0)
      
      val apps = resolveInfoList.mapNotNull { resolveInfo ->
          try {
              val packageName = resolveInfo.activityInfo.packageName
              val appName = resolveInfo.loadLabel(pm).toString()
              
              // Kendi uygulamızı listeden çıkar
              if (packageName.contains("viewshield", ignoreCase = true)) {
                  null
              } else {
                  mapOf(
                      "name" to appName,
                      "package" to packageName
                  )
              }
          } catch (e: Exception) {
              null
          }
      }.sortedBy { it["name"]?.lowercase() }
      
      return@Function apps
    }
  }
}
