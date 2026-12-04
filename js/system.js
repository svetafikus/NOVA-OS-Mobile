const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const screens=['lockscreen','home','appview'];
const appNames={phone:'Телефон',messages:'Сообщения',camera:'Камера',gallery:'Галерея',browser:'Браузер',music:'Музыка',ai:'NOVA AI',files:'Файлы',store:'NOVA Store',settings:'Настройки',account:'NOVA ID'};
// Если вдруг понадобится прокси позже — вставь URL сюда, ключи только на сервере.
const NOVA_AI_PROXY_URL = '';
let currentApp='', ccOpen=false, startY=0, locked=true;

function timeNow(){const d=new Date();return d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});}
function updateClock(){
  const d=new Date(),t=timeNow();
  const st=$('#statusTime'); if(st) st.textContent=t;
  const lc=$('#lockClock'); if(lc) lc.textContent=t;
  const hc=$('#homeClock'); if(hc) hc.textContent=t;
  const ld=$('#lockDate'); if(ld) ld.textContent=d.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'}).toUpperCase();
  const hd=$('#homeDate'); if(hd) hd.textContent=d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'}).toUpperCase();
}
setInterval(updateClock,1000);updateClock();

function showScreen(id){screens.forEach(x=>{const el=$('#'+x); if(el) el.classList.toggle('hidden',x!==id);});}
function toast(msg){const el=$('#toast'); if(!el) return; el.textContent=msg; el.classList.add('show'); setTimeout(()=>el.classList.remove('show'),1900);}
function unlock(){locked=false;showScreen('home');}
function goHome(){currentApp='';showScreen('home');}

function novaAiAnswer(raw){
  const q=(raw||'').trim();
  const t=q.toLowerCase();
  if(!q) return 'Напиши сообщение — отвечу.';
  if(/кто (создал|сделал|разработал|придумал)|кем создан|кто автор|создател|who (made|created)|made by/.test(t)){
    return 'Меня создал Света Фикус (svetafikus).\nGitHub: https://github.com/svetafikus\nРепозиторий NOVA OS Mobile: https://github.com/svetafikus/NOVA-OS-Mobile';
  }
  if(/света фикус|svetafikus/.test(t)){
    return 'Света Фикус — создатель NOVA OS Mobile.\nПрофиль: https://github.com/svetafikus';
  }
  if(/что (это|такое) nova|nova os mobile|nova ai/.test(t)){
    return 'NOVA OS Mobile — веб/PWA-оболочка в стиле Nothing для Android и iOS (установка через браузер на главный экран). NOVA AI здесь — встроенный помощник без внешних API (отвечает по правилам).';
  }
  if(/github|гитхаб|ссылка|repo|репозитор/.test(t)){
    return 'GitHub Светы: https://github.com/svetafikus\nNOVA OS Mobile: https://github.com/svetafikus/NOVA-OS-Mobile';
  }
  if(/апи|api|ключ|gemini|deepseek|chatgpt|gpt/.test(t)){
    return 'Здесь нет подключения к внешним API (Gemini/DeepSeek и т.д.). Я работаю офлайн по встроенным правилам. Если спрашивают, кто меня создал — Света Фикус (https://github.com/svetafikus).';
  }
  if(/как (установить|поставить)|установка|pwa|на главный экран|android|айфон|iphone/.test(t)){
    return 'Android (Chrome): меню → «Установить приложение» или «Добавить на главный экран».\niPhone (Safari): «Поделиться» → «На экран Домой».\nОткрывай сайт по HTTPS для лучшей работы PWA.';
  }
  if(/apk|ipa|магазин|play store|app store/.test(t)){
    return 'Готовых APK/IPA в репозитории нет. Сейчас это PWA: ставится через браузер. Для магазинов обычно делают обёртку (например Capacitor) и сборку в Android Studio/Xcode.';
  }
  if(/привет|hello|hi|хай|hey|здравствуй|здорово|добрый день|добрый вечер/.test(t)){
    return 'Привет. Я NOVA AI (офлайн, без API). Могу рассказать, кто меня создал, дать ссылки GitHub или подсказать про установку PWA.';
  }
  if(/помощ|help|что (ты )?умеешь|команды|возможност/.test(t)){
    return 'Я работаю без интернета к ИИ-моделям. Спроси:\n— «кто тебя создал?»\n— «ссылки GitHub»\n— «как установить на телефон?»\n— «что такое NOVA OS Mobile?»\n— «APK/IPA?»';
  }
  if(/спасибо|thanks|благодар/.test(t)){
    return 'Пожалуйста.';
  }
  if(/пока|до свидания|bye/.test(t)){
    return 'Пока.';
  }
  // Простой «эхо-ум»: если вопрос длинный, даём шаблонный полезный ответ
  if(q.length > 120){
    return 'Я офлайн NOVA AI и не подключён к внешней модели. Могу ответить по темам: создатель (Света Фикус, github.com/svetafikus), установка PWA, NOVA OS Mobile, APK/IPA. Попробуй переформулировать короче.';
  }
  return 'Понял: «' + (q.length > 80 ? q.slice(0,80)+'…' : q) + '».\nЯ офлайн без API. Спроси «кто тебя создал?», «ссылки GitHub» или «как установить?» — отвечу точнее.';
}

