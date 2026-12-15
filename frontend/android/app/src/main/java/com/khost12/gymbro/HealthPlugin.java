package com.khost12.gymbro;

import android.content.Context;
import android.content.Intent;
import android.health.connect.HealthConnectManager;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.datatypes.ActiveCaloriesBurnedRecord;
import android.health.connect.datatypes.ExerciseSessionRecord;
import android.health.connect.datatypes.HeartRateRecord;
import android.health.connect.datatypes.Record;
import android.health.connect.datatypes.RestingHeartRateRecord;
import android.health.connect.datatypes.SleepSessionRecord;
import android.health.connect.datatypes.StepsRecord;
import android.os.Build;
import android.os.OutcomeReceiver;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/**
 * Gym-Bro — lee de Health Connect lo que Mi Fitness (u otra app del reloj) escribe ahí:
 * pasos, pulso, pulso en reposo, sueño, entrenos y calorías activas. Solo lectura.
 *
 * Usa la API de Health Connect que viene en Android 14+ (android.health.connect), así no
 * suma dependencias ni Kotlin al proyecto. En Android 13 o menos responde available=false.
 * Devuelve datos crudos y compactos; el análisis vive en JS (src/lib/watch.js, con tests).
 */
@CapacitorPlugin(
    name = "GymBroHealth",
    permissions = {
        @Permission(alias = "health", strings = {
            "android.permission.health.READ_STEPS",
            "android.permission.health.READ_HEART_RATE",
            "android.permission.health.READ_RESTING_HEART_RATE",
            "android.permission.health.READ_SLEEP",
            "android.permission.health.READ_EXERCISE",
            "android.permission.health.READ_ACTIVE_CALORIES_BURNED"
        })
    }
)
@android.annotation.TargetApi(34)
public class HealthPlugin extends Plugin {

    private static boolean supported() { return Build.VERSION.SDK_INT >= 34; }

    private HealthConnectManager manager() {
        if (!supported()) return null;
        Context ctx = getContext();
        return ctx == null ? null : ctx.getSystemService(HealthConnectManager.class);
    }

    private JSObject statusObj() {
        JSObject o = new JSObject();
        boolean ok = supported() && manager() != null;
        o.put("available", ok);
        o.put("sdk", Build.VERSION.SDK_INT);
        o.put("granted", ok && getPermissionState("health") == PermissionState.GRANTED);
        return o;
    }

    @PluginMethod
    public void status(PluginCall call) { call.resolve(statusObj()); }

    @PluginMethod
    public void request(PluginCall call) {
        if (!supported()) { call.resolve(statusObj()); return; }
        if (getPermissionState("health") == PermissionState.GRANTED) { call.resolve(statusObj()); return; }
        requestPermissionForAlias("health", call, "permsCallback");
    }

    @PermissionCallback
    private void permsCallback(PluginCall call) { call.resolve(statusObj()); }

    @PluginMethod
    public void openSettings(PluginCall call) {
        try {
            Intent i = new Intent(HealthConnectManager.ACTION_MANAGE_HEALTH_PERMISSIONS);
            i.putExtra(Intent.EXTRA_PACKAGE_NAME, getContext().getPackageName());
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("No se pudo abrir Health Connect: " + e.getMessage());
        }
    }

