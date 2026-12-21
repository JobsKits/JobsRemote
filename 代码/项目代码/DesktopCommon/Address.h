#pragma once
#include <QRegularExpression>
#include <QUrl>

namespace JobsRemote {
inline bool sameService(const QUrl &a, const QUrl &b)
{
    return a.isValid() && b.isValid() && a.scheme() == b.scheme() && a.host() == b.host()
        && a.port(a.scheme() == "https" ? 443 : 80) == b.port(b.scheme() == "https" ? 443 : 80)
        && b.userInfo().isEmpty();
}

inline QUrl entry(const QString &text)
{
    // The invitation stays in the URL fragment. The signal endpoint never receives a query string.
    const auto input = text.trimmed();
    QUrl url(input, QUrl::StrictMode);
    const bool local = url.host() == "127.0.0.1" || url.host() == "localhost";
    static const QRegularExpression invite("^[a-zA-Z0-9_-]{32}[.][a-zA-Z0-9_-]{32}$");
    if (!url.isValid() || url.host().isEmpty() || input.contains('@') || input.contains('%')
        || !url.userInfo().isEmpty() || url.hasQuery() || url.port() == 0
        || (url.scheme() != "https" && !(local && url.scheme() == "http"))
        || (url.path() != "/app/" && !url.path().isEmpty() && url.path() != "/")
        || (url.hasFragment() && (url.path() != "/app/" || !invite.match(url.fragment()).hasMatch())))
        return {};
    url.setPath("/app/");
    return url;
}
}
