package com.emirvia.common;

import android.content.Context;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.view.View;
import android.widget.*;

public class Ui {
  public static final int GREEN = Color.rgb(1, 135, 95);
  public static int dp(Context c, int v) { return (int) (v * c.getResources().getDisplayMetrics().density); }
  public static GradientDrawable round(Context c, int color, int radius) {
    GradientDrawable g = new GradientDrawable();
    g.setColor(color);
    g.setCornerRadius(dp(c, radius));
    return g;
  }
  public static TextView text(Context c, String s, int size, int color) {
    TextView t = new TextView(c);
    t.setText(s); t.setTextSize(size); t.setTextColor(color);
    return t;
  }
  public static Button button(Context c, String s) {
    Button b = new Button(c);
    b.setText(s); b.setAllCaps(false); b.setTextColor(Color.WHITE);
    b.setBackground(round(c, GREEN, 24));
    b.setStateListAnimator(null);
    return b;
  }
  public static EditText input(Context c, String hint) {
    EditText e = new EditText(c);
    e.setHint(hint); e.setTextSize(16);
    e.setBackground(round(c, Color.rgb(241, 243, 244), 24));
    e.setPadding(dp(c, 18), dp(c, 12), dp(c, 18), dp(c, 12));
    return e;
  }
  public static LinearLayout column(Context c) {
    LinearLayout l = new LinearLayout(c);
    l.setOrientation(LinearLayout.VERTICAL);
    return l;
  }
  public static void add(LinearLayout parent, View v) {
    LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2);
    p.topMargin = dp(parent.getContext(), 12);
    parent.addView(v, p);
  }
}
