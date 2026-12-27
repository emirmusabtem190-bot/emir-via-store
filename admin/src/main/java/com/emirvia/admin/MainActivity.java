package com.emirvia.admin;

import android.app.Activity;
import android.content.*;
import android.content.pm.*;
import android.graphics.*;
import android.graphics.drawable.Drawable;
import android.net.Uri;
import android.os.*;
import android.text.InputType;
import android.widget.*;
import com.emirvia.common.*;
import java.io.*;
import java.net.HttpURLConnection;
import org.json.*;

public class MainActivity extends Activity {
  private final String base = "https://api.github.com/repos/" + BuildConfig.REPO + "/releases";
  private EditText token, name, desc;
  private TextView info, status;
  private Button publish;
  private File apk;
  private PackageInfo pkg;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().setStatusBarColor(Ui.GREEN);
    LinearLayout root = Ui.column(this);
    root.setPadding(Ui.dp(this, 20), Ui.dp(this, 12), Ui.dp(this, 20), Ui.dp(this, 20));
    Ui.add(root, Ui.text(this, "Emir Via Yönetici", 24, Ui.GREEN));
    token = Ui.input(this, "GitHub anahtarı (token)");
    token.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
    token.setText(getPreferences(MODE_PRIVATE).getString("token", ""));
    Ui.add(root, token);
    Button pick = Ui.button(this, "1. APK seç");
    Ui.add(root, pick);
    info = Ui.text(this, "Henüz dosya seçilmedi", 14, Color.GRAY);
    Ui.add(root, info);
    name = Ui.input(this, "Uygulama adı"); Ui.add(root, name);
    desc = Ui.input(this, "Kısa açıklama"); Ui.add(root, desc);
    publish = Ui.button(this, "2. Mağazada yayınla");
    publish.setEnabled(false);
    Ui.add(root, publish);
    status = Ui.text(this, "", 14, Color.DKGRAY); Ui.add(root, status);
    ScrollView scroll = new ScrollView(this);
    scroll.setBackgroundColor(Color.WHITE);
    scroll.setFitsSystemWindows(true);
    scroll.addView(root);
    setContentView(scroll);
    pick.setOnClickListener(v -> {
      Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
      i.addCategory(Intent.CATEGORY_OPENABLE);
      i.setType("*/*");
      startActivityForResult(i, 1);
    });
    publish.setOnClickListener(v -> publish());
  }

  @Override protected void onActivityResult(int req, int res, Intent data) {
    if (req != 1 || res != RESULT_OK || data == null) return;
    Uri uri = data.getData();
    publish.setEnabled(false);
    info.setText("Okunuyor...");
    new Thread(() -> {
      try {
        File f = new File(getCacheDir(), "secilen.apk");
        try (InputStream in = getContentResolver().openInputStream(uri); OutputStream out = new FileOutputStream(f)) { Api.copy(in, out); }
        PackageInfo p = getPackageManager().getPackageArchiveInfo(f.getPath(), 0);
        if (p == null) throw new IOException("Bu geçerli bir APK değil");
        p.applicationInfo.sourceDir = f.getPath();
        p.applicationInfo.publicSourceDir = f.getPath();
        String label = p.applicationInfo.loadLabel(getPackageManager()).toString();
        runOnUiThread(() -> {
          apk = f; pkg = p;
          name.setText(label); desc.setText("");
          info.setText(p.packageName + "\nSürüm " + p.versionName + " (" + code(p) + ")");
          publish.setEnabled(true);
        });
      } catch (Exception e) { runOnUiThread(() -> info.setText("Hata: " + e.getMessage())); }
    }).start();
  }

  private static long code(PackageInfo p) { return Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode; }

  private byte[] icon() {
    Drawable d = pkg.applicationInfo.loadIcon(getPackageManager());
    Bitmap b = Bitmap.createBitmap(192, 192, Bitmap.Config.ARGB_8888);
    d.setBounds(0, 0, 192, 192);
    d.draw(new Canvas(b));
    ByteArrayOutputStream o = new ByteArrayOutputStream();
    b.compress(Bitmap.CompressFormat.PNG, 100, o);
    return o.toByteArray();
  }

  private void upload(String uploadUrl, String file, String type, InputStream in, long size, String t) throws IOException {
    HttpURLConnection c = Api.open("POST", uploadUrl + "?name=" + file, t);
    c.setDoOutput(true);
    c.setRequestProperty("Content-Type", type);
    c.setFixedLengthStreamingMode(size);
    try (InputStream i = in; OutputStream o = c.getOutputStream()) { Api.copy(i, o); }
    Api.text(c);
  }

  private void publish() {
    String t = token.getText().toString().trim();
    String n = name.getText().toString().trim();
    String d = desc.getText().toString().trim();
    if (t.isEmpty() || n.isEmpty()) { status.setText("Anahtar ve uygulama adı gerekli."); return; }
    getPreferences(MODE_PRIVATE).edit().putString("token", t).apply();
    publish.setEnabled(false);
    status.setText("Yayınlanıyor, uygulamayı kapatma...");
    new Thread(() -> {
      String result;
      try {
        JSONObject release = null;
        JSONArray all = new JSONArray(Api.call("GET", base + "?per_page=100", t, null));
        for (int i = 0; i < all.length(); i++)
          if (all.getJSONObject(i).getString("tag_name").equals(pkg.packageName)) release = all.getJSONObject(i);
        if (release == null) {
          JSONObject q = new JSONObject().put("tag_name", pkg.packageName).put("name", n).put("body", "hazirlaniyor");
          release = new JSONObject(Api.call("POST", base, t, q.toString()));
        } else {
          try {
            long old = new JSONObject(release.optString("body")).getLong("versionCode");
            if (code(pkg) <= old) throw new IOException("Mağazadaki sürüm " + old + ". Güncelleme için sürüm numarası daha büyük olmalı.");
          } catch (JSONException unfinished) { }
        }
        String up = release.getString("upload_url").split("\\{")[0];
        String stamp = code(pkg) + "-" + System.currentTimeMillis();
        String apkName = "app-" + stamp + ".apk", iconName = "icon-" + stamp + ".png";
        upload(up, apkName, "application/vnd.android.package-archive", new FileInputStream(apk), apk.length(), t);
        byte[] png = icon();
        upload(up, iconName, "image/png", new ByteArrayInputStream(png), png.length, t);
        JSONObject meta = new JSONObject().put("pkg", pkg.packageName).put("name", n).put("desc", d)
            .put("versionName", pkg.versionName).put("versionCode", code(pkg)).put("apk", apkName).put("icon", iconName);
        Api.call("PATCH", base + "/" + release.getLong("id"), t, new JSONObject().put("name", n).put("body", meta.toString()).toString());
        JSONArray olds = release.getJSONArray("assets");
        for (int i = 0; i < olds.length(); i++)
          Api.call("DELETE", base + "/assets/" + olds.getJSONObject(i).getLong("id"), t, null);
        result = "Yayınlandı! Mağazada Yenile'ye bas.";
      } catch (Exception e) { result = "Hata: " + e.getMessage(); }
      String r = result;
      runOnUiThread(() -> { status.setText(r); publish.setEnabled(true); });
    }).start();
  }
}
