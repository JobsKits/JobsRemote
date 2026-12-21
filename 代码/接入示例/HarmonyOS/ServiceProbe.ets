import { url } from '@kit.ArkTS';
import { http } from '@kit.NetworkKit';

interface ServiceOptions {
  requiresKey: boolean;
}

// 仅接受服务源地址，无需在此处传入邀请或密钥。
export async function requiresKey(origin: string): Promise<boolean> {
  let service: url.URL;
  try {
    service = url.URL.parseURL(origin);
  } catch {
    throw new Error('服务地址无效');
  }
  if (service.protocol !== 'https:' || !service.hostname || service.port === '0' ||
    service.username || service.password || service.search || service.hash || service.pathname !== '/') {
    throw new Error('请提供不带邀请的 HTTPS 服务地址');
  }
  const client = http.createHttp();
  try {
    const response = await client.request(service.origin + '/options', {
      method: http.RequestMethod.GET,
      connectTimeout: 8000,
      readTimeout: 8000,
      usingCache: false,
      expectDataType: http.HttpDataType.STRING
    });
    if (response.responseCode !== 200 || typeof response.result !== 'string') {
      throw new Error('JobsRemote /options failed');
    }
    const options = JSON.parse(response.result) as ServiceOptions;
    if (typeof options.requiresKey !== 'boolean') {
      throw new Error('服务配置无效');
    }
    return options.requiresKey;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('JobsRemote 服务请求失败');
  } finally {
    client.destroy();
  }
}
