package com.agonlift.app;

import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private String pendingSharedJson = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        handleIncomingIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIncomingIntent(intent);
    }

    @Override
    public void onStart() {
        super.onStart();
        flushPendingShareToWebView();
    }

    private void handleIncomingIntent(Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_SEND.equals(action) && !Intent.ACTION_VIEW.equals(action)) {
            return;
        }

        Uri streamUri = Intent.ACTION_SEND.equals(action)
            ? intent.getParcelableExtra(Intent.EXTRA_STREAM)
            : intent.getData();

        String fileName = "shared.csv";
        String content = null;

        if (streamUri != null) {
            fileName = queryFileName(streamUri);
            content = readUriAsUtf8(streamUri);
        } else if (Intent.ACTION_SEND.equals(action)) {
            content = intent.getStringExtra(Intent.EXTRA_TEXT);
        }

        if (content != null && !content.trim().isEmpty()) {
            try {
                JSONObject payload = new JSONObject();
                payload.put("name", fileName);
                payload.put("content", content);
                pendingSharedJson = payload.toString();
                flushPendingShareToWebView();
            } catch (Exception ignored) {
                // Ignore malformed payload
            }
        }
    }

    private void flushPendingShareToWebView() {
        if (pendingSharedJson == null || getBridge() == null) return;
        WebView webView = getBridge().getWebView();
        if (webView == null) return;

        final String jsPayload = pendingSharedJson;
        webView.post(() -> {
            String script =
                "window.__AGON_PENDING_IMPORT__ = " + jsPayload + ";" +
                "window.dispatchEvent(new CustomEvent('agon:shared-import', { detail: " + jsPayload + " }));";
            webView.evaluateJavascript(script, null);
        });
        pendingSharedJson = null;
    }

    private String queryFileName(Uri uri) {
        try (Cursor cursor = getContentResolver().query(uri, null, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                int idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) {
                    String name = cursor.getString(idx);
                    if (name != null && !name.isEmpty()) return name;
                }
            }
        } catch (Exception ignored) {
            // Fallback to default
        }
        return "shared.csv";
    }

    private String readUriAsUtf8(Uri uri) {
        try (InputStream is = getContentResolver().openInputStream(uri)) {
            if (is == null) return null;
            ByteArrayOutputStream buffer = new ByteArrayOutputStream();
            byte[] data = new byte[8192];
            int nRead;
            while ((nRead = is.read(data, 0, data.length)) != -1) {
                buffer.write(data, 0, nRead);
            }
            return new String(buffer.toByteArray(), StandardCharsets.UTF_8);
        } catch (Exception e) {
            return null;
        }
    }
}
