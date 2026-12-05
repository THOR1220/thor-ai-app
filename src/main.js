import { createClient } from '@supabase/supabase-js';
import { App } from '@capacitor/app';
import './style.css';

const SUPABASE_URL = 'https://clbfsrjkfntohjwtazuh.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_CkmUAc1rCXvK3Ae-217sQg_CFZEhq0D';
const FUNCTION_URL = `${SUPABASE_URL}/functions/v1/council`;
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const app = document.querySelector('#app');
let currentSession = null;
let activeDiscussionId = null;
let messages = [];
let sending = false;

const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

function savedKey() { return currentSession?.user?.id ? `thor-chat-${currentSession.user.id}` : null; }
function restoreChat() {
  const key = savedKey();
  if (key) localStorage.removeItem(key);
  activeDiscussionId = null;
  messages = [];
}
function persistChat() {
  // Keep chats in memory only; the close handler clears server history.
}

function renderAuth() {
  app.innerHTML = `
    <main class="auth-wrap">
      <section class="auth-card">
        <img class="auth-logo" src="./thor-logo.webp" alt="THOR" />
        <p class="eyebrow">THE STORM AWAKENS</p>
        <h1>THOR <span>AI</span></h1>
        <p class="muted">Sign in to access your private AI assistant.</p>
        <form id="authForm">
          <label for="email">Email</label>
          <input id="email" type="email" autocomplete="username" required placeholder="you@example.com" />
          <label for="password">Password</label>
          <input id="password" type="password" autocomplete="current-password" required placeholder="Your password" />
          <button class="primary full" id="authSubmit" type="submit">Sign in</button>
        </form>
        <p id="authStatus" class="status" role="status"></p>
        <p class="tiny">THOR AI accounts are managed securely by Supabase.</p>
      </section>
    </main>`;
  document.querySelector('#authForm').onsubmit = async event => {
    event.preventDefault();
    const submit = document.querySelector('#authSubmit');
    const status = document.querySelector('#authStatus');
    submit.disabled = true;
    status.textContent = 'Authenticating…';
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: document.querySelector('#email').value.trim(),
        password: document.querySelector('#password').value
      });
      if (error) throw error;
      currentSession = data.session;
      restoreChat();
      renderChat();
    } catch (error) {
      status.textContent = error.message || 'Could not sign in. Please try again.';
    } finally { submit.disabled = false; }
  };
}

