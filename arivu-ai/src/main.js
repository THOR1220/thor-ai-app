import './style.css';

const app = document.querySelector('#app');
app.innerHTML = `
  <main class="shell">
    <header class="topbar">
      <div class="brandmark">அ</div>
      <div><h1>அறிவு AI</h1><p>அப்பாவுக்கான தமிழ் அறிவுத் துணை</p></div>
      <button class="icon-btn" id="history" aria-label="உரையாடல் வரலாறு">◷</button>
    </header>

    <section class="welcome" id="welcome">
      <div class="hello">வணக்கம் அப்பா!</div>
      <h2>இன்று என்ன தெரிந்துகொள்ள விரும்புகிறீர்கள்?</h2>
      <p>கேள்வி கேளுங்கள், படம் அனுப்புங்கள் அல்லது ஒரு காணொளியைப் பகிருங்கள்.</p>
      <div class="quick-grid">
        <button class="quick" data-prompt="இந்தச் செய்தி உண்மையா?">📰<span>செய்தி உண்மையா?</span></button>
        <button class="quick" data-prompt="இந்தப் படத்தில் என்ன இருக்கிறது?">📷<span>படத்தை விளக்கு</span></button>
        <button class="quick" data-prompt="இதை எளிய தமிழில் விளக்குங்கள்">💡<span>எளிய விளக்கம்</span></button>
        <button class="quick" data-prompt="இன்றைய முக்கியச் செய்திகள் என்ன?">🌏<span>இன்றைய செய்திகள்</span></button>
      </div>
    </section>

    <section class="messages" id="messages" aria-live="polite"></section>

    <section class="attachment" id="attachment" hidden>
      <span id="attachment-name"></span><button id="remove-file" aria-label="நீக்கு">×</button>
    </section>
    <div class="composer">
      <div class="tools">
        <button class="tool" id="camera" title="படம் எடு">📷</button>
        <button class="tool" id="files" title="கோப்பு அல்லது காணொளி">＋</button>
        <button class="tool" id="mic" title="குரலில் பேசு">🎙️</button>
      </div>
      <textarea id="question" rows="1" placeholder="அப்பா, இங்கே கேள்வியை எழுதுங்கள்..." aria-label="கேள்வி"></textarea>
      <button class="send" id="send" aria-label="அனுப்பு">➤</button>
    </div>
    <footer>உருவாக்கியவர்: MR.B THAMARAISELVAN</footer>
    <input id="camera-input" type="file" accept="image/*" capture="environment" hidden />
    <input id="file-input" type="file" accept="image/*,video/*,.pdf,.txt" hidden />
  </main>`;

const $ = (id) => document.getElementById(id);
let selectedFile = null;
let recognition = null;

function addMessage(text, who='user') {
  const el = document.createElement('div');
  el.className = 'bubble ' + who;
  el.textContent = text;
  $('messages').append(el);
  el.scrollIntoView({behavior:'smooth',block:'end'});
}

function setFile(file) {
  selectedFile = file || null;
  $('attachment').hidden = !selectedFile;
  $('attachment-name').textContent = selectedFile ? selectedFile.name : '';
}

$('camera').onclick = () => $('camera-input').click();
$('files').onclick = () => $('file-input').click();
$('camera-input').onchange = e => setFile(e.target.files?.[0]);
$('file-input').onchange = e => setFile(e.target.files?.[0]);
$('remove-file').onclick = () => setFile(null);

async function send(text) {
  const question = (text ?? $('question').value).trim();
  if (!question && !selectedFile) return;
  addMessage(question || 'இந்தக் கோப்பைப் பாருங்கள்.');
  if (selectedFile) addMessage('இணைக்கப்பட்டது: ' + selectedFile.name, 'meta');
  $('question').value = '';
  const notice = 'அப்பா, அறிவு AI சேவையை இன்னும் இணைக்கவில்லை. கேள்வி, குரல், படம் மற்றும் காணொளி அனுப்பும் திரை தயாராகிறது. AI பதில்களைப் பெற பாதுகாப்பான சேவையக இணைப்பு அமைக்க வேண்டும்.';
  addMessage(notice, 'assistant');
  setFile(null);
}
$('send').onclick = () => send();
$('question').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
});
document.querySelectorAll('.quick').forEach(b => b.onclick = () => send(b.dataset.prompt));

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = 'ta-IN';
  recognition.interimResults = false;
  recognition.onresult = e => { $('question').value = e.results[0][0].transcript; };
  recognition.onerror = () => addMessage('குரல் உள்ளீடு இந்தச் சாதனத்தில் கிடைக்கவில்லை. விசைப்பலகையைப் பயன்படுத்தலாம்.', 'meta');
  $('mic').onclick = () => { try { recognition.start(); } catch {} };
} else {
  $('mic').onclick = () => addMessage('இந்தச் சாதனத்தில் தமிழ் குரல் உள்ளீடு கிடைக்கவில்லை. Gboard குரல் அல்லது கையெழுத்து உள்ளீட்டைப் பயன்படுத்தலாம்.', 'meta');
}

$('history').onclick = () => addMessage('இந்தச் செயலியின் உரையாடல் வரலாறு வசதி அடுத்த கட்டத்தில் சேர்க்கப்படும்.', 'meta');

// Shared files/links are routed to this app through Android share intents in the native Android layer.
window.addEventListener('appUrlOpen', event => {
  if (event.url) $('question').value = event.url;
});
