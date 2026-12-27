package com.emirvia.common;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;

public class Api {
  public static HttpURLConnection open(String method, String url, String token) throws IOException {
    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
    c.setRequestMethod(method.equals("PATCH") ? "POST" : method);
    if (method.equals("PATCH")) c.setRequestProperty("X-HTTP-Method-Override", "PATCH");
    c.setRequestProperty("Accept", "application/vnd.github+json");
    c.setRequestProperty("User-Agent", "EmirViaStore");
    if (token != null) c.setRequestProperty("Authorization", "Bearer " + token);
    c.setConnectTimeout(20000);
    c.setReadTimeout(120000);
    c.setUseCaches(false);
    return c;
  }
  public static void copy(InputStream in, OutputStream out) throws IOException {
    byte[] b = new byte[65536];
    for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
  }
  public static String text(HttpURLConnection c) throws IOException {
    int code = c.getResponseCode();
    InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
    ByteArrayOutputStream o = new ByteArrayOutputStream();
    if (in != null) { copy(in, o); in.close(); }
    String s = o.toString("UTF-8");
    if (code >= 400) throw new IOException("GitHub hatası " + code + ": " + s);
    return s;
  }
  public static String call(String method, String url, String token, String json) throws IOException {
    HttpURLConnection c = open(method, url, token);
    if (json != null) {
      c.setDoOutput(true);
      try (OutputStream o = c.getOutputStream()) { o.write(json.getBytes(StandardCharsets.UTF_8)); }
    }
    return text(c);
  }
}