async function apiCall(payload) {
  if (!currentSession?.access_token) throw new Error('Your session expired. Please sign in again.');
  const response = await fetch(FUNCTION_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${currentSession.access_token}` },
    body: JSON.stringify(payload)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

function renderChat() {
  app.innerHTML = `
    <div class="shell">
      <aside class="sidebar">
        <div class="brand"><img class="brand-mark" src="./thor-logo.webp" alt="" /><div><strong>THOR AI</strong><small>GOD OF THUNDER</small></div></div>
        <button class="new-chat" id="newChat">＋ New chat</button>
        <div class="side-note"><span class="dot"></span> Secure account session</div>
        <div class="sidebar-bottom">
          <div class="profile-name">MR.THAMARAiSELVAN B</div>
          <div class="profile-title">GOD THOR</div>
          <div class="user-email">${escapeHtml(currentSession.user.email || 'Signed in')}</div>
          <button class="ghost" id="signOut">Sign out</button>
        </div>
      </aside>
      <main class="main">
        <header class="topbar">
          <div class="engine-heading"><span class="online-dot"></span><strong>THOR ENGINE</strong><span class="muted top-caption" id="engineStatus">ONLINE</span></div>
          <div class="engine-pair"><span class="provider-chip">GEMINI</span><span class="pair-plus">+</span><span class="provider-chip">OPENROUTER</span></div>
        </header>
        <section class="conversation" id="conversation">
          <div class="welcome" id="welcome">
            <img class="welcome-mark" src="./thor-logo.webp" alt="THOR" />
            <p class="eyebrow">DUAL-ENGINE INTELLIGENCE</p>
            <h2>COMMAND THE<br/><span>STORM.</span></h2>
            <p class="muted">Gemini and OpenRouter work together to answer your questions.</p>
            <div class="suggestions">
              <button class="suggestion">Explain a difficult topic simply</button>
              <button class="suggestion">Help me build an app</button>
              <button class="suggestion">Review my code</button>
            </div>
          </div>
          <div id="messageList" class="message-list"></div>
        </section>
        <div class="composer-wrap">
          <div class="composer">
            <textarea id="prompt" rows="1" placeholder="Message THOR AI…" aria-label="Message"></textarea>
            <button id="send" class="send" aria-label="Send message">ϟ</button>
          </div>
          <div class="composer-foot"><span id="status">Gemini + OpenRouter · Unified engine</span><span>AI can make mistakes. Check important information.</span></div>
        </div>
      </main>
    </div>`;
  document.querySelector('#newChat').onclick = () => { activeDiscussionId = null; messages = []; persistChat(); drawMessages(); };
  document.querySelector('#signOut').onclick = async () => {
    await supabase.auth.signOut(); currentSession = null; activeDiscussionId = null; messages = []; renderAuth();
  };
  document.querySelector('#send').onclick = sendMessage;
  const prompt = document.querySelector('#prompt');
  prompt.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage(); }
  });
  document.querySelectorAll('.suggestion').forEach(button => button.onclick = () => { prompt.value = button.textContent; prompt.focus(); });
  drawMessages();
}

function setStatus(message, engine = null) {
  const status = document.querySelector('#status');
  const engineStatus = document.querySelector('#engineStatus');
  if (status) status.textContent = message;
  if (engineStatus && engine) engineStatus.textContent = engine;
}
function renderMarkdown(value) {
  const blocks = [];
  let html = escapeHtml(String(value)).replace(/\x60{3}(\w*)\n([\s\S]*?)\x60{3}/g, (_match, language, code) => {
    const token = "@@CODE" + blocks.length + "@@";
    blocks.push('<pre class="code-block"><code>' + code.trim() + '</code></pre>');
    return token;
  });
  html = html
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>')
    .replace(/\x60([^\x60]+)\x60/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^ )]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/\n/g, '<br>');
  blocks.forEach((block, index) => { html = html.replace("@@CODE" + index + "@@", block); });
  return html;
}

function drawMessages() {
  const list = document.querySelector('#messageList');
  const welcome = document.querySelector('#welcome');
  if (!list) return;
  welcome.style.display = messages.length ? 'none' : 'block';
  list.innerHTML = messages.map(message => `
    <article class="message ${message.role === 'user' ? 'user' : 'assistant'}">
      <div class="avatar">${message.role === 'user' ? 'A' : '<img src="./thor-logo.webp" alt="" />'}</div>
      <div class="bubble"><div class="message-label">${message.role === 'user' ? 'ADMIN' : 'THOR AI'}</div><div class="message-text">${renderMarkdown(message.content)}</div>${message.meta ? `<div class="message-meta">${escapeHtml(message.meta)}</div>` : ''}</div>
    </article>`).join('');
  const conversation = document.querySelector('#conversation');
  conversation.scrollTop = conversation.scrollHeight;
}

async function sendMessage() {
  if (sending) return;
  const input = document.querySelector('#prompt');
  const prompt = input.value.trim();
  if (!prompt) return;
  sending = true;
  input.value = '';
  messages.push({ role: 'user', content: prompt });
  const placeholder = { role: 'assistant', content: 'Gemini and OpenRouter are analysing your request…' };
  messages.push(placeholder);
  drawMessages();
  const send = document.querySelector('#send');
  send.disabled = true;
  setStatus('Both AI providers are working…', 'PROCESSING');
  try {
    const data = await apiCall({ prompt, ...(activeDiscussionId ? { session_id: activeDiscussionId } : {}) });
    activeDiscussionId = data.session_id || activeDiscussionId;
    const responders = Array.isArray(data.responded_providers) ? data.responded_providers : [];
    const failed = Array.isArray(data.failed_providers) ? data.failed_providers : [];
    const meta = (responders.length
      ? `Responded: ${responders.join(' + ')}${failed.length ? ` · Unavailable: ${failed.join(', ')}` : ''}`
      : 'Provider status unavailable') + (data.web_search_used ? ' · Live web search' : '');
    messages[messages.length - 1] = { role: 'assistant', content: data.response || 'No response text was returned.', meta };
    persistChat();
    setStatus(meta, failed.length ? 'PARTIAL' : 'ONLINE');
  } catch (error) {
    messages[messages.length - 1] = { role: 'assistant', content: `I couldn't complete that request: ${error.message}`, meta: 'No successful AI response was returned.' };
    persistChat();
    setStatus('Request failed. Please try again.', 'ERROR');
  } finally {
    sending = false;
    send.disabled = false;
    drawMessages();
  }
}

// On Android, clear the current conversation as soon as the app leaves the foreground.
App.addListener('appStateChange', async ({ isActive }) => {
  if (isActive) return;
  const key = savedKey();
  if (key) localStorage.removeItem(key);
  activeDiscussionId = null;
  messages = [];
  drawMessages();
  if (!currentSession?.access_token) return;
  try {
    await fetch(FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${currentSession.access_token}`
      },
      body: JSON.stringify({ action: 'clear_history' })
    });
  } catch (error) {
    console.warn('Could not confirm server history cleanup while app was backgrounded.', error);
  }
}).catch(error => console.warn('Native app lifecycle listener unavailable.', error));

window.addEventListener('beforeunload', () => {
  const key = savedKey();
  if (key) localStorage.removeItem(key);
  if (currentSession?.access_token) {
    fetch(FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${currentSession.access_token}` },
      body: JSON.stringify({ action: 'clear_history' }),
      keepalive: true
    }).catch(() => {});
  }
});

supabase.auth.getSession().then(({ data }) => {
  currentSession = data.session;
  if (currentSession) { restoreChat(); renderChat(); } else renderAuth();
});
supabase.auth.onAuthStateChange((_event, session) => {
  if (session && !currentSession) { currentSession = session; restoreChat(); renderChat(); }
});
