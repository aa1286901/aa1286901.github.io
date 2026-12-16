'use strict';
const $=q=>document.querySelector(q), page=$('#page'), modal=$('dialog'), input=$('input'),region=$('select'), form=$('form');
const shapes={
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
const tabs=['Обзор','Избранное','История','Профиль'],icons=['home','heart','time','user'];
let fav=read('fav',[]),recent=read('recent',[]),tab=0,active,seq=0,timer;
const records=new Map(),key=a=>a.region+'-'+a.id,link=a=>'https://apps.apple.com/'+a.region.toLowerCase()+'/app/id'+a.id;
function trusted(x){try{const u=new URL(x);return u.protocol==='https:'&&u.hostname.endsWith('.mzstatic.com')}catch{return false}}
function notice(s){const el=modal.open?$('#feedback'):$('#toast');el.hidden=false;el.textContent=s;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,3200)}
region.innerHTML='RU US KZ TR AM GE UA BY DE GB AE CA FR IT JP IN PL ES'.split(' ').map(c=>'<option>'+c+'</option>').join('');
region.value=read('country','RU');if(!region.value)region.value='RU';
region.before(document.createRange().createContextualFragment(svg('world')));
form.insertAdjacentHTML('afterbegin',svg('search'));$('form button').innerHTML=svg('arrow');
const crumb='https://github.com/boierito/Crumb/releases/tag/v2.0.3';
function logo(a){return '<div class="icon">'+esc(a.name.slice(0,1))+(trusted(a.icon)?'<img alt="" src="'+esc(a.icon)+'" loading="lazy">':'')+'</div>'}
document.addEventListener('error',e=>{if(e.target instanceof HTMLImageElement)e.target.hidden=true},true);
function row(a){
 records.set(key(a),a);
 return '<div class="row"><button class="product" data-id="'+esc(key(a))+'">'+logo(a)+'<span class="copy"><b>'+esc(a.name)+'</b><small>'+esc(tab?a.region+' · '+(a.version||a.artist):a.artist)+'</small></span></button><button class="pill" data-id="'+esc(key(a))+'" aria-label="Версии IPA для '+esc(a.name)+'">'+svg('down')+' IPA</button></div>'
}
function list(items){return '<div class="list">'+items.map(row).join('')+'</div>'}
function empty(icon,title,msg){return '<div class="panel empty">'+svg(icon)+'<h3>'+esc(title)+'</h3><p>'+esc(msg)+'</p><button class="quiet" data-action="home">К обзору</button></div>'}
const hero='<div class="hero"><small>POCKET × CRUMB</small><h2>Выберите<br>версию IPA</h2><button data-action="guide">Как скачать IPA '+svg('arrow')+'</button><div class="art"><i></i><i></i><i>'+svg('down')+'</i></div></div>';
const guide='<h2>Как скачать IPA</h2><div class="panel"><h3>1. Установите Crumb</h3><p>Если приложение уже есть на iPhone, переходите к следующему шагу.</p><a class="quiet" href="'+crumb+'" target="_blank" rel="noopener">Страница релиза ↗</a></div><div class="panel"><h3>2. Войдите в Crumb</h3><p>Откройте Account и войдите в Apple ID. Пароль и код подтверждения вводите только в Crumb. Pocket не запрашивает их и не видит сессию.</p><h3>3. Выберите приложение</h3><p>Откройте карточку в Pocket и нажмите «Версии в Crumb». Разрешите переход. Если iOS не открыла приложение, скопируйте ссылку и вставьте в поиск Crumb.</p><h3>4. Сохраните файл</h3><p>Выберите доступную версию. После загрузки откройте Downloads → Поделиться → Сохранить в Файлы. Доступность зависит от региона и лицензии Apple ID.</p></div>';
const action=(icon,title,cmd)=>'<button class="boxlink" data-action="'+cmd+'">'+svg(icon)+title+svg('right')+'</button>';
function profile(){return '<div class="panel"><div class="row">'+svg('shield')+'<h3>Apple ID в Crumb</h3></div><p>Авторизация и загрузки доступны в Crumb на iPhone. Сайт не получает пароль, код 2FA или статус входа.</p><a class="cta" href="crumb:" >Открыть Crumb '+svg('arrow')+'</a></div><div class="list">'+action('down','Как скачать IPA','guide')+action('share','На экран «Домой»','install')+'<a class="boxlink" href="/app/">'+svg('home')+'Каталог ahmedov.apps'+svg('right')+'</a>'+action('time','Очистить историю','clear')+'</div><p>Избранное и история хранятся в этом браузере. Строка поиска и регион передаются через HandyHost в каталог Apple. Регион не меняет страну учётной записи.</p>'}
function openSheet(html){$('article').innerHTML=html+'<p id="feedback" role="status" hidden></p>';if(!modal.open)modal.showModal();modal.scrollTop=0}
function remember(a){
 recent=[{...a,info:a.info.slice(0,650)},...recent.filter(i=>key(i)!==key(a))].slice(0,40);write('recent',recent)
}
function details(a){
 active=a;let liked=fav.some(i=>key(i)===key(a));
 const facts=[[a.version,'Версия'],[a.ios?'iOS '+a.ios+'+':'','Система'],[a.size?a.size+' МБ':'','Размер'],[a.rating?'★ '+a.rating:'','Оценка']].filter(v=>v[0]);
 openSheet('<div class="row">'+logo(a)+'<div class="copy"><h2>'+esc(a.name)+'</h2><small>'+esc(a.artist)+'</small><small>'+esc(a.region+' · '+a.price)+'</small></div></div><div class="actions"><a href="crumb:'+esc(link(a))+'" class="cta" data-action="crumb">'+svg('down')+' Версии в Crumb</a><button class="square" aria-label="'+(liked?'Убрать из избранного':'В избранное')+'" data-action="fav">'+svg('heart',liked)+'</button><button class="square" aria-label="Поделиться" data-action="share">'+svg('share')+'</button></div><small>Вход в Apple ID и загрузка IPA откроются в Crumb. </small><button class="quiet" data-action="guide">Как это работает?</button><div class="meta">'+facts.map(([v,k])=>'<div>'+esc(v)+'<small>'+k+'</small></div>').join('')+'</div><div class="list"><a class="boxlink" href="'+esc(link(a))+'">'+svg('world')+'Открыть App Store'+svg('right')+'</a>'+action('copy','Скопировать ссылку','copy')+'</div><div class="shots">'+a.images.filter(trusted).map(src=>'<img alt="Экран приложения" src="'+esc(src)+'" loading="lazy">').join('')+'</div><details><summary>Об этом приложении</summary><p>'+esc(a.info)+'</p><small>App ID '+esc(a.id)+'</small></details>')
}
function nav(){
 $('nav').innerHTML=tabs.map((s,i)=>'<button data-tab="'+i+'" class="'+(i===tab?'active':'')+'">'+svg(icons[i])+s+'</button>').join('');
 $('h1').textContent=tabs[tab];form.hidden=tab!==0;$('#country').hidden=tab!==0;
}
function show(i){
 tab=i;seq++;nav();scrollTo(0,0);
 if(!tab){input.value='';search();return}
 if(tab===3){page.innerHTML=profile();return}
 const items=tab===1?fav:recent;
 page.innerHTML=(tab===2?'<p>Недавно открытые карточки. Скачанные файлы находятся в Crumb → Downloads.</p>':'<p>Сохранено на этом устройстве · '+items.length+'</p>')+(items.length?list(items):empty(icons[tab],tab===1?'Пока нет избранного':'История пуста',tab===1?'Нажмите на сердце в карточке приложения.':'Здесь появятся приложения, которые вы смотрели.'))
}
async function search(){
 const n=++seq,q=input.value.trim(),r=region.value;
 const prefix=(q?'':hero)+'<div class="line"><h2>'+(q?'Результаты':'Выбор редакции')+'</h2><button data-action="'+(q?'home':'refresh')+'">'+(q?'Сбросить':'Обновить')+'</button></div>';
 page.innerHTML=prefix+'<div class="loading" role="status" aria-label="Загрузка"></div>';
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),16500);
 try{
 const res=await fetch('api.php?'+new URLSearchParams({q,region:r}),{signal:controller.signal});
 const data=await res.json();if(n!==seq)return;
 if(!res.ok||!Array.isArray(data.items))throw Error();
 if(!q)write('last-'+r,data.items.map(a=>({...a,info:a.info.slice(0,480),images:[]})));
 page.innerHTML=prefix+(data.items.length?list(data.items):empty('search','Ничего не найдено','Попробуйте другое название или смените регион.'));
 }catch{
 if(n!==seq)return;
 const items=q?[]:read('last-'+r,[]);
 page.innerHTML=prefix+'<div class="panel"><h3>Каталог недоступен</h3><p>'+(items.length?'Показана последняя сохранённая подборка.':'Проверьте соединение и повторите поиск.')+'</p><button class="quiet" data-action="refresh">Повторить</button></div>'+list(items)
 }finally{clearTimeout(timeout)}
}
form.onsubmit=e=>{e.preventDefault();input.blur();search()};
input.onsearch=()=>{if(!input.value)search()};
region.onchange=()=>{write('country',region.value);search()};
$('#close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal&&e.clientY<modal.getBoundingClientRect().top)modal.close()};
document.addEventListener('click',async e=>{
 const el=e.target.closest('button,a');if(!el)return;
 const {id,action,tab:t}=el.dataset;
 if(t!==undefined)return show(+t);
 if(id){const a=records.get(id);if(a){remember(a);details(a)}return}
 switch(action){
 case 'home':show(0);break;
 case 'refresh':search();break;
 case 'guide':openSheet(guide);break;
 case 'install':openSheet('<h2>Pocket на iPhone</h2><div class="panel"><p>Откройте ahmedov.online/apps/ в Safari. Нажмите «Поделиться», затем «На экран Домой». Включите «Открывать как веб-приложение» и нажмите «Добавить».</p></div>');break;
 case 'clear':if(confirm('Очистить историю карточек на этом устройстве?')){recent=[];write('recent',[]);notice('История очищена')}break;
 case 'fav':fav=fav.some(i=>key(i)===key(active))?fav.filter(i=>key(i)!==key(active)):[active,...fav];write('fav',fav);details(active);if(tab===1)show(1);break;
 case 'share':if(navigator.share){try{await navigator.share({title:active.name,url:link(active)})}catch{}break}
 case 'copy':try{await navigator.clipboard.writeText(link(active));notice('Ссылка скопирована')}catch{prompt('Ссылка на приложение',link(active))}break;
 }
});
show(0);
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>notice('Офлайн-режим недоступен'));
