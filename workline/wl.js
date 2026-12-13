const $=q=>document.querySelector(q), main=$('main'), dialog=$('dialog')
const paths={
 arrow:'M4 12h16m-7-7 7 7-7 7',back:'M21 12H3m8-8-8 8 8 8',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6',
 filter:'M2 7h10m6 0h4M2 17h4m6 0h10M18 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 bell:'M3 19h18l-2-4V10a7 7 0 0 0-14 0v5zM10 21q2 3 4 0M12 1v2',
 home:'M1 10 12 1l11 9M3 9v13h6v-8h6v8h6V9',
 catalog:'M3 3h18v8H3zM3 13h18v8H3z',
 cart:'M1 3h3l3 13h12l3-10H5M10 21a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M20 21a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
 profile:'M17 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0M2 22c0-11 20-11 20 0z',
 heart:'M12 22 3 13C-4 5 6-2 12 6c6-8 16-1 9 7z',x:'M5 5l14 14M19 5 5 19'}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const logo='<div class="logo">W<span>ork</span>Line</div>', arrow='<i>'+icon('arrow')+'</i>'
const art=n=>'<div class="art a'+n+'" style="background-position:'+n%3*50+'% '+Math.floor(n/3)*50+'%"></div>'
const escapeHTML=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const read=(k,d)=>JSON.parse(localStorage.getItem('wl3:'+k)??'null')??d
const write=(k,v)=>localStorage.setItem('wl3:'+k,JSON.stringify(v))
let user=read('user',''),data=read('bag'+user,{cart:{},fav:[]}),accounts=read('accounts',{})
const save=()=>write('bag'+user,data)
let page=user||read('guest',false)?'home':'welcome',slide=0,cat=0,query='',sort='',brand='',ceiling='',search=false
const cats=['Все','Электроинструмент','Аккумуляторы','Оснастка','Измерительные приборы','Наборы инструментов']
const groups={sets:5,laser:4,accessory:3,battery:2}
function prepare(rows){
 return [...rows,...[2,4,6,9].map((v,i)=>({id:501+i,name:'Аккумулятор '+v+'.0 А·ч',cat:'battery',desc:'Уточните совместимость с инструментом',price:''}))].map(p=>({...p,
 group:p.id===200?4:groups[p.cat]||1,brand:p.cat==='battery'?'':p.id>=200?'Ruiba':'Feng Bao',
 amount:Number(p.price.replace(/\D/g,'')),pic:p.cat==='battery'?2:p.cat==='impact'?8:p.id===20?3:[21,22].includes(p.id)?1:p.cat==='accessory'?4:p.cat==='laser'||p.id===200?7:p.id===30?5:0
 })).sort((a,b)=>[20,501,21,17].indexOf(b.id)-[20,501,21,17].indexOf(a.id))
}
let items=prepare(inventory)
const find=id=>items.find(p=>p.id==id),money=n=>n.toLocaleString('ru-RU')+' ₽',price=p=>p.amount?money(p.amount):'Цена по запросу'
const cart=()=>items.filter(p=>data.cart[p.id]), count=()=>cart().reduce((s,p)=>s+data.cart[p.id],0)
function welcome(){
 return `<section class="welcome"><div class="hero"></div><header>${logo}<div class="tag">Профессиональный <br>инструмент</div></header>
 <article><h1>Больше<br>чем<br>инструмент</h1><p>Надёжные решения <br>для больших дел</p></article>
 <footer><button class="primary login" data-a="login">Войти ${arrow}</button><button class="glass" data-a="register">Зарегистрироваться</button>
 <button class="link" data-a="guest">Продолжить без аккаунта</button></footer></section>`
}
function nav(){
 return '<nav>'+['home','catalog','cart','profile'].map((k,i)=>`<button data-a="${k}" class="${page===k?'active':''}">${icon(k)}${i===2&&count()?'<b>'+count()+'</b>':''}${['Главная','Каталог','Корзина','Профиль'][i]}</button>`).join('')+'</nav>'
}
function searchBox(){
 return `<div class="glass search">${icon('search')}<input type="search" aria-label="Поиск инструментов" placeholder="Поиск инструментов" value="${escapeHTML(query)}"><button data-a="filters" aria-label="Фильтры" class="${brand||sort||ceiling?'active':''}">${icon('filter')}</button></div>`
}
const slides=[['Серия','20V','Подберите аккумулятор<br>для своего инструмента',2,2],['Инструмент','21V','Шуруповёрты и дрели',0,1],['Для резки','УШМ','Угловые шлифмашины',1,1],['Для работы','SDS+','Перфораторы',3,1],['Оснастка','125 мм','Отрезные диски',4,3]]
function banner(){
 const [a,b,c,n]=slides[slide]
 return `<button class="glass banner" data-a="promo"><span>${a}</span><strong>${b}</strong><small>${c}</small>${arrow}${art(n)}</button><button class="counter" aria-label="Следующий слайд" data-a="next">0${slide+1} / 05</button>`
}
function home(){
 return `<header>${logo}<button aria-label="Уведомления" data-a="news" class="${data.seen?'':'redDot'}">${icon('bell')}</button></header>${searchBox()}<div class="slider">${banner()}</div><div class="tiles">${[0,2,4,7,6].map((n,i)=>`<button class="glass tile" data-a="category" data-id="${i+1}">${i===0?'Электро-<br>инструмент':cats[i+1]}${art(n)}${arrow}</button>`).join('')}</div>`
}
function title(s,extra=''){
 return `<button data-a="back" class="back" aria-label="Назад">${icon('back')}</button><header><h2>${s}</h2>${extra}</header>`
}
function catalog(){
 return title('Каталог','<button class="glass square" aria-label="Поиск" data-a="search">'+icon('search')+'</button>')+
 '<small id="amount"></small>'+(search?searchBox():'')+'<div class="chips">'+cats.map((c,i)=>`<button data-a="category" data-id="${i}" class="${cat===i?'primary':'glass'}">${c}</button>`).join('')+'</div><div class="list"></div>'
}
function results(){
 const clean=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]/g,'')
 let filtered=items.filter(p=>(!cat||p.group===cat)&&(!brand||brand===p.brand)&&(!ceiling||p.amount&&p.amount<=+ceiling)&&query.trim().split(/\s+/).every(w=>clean(p.name+p.desc+p.brand).includes(clean(w))))
 if(sort)filtered.sort((a,b)=>!a.amount||!b.amount?!!b.amount-!!a.amount:(a.amount-b.amount)*Number(sort))
 $('#amount').textContent='Товаров • '+filtered.length
 $('.list').innerHTML=filtered.map(p=>card(p)).join('')||empty('По вашему запросу ничего не найдено','Сбросить фильтры')
}
function empty(text,btn='В каталог'){
 return `<div class="empty"><p>${text}</p><button class="glass" data-a="catalog">${btn}</button></div>`
}
function heart(p){
 return `<button class="heart ${data.fav.includes(p.id)?'liked':''}" aria-label="Избранное" data-a="heart" data-id="${p.id}">${icon('heart')}</button>`
}
function step(p){
 const qty=data.cart[p.id]
 return qty?`<div class="step"><button aria-label="Уменьшить" data-a="minus" data-id="${p.id}">−</button>${qty}<button aria-label="Увеличить" data-a="plus" data-id="${p.id}">+</button></div>`:`<button data-a="plus" class="primary buy" aria-label="В корзину" data-id="${p.id}">${icon('cart')}</button>`
}
function photo(p,detail=false){
 const url=location.hostname==='aa1286901.github.io'?'img/':'https://aa1286901.github.io/workline/img/'
 return `<div class="photo">${art(p.pic)}${p.brand&&(detail||![17,21,20,22,11,12,13,14,15,16,18,19,35].includes(p.id))?'<img loading="lazy" alt="" src="'+url+p.id+'.png" onerror="this.remove()">':''}</div>`
}
function card(p){
 return `<div class="glass product" data-product="${p.id}"><button data-a="detail" data-id="${p.id}">${photo(p)}<div><h3>${escapeHTML(p.name.replace(/^(FBH?-\S+) (.+)$/,'$2 $1'))}</h3><small>${escapeHTML(p.brand)}<br>${escapeHTML(p.desc)}</small></div></button>${heart(p)}<div class="cost"><strong>${price(p)}</strong>${step(p)}</div></div>`
}
function basket(){
 let rows=cart(),sum=rows.reduce((s,p)=>s+data.cart[p.id]*p.amount,0)
 return title('Корзина')+(rows.length?`<div class="list">${rows.map(p=>card(p)).join('')}</div><section class="checkout"><header>Итого · ${count()} шт.<strong>${sum?money(sum):'По запросу'}</strong></header>${rows.some(p=>!p.amount)?'<p>Стоимость аккумуляторов уточнит продавец. В сумму они не включены.</p>':''}<button class="primary" data-a="order">Заказать в WhatsApp</button><button class="link" data-a="clear">Очистить корзину</button></section>`:empty('Корзина пока пуста'))
}
function profile(){
 return title('Профиль')+`<section class="settings"><h3>${escapeHTML(accounts[user]?.name||'Гость')}</h3>${user?escapeHTML(user):'<button class="primary" data-a="login">Войти</button><button class="glass" data-a="register">Зарегистрироваться</button>'}<button class="glass" data-a="favorites">Избранное · ${data.fav.length}</button><button class="glass" data-a="news">Уведомления</button><a class="glass" href="https://wa.me/79634150424" target="_blank" rel="noopener">Связаться с магазином</a><button class="link" data-a="logout">${user?'Выйти':'На стартовый экран'}</button></section>`
}
function render(){
 main.innerHTML=page==='welcome'?welcome():`<section class="app ${page}">${({home,catalog,cart:basket,profile,favorites:()=>title('Избранное')+('<div class="list">'+(items.filter(p=>data.fav.includes(p.id)).map(p=>card(p)).join('')||empty('Здесь появятся отмеченные товары'))+'</div>')})[page]()}${nav()}</section>`
 if(page==='catalog'){
 results()
 const chip=$('.chips .primary')
 chip.parentElement.scrollLeft=chip.offsetLeft-16
 }
}
function go(k){dialog.close();page=k;render();scrollTo(0,0)}
function reset(){query=sort=brand=ceiling='';cat=0;search=false}
function modal(html){
 dialog.innerHTML='<button data-a="close" class="close" aria-label="Закрыть">'+icon('x')+'</button>'+html
 dialog.showModal();dialog.scrollTop=0
}
function detail(p){
 modal(`<div class="detail">${heart(p)}${photo(p,true)}<h2>${escapeHTML(p.name)}</h2><p>${escapeHTML(p.brand+' '+p.desc)}</p><small>Изображение для примера. Комплектацию и наличие уточните при заказе.</small><header><strong>${price(p)}</strong>${step(p)}</header><button class="glass" data-a="cart">Перейти в корзину</button></div>`)
}
function filters(){
 modal(`<h2>Фильтры</h2><form id="filters"><label>Бренд<select name="brand"><option value="">Все бренды</option><option>Feng Bao</option><option>Ruiba</option></select></label><label>Цена до, ₽<input type="number" min="1" name="price" placeholder="Без ограничений" value="${ceiling}"></label><label>Сортировка<select name="sort"><option value="">По умолчанию</option><option value="1">Сначала дешевле</option><option value="-1">Сначала дороже</option></select></label><button class="primary">Показать товары</button></form><button class="link" data-a="catalog">Сбросить всё</button>`)
 $('select[name=brand]').value=brand;$('select[name=sort]').value=sort
}

