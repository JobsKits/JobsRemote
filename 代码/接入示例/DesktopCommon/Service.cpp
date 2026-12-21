// 读取公开配置，仅返回是否需要共享端访问密钥。不会自动打开协作或记录用户输入。
#include "Address.h"
#include <QCoreApplication>
#include <QJsonDocument>
#include <QJsonObject>
#include <QNetworkAccessManager>
#include <QNetworkReply>
#include <QTimer>
#include <iostream>

int main(int argc, char **argv)
{
    QCoreApplication app(argc, argv);
    if (app.arguments().size() != 2) {
        std::cerr << "Usage: JobsRemoteProbe <service-origin>\n";
        return 2;
    }
    const auto entry = JobsRemote::entry(app.arguments().at(1));
    if (!entry.isValid() || entry.hasFragment()) return 2;
    const auto options = entry.resolved(QUrl("/options"));
    if (!JobsRemote::sameService(entry, options)) return 2;

    QNetworkAccessManager network;
    QNetworkRequest request(options);
    request.setAttribute(QNetworkRequest::RedirectPolicyAttribute, QNetworkRequest::ManualRedirectPolicy);
    auto *reply = network.get(request);
    QTimer::singleShot(8000, reply, &QNetworkReply::abort);
    QObject::connect(reply, &QNetworkReply::finished, &app, [&] {
        const auto value = QJsonDocument::fromJson(reply->readAll()).object().value("requiresKey");
        const bool ok = reply->error() == QNetworkReply::NoError
            && reply->attribute(QNetworkRequest::HttpStatusCodeAttribute).toInt() == 200 && value.isBool();
        if (ok) std::cout << "requiresKey=" << std::boolalpha << value.toBool() << '\n';
        else std::cerr << "JobsRemote /options failed\n";
        reply->deleteLater();
        app.exit(ok ? 0 : 1);
    });
    return app.exec();
}
