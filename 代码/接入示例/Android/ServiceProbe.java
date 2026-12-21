package com.jobs.jobsremote;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import org.json.JSONException;
import org.json.JSONObject;

public final class ServiceProbe {
    private ServiceProbe() {}

    // 在后台执行，地址由应用内可信配置提供。只返回共享端是否需要访问密钥。
    public static boolean requiresKey(String origin) throws IOException, JSONException {
        URI entry = ServiceAddress.parse(origin);
        if (entry == null || entry.getRawFragment() != null) {
            throw new IllegalArgumentException("请提供不带邀请的 HTTPS 服务地址");
        }
        URI options = entry.resolve("/options");
        if (!ServiceAddress.trusted(entry, options.toString())) {
            throw new IllegalArgumentException("服务来源不一致");
        }
        HttpURLConnection connection = (HttpURLConnection) options.toURL().openConnection();
        try {
            connection.setConnectTimeout(8000);
            connection.setReadTimeout(8000);
            connection.setInstanceFollowRedirects(false);
            connection.setUseCaches(false);
            if (connection.getResponseCode() != 200) throw new IOException("JobsRemote /options failed");
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(connection.getInputStream(), StandardCharsets.UTF_8))) {
                StringBuilder body = new StringBuilder();
                for (String line; (line = reader.readLine()) != null; ) body.append(line);
                Object required = new JSONObject(body.toString()).get("requiresKey");
                if (!(required instanceof Boolean)) throw new IOException("服务配置无效");
                return (Boolean) required;
            }
        } finally {
            connection.disconnect();
        }
    }
}