    /** read({ start: ms, end: ms }) → { steps, hr, rest, sleep, exercise, kcal, errors } */
    @PluginMethod
    public void read(PluginCall call) {
        HealthConnectManager hcm = manager();
        if (hcm == null) { call.reject("Health Connect necesita Android 14 o más"); return; }
        long now = System.currentTimeMillis();
        Double endD = call.getDouble("end");
        Double startD = call.getDouble("start");
        long end = endD != null ? endD.longValue() : now;
        long start = startD != null ? startD.longValue() : end - 30L * 86400000L;
        Instant s = Instant.ofEpochMilli(start), e = Instant.ofEpochMilli(end);

        Executors.newSingleThreadExecutor().execute(() -> {
            JSObject out = new JSObject();
            JSArray errors = new JSArray();

            JSArray steps = new JSArray();
            try {
                for (StepsRecord r : readAll(hcm, StepsRecord.class, s, e))
                    steps.put(row(r.getStartTime().toEpochMilli(), r.getEndTime().toEpochMilli(), r.getCount()));
            } catch (Exception ex) { errors.put("steps: " + ex.getMessage()); }
            out.put("steps", steps);

            JSArray hr = new JSArray();
            try {
                for (HeartRateRecord r : readAll(hcm, HeartRateRecord.class, s, e))
                    for (HeartRateRecord.HeartRateSample x : r.getSamples())
                        hr.put(row(x.getTime().toEpochMilli(), x.getBeatsPerMinute()));
            } catch (Exception ex) { errors.put("hr: " + ex.getMessage()); }
            out.put("hr", hr);

            JSArray rest = new JSArray();
            try {
                for (RestingHeartRateRecord r : readAll(hcm, RestingHeartRateRecord.class, s, e))
                    rest.put(row(r.getTime().toEpochMilli(), r.getBeatsPerMinute()));
            } catch (Exception ex) { errors.put("rest: " + ex.getMessage()); }
            out.put("rest", rest);

            JSArray sleep = new JSArray();
            try {
                for (SleepSessionRecord r : readAll(hcm, SleepSessionRecord.class, s, e)) {
                    JSObject o = new JSObject();
                    o.put("s", r.getStartTime().toEpochMilli());
                    o.put("e", r.getEndTime().toEpochMilli());
                    JSArray st = new JSArray();
                    for (SleepSessionRecord.Stage g : r.getStages())
                        st.put(row(g.getStartTime().toEpochMilli(), g.getEndTime().toEpochMilli(), g.getType()));
                    o.put("stages", st);
                    sleep.put(o);
                }
            } catch (Exception ex) { errors.put("sleep: " + ex.getMessage()); }
            out.put("sleep", sleep);

            JSArray exercise = new JSArray();
            try {
                for (ExerciseSessionRecord r : readAll(hcm, ExerciseSessionRecord.class, s, e)) {
                    JSArray a = row(r.getStartTime().toEpochMilli(), r.getEndTime().toEpochMilli(), r.getExerciseType());
                    a.put(r.getTitle() == null ? "" : r.getTitle().toString());
                    exercise.put(a);
                }
            } catch (Exception ex) { errors.put("exercise: " + ex.getMessage()); }
            out.put("exercise", exercise);

            JSArray kcal = new JSArray();
            try {
                for (ActiveCaloriesBurnedRecord r : readAll(hcm, ActiveCaloriesBurnedRecord.class, s, e))
                    kcal.put(row(r.getStartTime().toEpochMilli(), r.getEndTime().toEpochMilli(), Math.round(r.getEnergy().getInCalories() / 1000.0)));
            } catch (Exception ex) { errors.put("kcal: " + ex.getMessage()); }
            out.put("kcal", kcal);

            out.put("errors", errors);
            call.resolve(out);
        });
    }

    private static JSArray row(long... v) {
        JSArray a = new JSArray();
        for (long x : v) a.put(x);
        return a;
    }

    // Lee todas las páginas de un tipo de registro (bloqueante: correr fuera del hilo principal).
    private static <T extends Record> List<T> readAll(HealthConnectManager hcm, Class<T> type, Instant s, Instant e) throws Exception {
        List<T> all = new ArrayList<>();
        long token = -1;
        int guard = 0;
        do {
            ReadRecordsRequestUsingFilters.Builder<T> b = new ReadRecordsRequestUsingFilters.Builder<>(type)
                .setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(s).setEndTime(e).build())
                .setPageSize(5000);
            if (token != -1) b.setPageToken(token);
            CompletableFuture<ReadRecordsResponse<T>> f = new CompletableFuture<>();
            hcm.readRecords(b.build(), Runnable::run, new OutcomeReceiver<ReadRecordsResponse<T>, android.health.connect.HealthConnectException>() {
                @Override public void onResult(ReadRecordsResponse<T> r) { f.complete(r); }
                @Override public void onError(android.health.connect.HealthConnectException err) { f.completeExceptionally(err); }
            });
            ReadRecordsResponse<T> res = f.get(30, TimeUnit.SECONDS);
            all.addAll(res.getRecords());
            token = res.getNextPageToken();
        } while (token != -1 && ++guard < 50);
        return all;
    }
}
