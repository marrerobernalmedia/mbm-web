package com.marrerobernalmedia.cubaencasa;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.onesignal.Continue;
import com.onesignal.OneSignal;
import com.onesignal.notifications.INotificationClickEvent;
import com.onesignal.notifications.INotificationClickListener;
import org.json.JSONObject;

// Avisos de video nuevo con OneSignal nativo (dentro de la app la web no puede usar los avisos del navegador).
// Mismos métodos que el plugin de iPhone (apple/plugins/mbm-avisos): iniciar, estado, pedir y etiqueta.
// La web llama iniciar({appId}); el ID se guarda para arrancar OneSignal desde el primer instante la próxima vez.
@CapacitorPlugin(name = "MbmAvisos")
public class MbmAvisosPlugin extends Plugin {

    private static final String PREFS = "mbm_avisos", CLAVE = "onesignal_app_id";
    private static boolean iniciado = false;
    // Video del aviso que la persona tocó (dato «v» que manda el servidor). La web lo pide con pendiente() al arrancar
    // y, si la app ya estaba abierta, se le avisa al momento con window.mbmAvisoVideo('ID') (Eliam, 2-dic-2026).
    private static String videoPendiente = null;
    private static MbmAvisosPlugin activo = null;
    private static boolean escuchando = false;

    private SharedPreferences prefs() { return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    private void arrancar(String id) {
        if (iniciado) return;
        try { OneSignal.initWithContext(getContext().getApplicationContext(), id); iniciado = true; } catch (Exception e) {}
        if (iniciado && !escuchando) {
            escuchando = true;
            try {
                OneSignal.getNotifications().addClickListener(new INotificationClickListener() {
                    @Override
                    public void onClick(INotificationClickEvent event) {
                        String v = null;
                        try { JSONObject d = event.getNotification().getAdditionalData(); if (d != null) v = d.optString("v", null); } catch (Exception e) {}
                        if (v == null || !v.matches("[A-Za-z0-9_-]{6,20}")) return;
                        videoPendiente = v;
                        if (activo != null) activo.entrega();
                    }
                });
            } catch (Exception e) {}
        }
    }

    private void entrega() {
        final String v = videoPendiente;
        if (v == null || getBridge() == null) return;
        getBridge().executeOnMainThread(() -> {
            try { getBridge().getWebView().evaluateJavascript("window.mbmAvisoVideo&&window.mbmAvisoVideo('" + v + "')&&1", r -> { if ("1".equals(r) && v.equals(videoPendiente)) videoPendiente = null; }); } catch (Exception e) {}
        });
    }

    @PluginMethod
    public void pendiente(PluginCall call) {
        JSObject r = new JSObject();
        r.put("v", videoPendiente == null ? "" : videoPendiente);
        videoPendiente = null;
        call.resolve(r);
    }

    @Override
    public void load() {
        activo = this;
        String id = prefs().getString(CLAVE, "");
        if (id != null && !id.isEmpty()) arrancar(id);
    }

    @PluginMethod
    public void iniciar(PluginCall call) {
        String id = call.getString("appId", "");
        if (id == null || id.isEmpty()) { call.reject("Falta appId"); return; }
        prefs().edit().putString(CLAVE, id).apply();
        arrancar(id);
        call.resolve();
    }

    private JSObject leer() {
        JSObject r = new JSObject();
        boolean permiso = false, suscrito = false;
        if (iniciado) {
            try {
                permiso = OneSignal.getNotifications().getPermission();
                suscrito = permiso && OneSignal.getUser().getPushSubscription().getOptedIn();
            } catch (Exception e) {}
        }
        r.put("permiso", permiso);
        r.put("suscrito", suscrito);
        return r;
    }

    @PluginMethod
    public void estado(PluginCall call) { call.resolve(leer()); }

    @PluginMethod
    public void pedir(final PluginCall call) {
        if (!iniciado) { call.resolve(leer()); return; }
        try {
            if (OneSignal.getNotifications().getPermission()) {
                OneSignal.getUser().getPushSubscription().optIn();
                call.resolve(leer());
                return;
            }
            OneSignal.getNotifications().requestPermission(true, Continue.with(r -> {
                try { if (r.isSuccess() && Boolean.TRUE.equals(r.getData())) OneSignal.getUser().getPushSubscription().optIn(); } catch (Exception e) {}
                call.resolve(leer());
            }));
        } catch (Exception e) { call.resolve(leer()); }
    }

    @PluginMethod
    public void etiqueta(PluginCall call) {
        String k = call.getString("clave", ""), v = call.getString("valor", "");
        try { if (iniciado && k != null && !k.isEmpty()) OneSignal.getUser().addTag(k, v == null ? "" : v); } catch (Exception e) {}
        call.resolve();
    }
}
