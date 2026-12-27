package com.emirvia.store;

import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.text.*;
import android.view.Gravity;
import android.widget.*;
import com.emirvia.common.*;
import java.io.*;
import java.net.HttpURLConnection;
import java.util.*;
import org.json.*;

public class MainActivity extends Activity {
  static class Item { String pkg, name, desc, version, apk, icon, cover; long code; }
  private final List<Item> items = new ArrayList<>();
  private final Map<String, Bitmap> icons = new HashMap<>();
  private LinearLayout list;
  private EditText search;
  private TextView status;
  private boolean busy;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().setStatusBarColor(Ui.GREEN);
    LinearLayout root = Ui.column(this);
    root.setPadding(Ui.dp(this, 16), Ui.dp(this, 8), Ui.dp(this, 16), 0);
    root.setBackgroundColor(Color.rgb(244, 248, 246));
    root.setFitsSystemWindows(true);
    LinearLayout banner = Ui.column(this);
    GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[] {Color.rgb(1, 135, 95), Color.rgb(26, 115, 232), Color.rgb(123, 31, 162)});
    bg.setCornerRadius(Ui.dp(this, 24));
    banner.setBackground(bg);
    banner.setPadding(Ui.dp(this, 20), Ui.dp(this, 18), Ui.dp(this, 20), Ui.dp(this, 18));
    TextView title = Ui.text(this, "\u25B6 Emir Via Store", 28, Color.WHITE);
    title.setTypeface(Typeface.DEFAULT_BOLD);
    banner.addView(title);
    banner.addView(Ui.text(this, "\u2728 Oyunlar ve uygulamalar", 15, Color.WHITE));
    Ui.add(root, banner);
    search = Ui.input(this, "Uygulama ara");
    search.setSingleLine(true);
    Ui.add(root, search);
    Button refresh = Ui.button(this, "Yenile");
    Ui.add(root, refresh);
    status = Ui.text(this, "", 14, Color.GRAY);
    Ui.add(root, status);
    list = Ui.column(this);
    ScrollView scroll = new ScrollView(this);
    scroll.addView(list);
    root.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));
    setContentView(root);
    refresh.setOnClickListener(v -> load());
    search.addTextChangedListener(new TextWatcher() {
      public void beforeTextChanged(CharSequence s, int a, int c, int d) {}
      public void onTextChanged(CharSequence s, int a, int c, int d) { draw(); }
      public void afterTextChanged(Editable e) {}
    });
    load();
  }

  @Override protected void onResume() { super.onResume(); draw(); }

  private void load() {
    status.setText("Yükleniyor...");
    new Thread(() -> {
      try {
        String json = Api.call("GET", "https://api.github.com/repos/" + BuildConfig.REPO + "/releases?per_page=100", null, null);
        JSONArray all = new JSONArray(json);
        List<Item> found = new ArrayList<>();
        for (int i = 0; i < all.length(); i++) {
          JSONObject r = all.getJSONObject(i);
          try {
            JSONObject m = new JSONObject(r.optString("body"));
            Item it = new Item();
            it.pkg = m.getString("pkg"); it.name = m.getString("name"); it.desc = m.optString("desc");
            it.version = m.optString("versionName"); it.code = m.getLong("versionCode");
            JSONArray assets = r.getJSONArray("assets");
            for (int j = 0; j < assets.length(); j++) {
              JSONObject a = assets.getJSONObject(j);
              String n = a.getString("name");
              if (n.equals(m.getString("apk"))) it.apk = a.getString("browser_download_url");
              if (n.equals(m.optString("icon"))) it.icon = a.getString("browser_download_url");
              if (n.equals(m.optString("cover"))) it.cover = a.getString("browser_download_url");
            }
            if (it.apk != null) found.add(it);
          } catch (JSONException notAnApp) { }
        }
        runOnUiThread(() -> {
          items.clear(); items.addAll(found);
          status.setText(found.isEmpty() ? "Henüz uygulama yok" : "");
          draw();
        });
        for (Item it : found) {
          if (it.cover != null) {
            try (InputStream in = Api.open("GET", it.cover, null).getInputStream()) {
              Bitmap bm = BitmapFactory.decodeStream(in);
              runOnUiThread(() -> { icons.put("kapak:" + it.pkg, bm); draw(); });
            } catch (IOException ignored) { }
          }
          if (it.icon == null) continue;
          try (InputStream in = Api.open("GET", it.icon, null).getInputStream()) {
            Bitmap bm = BitmapFactory.decodeStream(in);
            runOnUiThread(() -> { icons.put(it.pkg, bm); draw(); });
          } catch (IOException ignored) { }
        }
      } catch (Exception e) {
        runOnUiThread(() -> status.setText("Liste alınamadı. İnternetini kontrol et.\n" + e.getMessage()));
      }
    }).start();
  }

  private long installed(String pkg) {
    try {
      PackageInfo p = getPackageManager().getPackageInfo(pkg, 0);
      return Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode;
    } catch (PackageManager.NameNotFoundException e) { return -1; }
  }

  private void draw() {
    if (list == null) return;
    list.removeAllViews();
    String q = search.getText().toString().toLowerCase();
    for (Item it : items) {
      if (!it.name.toLowerCase().contains(q)) continue;
      LinearLayout row = new LinearLayout(this);
      row.setGravity(Gravity.CENTER_VERTICAL);
      row.setPadding(Ui.dp(this, 14), Ui.dp(this, 14), Ui.dp(this, 14), Ui.dp(this, 14));
      row.setBackground(Ui.round(this, Color.WHITE, 20));
      row.setElevation(Ui.dp(this, 2));
      ImageView img = new ImageView(this);
      Bitmap bm = icons.get(it.pkg);
      if (bm != null) img.setImageBitmap(bm); else img.setImageResource(android.R.drawable.sym_def_app_icon);
      row.addView(img, new LinearLayout.LayoutParams(Ui.dp(this, 56), Ui.dp(this, 56)));
      LinearLayout mid = Ui.column(this);
      mid.setPadding(Ui.dp(this, 12), 0, Ui.dp(this, 8), 0);
      TextView appName = Ui.text(this, it.name, 17, Color.BLACK);
      appName.setTypeface(Typeface.DEFAULT_BOLD);
      mid.addView(appName);
      mid.addView(Ui.text(this, it.desc, 13, Color.GRAY));
      mid.addView(Ui.text(this, "Sürüm " + it.version, 12, Color.GRAY));
      row.addView(mid, new LinearLayout.LayoutParams(0, -2, 1));
      long have = installed(it.pkg);
      Button b = Ui.button(this, have < 0 ? "Yükle" : have < it.code ? "Güncelle" : "Aç");
      b.setOnClickListener(v -> {
        if (have >= it.code) {
          Intent open = getPackageManager().getLaunchIntentForPackage(it.pkg);
          if (open != null) startActivity(open);
        } else install(it);
      });
      if (have >= it.code) b.setBackground(Ui.round(this, Color.rgb(26, 115, 232), 24));
      else if (have >= 0) b.setBackground(Ui.round(this, Color.rgb(230, 126, 0), 24));
      row.addView(b);
      Bitmap cover = icons.get("kapak:" + it.pkg);
      if (cover == null) Ui.add(list, row);
      else {
        LinearLayout card = Ui.column(this);
        card.setBackground(Ui.round(this, Color.WHITE, 20));
        card.setClipToOutline(true);
        card.setElevation(Ui.dp(this, 2));
        ImageView picture = new ImageView(this);
        picture.setImageBitmap(cover);
        picture.setAdjustViewBounds(true);
        card.addView(picture, new LinearLayout.LayoutParams(-1, -2));
        row.setElevation(0);
        card.addView(row);
        Ui.add(list, card);
      }
    }
  }

  private void install(Item it) {
    if (!getPackageManager().canRequestPackageInstalls()) {
      status.setText("Bu uygulamaya yükleme izni ver, sonra tekrar bas.");
      startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
      return;
    }
    if (busy) return;
    busy = true;
    status.setText(it.name + " indiriliyor...");
    new Thread(() -> {
      try {
        PackageInstaller pi = getPackageManager().getPackageInstaller();
        int id = pi.createSession(new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL));
        try (PackageInstaller.Session s = pi.openSession(id)) {
          HttpURLConnection c = Api.open("GET", it.apk, null);
          if (c.getResponseCode() != 200) throw new IOException("İndirme hatası " + c.getResponseCode());
          try (InputStream in = c.getInputStream(); OutputStream out = s.openWrite("app.apk", 0, -1)) {
            Api.copy(in, out);
            s.fsync(out);
          }
          int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
          PendingIntent done = PendingIntent.getBroadcast(this, id, new Intent(this, InstallReceiver.class), flags);
          s.commit(done.getIntentSender());
        }
        runOnUiThread(() -> status.setText("Ekrandaki onayı ver."));
      } catch (Exception e) {
        runOnUiThread(() -> status.setText("Yüklenemedi: " + e.getMessage()));
      }
      busy = false;
    }).start();
  }
}
