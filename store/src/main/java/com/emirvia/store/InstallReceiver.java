package com.emirvia.store;

import android.content.*;
import android.content.pm.PackageInstaller;
import android.widget.Toast;

public class InstallReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) {
    int s = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
    if (s == PackageInstaller.STATUS_PENDING_USER_ACTION) {
      Intent confirm = i.getParcelableExtra(Intent.EXTRA_INTENT);
      if (confirm != null) c.startActivity(confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    } else {
      String msg = s == PackageInstaller.STATUS_SUCCESS ? "Yüklendi" : "Yüklenemedi: " + i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
      Toast.makeText(c, msg, Toast.LENGTH_LONG).show();
    }
  }
}
