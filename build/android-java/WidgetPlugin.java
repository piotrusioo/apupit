package pl.apupit.app;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.util.Iterator;

/** Most między programem a widgetami na ekranie głównym. */
@CapacitorPlugin(name = "Widget")
public class WidgetPlugin extends Plugin {

    private static String cel = "";

    static void zapamietaj(Intent intent) {
        String c = intent == null ? null : intent.getStringExtra("cel");
        if (c != null) cel = c;
    }

    @PluginMethod
    public void zapisz(PluginCall call) {
        try {
            Context c = getContext();
            JSObject obrazki = call.getObject("obrazki", new JSObject());
            for (Iterator<String> i = obrazki.keys(); i.hasNext(); ) {
                String nazwa = i.next();
                if (!nazwa.matches("-?[0-9]")) continue;
                try (FileOutputStream f = new FileOutputStream(new File(c.getFilesDir(), "widget" + nazwa + ".png"))) {
                    f.write(Base64.decode(obrazki.getString(nazwa), Base64.DEFAULT));
                }
            }
            c.getSharedPreferences("widget", Context.MODE_PRIVATE).edit().putString("dane", call.getString("dane", "{}")).apply();
            WidgetBaza.odswiez(c);
            call.resolve();
        } catch (Exception e) {
            call.reject("Nie udało się odświeżyć widgetu", e);
        }
    }

    @PluginMethod
    public void stan(PluginCall call) {
        AppWidgetManager m = AppWidgetManager.getInstance(getContext());
        JSObject r = new JSObject();
        r.put("dodawanie", m.isRequestPinAppWidgetSupported());
        call.resolve(r);
    }

    @PluginMethod
    public void dodaj(PluginCall call) {
        AppWidgetManager m = AppWidgetManager.getInstance(getContext());
        JSObject r = new JSObject();
        r.put("ok", m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new ComponentName(getContext(), WidgetBaza.klasa(call.getString("rodzaj", ""))), null, null));
        call.resolve(r);
    }

    @PluginMethod
    public void cel(PluginCall call) {
        JSObject r = new JSObject();
        r.put("cel", cel);
        cel = "";
        call.resolve(r);
    }
}
