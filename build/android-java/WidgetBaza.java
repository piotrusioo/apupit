package pl.apupit.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.view.View;
import android.widget.RemoteViews;
import java.io.File;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Iterator;
import java.util.Locale;
import org.json.JSONObject;

/** Wspólna część trzech widgetów. Program zapisuje dane na kolejne dni, a widget bierze z nich dzisiejszy. */
public abstract class WidgetBaza extends AppWidgetProvider {

    private static final Class<?>[] WSZYSTKIE = { WidgetZwierzak.class, WidgetNauka.class, WidgetLicznik.class };

    static Class<?> klasa(String rodzaj) {
        return "nauka".equals(rodzaj) ? WidgetNauka.class : "licznik".equals(rodzaj) ? WidgetLicznik.class : WidgetZwierzak.class;
    }

    static void odswiez(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (Class<?> k : WSZYSTKIE) {
            int[] ids = m.getAppWidgetIds(new ComponentName(c, k));
            if (ids.length > 0) c.sendBroadcast(new Intent(c, k).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE).putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids));
        }
    }

    abstract int uklad();

    abstract String cel();

    abstract void wypelnij(RemoteViews v, JSONObject dane, JSONObject dzis, int tekst, int blady);

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        JSONObject dane = new JSONObject(), dzis = null;
        try {
            dane = new JSONObject(c.getSharedPreferences("widget", Context.MODE_PRIVATE).getString("dane", "{}"));
            JSONObject dni = dane.optJSONObject("dni");
            if (dni != null) {
                dzis = dni.optJSONObject(new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date()));
                // dawno nieotwierany program: ostatni policzony dzień jest najbliżej prawdy
                if (dzis == null) {
                    String ostatni = "";
                    for (Iterator<String> i = dni.keys(); i.hasNext(); ) {
                        String k = i.next();
                        if (k.compareTo(ostatni) > 0) ostatni = k;
                    }
                    dzis = dni.optJSONObject(ostatni);
                }
            }
        } catch (Exception e) {
            dzis = null;
        }
        String styl = dane.optString("styl", "ciemny");
        boolean jasny = "jasny".equals(styl);
        int tekst = jasny ? 0xFF2C332F : 0xFFFFFFFF, blady = jasny ? 0xFF4C564F : 0xFFC9D5EA;
        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), uklad());
            v.setInt(R.id.widget_tlo, "setBackgroundResource", jasny ? R.drawable.widget_jasny : "szklo".equals(styl) ? R.drawable.widget_szklo : R.drawable.widget_ciemny);
            Intent otworz = new Intent(c, MainActivity.class).setAction("pl.apupit.app." + cel()).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra("cel", cel());
            v.setOnClickPendingIntent(R.id.widget_tlo, PendingIntent.getActivity(c, cel().hashCode(), otworz, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            wypelnij(v, dane, dzis == null ? new JSONObject() : dzis, tekst, blady);
            obrazek(c, v, dzis);
            m.updateAppWidget(id, v);
        }
    }

    private void obrazek(Context c, RemoteViews v, JSONObject dzis) {
        if (uklad() == R.layout.widget_licznik) return;
        File f = new File(c.getFilesDir(), "widget" + (dzis == null ? 1 : dzis.optInt("m", 1)) + ".png");
        Bitmap b = f.exists() ? BitmapFactory.decodeFile(f.getPath()) : null;
        if (b != null) v.setImageViewBitmap(R.id.widget_obrazek, b);
        else v.setImageViewResource(R.id.widget_obrazek, R.mipmap.ic_launcher);
    }

    static void napis(RemoteViews v, int id, String t, int kolor) {
        v.setTextViewText(id, t);
        v.setTextColor(id, kolor);
        v.setViewVisibility(id, t.isEmpty() ? View.GONE : View.VISIBLE);
    }
}