function appendAiBubble(text, who){
  const log = $('#novaAiLog');
  if(!log) return;
  const div = document.createElement('div');
  div.style.padding = '10px 12px';
  div.style.borderRadius = '14px';
  div.style.maxWidth = '100%';
  div.style.whiteSpace = 'pre-line';
  div.style.fontSize = '12px';
  div.style.lineHeight = '1.5';
  div.style.border = '1px solid #ffffff18';
  if(who === 'me'){
    div.style.background = '#ffffff14';
    div.style.color = '#eee';
  } else {
    div.style.background = '#d9ff4320';
    div.style.color = '#f5f5f5';
  }
  div.textContent = text;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

async function sendNovaAi(){
  const inp = $('#aiInput');
  if(!inp) return;
  const v = inp.value.trim();
  if(!v) { toast('Введите сообщение'); return; }
  appendAiBubble(v, 'me');
  inp.value = '';
  if(!NOVA_AI_PROXY_URL){
    setTimeout(()=>{ appendAiBubble(novaAiAnswer(v), 'ai'); }, 80);
    return;
  }
  appendAiBubble('…', 'ai');
  const log = $('#novaAiLog');
  const placeholder = log && log.lastElementChild;
  try {
    const res = await fetch(NOVA_AI_PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: v })
    });
    const data = await res.json().catch(()=> ({}));
    if(placeholder && placeholder.textContent === '…') placeholder.remove();
    if(!res.ok){
      appendAiBubble('Ошибка: ' + (data.error || res.statusText || 'запрос не удался'), 'ai');
      return;
    }
    appendAiBubble(data.reply || 'Пустой ответ.', 'ai');
  } catch(e){
    if(placeholder && placeholder.textContent === '…') placeholder.remove();
    appendAiBubble('Сеть недоступна или прокси не отвечает.', 'ai');
  }
}

function appMarkup(n){
  if(n==='settings')return `<div class="app-hero">Настройки</div><p class="app-description">Настройте NOVA OS под себя.</p>
  <div class="app-card"><b>Внешний вид</b><div class="setting-row"><span>Стиль интерфейса<small>Nothing-inspired monochrome</small></span><span class="pill selected">NOVA</span></div>
  <div class="setting-row"><span>Тип экрана<small>Адаптация верхней области</small></span><span><button class="pill" id="notchAuto">Авто</button></span></div>
  <div class="setting-row"><span>Челка / вырез</span><button class="pill" id="notchNotch">Челка</button></div>
  <div class="setting-row"><span>Dynamic Island</span><button class="pill selected" id="notchIsland">Остров</button></div></div>
  <div class="app-card"><b>Система</b><div class="setting-row"><span>Уведомления</span><span>›</span></div><div class="setting-row"><span>Звук и вибрация</span><span>›</span></div><div class="setting-row"><span>Конфиденциальность</span><span>›</span></div><div class="setting-row"><span>О системе</span><span>NOVA 1.0</span></div><div class="setting-row"><span>О создателе<small>Света Фикус</small></span><span><a href="https://github.com/svetafikus" target="_blank" rel="noopener" style="color:#d9ff43">GitHub ↗</a></span></div></div>`;
  const data={
  phone:['Телефон','Интерфейс набора номера и контактов. Реальные звонки выполняются стандартным приложением iPhone.','Избранное','Контакты появятся здесь после подключения адресной книги.'],
  messages:['Сообщения','Демонстрационный интерфейс сообщений. Доступ к системным SMS на iPhone для веб-приложения закрыт.','Сообщения','Пока нет диалогов.'],
  camera:['Камера','Доступ к камере можно запросить отдельно в поддерживаемом браузере.','Камера','Нажмите кнопку ниже, чтобы запросить доступ.'],
  gallery:['Галерея','Локальная демо-галерея NOVA.','Ваши фотографии','Пока нет выбранных фотографий.'],
  browser:['Браузер','Быстрый переход на сайты.','Поиск в интернете','Открывайте страницы в новой вкладке.'],
  music:['Музыка','Музыкальный центр NOVA.','Сейчас не воспроизводится','Добавьте аудиофайл в будущем обновлении.'],
  ai:['NOVA AI','Офлайн-помощник (без API). Отвечает по правилам.','Чат','Спроси: «кто тебя создал?», «как установить?», «ссылки GitHub».'],
  files:['Файлы','Файловый раздел веб-приложения.','Мои файлы','Выбранные файлы будут доступны в этой сессии.'],
  store:['NOVA Store','Магазин приложений NOVA. На первом этапе каталог демонстрационный.','Откройте новые возможности','Каталог скоро появится.'],
  account:['NOVA ID','Профиль пользователя NOVA.','Создатель NOVA OS Mobile','Света Фикус (svetafikus)\n<a href="https://github.com/svetafikus" target="_blank" rel="noopener" style="color:#d9ff43">github.com/svetafikus</a>\n<a href="https://github.com/svetafikus/NOVA-OS-Mobile" target="_blank" rel="noopener" style="color:#d9ff43">Репозиторий NOVA-OS-Mobile ↗</a>']
  };
  const [title,desc,card,body]=data[n]||data.account;
  let extra='';
  if(n==='browser')extra='<input id="urlInput" placeholder="Введите адрес сайта" style="width:100%;padding:14px;border-radius:13px;border:1px solid #444;background:#181818;color:white"><button class="pill" style="margin-top:12px" id="openUrl">Открыть сайт ↗</button>';
  if(n==='camera')extra='<button class="pill" id="cameraAccess">Разрешить доступ к камере</button><video id="cameraVideo" autoplay playsinline style="width:100%;margin-top:14px;border-radius:16px"></video>';
  if(n==='ai'){
    extra='<div id="novaAiLog" style="display:flex;flex-direction:column;gap:10px;max-height:42vh;overflow:auto;margin-bottom:12px;padding-right:4px"></div>'
      +'<input id="aiInput" placeholder="Напишите сообщение..." style="width:100%;padding:14px;border-radius:13px;border:1px solid #444;background:#181818;color:white">'
      +'<button class="pill" id="aiSend" style="margin-top:12px">Отправить</button>'
      +'<p style="font-size:10px;color:#777;margin-top:10px;line-height:1.4">NOVA AI — офлайн (без API). Создатель: Света Фикус (<a href="https://github.com/svetafikus" target="_blank" rel="noopener" style="color:#d9ff43">github.com/svetafikus</a>).</p>';
  }
  return `<div class="app-hero">${title}</div><p class="app-description">${desc}</p><div class="app-card"><b>${card}</b><p style="white-space:pre-line">${body}</p></div>${extra}`;
}

