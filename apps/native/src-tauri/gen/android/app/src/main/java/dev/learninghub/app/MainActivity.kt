package dev.learninghub.app

import android.content.Intent
import android.content.pm.PackageInstaller
import android.os.Build
import android.os.Bundle
import android.R as AndroidR
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    // Edge-to-edge draws the WebView behind the status and navigation bars, and the WebView
    // reports env(safe-area-inset-*) as 0 here, so the header and the last rows of a sheet sat
    // under system chrome. Pad the root by the bars and the cutout once, here, and consume the
    // insets so the page never has to know about them (and cannot apply them twice).
    val root = findViewById<android.view.View>(AndroidR.id.content)
    ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
      val bars = insets.getInsets(
        WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout(),
      )
      view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
      WindowInsetsCompat.CONSUMED
    }
    handleInstallStatusIntent(intent)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    handleInstallStatusIntent(intent)
  }

  private fun handleInstallStatusIntent(intent: Intent?) {
    if (intent == null) return
    if (intent.action == MaxUpdatePlugin.ACTION_INSTALL_STATUS) {
      val status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)
      // MainActivity is exported, so any app can send this action. Only act on
      // it for an install session this app opened (blocks intent redirection).
      val sessionId = intent.getIntExtra(MaxUpdatePlugin.EXTRA_SESSION_ID, -1)
      val ownSession = packageManager.packageInstaller.mySessions.any { it.sessionId == sessionId }
      if (ownSession && status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
        val confirmIntent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
          intent.getParcelableExtra(Intent.EXTRA_INTENT, Intent::class.java)
        } else {
          @Suppress("DEPRECATION")
          intent.getParcelableExtra(Intent.EXTRA_INTENT)
        }
        if (confirmIntent != null && confirmIntent.component?.packageName != packageName) {
          confirmIntent.flags = confirmIntent.flags and (
            Intent.FLAG_GRANT_READ_URI_PERMISSION or
              Intent.FLAG_GRANT_WRITE_URI_PERMISSION or
              Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION or
              Intent.FLAG_GRANT_PREFIX_URI_PERMISSION
            ).inv()
          confirmIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          startActivity(confirmIntent)
        }
      }
    }
  }
}
