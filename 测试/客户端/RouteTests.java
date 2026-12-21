package com.jobs.jobsremote;

import java.net.URI;

public final class RouteTests {
    public static void main(String[] args) {
        String ticket = "a".repeat(32) + "." + "_".repeat(32);
        String text = "https://remote.example:443/app/#" + ticket;
        URI address = ServiceAddress.parse(text);
        if (address == null || !address.toString().equals(text)
                || !ServiceAddress.parse("https://remote.example").getPath().equals("/app/")
                || !ServiceAddress.trusted(address, "https://remote.example/demo/")
                || ServiceAddress.trusted(address, "https://remote.example:4280/")
                || ServiceAddress.trusted(address, "https://other.example/") ||
                ServiceAddress.trusted(address, "http://remote.example/")) {
            throw new AssertionError("Origin check failed");
        }
        for (String bad : new String[] {
                "file:///tmp/app/", "javascript:alert(1)", "http://127.0.0.1/app/", "http://remote.example/app/",
                "https://name@remote.example/app/", "https://remote.example/?token=x",
                "https://remote.example/app/#short", "https://remote.example:0/", "https://remote.example/x/app/",
                "https://remote.example/app/#mac.token", "https://remote.example/%61pp/"}) {
            if (ServiceAddress.parse(bad) != null) throw new AssertionError("Accepted " + bad);
        }
        System.out.println("Android: 17 route and origin checks passed");
    }
}
