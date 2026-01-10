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
      val stats = usageStatsManager.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, time - 1000 * 60, time)

      if (stats != null && !stats.isEmpty()) {
         // Sort manually or use simple comparison to avoid extension issues
         var recentApp = stats.get(0)
         for (stat in stats) {
             if (stat.lastTimeUsed > recentApp.lastTimeUsed) {
                 recentApp = stat
             }
         }
         return@Function recentApp.packageName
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
