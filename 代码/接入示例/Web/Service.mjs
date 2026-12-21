// 同源宿主在用户决定是否打开协作页前读取公开配置。
export async function remoteService(origin = location.origin) {
  const base = new URL(origin);
  if ((base.protocol !== 'https:' && !(base.protocol === 'http:' &&
        ['127.0.0.1', 'localhost'].includes(base.hostname))) ||
      base.username || base.password || base.search || base.hash ||
      !['/', '/app/'].includes(base.pathname)) {
    throw new TypeError('请提供服务地址，不带密钥、查询参数或邀请');
  }
  const response = await fetch(new URL('/options', base.origin), {
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
  });
  if (response.status !== 200) throw new Error(`JobsRemote HTTP ${response.status}`);
  const options = await response.json();
  if (typeof options.requiresKey !== 'boolean') throw new TypeError('服务配置无效');
  return { entry: new URL('/app/', base.origin), requiresKey: options.requiresKey };
}
