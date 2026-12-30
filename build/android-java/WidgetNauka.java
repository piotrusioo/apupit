package pl.apupit.app;

import android.widget.RemoteViews;
import org.json.JSONObject;

public class WidgetNauka extends WidgetBaza {

    @Override
    int uklad() {
        return R.layout.widget_nauka;
    }

    @Override
    String cel() {
        return "quiz";
    }

    @Override
    void wypelnij(RemoteViews v, JSONObject dane, JSONObject dzis, int tekst, int blady) {
        napis(v, R.id.widget_glowny, dzis.optString("czeka", "Otwórz apupit"), tekst);
        napis(v, R.id.widget_cel, dzis.optString("cel", ""), blady);
        napis(v, R.id.widget_seria, dzis.optString("seria", ""), blady);
        v.setProgressBar(R.id.widget_pasek, Math.max(1, dane.optInt("ile", 20)), dzis.optInt("zrobione", 0), false);
    }
}
