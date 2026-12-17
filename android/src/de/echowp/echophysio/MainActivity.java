package de.echowp.echophysio;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.widget.FrameLayout;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * EchoPhysio: Lernspiel für Physiotherapie und Osteopathie.
 * Die komplette App ist eine Webseite in assets/ und läuft offline im WebView.
 * Der Fortschritt liegt im localStorage des WebViews (bleibt bis zur Deinstallation).
 * Nur für Ausbildung und Simulation, kein Medizinprodukt.
 */
public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        if (Build.VERSION.SDK_INT >= 35) randlos();
        else setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setTextZoom(100);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return extern(r.getUrl());
            }

            @SuppressWarnings("deprecation")
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return extern(Uri.parse(url));
            }
        });
        if (b != null) web.restoreState(b);
        else web.loadUrl("file:///android_asset/index.html");
        if (Build.VERSION.SDK_INT >= 33) zurueckRegistrieren();
        if (b == null) Updater.pruefen(this);
    }

    /**
     * Ab Android 15 (Ziel-API 35+) zeichnet das System die App unter Status- und Navigationsleiste,
     * statusBarColor wirkt nicht mehr. Die Seite bekommt deshalb die Leisten als Innenabstand,
     * der Rand dahinter ist Schwarz wie die Kopfleiste, die Symbole der Leisten hell.
     */
    private void randlos() {
        final FrameLayout rahmen = new FrameLayout(this);
        rahmen.setBackgroundColor(0xFF0A0A0A);
        rahmen.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        rahmen.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                android.graphics.Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            }
        });
        setContentView(rahmen);
        WindowInsetsController c = getWindow().getInsetsController();
        if (c != null) c.setSystemBarsAppearance(0,
                WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
    }

    /**
     * Ab Ziel-API 36 ruft Android 16 onBackPressed nicht mehr auf (vorhersagende Zurück-Geste).
     * Zurück läuft deshalb ab Android 13 über OnBackInvokedCallback, darunter über onBackPressed.
     */
    private void zurueckRegistrieren() {
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                new OnBackInvokedCallback() {
                    @Override
                    public void onBackInvoked() {
                        zurueck();
                    }
                });
    }

    /** Zurück: im Spiel zur Übersicht, auf der Übersicht App schließen. */
    private void zurueck() {
        web.evaluateJavascript("(window.echoBack ? window.echoBack() : false)", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String r) {
                if (!"true".equals(r)) finish();
            }
        });
    }

    /** Fremde Links (falls es welche gibt) im Browser öffnen, nicht in der App. */
    private boolean extern(Uri u) {
        if ("file".equals(u.getScheme())) return false;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u));
        } catch (Exception e) {
            // kein Browser vorhanden: ignorieren
        }
        return true;
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    /** Android 7 bis 12 (und 13+, falls der Callback nicht greift). */
    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        zurueck();
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
