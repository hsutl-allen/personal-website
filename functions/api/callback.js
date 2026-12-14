/*
 * 管理後台登入：第二步，GitHub 授權完成後回到這裡，換取權杖並交給管理後台視窗。
 */
function reply(status, content, origin) {
  var msg = 'authorization:github:' + status + ':' + JSON.stringify(content);
  var safe = function (v) { return JSON.stringify(v).replace(/</g, '\\x3c'); };
  var text = status === 'success' ? '登入成功，正在回到管理後台…' : '登入失敗：' + (content.message || '');
  var html = '<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><title>登入中</title></head>' +
    '<body style="background:#13233a;color:#eef3fa;font-family:sans-serif;padding:40px">' +
    '<p id="m"></p>' +
    '<script>(function () {' +
    'document.getElementById("m").textContent = ' + safe(text) + ';' +
    'var msg = ' + safe(msg) + ', origin = ' + safe(origin) + ';' +
    'if (!window.opener) return;' +
    'function receive(e) { if (e.origin !== origin) return; window.opener.postMessage(msg, origin); window.removeEventListener("message", receive, false); setTimeout(function () { window.close(); }, 400); }' +
    'window.addEventListener("message", receive, false);' +
    'window.opener.postMessage("authorizing:github", origin);' +
    '})();</script></body></html>';
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Set-Cookie': 'cms_oauth_state=; Path=/api; Max-Age=0; HttpOnly; Secure; SameSite=Lax'
    }
  });
}

export async function onRequest(context) {
  var request = context.request, env = context.env;
  var url = new URL(request.url);
  var code = url.searchParams.get('code');
  var state = url.searchParams.get('state');
  var cookie = request.headers.get('Cookie') || '';
  var saved = (cookie.match(/(?:^|;\s*)cms_oauth_state=([0-9a-f]+)/) || [])[1];

  if (!code || !state || !saved || saved !== state) {
    return reply('error', { message: '驗證逾時或無效，請回到管理後台重新登入。' }, url.origin);
  }
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    return reply('error', { message: '登入功能尚未設定完成（缺少環境變數）。' }, url.origin);
  }

  var res = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'User-Agent': 'allen-hsu-station' },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code: code,
      redirect_uri: url.origin + '/api/callback'
    })
  });
  var data = {};
  try { data = await res.json(); } catch (e) {}
  if (!data.access_token) {
    return reply('error', { message: data.error_description || '無法取得 GitHub 授權。' }, url.origin);
  }
  return reply('success', { token: data.access_token, provider: 'github' }, url.origin);
}
