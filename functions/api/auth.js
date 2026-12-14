/*
 * 管理後台登入：第一步，把使用者導向 GitHub 授權頁面。
 * 需要在 Cloudflare Pages 設定環境變數 GITHUB_CLIENT_ID 與 GITHUB_CLIENT_SECRET。
 */
export async function onRequest(context) {
  var env = context.env;
  var url = new URL(context.request.url);
  if (!env.GITHUB_CLIENT_ID) {
    return new Response('登入功能尚未設定：缺少 GITHUB_CLIENT_ID 環境變數。', {
      status: 500,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
  var bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  var state = Array.from(bytes, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  var target = 'https://github.com/login/oauth/authorize' +
    '?client_id=' + encodeURIComponent(env.GITHUB_CLIENT_ID) +
    '&redirect_uri=' + encodeURIComponent(url.origin + '/api/callback') +
    '&scope=' + encodeURIComponent('public_repo,read:user') +
    '&state=' + state;
  return new Response(null, {
    status: 302,
    headers: {
      'Location': target,
      'Set-Cookie': 'cms_oauth_state=' + state + '; Path=/api; Max-Age=600; HttpOnly; Secure; SameSite=Lax',
      'Cache-Control': 'no-store'
    }
  });
}
