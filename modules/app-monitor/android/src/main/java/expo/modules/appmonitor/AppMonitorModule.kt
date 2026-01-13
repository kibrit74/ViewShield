package expo.modules.appmonitor

import android.app.AppOpsManager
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
      
      // OPTIMIZATION: Use queryUsageStats instead of queryEvents.
      // This is much lighter on the system battery.
      // We look back 10 minutes to be safe, but we only pick the one with the latest usage time.
      val stats = usageStatsManager.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, time - 1000 * 600, time)
      
      if (stats != null && stats.isNotEmpty()) {
          var lastRunApp: android.app.usage.UsageStats? = null
          for (usageStats in stats) {
              if (lastRunApp == null || usageStats.lastTimeUsed > lastRunApp.lastTimeUsed) {
                  lastRunApp = usageStats
              }
          }
          return@Function lastRunApp?.packageName
      }

      return@Function null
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
