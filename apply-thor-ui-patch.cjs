const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(process.argv[2] || '.');
const mainFile = path.join(root, 'src', 'main.js');
const cssFile = path.join(root, 'src', 'style.css');
const electronFile = path.join(root, 'electron', 'main.cjs');
const preloadFile = path.join(root, 'electron', 'preload.cjs');
let main = fs.readFileSync(mainFile, 'utf8');
main = main.replace(/        <div class="tabs">[\s\S]*?<\/div>\n/, '');
const authStart = main.indexOf("  let mode = 'login';");
const authEnd = main.indexOf('\n}\n\nasync function apiCall', authStart);
if (authStart < 0 || authEnd < 0) throw new Error('Could not locate sign-in handler');
const auth = [
"  const submit = document.querySelector('#authSubmit');",
"  document.querySelector('#authForm').onsubmit = async e => {",
"    e.preventDefault();",
"    const email = document.querySelector('#email').value.trim();",
"    const password = document.querySelector('#password').value;",
"    const status = document.querySelector('#authStatus');",
"    submit.disabled = true;",
"    status.textContent = 'Signing in…';",
"    try {",
"      const result = await supabase.auth.signInWithPassword({ email, password });",
"      if (result.error) throw result.error;",
"      currentSession = result.data.session;",
"      restoreChat();",
"      renderChat();",
"    } catch (err) {",
"      status.textContent = err.message || 'Could not sign in. Please try again.';",
"    } finally {",
"      submit.disabled = false;",
"    }",
"  };"
].join('\n');
main = main.slice(0, authStart) + auth + main.slice(authEnd);
const modelsStart = main.indexOf('async function loadModels()');
const renderStart = main.indexOf('function renderChat()', modelsStart);
if (modelsStart < 0 || renderStart < 0) throw new Error('Could not locate model selector logic');
main = main.slice(0, modelsStart) + main.slice(renderStart);
main = main.replace('<div><strong>THOR AI</strong><small>DOOMSDAY INTELLIGENCE</small></div>',
  '<div><strong>THOR AI</strong><small>THOR ENGINE</small></div>');
main = main.replace(
  "<div class=\"user-email\">\${escapeHtml(currentSession.user.email || 'Signed in')}</div>",
  "<div class=\"profile-name\">MR.THAMARAiSELVAN B</div><div class=\"user-email\">\${escapeHtml(currentSession.user.email || 'ADMIN')}</div>"
);
const topbarStart = main.indexOf('        <header class="topbar">');
const topbarEnd = main.indexOf('        <section class="conversation" id="conversation">', topbarStart);
if (topbarStart < 0 || topbarEnd < 0) throw new Error('Could not locate old top header');
const controls = [
'        <div class="drag-strip" aria-hidden="true"></div>',
'        <div class="window-controls" id="windowControls" aria-label="Window controls">',
'          <button type="button" id="minimizeWindow" aria-label="Minimize">−</button>',
'          <button type="button" id="closeWindow" aria-label="Close">×</button>',
'        </div>',
''
].join('\n');
main = main.slice(0, topbarStart) + controls + main.slice(topbarEnd);
const providerStart = main.indexOf("  document.querySelector('#provider').value = provider;");
const newChatStart = main.indexOf("  document.querySelector('#newChat').onclick", providerStart);
if (providerStart < 0 || newChatStart < 0) throw new Error('Could not locate provider/model UI handlers');
const windowHandlers = [
"  const minimizeWindow = document.querySelector('#minimizeWindow');",
"  const closeWindow = document.querySelector('#closeWindow');",
"  if (!window.thorWindow) document.querySelector('#windowControls').remove();",
"  else {",
"    minimizeWindow.onclick = () => window.thorWindow.minimize();",
"    closeWindow.onclick = () => window.thorWindow.close();",
"  }",
""
].join('\n');
main = main.slice(0, providerStart) + windowHandlers + main.slice(newChatStart);
main = main.replace('  loadModels();\n', '');
main = main.replace("m.role === 'user' ? 'YOU' : 'THOR AI'", "m.role === 'user' ? 'YOU' : 'ADMIN'");
main = main.replace('placeholder="Message THOR AI…"', 'placeholder="Message ADMIN…"');
fs.writeFileSync(mainFile, main);
let electron = fs.readFileSync(electronFile, 'utf8');
electron = electron.replace(
  "const { app, BrowserWindow, Menu, shell } = require('electron');",
  "const { app, BrowserWindow, Menu, shell, ipcMain } = require('electron');"
);
electron = electron.replace('      sandbox: true',
  "      sandbox: true,\n      preload: path.join(__dirname, 'preload.cjs')");
electron = electron.replace('  Menu.setApplicationMenu(null);',
  "  Menu.setApplicationMenu(null);\n  ipcMain.on('thor-window-minimize', event => BrowserWindow.fromWebContents(event.sender)?.minimize());\n  ipcMain.on('thor-window-close', event => BrowserWindow.fromWebContents(event.sender)?.close());");