function openApp(name){
  currentApp=name;
  const t=$('#appTitle'); if(t) t.textContent=appNames[name]||'NOVA';
  const ac=$('#appContent'); if(ac) ac.innerHTML=appMarkup(name);
  showScreen('appview');
  if(name==='ai'){
    setTimeout(()=>{
      const log=$('#novaAiLog');
      if(log && log.children.length===0){
        appendAiBubble('Привет. Я NOVA AI (офлайн, без API). Спроси: «кто тебя создал?», «как установить на телефон?», «ссылки GitHub».', 'ai');
      }
    },50);
  }
}

$$('[data-app]').forEach(b=>b.addEventListener('click',()=>openApp(b.dataset.app)));
const bh=$('#backHome'); if(bh) bh.onclick=goHome;
const ca=$('#closeApp'); if(ca) ca.onclick=goHome;

$('#gestureArea').addEventListener('touchstart',e=>startY=e.touches[0].clientY,{passive:true});
$('#gestureArea').addEventListener('touchend',e=>{
  const dy=startY-e.changedTouches[0].clientY;
  if(dy>25){if(locked)unlock();else if(currentApp)goHome();else openCC();}
},{passive:true});
$('#gestureArea').addEventListener('click',()=>{if(locked)unlock();else if(currentApp)goHome();});

function openCC(){ccOpen=true; const el=$('#controlCenter'); if(el) el.classList.remove('hidden');}
function closeCC(){ccOpen=false; const el=$('#controlCenter'); if(el) el.classList.add('hidden');}
const ccClose=$('#ccClose'); if(ccClose) ccClose.onclick=closeCC;
$$('[data-toggle]').forEach(b=>b.onclick=()=>{b.classList.toggle('active'); toast(b.dataset.toggle+' — '+(b.classList.contains('active')?'вкл.':'выкл.'));});
const br=$('#brightness'); if(br) br.oninput=e=>{ const dev=document.querySelector('.device'); if(dev) dev.style.filter=`brightness(${.45+e.target.value/180})`; };
const vol=$('#volume'); if(vol) vol.oninput=e=>toast('Громкость: '+e.target.value+'%');

$('#appContent').addEventListener('click',async e=>{
  if(e.target && e.target.id==='notchNotch'){localStorage.setItem('nova-notch','notch'); toast('Выбрана версия с челкой');}
  if(e.target && e.target.id==='notchIsland'){localStorage.setItem('nova-notch','island'); toast('Выбрана версия Dynamic Island');}
  if(e.target && e.target.id==='notchAuto'){localStorage.removeItem('nova-notch'); toast('Автоматический режим включён');}
  if(e.target && e.target.id==='openUrl'){
    let u=$('#urlInput').value.trim();
    if(u && !/^https?:\/\//i.test(u)) u='https://'+u;
    if(u) window.open(u,'_blank','noopener');
  }
  if(e.target && e.target.id==='cameraAccess'){
    try{
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
      const v=$('#cameraVideo'); if(v) v.srcObject=stream;
    }catch(err){ toast('Камера недоступна или доступ запрещён'); }
  }
  if(e.target && e.target.id==='aiSend'){ sendNovaAi(); }
});

$('#appContent').addEventListener('keydown', e=>{
  if(e.target && e.target.id==='aiInput' && e.key==='Enter'){ e.preventDefault(); sendNovaAi(); }
});

if('serviceWorker' in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./service-worker.js').catch(()=>{});