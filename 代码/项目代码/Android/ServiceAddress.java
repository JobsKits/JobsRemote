package com.jobs.jobsremote;

import java.net.URI;

final class ServiceAddress {
    static URI parse(String raw) {
        try {
            String value = raw.trim();
            URI uri = URI.create(value);
            String path = uri.getRawPath();
            String invite = uri.getRawFragment();
            if (!"https".equals(uri.getScheme()) || uri.getHost() == null || uri.getRawUserInfo() != null
                    || uri.getRawQuery() != null || value.contains("%") || uri.getPort() > 65535 || uri.getPort() == 0
                    || !("".equals(path) || "/".equals(path) || "/app/".equals(path))
                    || (invite != null && (!"/app/".equals(path) ||
                        !invite.matches("[a-zA-Z0-9_-]{32}[.][a-zA-Z0-9_-]{32}")))) return null;
            return invite == null ? uri.resolve("/app/") : uri;
        } catch (IllegalArgumentException malformed) {
            return null;
        }
    }

    static boolean trusted(URI address, String target) {
        try {
            URI uri = URI.create(target);
            return "https".equals(uri.getScheme()) && uri.getRawUserInfo() == null
                    && address.getHost().equalsIgnoreCase(uri.getHost())
                    && port(address) == port(uri);
        } catch (IllegalArgumentException malformed) {
            return false;
        }
    }

    private static int port(URI uri) {
        return uri.getPort() == -1 ? 443 : uri.getPort();
    }
}
