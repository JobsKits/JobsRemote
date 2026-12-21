#include "Address.h"
#include <QTimer>
#include <QApplication>
#include <QDialog>
#include <QDialogButtonBox>
#include <QLabel>
#include <QLineEdit>
#include <QListView>
#include <QLocalServer>
#include <QLocalSocket>
#include <QLockFile>
#include <QMainWindow>
#include <QPushButton>
#include <QMessageBox>
#include <QStandardPaths>
#include <QVBoxLayout>
#include <QWebEngineDesktopMediaRequest>
#include <QWebEnginePage>
#include <QWebEnginePermission>
#include <QWebEngineProfile>
#include <QWebEngineSettings>
#include <QWebEngineView>

using namespace JobsRemote;

class Room final : public QWebEnginePage {
    const QUrl service;
    bool acceptNavigationRequest(const QUrl &url, NavigationType, bool main) override
    {
        return main && sameService(service, url);
    }
public:
    Room(QWebEngineProfile *profile, const QUrl &address, QWidget *parent)
        : QWebEnginePage(profile, parent), service(address.adjusted(QUrl::RemoveFragment))
    {
        settings()->setAttribute(QWebEngineSettings::JavascriptCanOpenWindows, false);
        settings()->setAttribute(QWebEngineSettings::ScreenCaptureEnabled, true);
        // Qt denies capture by default. Only a visible local window choice may grant video.
        connect(this, &QWebEnginePage::desktopMediaRequested, this, [this, parent](const auto &request) {
            if (!sameService(service, url())) return request.cancel();
            auto *dialog = new QDialog(parent);
            dialog->setAttribute(Qt::WA_DeleteOnClose);
            dialog->setWindowTitle("选择一个共享窗口");
            auto *layout = new QVBoxLayout(dialog);
            auto *note = new QLabel(service.authority() + " · 仅发送所选窗口的画面", dialog);
            note->setTextFormat(Qt::PlainText);
            layout->addWidget(note);
            auto *list = new QListView(dialog);
            list->setModel(request.windowsModel());
            list->setEditTriggers(QAbstractItemView::NoEditTriggers);
            layout->addWidget(list);
            auto *buttons = new QDialogButtonBox(dialog);
            auto *share = buttons->addButton("共享所选窗口", QDialogButtonBox::AcceptRole);
            share->setEnabled(false);
            buttons->addButton("取消", QDialogButtonBox::RejectRole);
            connect(list->selectionModel(), &QItemSelectionModel::selectionChanged, dialog,
                    [list, share] { share->setEnabled(list->selectionModel()->hasSelection()); });
            connect(buttons, &QDialogButtonBox::rejected, dialog, &QDialog::reject);
            connect(buttons, &QDialogButtonBox::accepted, dialog, &QDialog::accept);
            connect(dialog, &QDialog::finished, this, [this, list, request](int result) {
                const auto selected = list->selectionModel()->selectedIndexes();
                if (result == QDialog::Accepted && selected.size() == 1 && sameService(service, url()))
                    request.selectWindow(selected.first());
                else request.cancel();
            });
            connect(this, &QWebEnginePage::loadStarted, dialog, &QDialog::reject);
            dialog->resize(480, 340);
            dialog->open();
        });
        connect(this, &QWebEnginePage::permissionRequested, this, [this, parent](QWebEnginePermission permission) {
            if (sameService(service, permission.origin()) &&
                permission.permissionType() == QWebEnginePermission::PermissionType::DesktopVideoCapture &&
                QMessageBox::question(parent, "确认画面共享", "允许 " + service.authority() + " 请求共享窗口画面？",
                    QMessageBox::Yes | QMessageBox::No, QMessageBox::No) == QMessageBox::Yes)
                permission.grant();
            else permission.deny();
        });
    }
};

