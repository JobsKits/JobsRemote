#include "Address.h"
#include <cstdio>
int main()
{
    using namespace JobsRemote;
    const QString ticket = QString(32, 'a') + '.' + QString(32, 'Z');
    const QString address = "https://remote.example:443/app/#" + ticket;
    if (entry(address).toString() != address ||
        entry(" http://127.0.0.1:4280 ").toString() != "http://127.0.0.1:4280/app/" ||
        !sameService(entry(address), QUrl("https://remote.example/demo/")) ||
        sameService(entry(address), QUrl("https://remote.example:4280/")) ||
        sameService(entry(address), QUrl("https://other.example/")) ||
        sameService(entry(address), QUrl("http://remote.example/"))) return 1;
    for (const auto *bad : {"file:///tmp/app/", "javascript:alert(1)", "http://remote.example/app/",
            "http://localhost.example/app/", "https://name@remote.example/app/", "https://remote.example/?token=x",
            "https://remote.example/app/#short", "https://remote.example:0/", "https://remote.example/x/app/",
            "https://remote.example/app/#mac.token", "https://remote.example/%61pp/"}) {
        if (!entry(bad).isEmpty()) return 2;
    }
    std::puts("17 route and origin checks passed");
}
