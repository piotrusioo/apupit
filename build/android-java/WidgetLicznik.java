package pl.apupit.app;

import android.widget.RemoteViews;
import org.json.JSONObject;

public class WidgetLicznik extends WidgetBaza {

    @Override
    int uklad() {
        return R.layout.widget_licznik;
    }

    @Override
    String cel() {
        return "plan";
    }

    @Override
    void wypelnij(RemoteViews v, JSONObject dane, JSONObject dzis, int tekst, int blady) {
        napis(v, R.id.widget_liczba, dzis.optString("liczba", "§"), tekst);
        napis(v, R.id.widget_opis, dzis.optString("opis", "Dodaj egzamin w kalendarzu"), blady);
    }
}