int main(int argc, char **argv)
{
#if defined(Q_OS_LINUX)
    if (qEnvironmentVariableIsEmpty("DISPLAY") && qEnvironmentVariableIsEmpty("WAYLAND_DISPLAY")) {
        fputs("JobsRemote requires a graphical Wayland or X11 desktop.\n", stderr);
        return 2;
    }
#endif
    QApplication app(argc, argv);
    app.setApplicationName("JobsRemote");
    const auto socketName = QStringLiteral("JobsRemote-") + qEnvironmentVariable("USER", qEnvironmentVariable("USERNAME"));
    QLockFile lock(QStandardPaths::writableLocation(QStandardPaths::TempLocation) + '/' + socketName + ".lock");
    QLocalServer server;
    if (!lock.tryLock()) {
        QLocalSocket client;
        client.connectToServer(socketName);
        return client.waitForConnected(1500) ? 0 : 1;
    }
    QLocalServer::removeServer(socketName);
    server.setSocketOptions(QLocalServer::UserAccessOption);
    if (!server.listen(socketName)) return 1;
    QMainWindow window;
    window.setWindowTitle(QStringLiteral("JobsRemote · " JR_PLATFORM));
    auto *body = new QWidget(&window);
    auto *stack = new QVBoxLayout(body);
    auto *bar = new QHBoxLayout;
    auto *input = new QLineEdit(body);
    input->setPlaceholderText("粘贴可信的 HTTPS 服务地址或邀请链接");
    input->setMaxLength(1024);
    input->setClearButtonEnabled(true);
    input->setAccessibleName("服务地址或邀请链接");
    auto *action = new QPushButton("打开协作", body);
    auto *note = new QLabel("先确认服务域名，再核对邀请双方显示的数字。\n本机调试可输入 http://127.0.0.1:4280/app/", body);
    note->setAlignment(Qt::AlignCenter);
    note->setWordWrap(true);
    bar->addWidget(input);
    bar->addWidget(action);
    stack->addLayout(bar);
    stack->addWidget(note, 1);
    QWebEngineView *view = nullptr;
    QWebEngineProfile *profile = nullptr;
    QObject::connect(input, &QLineEdit::returnPressed, action, &QPushButton::click);
    QObject::connect(action, &QPushButton::clicked, &window, [&] {
        if (view) {
            delete view;
            view = nullptr;
            delete profile;
            profile = nullptr;
            input->clear();
            input->setReadOnly(false);
            input->setFocus();
            action->setText("打开协作");
            note->setText("本次会话已关闭。再次加入需要新的邀请。");
            note->show();
            return;
        }
        const QUrl address = entry(input->text());
        if (address.isEmpty()) {
            note->setText("地址无效。请使用 HTTPS 服务地址或完整的 /app/ 邀请链接。");
            return;
        }
        input->setText(address.adjusted(QUrl::RemoveFragment).toString());
        input->setReadOnly(true);
        action->setText("退出会话");
        note->hide();
        profile = new QWebEngineProfile(&app);
        view = new QWebEngineView(body);
        view->setContextMenuPolicy(Qt::NoContextMenu);
        view->setPage(new Room(profile, address, view));
        stack->addWidget(view, 1);
        QObject::connect(view, &QWebEngineView::loadFinished, view, [note](bool ok) {
            note->setText("无法打开服务，请核对网络、证书与地址后退出重试。");
            note->setVisible(!ok);
        });
        view->load(address);
    });
    window.setCentralWidget(body);
    window.resize(1050, 740);
    window.show();
    QObject::connect(&server, &QLocalServer::newConnection, &window, [&] {
        if (auto *client = server.nextPendingConnection()) client->deleteLater();
        if (window.isMinimized()) window.showNormal();
        window.raise();
        window.activateWindow();
    });
    if (app.arguments().contains("--smoke")) {
        // The optional smoke probe accepts only a loopback port. Never pass invitation URLs on the command line.
        const int port = qEnvironmentVariableIntValue("JR_TEST_PORT");
        if (port < 1 || port > 65535) return 2;
        input->setText("http://127.0.0.1:" + QString::number(port) + "/app/");
        action->click();
        if (!view || !profile->isOffTheRecord()) return 3;
        QTimer::singleShot(18000, &app, [&] { app.exit(4); });
        QObject::connect(view, &QWebEngineView::loadFinished, &window, [&](bool ok) {
            if (!ok) return app.exit(5);
            view->page()->runJavaScript(
                "typeof document.getElementById('practice')?.onclick === 'function' && "
                "typeof RTCPeerConnection === 'function' && typeof WebAssembly === 'object'",
                [&](const QVariant &result) {
                    const bool ready = result.toBool() && window.isVisible() && view->isVisible();
                    QTimer::singleShot(0, &app, [&, ready] {
                        action->click();
                        app.exit(ready && !view && !profile && input->text().isEmpty() ? 0 : 6);
                    });
                });
        });
    }
    return app.exec();
}
