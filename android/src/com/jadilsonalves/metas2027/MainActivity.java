package com.jadilsonalves.metas2027;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

/** Abre o app (HTML dentro do APK) e oferece o que o navegador não dá: arquivos, cópia e compartilhar. */
public class MainActivity extends Activity {
    private static final int SALVAR = 1, ESCOLHER = 2;
    private WebView web;
    private String textoParaSalvar;
    private ValueCallback<Uri[]> aoEscolher;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (b != null) textoParaSalvar = b.getString("salvar");
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0d1017"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowContentAccess(false);
        web.addJavascriptInterface(new Ponte(), "AppNativo");
        web.setWebViewClient(new WebViewClient() {
            // Só a página do próprio app pode abrir aqui dentro
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return !url.startsWith("file:///android_asset/"); }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (aoEscolher != null) aoEscolher.onReceiveValue(null);
                aoEscolher = cb;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try { startActivityForResult(i, ESCOLHER); return true; }
                catch (ActivityNotFoundException e) { aoEscolher = null; return false; }
            }
        });
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        // Limite de tamanho do Android para esse estado
        if (textoParaSalvar != null && textoParaSalvar.length() < 200000) b.putString("salvar", textoParaSalvar);
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("!!(window.__voltar && window.__voltar())", new ValueCallback<String>() {
            @Override public void onReceiveValue(String r) { if (!"true".equals(r)) moveTaskToBack(true); }
        });
    }

    @Override protected void onActivityResult(int pedido, int res, Intent dados) {
        Uri uri = res == RESULT_OK && dados != null ? dados.getData() : null;
        if (pedido == ESCOLHER && aoEscolher != null) {
            aoEscolher.onReceiveValue(uri == null ? null : new Uri[] { uri });
            aoEscolher = null;
        } else if (pedido == SALVAR) {
            String r = "cancelado";
            if (uri != null) {
                try {
                    OutputStream o = getContentResolver().openOutputStream(uri, "wt");
                    try { o.write(textoParaSalvar.getBytes("UTF-8")); } finally { o.close(); }
                    r = "ok";
                } catch (Exception e) { r = "erro"; }
            }
            textoParaSalvar = null;
            responder(r);
        }
    }

    private void responder(String r) { web.evaluateJavascript("window.__exportou && window.__exportou('" + r + "')", null); }

    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

    private class Ponte {
        private final File arquivo = new File(getFilesDir(), "metas2027.json");

        /** Cópia de segurança dos dados fora do WebView. */
        @JavascriptInterface public synchronized boolean gravar(String json) {
            File novo = new File(getFilesDir(), "metas2027.tmp");
            try {
                FileOutputStream o = new FileOutputStream(novo);
                try { o.write(json.getBytes("UTF-8")); o.getFD().sync(); } finally { o.close(); }
                return novo.renameTo(arquivo);
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public synchronized String ler() {
            try {
                InputStream i = new FileInputStream(arquivo);
                try {
                    ByteArrayOutputStream o = new ByteArrayOutputStream();
                    byte[] b = new byte[8192];
                    int n;
                    while ((n = i.read(b)) > 0) o.write(b, 0, n);
                    return o.toString("UTF-8");
                } finally { i.close(); }
            } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public void exportar(final String nome, final String texto, final String mime) {
            runOnUiThread(new Runnable() { @Override public void run() {
                textoParaSalvar = texto;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, nome);
                try { startActivityForResult(i, SALVAR); } catch (ActivityNotFoundException e) { responder("erro"); }
            } });
        }
        @JavascriptInterface public boolean copiar(final String texto) {
            runOnUiThread(new Runnable() { @Override public void run() {
                ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("JA Metas 2027", texto));
            } });
            return true;
        }
        @JavascriptInterface public void compartilhar(final String texto) {
            runOnUiThread(new Runnable() { @Override public void run() {
                startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, texto), null));
            } });
        }
        /** Barras do sistema na cor do tema. */
        @JavascriptInterface public void tema(final boolean escuro) {
            runOnUiThread(new Runnable() { @Override public void run() {
                Window w = getWindow();
                w.setStatusBarColor(Color.parseColor(escuro ? "#0d1017" : "#f3f5f9"));
                w.setNavigationBarColor(Color.parseColor(escuro ? "#161a23" : "#ffffff"));
                w.getDecorView().setSystemUiVisibility(escuro ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | 0x10 /* LIGHT_NAVIGATION_BAR */);
            } });
        }
    }
}
