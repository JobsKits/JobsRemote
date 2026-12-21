package com.jobs.jobsremote;

import android.app.Activity;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.view.inputmethod.InputMethodManager;
import android.webkit.CookieManager;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.net.URI;

public final class RemoteActivity extends Activity {
    private LinearLayout column;
    private EditText field;
    private Button action;
    private TextView info;
    private WebView room;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        int gap = Math.round(16 * getResources().getDisplayMetrics().density);
        column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.setPadding(gap, gap, gap, gap);
        if (Build.VERSION.SDK_INT >= 35) {
            column.setOnApplyWindowInsetsListener((v, event) -> {
                Insets safe = event.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                v.setPadding(gap + safe.left, safe.top + gap, gap + safe.right, safe.bottom + gap);
                return event;
            });
        }
        field = new EditText(this);
        field.setHint("HTTPS 服务地址或邀请链接");
        field.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        field.setSingleLine(true);
        field.setSaveEnabled(false);
        field.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
        action = new Button(this);
        action.setText("打开协作");
        action.setOnClickListener(v -> {
            if (room == null) open(); else leave();
        });
        info = new TextView(this);
        info.setGravity(Gravity.CENTER);
        info.setText("仅加入你信任的服务。连接前请核对双方数字。");
        column.addView(field);
        column.addView(action);
        column.addView(info, new LinearLayout.LayoutParams(-1, 0, 1));
        setContentView(column);
    }

    private void open() {
        URI address = ServiceAddress.parse(field.getText().toString());
        if (address == null) {
            info.setText("请核对 HTTPS 地址或完整的 /app/ 邀请链接。");
            return;
        }
        getSystemService(InputMethodManager.class).hideSoftInputFromWindow(field.getWindowToken(), 0);
        field.setText(address.resolve("/app/").toString());
        field.setEnabled(false);
        action.setText("退出会话");
        info.setVisibility(View.GONE);
        room = new WebView(this);
        room.setSaveEnabled(false);
        CookieManager.getInstance().setAcceptCookie(false);
        WebSettings settings = room.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(false);
        room.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !request.isForMainFrame() || !ServiceAddress.trusted(address, request.getUrl().toString());
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (view == room && request.isForMainFrame()) {
                    leave();
                    info.setText("无法打开服务，请核对网络、地址与证书。");
                }
            }
        });
        column.addView(room, new LinearLayout.LayoutParams(-1, 0, 1));
        room.loadUrl(address.toString());
    }

    private void leave() {
        if (room != null) {
            WebView old = room;
            room = null;
            column.removeView(old);
            old.stopLoading();
            old.destroy();
        }
        field.setText("");
        field.setEnabled(true);
        action.setText("打开协作");
        info.setVisibility(View.VISIBLE);
        info.setText("已退出。再次加入需要新的邀请。");
    }

    @Override protected void onStop() {
        leave();
        super.onStop();
    }
}
