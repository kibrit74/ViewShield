package expo.modules.appmonitor

import android.app.AppOpsManager
import android.app.usage.UsageStats
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.provider.Settings
import android.os.Process
import java.util.Collections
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
      // Use queryEvents for more accuracy on Android 10+
      // Look back 5 minutes (300000ms) to ensure we find the active app even if opened a while ago
      val events = usageStatsManager.queryEvents(time - 300000, time)
      var recentEvent: android.app.usage.UsageEvents.Event? = null
      
      if (events != null) {
          while (events.hasNextEvent()) {
              val event = android.app.usage.UsageEvents.Event()
              events.getNextEvent(event)
              if (event.eventType == android.app.usage.UsageEvents.Event.MOVE_TO_FOREGROUND) {
                  if (recentEvent == null || event.timeStamp > recentEvent.timeStamp) {
                      recentEvent = event
                  }
              }
          }
      }

      return@Function recentEvent?.packageName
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
  }
}
