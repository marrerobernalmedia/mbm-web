package com.marrerobernalmedia.cubaencasa;

import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.FrameLayout;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;

// App de Android de Cuba en Casa (teléfono y tableta): abre www.cubaencasa.com dentro de la app.
// 1) Pantalla completa de verdad para el video (Capacitor la trae apagada): el video ocupa toda la pantalla,
//    acostado, sin barras del sistema; al salir todo vuelve a como estaba.
// 2) Botón Atrás: primero sale de la pantalla completa, después retrocede dentro de la app (video → cómico → Inicio)
//    y solo cierra la app desde el Inicio.
public class MainActivity extends BridgeActivity {

    private View videoView = null;
    private android.webkit.WebChromeClient.CustomViewCallback videoCallback = null;

    private void barras(boolean ver) {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (c == null) return;
        if (ver) {
            c.show(WindowInsetsCompat.Type.systemBars());
        } else {
            c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsetsCompat.Type.systemBars());
        }
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MbmAvisosPlugin.class); // avisos de video nuevo (OneSignal)
        super.onCreate(savedInstanceState);

        final WebView web = getBridge() != null ? getBridge().getWebView() : null;
        if (web != null) {
            web.setWebChromeClient(new BridgeWebChromeClient(getBridge()) {
                @Override
                public void onShowCustomView(View view, CustomViewCallback callback) {
                    if (videoView != null) { callback.onCustomViewHidden(); return; }
                    videoView = view;
                    videoCallback = callback;
                    view.setBackgroundColor(Color.BLACK);
                    ViewGroup decor = (ViewGroup) getWindow().getDecorView();
                    decor.addView(view, new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                    setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
                    barras(false);
                    view.requestFocus();
                }

                @Override
                public void onHideCustomView() {
                    if (videoView == null) return;
                    ViewGroup decor = (ViewGroup) getWindow().getDecorView();
                    decor.removeView(videoView);
                    videoView = null;
                    if (videoCallback != null) { try { videoCallback.onCustomViewHidden(); } catch (Exception e) {} }
                    videoCallback = null;
                    setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
                    barras(true);
                    web.requestFocus();
                }
            });
        }

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView w = getBridge() != null ? getBridge().getWebView() : null;
                if (videoView != null && w != null) {
                    w.evaluateJavascript("try{document.exitFullscreen&&document.exitFullscreen()}catch(e){}", null);
                    return;
                }
                if (w != null && w.canGoBack()) {
                    w.goBack();
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    setEnabled(true);
                }
            }
        });
    }
}