fs.writeFileSync(electronFile, electron);
fs.writeFileSync(preloadFile, [
"const { contextBridge, ipcRenderer } = require('electron');",
"contextBridge.exposeInMainWorld('thorWindow', {",
"  minimize: () => ipcRenderer.send('thor-window-minimize'),",
"  close: () => ipcRenderer.send('thor-window-close')",
"});",
""
].join('\n'));
const css = [
'/* THOR desktop refresh: deep green atmosphere, gold insignia. */',
':root{--green:#ffd34d;--green2:#dca900;--muted:#a9c4ad;--panel:#07140e;--line:#285337}',
"body{background:linear-gradient(120deg,rgba(0,18,8,.78),rgba(0,12,5,.58)),url('/assets/thor-background.jpg') center/cover fixed no-repeat,#001508}",
'.mark,.welcome-mark,.brand-mark,.avatar{border-color:#ffd34d;box-shadow:inset 0 0 20px #ffd34d24,0 0 22px #ffd34d20}',
'.brand-mark,.welcome-mark,.mark{background:#07120d}',
'.brand small,.eyebrow,.message-label{color:#ffd34d}',
'.welcome h2 span,.auth-card h1 span{color:#ffd34d;text-shadow:0 0 18px #ffd34d60}',
'.send,.primary{background:linear-gradient(145deg,#ffe27a,#d9a400);color:#101006;border-color:#ffe27a;box-shadow:0 0 18px #ffd34d35}',
'.sidebar{background:linear-gradient(180deg,#061b0df2,#020b05f7);border-color:#285337}',
'.topbar{display:none}',
'.main{overflow:hidden}',
'.drag-strip{position:absolute;z-index:5;left:0;right:88px;top:0;height:30px;-webkit-app-region:drag}',
'.window-controls{position:absolute;z-index:10;right:12px;top:8px;display:flex;gap:6px;-webkit-app-region:no-drag}',
'.window-controls button{width:30px;height:25px;border:1px solid #8d762d;background:#07150d;color:#ffe27a;border-radius:3px;font-size:18px;line-height:1}',
'.window-controls button:hover{background:#4a3810}',
'.conversation{padding-top:35px}',
'.profile-name{font:700 10px Orbitron,sans-serif;letter-spacing:.6px;color:#ffd34d;margin-bottom:8px}',
'button,input,textarea,select,.sidebar,.conversation,.composer-wrap{-webkit-app-region:no-drag}',
'@media(max-width:700px){.drag-strip,.window-controls{display:none}.conversation{padding-top:20px}}',
''
].join('\n');
fs.appendFileSync(cssFile, css);

// Mobile portrait layout, rotated Thor background, and circular logo treatment.
fs.appendFileSync(cssFile, [
  'html,body{min-height:100%;margin:0}',
  'body{position:relative;isolation:isolate;background:#001508!important}',
  "body::before{content:'';position:fixed;z-index:0;inset:-28%;pointer-events:none;background:url('/assets/thor-background.jpg') center center/cover no-repeat;transform:rotate(90deg) scale(1.12);transform-origin:center center}",
  '.shell{position:relative;z-index:1}',
  '@media(max-width:900px){aside,.sidebar,[class*="sidebar"],[class*="side-bar"]{display:none!important;visibility:hidden!important;width:0!important;min-width:0!important;max-width:0!important;flex:0 0 0!important}.shell,.app-shell,.app-layout,#app{display:flex!important;flex-direction:column!important;width:100vw!important;max-width:100vw!important;height:100dvh!important;min-height:100dvh!important;margin:0!important}.main,main,[class*="main-content"]{display:flex!important;flex:1 1 auto!important;width:100%!important;max-width:100%!important;min-width:0!important;height:100dvh!important;min-height:100dvh!important}.composer-wrap{width:100%!important;max-width:none!important}.conversation{width:100%!important;max-width:none!important;padding-left:14px!important;padding-right:14px!important}}',
  '.brand-mark,.welcome-mark,.mark,.avatar,.app-logo,.logo,.brand-logo{border-radius:50%!important;overflow:hidden!important;aspect-ratio:1/1}',
  '.brand-mark img,.welcome-mark img,.mark img,.avatar img,.app-logo img,.logo img,.brand-logo img,.brand img[alt*=logo i],img.app-icon,img.logo{display:block;width:100%;height:100%;aspect-ratio:1/1;object-fit:cover;border-radius:50%!important}',
  '.brand-mark,.welcome-mark,.mark,.app-logo,.logo,.brand-logo{display:grid;place-items:center}',
  ".brand-mark,.welcome-mark,.mark,.app-logo,.logo,.brand-logo{background-image:url('/assets/thor-logo.png');background-position:center;background-size:cover;background-repeat:no-repeat}",
  '@media (max-width:700px){html,body,#app{width:100%;min-height:100dvh;overflow-x:hidden}body::before{inset:-35%;transform:rotate(90deg) scale(1.2)}.app,.shell,.layout{min-height:100dvh;max-height:none;width:100%;border-radius:0}.main,.conversation{min-height:0}.conversation{padding-bottom:env(safe-area-inset-bottom,0px)}}',
  ''
].join('\n'));
console.log('THOR UI patch applied successfully.');
