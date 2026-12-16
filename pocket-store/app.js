'use strict';
const $=q=>document.querySelector(q), page=$('#page'), modal=$('dialog'), input=$('input'),region=$('select'), form=$('form');
const shapes={
downloads:'M8 3H16Q21 3 21 8V16Q21 21 16 21H8Q3 21 3 16V8Q3 3 8 3 M12 7V16M8 12L12 16L16 12',
settings:'M21 12A9 9 0 1 1 3 12A9 9 0 0 1 21 12M12 12L21 12M12 12L7 4M12 12L7 20'+Array.from({length:24},(_,i)=>{const a=i*Math.PI/12;return 'M'+(12+9*Math.cos(a))+' '+(12+9*Math.sin(a))+'L'+(12+11*Math.cos(a))+' '+(12+11*Math.sin(a))}).join(''),

home:'M3 5Q3 3 5 3H9V10H3Z M15 3H19Q21 3 21 5V10H15Z M3 15H9V21H5Q3 21 3 19Z M15 15H21V19Q21 21 19 21H15Z',
search:'M20 20L16 16M18 10.5A7.5 7.5 0 1 1 3 10.5A7.5 7.5 0 0 1 18 10.5',
heart:'M12 21C9 18 2 14 2 8A5.2 5.2 0 0 1 12 6A5.2 5.2 0 0 1 22 8C22 14 15 18 12 21Z',
time:'M3 12A9 9 0 1 0 5 6L2 9M2 4V9H7M12 7V12L16 14',
user:'M16 8A4 4 0 1 1 8 8A4 4 0 0 1 16 8M4 21C4 12 20 12 20 21',
down:'M12 3V16M6 10L12 16L18 10M4 17V21H20V17',
right:'M9 5L16 12L9 19',arrow:'M4 12H20M13 5L20 12L13 19',
world:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M2 12H22M12 2C6 6 6 18 12 22C18 18 18 6 12 2',
share:'M12 15V2L7 7M12 2L17 7M5 11H3V22H21V11H19',
book:'M5 3H19V21L12 16L5 21Z',copy:'M9 8H21V21H9ZM5 16H3V3H15V5',
shield:'M12 2L21 6C21 14 18 19 12 22C6 19 3 14 3 6ZM8 12L11 15L16 9'
};
const svg=(key,fill=false)=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="'+(fill?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+shapes[key]+'"/></svg>';
const esc=s=>String(s??'').replace(/[<>"'&]/g,c=>'&#'+c.charCodeAt(0)+';');
function read(key,fallback){try{return JSON.parse(localStorage.getItem('ps1-'+key))??fallback}catch{return fallback}}
function write(k,v){try{localStorage.setItem('ps1-'+k,JSON.stringify(v))}catch{notice('Нет места для сохранения')}}
let fav=read('fav',[]),recent=read('recent',[]),tab=0,active,seq=0,timer;
const records=new Map(),key=a=>a.region+'-'+a.id,link=a=>'https://apps.apple.com/'+a.region.toLowerCase()+'/app/id'+a.id;
function trusted(x){try{const u=new URL(x);return u.protocol==='https:'&&u.hostname.endsWith('.mzstatic.com')}catch{return false}}
function notice(s){const el=modal.open?$('#feedback'):$('#toast');el.hidden=false;el.textContent=s;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,3200)}
function logo(a){return '<div class="icon">'+esc(a.name.slice(0,1))+(trusted(a.icon)?'<img alt="" src="'+esc(a.icon)+'" loading="lazy">':'')+'</div>'}
document.addEventListener('error',e=>{if(e.target instanceof HTMLImageElement)e.target.hidden=true},true);
function row(a){
 records.set(key(a),a);
 return '<div class="row"><button class="product" data-id="'+esc(key(a))+'">'+logo(a)+'<span class="copy"><b>'+esc(a.name)+'</b><small>'+esc(a.artist)+'</small></span></button><button class="pill" data-id="'+esc(key(a))+'" aria-label="Подробнее о '+esc(a.name)+'">'+svg('right')+'</button></div>'
}
function list(items){return '<div class="list">'+items.map(row).join('')+'</div>'}
const action=(icon,title,cmd)=>'<button class="boxlink" data-action="'+cmd+'">'+svg(icon)+title+svg('right')+'</button>';
function openSheet(html){$('article').innerHTML=html+'<p id="feedback" role="status" hidden></p>';if(!modal.open)modal.showModal();modal.scrollTop=0}
function remember(a){
 recent=[{...a,info:a.info.slice(0,650)},...recent.filter(i=>key(i)!==key(a))].slice(0,40);write('recent',recent)
}
function details(a){
 active=a;let liked=fav.some(i=>key(i)===key(a));
 const facts=[[a.version,'Версия'],[a.ios?'iOS '+a.ios+'+':'','Система'],[a.size?a.size+' МБ':'','Размер'],[a.rating?'★ '+a.rating:'','Оценка']].filter(v=>v[0]);
 openSheet('<div class="row">'+logo(a)+'<div class="copy"><h2>'+esc(a.name)+'</h2><small>'+esc(a.artist)+'</small><small>'+esc(a.region+' · '+a.price)+'</small></div></div><div class="actions"><a href="'+esc(link(a))+'" class="cta" >'+svg('arrow')+' App Store</a><button class="square" aria-label="'+(liked?'Убрать из избранного':'В избранное')+'" data-action="fav">'+svg('heart',liked)+'</button><button class="square" aria-label="Поделиться" data-action="share">'+svg('share')+'</button></div><div class="meta">'+facts.map(([v,k])=>'<div>'+esc(v)+'<small>'+k+'</small></div>').join('')+'</div><div class="list">'+action('copy','Скопировать ссылку','copy')+'</div><div class="shots">'+a.images.filter(trusted).map(src=>'<img alt="Экран приложения" src="'+esc(src)+'" loading="lazy">').join('')+'</div><details><summary>Об этом приложении</summary><p>'+esc(a.info)+'</p><small>App ID '+esc(a.id)+'</small></details>')
}
const tabs=['Поиск','Загрузки','Аккаунты','Настройки'],icons=['search','downloads','user','settings'];
const codes='RU US KZ TR AM GE UA BY DE GB AE CA FR IT JP IN PL ES'.split(' ');
const names=new Intl.DisplayNames(['ru'],{type:'region'});
function country(c){return names.of(c)+' '+String.fromCodePoint(...[...c].map(x=>127397+x.charCodeAt(0)))}
region.innerHTML=codes.map(c=>'<option value="'+c+'">'+country(c)+'</option>').join('');
region.value=read('country','TR');if(!region.value)region.value='TR';
form.insertAdjacentHTML('afterbegin',svg('search'));
let debounce,query='',files=[],searchResults=[],searchKey='',dbReady,transfer=false;
function blank(msg){return '<div class="blank">'+esc(msg)+'</div>'}
function renderFiles(){
 const q=input.value.trim().toLowerCase();
 const found=files.filter(f=>(f.name+' '+f.bundle).toLowerCase().includes(q));
 page.innerHTML=found.length?'<div class="list">'+found.map(f=>'<button class="boxlink" data-file="'+esc(f.id)+'">'+svg('downloads')+'<span>'+esc(f.name)+'<small class="copy"><small>'+(f.bundle?esc(f.bundle)+' · ':'')+(f.blob.size/1048576).toFixed(1)+' МБ</small></small></span>'+svg('right')+'</button>').join('')+'</div>':blank(files.length?'Нет результатов':'Нет загрузок')
}
function operation(type,arg){
 if(!dbReady)dbReady=new Promise((resolve,reject)=>{
  const req=indexedDB.open('pocket-local-ipa',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('library',{keyPath:'id'});
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
 });
 return dbReady.then(db=>new Promise((resolve,reject)=>{
  const tx=db.transaction('library',type==='getAll'?'readonly':'readwrite');
  const req=tx.objectStore('library')[type](arg);
  tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error)
 }))
}
async function storeFile(blob,name,bundle=''){
 const head=new Uint8Array(await blob.slice(0,4).arrayBuffer());
 const footer=new TextDecoder().decode(await blob.slice(-Math.min(blob.size,8388608)).arrayBuffer());
 if(head.join()!=='80,75,3,4'||!footer.includes('PK\x05\x06')||!footer.includes('PK\x01\x02')||!footer.includes('Payload/'))throw Error('Проверьте формат IPA');
 await operation('put',{id:crypto.randomUUID(),blob,name,bundle});show(1)
}
$('#import').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;e.target.value='';
 try{if(!/\.ipa$/i.test(f.name))throw Error();await storeFile(f,f.name,prompt("Bundle ID для поиска (необязательно)")||"")}catch{notice('Проверьте формат IPA и свободное место')}
};
async function direct(){
 if(transfer)return;
 const s=prompt('Прямая HTTPS-ссылка на IPA с разрешённым доступом из браузера');if(!s)return;
 try{
 const u=new URL(s);if(u.protocol!=='https:'||u.username||u.password||!u.pathname.toLowerCase().endsWith('.ipa'))return notice('Нужна HTTPS-ссылка на .ipa');
 transfer=true;notice('Загрузка началась. Не закрывайте Pocket.');
 const res=await fetch(u,{credentials:'omit',cache:'no-store',redirect:'error'});if(!res.ok)throw Error();
 await storeFile(await res.blob(),u.pathname.split('/').pop());notice('Файл добавлен')
 }catch{notice('Загрузка не удалась. Проверьте ссылку, доступ CORS и свободное место.')}finally{transfer=false}
}
function settings(){
 return '<div class="list">'+action('heart','Избранное · '+fav.length,'favlist')+action('time','История карточек','recent')+'</div><div class="list">'+action('down','Загрузить IPA по ссылке','direct')+action('downloads','Импорт из «Файлов»','import')+'</div><p>IPA хранятся на устройстве. Сохраняйте резервные копии в «Файлы». Для загрузки по ссылке нужен сервер с поддержкой CORS. Проверяйте источник файла.</p><div class="list">'+action('share','На экран «Домой»','install')+action('shield','Конфиденциальность','privacy')+action('time','Очистить историю','clear')+'</div>'
}
function show(i){
 clearTimeout(debounce);tab=i;const n=++seq;scrollTo(0,0);
 $('nav').innerHTML=tabs.map((s,j)=>'<button data-tab="'+j+'" '+(i===j?'class="active" aria-current="page"':'')+'>'+svg(icons[j])+s+'</button>').join('');
 $('h1').textContent=tabs[i];form.hidden=i>1;$('#country').hidden=i!==0;$('#country span').textContent=country(region.value);$('#add').hidden=i!==2;
 input.placeholder=i?'Приложение, Bundle ID':'Приложение, Bundle ID, Ссылка';input.value=i?'':query;
 if(!i){search();return}
 if(i===1){renderFiles();operation('getAll').then(a=>{files=a;if(seq===n)renderFiles()}).catch(()=>{if(seq===n)page.innerHTML=blank('Хранилище недоступно')});return}
 if(i===2){accounts(n);return}
 page.innerHTML=settings()
}
async function search(){
 const n=++seq,r=region.value,q=input.value.trim();query=input.value;
 if(!q){page.innerHTML=blank('Нет результатов');return}
 if(searchKey===r+q){page.innerHTML=list(searchResults);return}
 page.innerHTML=blank('Поиск…');
 try{
 const res=await fetch('api.php?'+new URLSearchParams({q,region:r}));
 const data=await res.json();if(n!==seq)return;
 if(!res.ok||!Array.isArray(data.items))throw Error();
 if(data.items.length){searchKey=r+q;searchResults=data.items;page.innerHTML=list(data.items)}
 else page.innerHTML=blank('Нет результатов')
 }catch{if(n===seq)page.innerHTML='<div class="panel">Каталог недоступен. <button class="quiet" data-action="refresh">Повторить</button></div>'}
}
form.onsubmit=e=>{e.preventDefault();clearTimeout(debounce);input.blur();tab?renderFiles():search()};
input.oninput=()=>{clearTimeout(debounce);seq++;if(tab)return renderFiles();query=input.value;if(!query.trim())return search();debounce=setTimeout(search,600)};
region.onchange=()=>{write('country',region.value);show(0)};
$('#close').onclick=()=>modal.close();
let objectURL;
modal.addEventListener('close',()=>{if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null}});
modal.onclick=e=>{if(e.target===modal&&e.clientY<modal.getBoundingClientRect().top)modal.close()};
document.addEventListener('click',async e=>{
 const el=e.target.closest('button,a');if(!el)return;
 const {id,action:cmd,tab:t,file,remove}=el.dataset;
 if(t!==undefined)return show(+t);
 if(id){const a=records.get(id);if(a){remember(a);details(a)}return}
 if(file){
 const f=files.find(v=>v.id===file);objectURL=URL.createObjectURL(f.blob);
 openSheet('<h2>'+esc(f.name)+'</h2><p>На этом устройстве · '+(f.blob.size/1048576).toFixed(1)+' МБ</p><a class="cta" download="'+esc(f.name)+'" href="'+objectURL+'">Сохранить в «Файлы»</a><button class="boxlink danger" data-remove="'+file+'">Удалить из Pocket</button>');return}
 if(remove&&confirm('Удалить копию IPA из Pocket?')){await operation('delete',remove);modal.close();show(1);return}
 switch(cmd){
 case 'refresh':search();break;
 case 'direct':direct();break;
 case 'import':$('#import').click();break;
 case 'recent':case 'favlist':{const a=cmd==='recent'?recent:fav;openSheet('<h2>'+(cmd==='recent'?'История':'Избранное')+'</h2>'+(a.length?list(a):'<p>Список пока пуст</p>'));break}
 case 'privacy':openSheet('<h2>Конфиденциальность</h2><p>Запросы поиска и выбранный регион передаются через ahmedov.online в каталог Apple. Файлы, избранное и история открытых карточек остаются в хранилище браузера. Pocket не запрашивает пароль Apple ID и коды 2FA.</p>');break;
 case 'install':openSheet('<h2>Pocket на iPhone</h2><p>Откройте ahmedov.online/apps/ в Safari. Нажмите «Поделиться», затем «На экран Домой». Включите «Открывать как веб-приложение» и нажмите «Добавить».</p>');break;
 case 'clear':if(confirm('Очистить историю карточек на этом устройстве?')){recent=[];write('recent',[]);notice('История очищена')}break;
 case 'fav':fav=fav.some(i=>key(i)===key(active))?fav.filter(i=>key(i)!==key(active)):[active,...fav];write('fav',fav);details(active);if(tab===3)page.innerHTML=settings();break;
 case 'share':if(navigator.share){try{await navigator.share({title:active.name,url:link(active)})}catch{}break}
 case 'copy':try{await navigator.clipboard.writeText(link(active));notice('Ссылка скопирована')}catch{prompt('Ссылка на приложение',link(active))}break;
 }
});
let authState;
async function accounts(n){
 authState=null;page.innerHTML=blank('Проверка…');
 try{
 const res=await fetch('auth.php?action=status',{cache:'no-store'});
 if(!res.ok)throw Error();
 const data=await res.json();if(seq!==n)return;authState=data;
 page.innerHTML=data.account?'<div class="panel"><h3>Профиль Pocket · '+esc(data.account)+'</h3><p>Вход выполнен через Apple. Покупки App Store не подключены.</p><button class="quiet" id="logout">Выйти</button></div>':blank('Нет аккаунтов');
 if(data.account)$('#logout').onclick=async()=>{try{const response=await fetch('auth.php?action=logout',{method:'POST',headers:{'X-Pocket':'1'}});if(!response.ok)throw Error();show(2)}catch{notice('Не удалось выйти')}};
 }catch{if(n===seq)page.innerHTML=blank('Нет соединения')}
}
$('#add').onclick=()=>{
 if(!authState){notice('Проверьте подключение к сети');return}
 openSheet('<h2>Аккаунт Pocket</h2><p>Веб-вход Apple подтверждает личность для Pocket. Он не предоставляет доступ к покупкам и IPA из App Store.</p>'+(authState.enabled?'<a class="cta white" href="auth.php?action=start">Войти с Apple</a>':'<div class="panel"><h3>Вход не настроен</h3><p>Для этого домена требуется подключение Sign in with Apple в Apple Developer.</p></div>'))
};
const fromLogin=['#accounts','#login-error'].includes(location.hash);
show(fromLogin?2:0);
if(location.hash==='#login-error')notice('Вход отменён или не подтверждён Apple');
if(fromLogin)history.replaceState(null,'',location.pathname);
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>notice('Офлайн-режим недоступен'));
