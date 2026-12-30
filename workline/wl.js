const $=q=>document.querySelector(q), main=$('main'), dialog=$('dialog')
const escapeHTML=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const read=(k,d)=>JSON.parse(localStorage.getItem('wl3:'+k)??'null')??d
const write=(k,v)=>localStorage.setItem('wl3:'+k,JSON.stringify(v))
let user=read('user',''),data=read('bag'+user,{cart:{},fav:[]}),accounts=read('accounts',{})
const save=()=>write('bag'+user,data)
let page='home',slide=0,cat=0,query='',sort='',brand='',ceiling=''
const groups={sets:5,laser:4,accessory:3,battery:2}
function prepare(rows){
 return [...rows,...[2,4,6,9].map((v,i)=>({id:501+i,name:'Аккумулятор '+v+'.0 А·ч',cat:'battery',desc:'Уточните совместимость с инструментом',price:''}))].map(p=>({...p,
 group:p.id===200?4:groups[p.cat]||1,brand:p.cat==='battery'?'':p.id>=200?'Ruiba':'Feng Bao',
 amount:Number(p.price.replace(/\D/g,'')),pic:p.cat==='sets'?6:p.cat==='laser'||p.id===200?5:p.cat==='grinder'&&p.id>24?7:p.cat==='battery'?2:p.cat==='impact'?8:p.id===20?3:[21,22].includes(p.id)?1:p.cat==='accessory'?4:p.cat==='laser'||p.id===200?7:p.id===30?5:0
 })).sort((a,b)=>[20,501,21,17].indexOf(b.id)-[20,501,21,17].indexOf(a.id))
}
let items=prepare(inventory)
const find=id=>items.find(p=>p.id==id),money=n=>n.toLocaleString('ru-RU')+' ₽',price=p=>p.amount?money(p.amount):'Цена по запросу'
const cart=()=>items.filter(p=>data.cart[p.id]), count=()=>cart().reduce((s,p)=>s+data.cart[p.id],0)
function modal(html){
 dialog.innerHTML='<button data-a="close" class="close" aria-label="Закрыть">'+icon('X')+'</button>'+html
 dialog.showModal();dialog.scrollTop=0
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
 if(f.id==='customer'){data.customer=v;save();dialog.close();render();return}
 if(f.id==='filters'){brand=v.brand;sort=v.sort;ceiling=v.price;go('list');return}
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
 unchecked=[];using=false;user=email;write('user',user);data=next;save();go('home')
 }catch{error.textContent='Для входа нужен HTTPS и доступ к хранилищу браузера.'}
 finally{f.querySelector('button').disabled=false}
})
const esc=escapeHTML, icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+symbols[n]+'</svg>'
const logo='<div class="logo"><img class="brand-art ink-light" src="./bar-light.svg" alt="WorkLine" width="584" height="90"><img class="brand-art ink-dark" src="./bar-dark.svg" alt="WorkLine" width="584" height="90"></div>'
const art=n=>'<span class="art" style="background-position:'+n%3*50+'% '+Math.floor(n/3)*50+'%"></span>'
const btn=(a,html,cls='',id='',label='')=>`<button type="button" class="${cls}" data-a="${a}" data-id="${id}" ${label?'aria-label="'+label+'"':''}>${html}</button>`
const ib=(a,i,label,id='',cls='')=>btn(a,icon(i),'square '+cls,id,label)
const row=(a,i,t,h='',id='')=>btn(a,icon(i)+'<span>'+t+'</span><em>'+h+'</em>'+icon('ChevronRight'),'row',id)
const block=(title,body)=>'<h3>'+title+'</h3>'+body
const primary=(a,t,id='')=>btn(a,t,'primary',id)
const wa=txt=>'https://wa.me/79634150424?text='+encodeURIComponent(txt)
const link=(text,msg,cls='primary')=>'<a class="'+cls+'" href="'+wa(msg)+'" target="_blank" rel="noopener">'+text+'</a>'
const groupsList=['Каталог','Электроинструмент','Аккумуляторы','Оснастка и расходники','Измерительные приборы','Наборы инструментов']
const pictures=[0,0,2,4,5,6]
function sub(p){
 if(p.group===1)return p.id===20?'Перфораторы':p.cat==='impact'?'Гайковёрты и винтовёрты':p.cat==='drill'?'Шуруповёрты':[21,22].includes(p.id)?'Болгарки':p.cat==='grinder'?'Пилы':p.id===201?'Лобзики':'Другой инструмент'
 if(p.group===5)return p.name.split('|')[0].trim()
 if(p.group===3)return p.id===35?'Диски':'Цепи'
 if(p.group===4)return [36,37].includes(p.id)?'Дальномеры':'Лазерные уровни'
 return 'Аккумуляторы'
}
let mode=read('theme','light'),section='',collection='',current=0,stack=[],unchecked=[],orderId='',statusFilter=0,using=false,zoomReal=false
const payments=['СБП','На расчётный счёт ИП','Оплата курьеру','Отсрочка по согласованию']
const shipping=['Курьер по Дагестану','СДЭК по России','Самовывоз']
const orders=()=>data.orders||[],who=()=>data.customer?.name||accounts[user]?.name||'',bal=()=>data.demo?4280+orders().reduce((s,o)=>s+(o.demo&&!o.cancel?o.earned-o.used:0),0):0
function theme(){document.documentElement.dataset.theme=mode;$('meta[name=theme-color]').content=page==='welcome'?'#08080a':mode==='dark'?'#101012':'#ffffff'}
function themeBtn(){return ib('theme',mode==='dark'?'Sun':'Moon','Переключить тему')}
function head(t,extra=''){return '<header>'+ib('back','ArrowLeft','Назад')+'<h2>'+esc(t)+'</h2>'+extra+'</header>'}
function nav(){return ''}
let department=''
function bag(){return btn('cart',icon('ShoppingCart')+(count()?'<b>'+count()+'</b>':''),'square bag','','Корзина '+count())}
function welcome(){
 return `<section class="welcome"><div class="hero"></div><div class="logo"><img class="brand-art" src="./brand-dark.svg" width="404" height="200" alt="WorkLine — профессиональный инструмент"></div><h1>Надёжные<br>решения<br>для больших дел</h1><footer>${btn('home','Начать '+icon('ArrowRight'),'enter')}${btn('login','Войти','outline')}${btn('register','Регистрация','plain')}</footer></section>`
}
const searchBox=()=>`<label class="search">${icon('Search')}<input type="search" aria-label="Поиск" placeholder="Поиск по товарам, брендам..." value="${esc(query)}"></label>`
function banner(){
 const p=find([17,21,20][slide])||items[0]
 return btn('detail','<small>'+esc(p.brand)+'</small><strong>'+esc(p.name.split(' ').slice(1).join(' '))+'</strong><span>'+esc(p.name.split(' ')[0])+'</span>'+art(p.pic)+'<b>'+price(p)+'</b>','spot',p.id)+'<div class="dots">'+[0,1,2].map(i=>btn('slide','',slide===i?'on':'',i,'Слайд '+(i+1))).join('')+'</div>'
}
function tile(a,t,n,id,desc=''){return btn(a,art(n)+'<span>'+esc(t).replace('Электроинструмент','Электро&shy;инструмент')+'</span><small>'+desc+'</small>','tile',id)}
function home(){
 const names=['Все',...new Set(items.map(sub))]
 return '<header>'+ib('menu','Menu','Меню')+logo+ib('fav','Heart','Избранное')+bag()+'</header><section class="promo">'+banner()+'</section><div class="shelf">'+names.map((n,i)=>btn('pick',esc(n),(department||'Все')===n?'on':'',i)).join('')+'</div><div class="list">'+items.filter(p=>!department||sub(p)===department).map(p=>card(p)).join('')+'</div>'
}
const filterBtn=()=>ib('filters','SlidersHorizontal','Фильтры','',brand||ceiling||sort?'active':'')
function catalog(){
 return '<header>'+ib('menu','Menu','Меню')+'<h2>Каталог</h2>'+filterBtn()+bag()+'</header>'+searchBox()+
 '<div class="categories">'+[1,2,3,4,5].map(i=>btn('group',art(pictures[i])+'<span>'+groupsList[i]+'<small>Товаров · '+items.filter(p=>p.group===i).length+'</small></span>'+icon('ChevronRight'),'row',i)).join('')+row('all','Boxes','Все товары',items.length)+'</div>'
}
function group(){
 const rows=items.filter(p=>p.group===cat)
 return head(groupsList[cat],filterBtn()+bag())+'<div class="grid">'+[...new Set(rows.map(sub))].map((s,i)=>tile('sub',s,rows.find(p=>sub(p)===s).pic,i,'('+rows.filter(p=>sub(p)===s).length+')')).join('')+'</div>'+btn('allGroup','Все товары категории','outline')
}
function heart(p){return ib('heart','Heart',data.fav.includes(p.id)?'Убрать из избранного':'В избранное',p.id,data.fav.includes(p.id)?'liked':'')}
function step(p){
 return data.cart[p.id]?`<div class="step">${ib('minus','Minus','Уменьшить',p.id)}${data.cart[p.id]}${ib('plus','Plus','Увеличить',p.id)}</div>`:ib('plus','ShoppingCart','В корзину',p.id,'buy')
}
function card(p,basket=false){
 return `<article class="product">${basket?'<input type="checkbox" aria-label="Выбрать товар" value="'+p.id+'" '+(unchecked.includes(p.id)?'':'checked')+'>':''}
 ${btn('detail','<span class=photo>'+art(p.pic)+(p.brand?original(p):'')+'</span><span>'+esc(p.name)+'<strong>'+price(p)+'</strong><small>'+esc(p.desc)+'</small></span>','productInfo',p.id)}
 ${basket?ib('remove','Trash2','Удалить',p.id):heart(p)}${step(p)}</article>`
}
const titles={fav:'Избранное',new:'Новинки',offers:'Акции'}
function list(){
 return head(titles[collection]||section||brand||groupsList[cat],filterBtn()+bag())+searchBox()+'<div class="between"><small id="found"></small>'+btn('reset','Сбросить','blue')+'</div><div class="list"></div>'
}
function results(){
 const clean=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]/g,'')
 let filtered=items.filter(p=>(!cat||p.group===cat)&&(!section||sub(p)===section)&&(!brand||brand===p.brand)&&(!ceiling||p.amount&&p.amount<=+ceiling)&&query.trim().split(/\s+/).every(w=>clean(p.name+p.desc+p.brand).includes(clean(w)))&&(!collection||(collection==='fav'?data.fav.includes(p.id):collection==='new'?p.isNew:p.sale)))
 if(sort)filtered.sort((a,b)=>!a.amount||!b.amount?!!b.amount-!!a.amount:(a.amount-b.amount)*Number(sort))
 $('#found').textContent='Товаров · '+filtered.length
 $('.list').innerHTML=filtered.map(p=>card(p)).join('')||empty(collection==='offers'?'Сейчас нет активных акций':collection==='fav'?'Нет подходящих товаров в избранном':'Товары не найдены')
}
function empty(t){return '<div class="empty">'+icon('Package')+'<p>'+t+'</p>'+btn('catalog','Открыть каталог','outline')+'</div>'}
function filters(){
 modal(`<h2>Фильтры</h2><form id="filters"><label>Бренд<select name="brand"><option value="">Все бренды</option><option>Feng Bao</option><option>Ruiba</option></select></label><label>Цена до, ₽<input type="number" min="1" name="price" placeholder="Без ограничений" value="${ceiling}"></label><label>Сортировка<select name="sort"><option value="">По умолчанию</option><option value="1">Сначала дешевле</option><option value="-1">Сначала дороже</option></select></label><button class="primary">Показать товары</button></form>${btn('reset','Сбросить всё','link')}`)
 $('select[name=brand]').value=brand;$('select[name=sort]').value=sort
}
const original=p=>'<img alt="" src="https://aa1286901.github.io/workline/img/'+p.id+'.png" loading="lazy" onload="if(this.previousElementSibling)this.previousElementSibling.style.visibility=&quot;hidden&quot;" onerror="this.remove()">'
function detail(){
 const p=find(current)
 return head('',bag())+`<div class="detail"><div><div class="large">${art(p.pic)}${zoomReal?original(p):''}${ib('zoom','ZoomIn','Увеличить')}</div>
 <div class="thumbs">${btn('illustration',art(p.pic),zoomReal?'':'selected','','Иллюстрация')}${p.brand?btn('photo',original(p)+icon('Package'),zoomReal?'selected':'','','Фото товара'):''}</div></div>
 <section><h3>${esc(p.brand||'WorkLine')}</h3><h2>${esc(p.name)}</h2><p>${esc(p.desc)}</p><small>Артикул · ${p.id}</small><h2 class="price">${price(p)}</h2>
 ${data.demo&&p.amount?'<em>Демо · +'+Math.floor(p.amount/100)+' бонусов</em>':''}
 <p class="stock">${icon('CircleHelp')} Наличие уточнит продавец</p><small>Первое изображение — иллюстрация.</small>
 <div class="actions">${data.cart[p.id]?step(p)+primary('cart','В корзину'):primary('plus',icon('ShoppingCart')+' В корзину',p.id)}${heart(p)}</div></section></div>`
}
function summary(){
 const lines=cart().filter(p=>!unchecked.includes(p.id)).map(p=>({id:p.id,name:p.name,brand:p.brand,desc:p.desc,amount:p.amount,pic:p.pic,qty:data.cart[p.id]}))
 const sum=lines.reduce((s,p)=>s+p.amount*p.qty,0),used=using?Math.min(bal(),sum):0
 return {lines,sum,used,total:sum-used,earned:Math.floor((sum-used)/100),unknown:lines.some(p=>!p.amount),qty:lines.reduce((s,p)=>s+p.qty,0)}
}
function totals(o){
 return '<div class="summary"><div>Товары ('+o.qty+')<span>'+money(o.sum)+'</span></div>'+(o.used?'<div>Демобонусы<em>−'+money(o.used)+'</em></div>':'')+'<div><b>Итого</b><b>'+(o.unknown&&!o.sum?'По запросу':money(o.total))+'</b></div></div>'+(o.unknown?'<small>Позиции без цены в сумму не включены.</small>':'')
}
function basket(){
 let o=summary()
 return head('Корзина ('+count()+')',count()?btn('clear','Очистить','red'):'')+(!count()?empty('Ваша корзина пуста'):'<div class="list">'+cart().map(p=>card(p,true)).join('')+'</div>'+row('redeem','Coins','Бонусы',using?'Применены':'')+totals(o)+(o.qty?primary('checkout','Оформить заказ'):'<p>Выберите товары для оформления</p>'))
}
function customer(){
 const c=data.customer||{}
 modal(`<h2>Получатель</h2><form id="customer"><label>Имя или организация<input required maxlength="70" pattern=".*\\S.*" name="name" autocomplete="name" value="${esc(who())}"></label>
 <label>Телефон<input required name="phone" type="tel" autocomplete="tel" pattern="(?:[^0-9]*[0-9]){10,15}[^0-9]*" title="Введите от 10 до 15 цифр" maxlength="24" value="${esc(c.phone||'')}"></label><label>Адрес доставки<input name="address" maxlength="160" autocomplete="street-address" placeholder="Город, улица, дом" value="${esc(c.address||'')}" ${page==='checkout'&&data.ship!==2?'required':''}></label><button class="primary">Сохранить</button></form>`)
}
function options(type,labels,icons){
 return labels.map((t,i)=>`<label class="choice"><input type="radio" name="${type}" value="${i}" ${(data[type]||0)===i?'checked':''}>${icon(icons[i])}<span>${t}</span></label>`).join('')
}
const payOptions=()=>options('pay',payments,['QrCode','Landmark','Wallet','Clock'])
function checkout(){
 let c=data.customer||{}
 return head('Оформление заказа')+'<div class="progress"><b>Доставка</b><span>Оплата</span><span>Подтверждение</span></div>'+
 block('1. Получатель',row('customer','UserRound',esc(c.name||'Указать данные')+'<small>'+esc([c.phone,data.ship!==2&&c.address].filter(Boolean).join(' · '))+'</small>','Изменить'))+
 block('2. Доставка',options('ship',shipping,['Truck','Package','Store'])+'<small>Стоимость и сроки доставки согласуются с магазином.</small>')+
 block('3. Способ оплаты',payOptions())+totals(summary())+'<p>Заявка сохранится в этом браузере. На следующем экране её можно отправить продавцу через WhatsApp.</p>'+primary('place',data.demo?'Создать демозаказ':'Продолжить')
}
function place(){
 const c=data.customer
 if(!c?.phone||!c.name.trim()||data.ship!==2&&!c.address.trim())return customer()
 const o=summary()
 if(!o.qty)return go('cart')
 orderId=crypto.randomUUID().slice(0,8).toUpperCase()
 Object.assign(o,{id:orderId,date:new Date().toLocaleDateString('ru-RU'),customer:{...c},ship:data.ship||0,pay:data.pay||0,demo:!!data.demo})
 data.orders=[o,...orders()]
 for(const p of o.lines)delete data.cart[p.id]
 using=false;save();stack=[];go('payment',false)
}
function message(o){
 return ['Здравствуйте! Заявка №'+o.id,o.customer.name+', '+o.customer.phone,shipping[o.ship]+(o.ship!==2?' · '+o.customer.address:''),...o.lines.map(p=>[p.brand,p.name,p.desc,'×',p.qty,p.amount?money(p.amount*p.qty):'уточнить цену'].join(' ')),'Сумма по прайсу '+money(o.sum)+' без доставки и позиций по запросу.',payments[o.pay],o.pay===0?'Пришлите, пожалуйста, ссылку для оплаты по СБП.':'Подтвердите, пожалуйста, наличие и условия.'].join('\n')
}
function qr(url){
 const q=new QRCode(0,1);q.addData(url);q.make()
 const n=q.getModuleCount();let d=''
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(i,j))d+='M'+j+' '+i+'h1v1h-1z'
 return '<svg class="qr" role="img" aria-label="QR-код запроса в WhatsApp" viewBox="-4 -4 '+(n+8)+' '+(n+8)+'"><path d="'+d+'"/></svg>'
}
const activeOrder=()=>orders().find(o=>o.id===orderId)
function payment(){
 const o=activeOrder()
 if(!o)return head('Заказ')+empty('Заявка не найдена')
 const msg=message(o),request='Здравствуйте! Нужна ссылка СБП для заявки №'+o.id+'.'
 return head(o.pay===0?'Оплата':'Подтверждение')+`<div class="bill">${o.cancel?'Отменён':o.demo?'Демозаказ':'Заявка сохранена на устройстве'}<h2>${o.unknown&&!o.sum?'Цена по запросу':money(o.total)}</h2><small>№${o.id} от ${o.date} · ${payments[o.pay]}</small></div>
 ${!o.cancel&&!o.demo?`<div class="center">${o.pay===0?'<h2>СБП</h2><b>Запрос ссылки на оплату</b><p>QR-код открывает чат с продавцом. Сначала отправьте состав заказа. Оплата доступна после подтверждения суммы магазином.</p>'+qr(wa(request)): '<p>Отправьте заявку для подтверждения условий.</p>'}
 ${link('Отправить заказ в WhatsApp',msg)}${btn('copy',icon('Copy')+' Копировать заявку','link')}</div>`:'<p>Заявка не отправляется. Деньги не списываются.</p>'}
 ${block('Состав заказа',o.lines.map(p=>'<p>'+esc(p.name)+' × '+p.qty+'</p>').join(''))}
 ${totals(o)}<p>${esc(shipping[o.ship])} · ${esc(o.customer.name)}<br>${esc(o.customer.phone)} ${o.ship===2?'':esc(o.customer.address)}</p>
 ${btn('repeat','Повторить заказ','outline')}${!o.cancel?btn('cancel','Отменить локальную заявку','link'):''}`
}
function historyPage(){
 const list=orders().filter(o=>!statusFilter||(statusFilter===2?o.cancel:!o.cancel))
 return head('Мои заказы')+'<div class="tabs">'+['Все','Сохранённые','Отменённые'].map((s,i)=>btn('status',s,i===statusFilter?'selected':'',i)).join('')+'</div>'+ (list.map(o=>btn('order',`<div class="between"><b>Заказ №${o.id}</b><em>${o.cancel?'Отменён':o.demo?'Демо':'Заявка'}</em></div><small>${o.date} · ${o.qty} шт.</small><strong>${o.unknown&&!o.sum?'По запросу':money(o.total)}</strong><div class="preview">${o.lines.slice(0,4).map(p=>art(p.pic)).join('')}${icon('ChevronRight')}</div>`,'order',o.id)).join('')||empty('Здесь появятся ваши заказы'))
}
function profile(){
 return head('Мой профиль',themeBtn())+'<div class="user">'+icon('CircleUserRound')+'<span><b>'+esc(who()||'Гость')+'</b><small>'+esc(user||data.customer?.phone||'Локальный профиль')+'</small></span></div>'+
 (user?'':primary('login','Войти или зарегистрироваться'))+
 row('team','Boxes','Команда WorkLine','Демо')+row('customer','UserRound','Мои данные')+row('customer','MapPin','Адрес доставки')+row('orders','ClipboardList','Мои заказы')+row('methods','CreditCard','Способы оплаты')+
 row('bonus','Coins','Бонусы и скидки',bal().toLocaleString('ru'))+row('fav','Heart','Избранное',data.fav.length||'')+row('news','Bell','Уведомления')+row('support','Headset','Поддержка')+row('settings','Settings','Настройки')+row('logout','LogOut',user?'Выйти':'На заставку')
}
function bonus(){
 return head('Бонусы и скидки')+`<div class="balance">${icon('Coins')}Ваш баланс<h1>${bal().toLocaleString('ru')}</h1>бонусов<p>${data.demo?'Деморежим · 1 бонус = 1 ₽':'Программа магазина пока не подключена'}</p>${btn(data.demo?'apply':'demo',data.demo?'Использовать бонусы':'Попробовать деморежим','outline')}</div>`+
 (data.demo?'<p>Тестовый баланс 4 280. Начисление 1% за демозаказ. Демозаказы не отправляются магазину.</p>'+btn('demo','Выйти из деморежима','link'):'')+
 block('История начислений',data.demo?orders().filter(o=>o.demo&&!o.cancel).map(o=>row('order','Coins','Демозаказ №'+o.id,'+'+o.earned+' / −'+o.used,o.id)).join('')+'<p>Стартовый баланс · +4 280</p>':'<p>Начислений пока нет</p>')
}
function settings(){return head('Настройки')+row('team','Boxes','Сменить роль','Демо')+row('theme',mode==='dark'?'Moon':'Sun','Тема',mode==='dark'?'Тёмная':'Светлая')+row('demo','Gift','Деморежим бонусов',data.demo?'Вкл':'Выкл')+'<p>Данные профиля, заказы и избранное хранятся только в этом браузере.</p>'}
const screens={home,catalog,group,list,detail,cart:basket,checkout,payment,orders:historyPage,profile,settings,bonus}
function render(){
 theme()
 const sx=$('main .shelf')?.scrollLeft||0
 const layered=['detail','cart','checkout'].includes(page)
 if(layered&&!document.querySelector('#underlay')&&main.firstElementChild){
 const bg=main.firstElementChild
 bg.id='underlay'
 bg.inert=true
 bg.style.top=-scrollY+'px'
 document.body.append(bg)
 }else if(!layered)document.querySelector('#underlay')?.remove()
 document.body.classList.toggle('layered',layered)
 main.innerHTML=page==='welcome'?welcome():`<section class="app ${page==='list'?'listing':page}">${data.demo?btn('demo','Деморежим · выключить','demo'):''}${screens[page]()}${nav()}</section>`
 if(page==='list')results()
 if($('main .shelf'))$('main .shelf').scrollLeft=sx
}
function reset(){cat=0;brand=sort=ceiling=query=section=collection=''}
function go(next,remember=true){
 dialog.close()
 if(remember&&next!==page&&page!=='welcome')stack.push({page,y:scrollY,current,sx:$('.shelf')?.scrollLeft||0})
 if(page==='welcome'&&next==='home')write('guest',true)
 if(['catalog','home','profile','orders'].includes(next)){stack=[];reset();statusFilter=0}
 page=next;render();scrollTo(0,0)
}
function back(){
 const prev=stack.pop()
 if(!prev)return go(page==='payment'?'orders':'home')
 page=prev.page;current=prev.current
 if(['catalog','home','profile'].includes(page))reset()
 if(page==='group'){section=query='';if(!cat){page='catalog';reset()}}
 render();if($('.shelf'))$('.shelf').scrollLeft=prev.sx;scrollTo(0,prev.y)
}
function refresh(){save();render()}
function confirmAction(t,a){modal('<h2>'+t+'</h2>'+primary(a,'Подтвердить')+btn('close','Назад','link'))}
document.addEventListener('input',e=>{
 if(e.target.type!=='search')return
 query=e.target.value
 if(page!=='list'){go('list');$('.search input').focus()}else results()
})
document.addEventListener('change',e=>{
 let f=e.target
 if(f.type==='checkbox'){unchecked=unchecked.filter(x=>x!==+f.value);if(!f.checked)unchecked.push(+f.value);render()}
 if(f.type==='radio'){data[f.name]=+f.value;save();if(!dialog.open)render()}
})
let startX
document.addEventListener('touchstart',e=>{startX=e.target.closest('.promo')?e.touches[0].clientX:null},{passive:true})
document.addEventListener('touchend',e=>{
 if(page!=='home'||startX==null||!$('.promo'))return
 let dx=startX-e.changedTouches[0].clientX
 if(Math.abs(dx)>40){slide=(slide+Math.sign(dx)+3)%3;$('.promo').innerHTML=banner()}
 startX=null
})
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-a]')
 if(!b)return
 const a=b.dataset.a,id=+b.dataset.id,p=find(id)
 switch(a){
 case 'team':location.href='team.html?v=62004a76#roles';break
 case 'close':dialog.close();break
 case 'back':back();break
 case 'theme':mode=mode==='light'?'dark':'light';write('theme',mode);render();break
 case 'pick':department=id?[...new Set(items.map(sub))][id-1]:'';render();$('.shelf .on').scrollIntoView({block:'nearest',inline:'center'});break
 case 'menu':modal('<h2>Меню</h2>'+row('catalog','LayoutGrid','Каталог')+row('profile','UserRound','Профиль')+row('orders','ClipboardList','Мои заявки')+row('news','Bell','Уведомления')+row('theme','Moon','Сменить тему')+row('home','House','Главная')+row('brands','BadgeCheck','Бренды')+row('fav','Heart','Избранное')+row('settings','Settings','Настройки'));break
 case 'login':case 'register':auth(a==='register');break
 case 'logout':user='';write('guest',false);write('user','');data=read('bag',{cart:{},fav:[]});stack=[];using=false;unchecked=[];go('welcome',false);break
 case 'slide':slide=id;$('.promo').innerHTML=banner();break
 case 'news':data.seen=true;refresh();modal('<h2>Уведомления</h2>'+row('new','Sparkles','Новинки каталога')+row('orders','ClipboardList','Мои заявки',orders().length));break
 case 'brands':modal('<h2>Бренды</h2>'+['Feng Bao','Ruiba'].map((n,i)=>row('brand','BadgeCheck',n,'',i)).join(''));break
 case 'brand':reset();brand=['Feng Bao','Ruiba'][id];go('list');break
 case 'all':case 'reset':reset();go('list');break
 case 'allGroup':section='';go('list');break
 case 'group':reset();cat=id;go('group');break
 case 'sub':section=[...new Set(items.filter(p=>p.group===cat).map(sub))][id];go('list');break
 case 'new':case 'offers':case 'fav':reset();collection=a;go('list');break
 case 'filters':filters();break
 case 'detail':{
 const src=b.querySelector('.photo,.art')?.getBoundingClientRect()
 current=id;zoomReal=!!p.brand;go('detail')
 if(src)travel($('.large'),src,true)
 break}
case 'photo':case 'illustration':zoomReal=a==='photo';render();break
 case 'zoom':modal('<div class="large">'+art(find(current).pic)+(zoomReal?original(find(current)):'')+'</div>');break
 case 'heart':data.fav=data.fav.includes(id)?data.fav.filter(x=>x!==id):[...data.fav,id];refresh();break
 case 'plus':case 'minus':case 'remove':
 data.cart[id]=(data.cart[id]||0)+(a==='plus'?1:-1)
 if(data.cart[id]<=0||a==='remove')delete data.cart[id]
 unchecked=unchecked.filter(x=>x!==id)
 const src=b.closest('article')?.querySelector('.photo')||$('main .large')
 if(a==='plus'&&src&&$('main .bag')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const r=src.getBoundingClientRect(),copy=src.cloneNode(true)
 copy.querySelector('button')?.remove()
 copy.style.cssText='position:fixed;z-index:100;pointer-events:none;left:'+r.x+'px;top:'+r.y+'px;width:'+r.width+'px;height:'+r.height+'px'
 document.body.append(copy)
 travel(copy,$('.bag').getBoundingClientRect(),false)
 }
 refresh();break
 case 'clear':confirmAction('Очистить корзину?','empty');break
 case 'empty':dialog.close();data.cart={};unchecked=[];using=false;refresh();break
 case 'customer':customer();break
 case 'methods':modal('<h2>Способы оплаты</h2>'+payOptions()+primary('close','Готово'));break
 case 'place':place();break
 case 'order':orderId=b.dataset.id;go('payment');break
 case 'copy':{const msg=message(activeOrder());try{await navigator.clipboard.writeText(msg);b.textContent='Скопировано'}catch{modal('<textarea readonly>'+esc(msg)+'</textarea>')}break}
 case 'status':statusFilter=id;render();break
 case 'repeat':for(const line of activeOrder().lines)if(find(line.id))data.cart[line.id]=(data.cart[line.id]||0)+line.qty;unchecked=[];save();go('cart');break
 case 'cancel':confirmAction('Отменить только на устройстве? Если заявка отправлена, сообщите продавцу.','cancelled');break
 case 'cancelled':activeOrder().cancel=true;save();go('orders');break
 case 'demo':data.demo=!data.demo;using=false;refresh();break
 case 'apply':using=true;go('cart');break
 case 'redeem':if(data.demo){using=!using;render()}else go('bonus');break
 case 'support':modal('<h2>Поддержка</h2><p>WorkLine · +7 963 415-04-24</p>'+link('Написать в WhatsApp','Здравствуйте! Нужна консультация по инструменту.'));break
 default:if(screens[a])go(a)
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
 if(page==='list')results()
 else if(['home','cart','group','catalog'].includes(page))render()
 }
 }).catch(()=>console.warn('Используется сохранённый прайс-лист'))
}

function travel(el,target,opening){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const r=el.getBoundingClientRect()
 const x=target.x-r.x+(target.width-r.width)/2,y=target.y-r.y+(target.height-r.height)/2
 const motion=el.animate([{transform:'none'},{transform:'translate('+x+'px,'+y+'px) scale('+target.width/r.width+')',opacity:opening?1:.25}],{duration:390,direction:opening?'reverse':'normal',easing:'ease-in'})
 if(!opening)motion.onfinish=()=>el.remove()
}
