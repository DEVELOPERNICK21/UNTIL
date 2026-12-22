package app.until.time

import android.app.ActivityManager
import android.app.Application
import android.content.Context
import android.os.Build
import android.os.Process
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.hotupdater.HotUpdater

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          add(UNTILWidgetPackage())
        },
      // The newest over-the-air update this build can run, else the bundle it shipped with.
      jsBundleFilePath =
        if (BuildConfig.DEBUG) null else HotUpdater.getJSBundleFile(applicationContext),
    )
  }

  override fun onCreate() {
    super.onCreate()
    // Hot Updater restarts the app from a short-lived process of its own. Setting the app up there
    // crashes (WorkManager exists only in the main process), and the app then stays closed.
    if (!isMainProcess()) return
    UntilMmkv.ensureInitialized(this)
    loadReactNative(this)
    scheduleWidgetWork()
  }

  private fun isMainProcess(): Boolean {
    val current =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        Application.getProcessName()
      } else {
        val manager = getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        manager.runningAppProcesses?.firstOrNull { it.pid == Process.myPid() }?.processName
      }
    return current == null || current == applicationInfo.processName
  }

  /**
   * First use of WorkManager opens its database, which is slow on a cold start. Doing it here on
   * the main thread showed up as ANRs, and nothing below needs to finish before the UI appears.
   */
  private fun scheduleWidgetWork() {
    val context = this
    Thread {
      UNTILWidgetWorker.schedule(context)
      WorkManager.getInstance(context)
        .enqueue(OneTimeWorkRequestBuilder<UNTILWidgetWorker>().build())
      UNTILWidgetWorker.scheduleDailyMidnight(context)
    }.start()
  }
}
