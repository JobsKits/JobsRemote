import { webview } from '@kit.ArkWeb';
import { url } from '@kit.ArkTS';

@Entry
@Component
struct Index {
  @State input: string = '';
  @State address: string = '';
  @State note: string = '仅加入你信任的服务，连接前请与对方核对数字。';
  @StorageLink('closeSession') @Watch('leave') closed: number = 0;
  private controller: webview.WebviewController = new webview.WebviewController();
  private origin: string = '';

  private leave(): void {
    this.address = '';
    this.input = '';
    this.origin = '';
    this.note = '已退出。再次加入需要新的邀请。';
  }

  private open(): void {
    const raw = this.input.trim();
    this.note = '请核对 HTTPS 服务地址或完整的 /app/ 邀请链接。';
    try {
      if (raw.includes('%') || raw.includes('\\') || raw.includes('@') || raw.includes('?')) {
        return;
      }
      const target = url.URL.parseURL(raw);
      const invite = /^[a-zA-Z0-9_-]{32}[.][a-zA-Z0-9_-]{32}$/;
      if (target.protocol !== 'https:' || !target.hostname || target.port === '0' ||
        (target.pathname !== '/' && target.pathname !== '/app/') ||
        (raw.includes('#') && (target.pathname !== '/app/' || !invite.test(target.hash.substring(1))))) {
        return;
      }
      this.origin = target.origin;
      this.input = '';
      this.address = this.origin + '/app/' + target.hash;
    } catch {
      return;
    }
  }

  private allowed(target: string): boolean {
    try {
      const parsed = url.URL.parseURL(target);
      return parsed.origin === this.origin && parsed.username === '' && parsed.password === '';
    } catch {
      return false;
    }
  }

  build() {
    Column({ space: 14 }) {
      Text('JobsRemote')
        .fontSize(24)
        .fontWeight(FontWeight.Bold)
        .fontColor($r('app.color.note'))
      if (this.address.length === 0) {
        TextInput({ text: this.input, placeholder: 'HTTPS 服务地址或邀请链接' })
          .type(InputType.Normal)
          .enableAutoFill(false)
          .onChange((value: string) => { this.input = value; })
        Button('打开协作')
          .width('100%')
          .onClick(() => this.open())
        Text(this.note)
          .fontColor($r('app.color.note'))
      } else {
        Row({ space: 12 }) {
          Text(this.origin)
            .layoutWeight(1)
            .fontColor($r('app.color.note'))
          Button('退出会话').onClick(() => this.leave())
        }
        Web({ src: this.address, controller: this.controller, incognitoMode: true })
          .layoutWeight(1)
          .javaScriptAccess(true)
          .fileAccess(false)
          .onLoadIntercept((event: OnLoadInterceptEvent) => {
            return event.data.isMainFrame() && !this.allowed(event.data.getRequestUrl());
          })
          .onPermissionRequest((event: OnPermissionRequestEvent) => event.request.deny())
          .onErrorReceive((event: OnErrorReceiveEvent) => {
            if (event.request.isMainFrame()) {
              this.leave();
              this.note = '无法打开服务，请核对网络、地址与证书。';
            }
          })
      }
    }
    .padding(16)
    .height('100%')
    .width('100%')
    .backgroundColor($r('app.color.background'))
  }
}
