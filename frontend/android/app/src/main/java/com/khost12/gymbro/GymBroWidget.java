package com.khost12.gymbro;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

import org.json.JSONObject;

/**
 * Widget de inicio de Gym-Bro: racha, rutina de hoy y progreso de la semana.
 * Los datos los escribe la app (WidgetPlugin) en SharedPreferences como JSON.
 */
public class GymBroWidget extends AppWidgetProvider {

    static final String PREFS = "gymbro_widget";
    static final String KEY = "data";

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) {
            manager.updateAppWidget(id, build(context));
        }
    }

    static RemoteViews build(Context context) {
        RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.widget_gymbro);
        String streak = "0";
        String streakLabel = "días de racha";
        String today = "Abrí Gym-Bro";
        String week = "";
        try {
            SharedPreferences sp = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            String raw = sp.getString(KEY, null);
            if (raw != null) {
                JSONObject o = new JSONObject(raw);
                int n = o.optInt("streak", 0);
                streak = String.valueOf(n);
                streakLabel = n == 1 ? "día de racha" : "días de racha";
                today = o.optString("today", today);
                week = o.optString("week", "");
            }
        } catch (Exception ignored) {
            // datos corruptos: se muestran los valores por defecto
        }
        v.setTextViewText(R.id.widget_streak, streak);
        v.setTextViewText(R.id.widget_streak_label, streakLabel);
        v.setTextViewText(R.id.widget_today, today);
        v.setTextViewText(R.id.widget_week, week);

        Intent open = new Intent(context, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(context, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.widget_root, pi);
        return v;
    }

    /** Guarda los datos nuevos y redibuja todos los widgets puestos en el inicio. */
    static void save(Context context, String json) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, json).apply();
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, GymBroWidget.class));
        for (int id : ids) {
            manager.updateAppWidget(id, build(context));
        }
    }
}