function auth(reg){
 modal(`<h2>${reg?'Регистрация':'Вход'}</h2><p>Профиль хранится только в этом браузере. Используйте отдельный пароль для теста.</p><form id="${reg?'register':'login'}">${reg?'<input name="name" autocomplete="name" placeholder="Ваше имя" required maxlength="50" pattern=".*\\S.*">':''}<input name="email" type="email" autocomplete="username" placeholder="Электронная почта" required maxlength="100"><input type="password" name="password" autocomplete="${reg?'new':'current'}-password" required minlength="6" placeholder="Пароль · от 6 символов"><small role="alert"></small><button class="primary">${reg?'Зарегистрироваться':'Войти'}</button></form><button class="link" data-a="${reg?'login':'register'}">${reg?'Уже есть профиль? Войти':'Зарегистрироваться'}</button>`)
}
async function digest(password,salt){
 const enc=new TextEncoder()
 const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits'])
 return Array.from(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:600000},key,256))).join('.')
}
document.addEventListener('submit',async e=>{
 e.preventDefault()
 let f=e.target,v=Object.fromEntries(new FormData(f))
 if(f.id==='filters'){brand=v.brand;sort=v.sort;ceiling=v.price;search=true;go('catalog');return}
 let email=v.email.toLowerCase(),acc=accounts[email],reg=f.id==='register',error=$('[role=alert]')
 if(reg&&acc){error.textContent='Такой профиль уже есть на устройстве';return}
 f.querySelector('button').disabled=true
 try{
 const salt=acc?.salt||crypto.randomUUID(),hash=await digest(v.password,salt)
 if(!dialog.open||!f.isConnected)return
 if(reg){accounts[email]={name:v.name.trim(),salt,hash};write('accounts',accounts)}
 else if(acc?.hash!==hash){error.textContent='Проверьте почту и пароль. Вход доступен на устройстве регистрации.';return}
 const next=read('bag'+email,{cart:{},fav:[]})
 if(!user){
 for(const [id,n] of Object.entries(data.cart))next.cart[id]=(next.cart[id]||0)+n
 next.fav=[...new Set(next.fav.concat(data.fav))]
 write('bag',{cart:{},fav:[]})
 }
 user=email;write('user',user);data=next;save();go('home')
 }catch{error.textContent='Для входа нужен HTTPS и доступ к хранилищу браузера.'}
 finally{f.querySelector('button').disabled=false}
})
function rotate(delta){
 slide=(slide+delta+5)%5;$('.slider').innerHTML=banner()
}
let startX=null,swiped=0
document.addEventListener('touchstart',e=>{startX=e.target.closest('.slider')?e.touches[0].clientX:null},{passive:true})
document.addEventListener('touchend',e=>{
 if(startX===null||!$('.slider'))return
 let dx=startX-e.changedTouches[0].clientX
 if(Math.abs(dx)>40){rotate(Math.sign(dx));swiped=Date.now()}
 startX=null
})
document.addEventListener('input',e=>{
 if(!e.target.matches('[type=search]'))return
 query=e.target.value
 if(page!=='catalog'){search=true;go('catalog');$('.search input').focus()}else results()
})
document.addEventListener('click',e=>{
 if(e.target===dialog){
 const r=dialog.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
 }
 const btn=e.target.closest('[data-a]')
 if(!btn)return
 const a=btn.dataset.a,id=+btn.dataset.id,p=find(id)
 switch(a){
 case 'guest':write('guest',true);go('home');break
 case 'logout':user='';write('guest',false);write('user','');data=read('bag',{cart:{},fav:[]});go('welcome');break
 case 'register':case 'login':auth(a==='register');break
 case 'home':case 'catalog':case 'profile':case 'cart':case 'favorites':reset();go(a);break
 case 'back':reset();go(page==='favorites'?'profile':'home');break
 case 'search':search=!search;if(!search)reset();render();if(search)$('.search input').focus();break
 case 'filters':filters();break
 case 'category':cat=id;go('catalog');break
 case 'next':if(Date.now()-swiped>400)rotate(1);break
 case 'promo':
 if(Date.now()-swiped<400)break
 cat=slides[slide][4];query=['','Шуруповерт','УШМ','Перфоратор','Диск'][slide];search=!!query;go('catalog');break
 case 'news':
 data.seen=true;save();$('.redDot')?.classList.remove('redDot')
 modal('<h2>Уведомления</h2><p>Новинки в каталоге</p>'+items.filter(p=>p.isNew).map(p=>`<button class="glass notice" data-a="detail" data-id="${p.id}">${escapeHTML(p.name)}<br>${escapeHTML(p.desc)}</button>`).join('')+'<button class="glass notice" data-a="category" data-id="2">Подбор аккумуляторов</button>');break
 case 'detail':detail(p);break
 case 'close':dialog.close();break
 case 'heart':case 'plus':case 'minus':{
 if(a==='heart')data.fav=data.fav.includes(id)?data.fav.filter(x=>x!==id):[...data.fav,id]
 else{data.cart[id]=(data.cart[id]||0)+(a==='plus'?1:-1);if(data.cart[id]<=0)delete data.cart[id]}
 save()
 if(page==='cart'||page==='favorites'||page==='profile')render()
 else{
 const row=$('[data-product="'+id+'"]')
 if(row)row.outerHTML=card(p)
 $('nav').outerHTML=nav()
 }
 if(dialog.open)detail(p)
 break}
 case 'clear':modal('<h2>Очистить корзину?</h2><button class="primary notice" data-a="confirm">Удалить все товары</button><button class="link" data-a="close">Отмена</button>');break
 case 'confirm':data.cart={};save();go('cart');break
 case 'order':{
 const msg=['Здравствуйте! Хочу заказать:',...cart().map(p=>[p.brand,p.name,p.desc,'×',data.cart[p.id],p.amount?money(p.amount*data.cart[p.id]):'уточнить цену'].join(' ')),'Сумма без позиций по запросу: '+money(cart().reduce((s,p)=>s+p.amount*data.cart[p.id],0))].join('\n')
 window.open('https://wa.me/79634150424?text='+encodeURIComponent(msg),'_blank','noopener')
 break}
 }
})
render()
if(location.hostname==='aa1286901.github.io'){
 Promise.all(['fengbao','ruiba'].map(async b=>{
 const r=await fetch('json/'+b+'.json',{cache:'no-cache'})
 if(!r.ok)throw Error()
 return r.json()
 })).then(rows=>{
 const next=prepare(rows.flat())
 if(next.every(p=>Number.isSafeInteger(p.id)&&Number.isFinite(p.amount))){
 items=next
 if(page==='catalog')results()
 if(page==='cart'||page==='favorites')render()
 }
 }).catch(()=>console.warn('Используется сохранённый прайс-лист'))
}
