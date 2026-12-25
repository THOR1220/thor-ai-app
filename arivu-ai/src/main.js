import './style.css';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor, registerPlugin } from '@capacitor/core';

const ArivuBridge = registerPlugin('ArivuBridge');
const app = document.querySelector('#app');
app.innerHTML = `
<main class="shell">
<header class="topbar"><div class="brandmark"><img src="/assets/kubera-logo.png" alt="அ" onerror="this.remove();this.parentElement.textContent='அ';" /></div><div><h1>அறிவு AI</h1><p>அப்பாவுக்கான தமிழ் அறிவுத் துணை</p></div><button class="icon-btn" id="settings" aria-label="அமைப்புகள்">⚙</button></header>
<section class="welcome" id="welcome"><div class="hello">வணக்கம் அப்பா!</div><h2>இன்று என்ன தெரிந்துகொள்ள விரும்புகிறீர்கள்?</h2><p>தமிழில் கேளுங்கள். படம், காணொளி அல்லது செய்தியைப் பகிர்ந்து விளக்கம் பெறுங்கள்.</p><div class="quick-grid">
<button class="quick" data-prompt="இந்தச் செய்தி உண்மையா?">📰<span>செய்தி உண்மையா?</span></button>
<button class="quick" data-prompt="இந்தப் படத்தில் என்ன இருக்கிறது?">📷<span>படத்தை விளக்கு</span></button>
<button class="quick" data-prompt="இதை எளிய தமிழில் விளக்குங்கள்">💡<span>எளிய விளக்கம்</span></button>
<button class="quick" data-prompt="இன்றைய முக்கியச் செய்திகள் என்ன?">🌏<span>இன்றைய செய்திகள்</span></button>
</div></section>
<section class="messages" id="messages" aria-live="polite"></section>
<section class="attachment" id="attachment" hidden><span id="attachment-name"></span><button id="remove-file" aria-label="நீக்கு">×</button></section>
<div class="composer"><div class="tools"><button class="tool" id="camera" title="படம் எடு">📷</button><button class="tool" id="files" title="கோப்பு அல்லது காணொளி">＋</button><button class="tool" id="mic" title="குரலில் பேசு">🎙️</button></div><textarea id="question" rows="1" placeholder="அப்பா, இங்கே கேள்வியை எழுதுங்கள்..." aria-label="கேள்வி"></textarea><button class="send" id="send" aria-label="அனுப்பு">➤</button></div>
<footer>உருவாக்கியவர்: MR.B THAMARAISELVAN</footer>
<input id="file-input" type="file" accept="image/*,video/*,.pdf,.txt" hidden />
<dialog id="settings-dialog"><h2>அமைப்புகள்</h2><p>AI சேவையக முகவரி</p><input id="api-url" placeholder="https://உங்கள்-சேவையகம்" /><p class="hint">உங்கள் தனிப்பட்ட AI சேவையக முகவரியை இங்கே அமைக்கவும். கடவுச்சொல் அல்லது API விசையை இங்கே எழுத வேண்டாம்.</p><div class="dialog-actions"><button id="close-settings">மூடு</button><button id="save-settings">சேமி</button></div></dialog>
</main>`;
const $=id=>document.getElementById(id);
let selectedFile=null, selectedBlob=null, recognition=null;
const API_KEY='arivu-api-url';
const apiUrl=()=>localStorage.getItem(API_KEY)||'';
function addMessage(text,who='user'){const el=document.createElement('div');el.className='bubble '+who;el.textContent=text;$('messages').append(el);el.scrollIntoView({behavior:'smooth',block:'end'});}
function setFile(file,blob=null){selectedFile=file||null;selectedBlob=blob;$('attachment').hidden=!file;$('attachment-name').textContent=file?file.name:'';}
function speak(text){if(!('speechSynthesis'in window))return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='ta-IN';u.rate=.96;const voices=window.speechSynthesis.getVoices();const v=voices.find(x=>x.lang.toLowerCase().startsWith('ta'));if(v)u.voice=v;window.speechSynthesis.speak(u);}
async function takePhoto(){try{const photo=await Camera.getPhoto({quality:82,allowEditing:false,resultType:CameraResultType.Uri,source:CameraSource.Camera});const response=await fetch(photo.webPath);const blob=await response.blob();setFile(new File([blob],'அப்பா-படம்.jpg',{type:blob.type||'image/jpeg'}),blob);}catch(e){if(e?.message)addMessage('படம் எடுக்க முடியவில்லை. கேமரா அனுமதியைச் சரிபார்க்கவும்.','meta');}}
$('camera').onclick=takePhoto;$('files').onclick=()=>$('file-input').click();$('file-input').onchange=e=>setFile(e.target.files?.[0]);$('remove-file').onclick=()=>setFile(null);
async function send(text){const question=(text??$('question').value).trim();if(!question&&!selectedFile)return;addMessage(question||'இந்தக் கோப்பைப் பார்த்து விளக்குங்கள்.');if(selectedFile)addMessage('இணைக்கப்பட்டது: '+selectedFile.name,'meta');$('question').value='';const endpoint=apiUrl();if(!endpoint){addMessage('அப்பா, AI சேவையை இயக்க இன்னும் Google AI சேவையக முகவரி அமைக்கப்படவில்லை. அமைப்புகளில் சேவையக முகவரியைச் சேர்த்த பிறகு கேள்விகளுக்குப் பதிலளிக்க முடியும்.','assistant');setFile(null);return;}const pending=document.createElement('div');pending.className='bubble assistant';pending.textContent='அப்பா, பார்த்து விளக்குகிறேன்…';$('messages').append(pending);
try{const form=new FormData();form.append('question',question||'இந்தக் கோப்பை ஆய்வு செய்து எளிய தமிழில் விளக்கவும். உண்மைத் தகவல்களையும் சந்தேகமான கூற்றுகளையும் தனித்தனியாகக் கூறவும்.');if(selectedFile)form.append('file',selectedFile);const response=await fetch(endpoint.replace(/\/$/,'')+'/api/chat',{method:'POST',body:form});if(!response.ok)throw new Error('சேவையகப் பிழை: '+response.status);const data=await response.json();pending.textContent=data.answer||'பதில் கிடைக்கவில்லை.';if(data.sources?.length){const s=document.createElement('div');s.className='bubble meta';s.textContent='ஆதாரங்கள்: '+data.sources.join(' · ');$('messages').append(s);}speak(pending.textContent);}catch(e){pending.textContent='அப்பா, இப்போது பதிலைப் பெற முடியவில்லை. இணைய இணைப்பையும் சேவையக முகவரியையும் சரிபார்க்கவும்.'; }finally{setFile(null);}}
$('send').onclick=()=>send();$('question').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();}});document.querySelectorAll('.quick').forEach(b=>b.onclick=()=>send(b.dataset.prompt));
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;if(SpeechRecognition){recognition=new SpeechRecognition();recognition.lang='ta-IN';recognition.interimResults=false;recognition.onresult=e=>$('question').value=e.results[0][0].transcript;recognition.onerror=()=>addMessage('குரல் உள்ளீடு கிடைக்கவில்லை. Gboard குரல் உள்ளீட்டைப் பயன்படுத்தலாம்.','meta');$('mic').onclick=()=>{try{recognition.start();}catch{}};}else{$('mic').onclick=()=>addMessage('இந்தச் சாதனத்தில் குரல் உள்ளீடு கிடைக்கவில்லை. Gboard குரல் அல்லது கையெழுத்து உள்ளீட்டைப் பயன்படுத்தலாம்.','meta');}
$('settings').onclick=()=>{$('api-url').value=apiUrl();$('settings-dialog').showModal();};$('close-settings').onclick=()=>$('settings-dialog').close();$('save-settings').onclick=()=>{localStorage.setItem(API_KEY,$('api-url').value.trim());$('settings-dialog').close();addMessage('சேவையக முகவரி சேமிக்கப்பட்டது.','meta');};
async function receiveShare(){try{const shared=await ArivuBridge.getSharedContent();if(shared?.text)$('question').value=shared.text;if(shared?.filePath){const response=await fetch(Capacitor.convertFileSrc(shared.filePath));const blob=await response.blob();setFile(new File([blob],shared.fileName||'பகிரப்பட்ட-கோப்பு',{type:shared.mimeType||blob.type}),blob);addMessage('பகிரப்பட்ட உள்ளடக்கம் பெறப்பட்டது. கேள்வியை எழுதி அனுப்புங்கள்.','meta');}}catch{}}
receiveShare();document.addEventListener('visibilitychange',()=>{if(!document.hidden)receiveShare();});
