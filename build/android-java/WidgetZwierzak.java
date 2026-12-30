package pl.apupit.app;

import android.widget.RemoteViews;
import org.json.JSONObject;

public class WidgetZwierzak extends WidgetBaza {

    @Override
    int uklad() {
        return R.layout.widget_zwierzak;
    }

    @Override
    String cel() {
        return "pokoj";
    }

    @Override
    void wypelnij(RemoteViews v, JSONObject dane, JSONObject dzis, int tekst, int blady) {
        napis(v, R.id.widget_imie, dane.optString("imie", "apupit"), tekst);
        napis(v, R.id.widget_droga, dane.optString("droga", ""), blady);
        napis(v, R.id.widget_serca, dzis.optString("serca", ""), 0xFFE2557C);
    }
}
