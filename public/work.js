
symbols.ChevronDown='<path d="m6 9 6 6 6-6"/>'
symbols.X='<path d="M6 6l12 12M6 18 18 6"/>'
symbols.Team='<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2M16 3a4 4 0 0 1 0 8m2 3a6 6 0 0 1 4 6v1"/>'
const $=q=>q.startsWith('#')||q.startsWith('input[')?(document.querySelector('dialog[open] '+q)||document.querySelector('.page-current '+q)||document.querySelector(q)):document.querySelector(q), icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+symbols[k]+'</svg>',rub=n=>n.toLocaleString('ru-RU')+' ₽',sum=a=>a.reduce((s,n)=>s+n,0),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const roles=["Торговый представитель","Заведующий складом","Водитель","РОП"],names=roles.slice(),icons=["Store","Boxes","Truck","Team"]
let shops, stops, addr, products, d
let signedIn=false, storeGroup=0, searchVisible=false
const themeKey='workline.appearance'
function logout(){Road.stop();leave(true)}
function chooseRole(role){
 if(role===2&&!d.drivers.length)return alert('Добавьте водителя в справочниках склада')
 if(role===0||role===2){
  openPanel(role===0?6:7)
 }else selectTeamUser(role)
}
function enterAs(role,index){
 if(role===0)d.rep=index
 if(role===2)d.driver=index
 selectTeamUser(role)
}

function directions(ids){
 return 'https://yandex.ru/maps/?mode=routes&rtt=auto&rtext=~'+ids.map(i=>(stops[i][1]||encodeURIComponent('Дагестан, '+addr[i]))).join('~')
}
function itinerary(ids){
 if(d.r!==0&&d.r!==3)return ''
 if(!ids.length)return '<p class="box">На этот день визитов нет</p>'
 const left=day?ids:ids.filter(i=>!doneAt(i))
 const link=(points,label,secondary=false)=>'<a class="btn'+(secondary?' alt':'')+'" rel="noopener noreferrer" target="_blank" href="'+directions(points)+'">'+icon('MapPin')+' '+label+'</a>'
 return '<section style="text-align:center">'+(left.length?link(left,'Построить маршрут · '+left.length):'<p>Все точки посещены</p>')+
 '<small>Яндекс Карты · от вашего местоположения</small>'+
 (left.length<ids.length?link(ids,'Весь маршрут · '+ids.length,!!left.length):'')+'</section>'
}


const states=['В резерве','Собран','У водителя','В пути','Доставлен','Не доставлен','В рейсе','На сборке','На проверке','На доработке','Загружен','На подтверждении','Отменён']
const price=i=>Number(products[i].price.replace(/[^0-9.,]/g,'').replace(',','.'))
const orderPrice=(o,i)=>o.prices?.[i]??price(i)
const draftPrice=(i,n=cart[i])=>CRM.cost(idx,i,n,CRM.allowedDraft()?approval.rate:0)
let paymentMode=0,approval=null,creditOrder=false
const draftOrder=()=>({q:cart,prices:products.map((_,i)=>draftPrice(i))})
const total=o=>sum(o.q.map((n,i)=>n*orderPrice(o,i)))
const time=()=>new Date().toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'})
let tab=0,day=0,detail='',idx=0,cart=[],filter=0
const button=(txt,act,cl='btn')=>'<button class="'+cl+'" onclick="'+act+'">'+txt+'</button>'
const row=(k,title,sub,act,end=icon('ChevronRight'),cl='')=>{
 const kind=symbols[k]?k:'step'
 const suffix=end&&typeof end==='string'&&!end.startsWith('<')?'<span class="wl-value">'+end+'</span>':end
 return button('<span class="square wl-glyph" data-glyph="'+kind+'">'+(symbols[k]?icon(k):k)+'</span><span class="grow"><b>'+title+'</b><small>'+sub+'</small></span>'+suffix,act,'row '+cl)
}
const tabs=(a,v,fn)=>'<div class="tabs">'+a.map((t,i)=>button(t,fn+'('+i+')',v===i?'on':'')).join('')+'</div>'
const hero=(label,title,a,b)=>'<section class="hero"><small class="wl-kicker">'+label+'</small><h1>'+title+'</h1><div class="flex">'+[a,b].map(([n,t])=>'<div><b>'+n+'</b><small>'+t+'</small></div>').join('')+'</div></section>'
function go(n){reportDays=30;leadGroup=0;leadWorker=leadProduct=-1;closePanel();storeGroup=0;searchVisible=false;repSubview='';storeQuery=orderQuery='';orderGroup=0;routeSelection=false;selectedStores=[];saleStore='';trail=[];repFilter=tripFilter=brandFilter='';clearUI();runId=null;historyDay="";tab=n;detail='';filter=0;day=0;render(true)}
function selectTeamUser(n){signedIn=true;d.r=n;go(homeTab(n))}
function openItem(type,n){if(d.r===3){trail.push([detail,idx,runId,day]);if(detail!==4)runId=null}detail=type;idx=n;render(true)}
function changeDay(n){day=n;render()}
function changeFilter(n){filter=n;render()}
const visit=i=>d.visits.find(v=>!v.date&&v.i===i&&(v.text==='Визит завершён'||v.completed)),last=i=>visit(i)?'Сегодня, '+visit(i).t:d.visits.find(v=>v.i===i&&v.date)?.t||'Визитов пока нет'
const shopRow=(i,j)=>row(j===undefined?'Store':j+1,shops[i],addr[i]+'<br>'+(d.r===3?person(d.reps,ownerOf(i))+' · ':'')+(d.tasks[i]?'Поручение · '+esc(d.tasks[i])+'<br>':'')+(ongoing(i)?'Идёт визит · ':'')+last(i)+(d.debt[i]?' · Долг '+rub(d.debt[i]):''),'openItem(1,'+i+')',doneAt(i)&&!day?'<span class="done">'+icon('Check')+'</span>':icon('ChevronRight'))
function statusTag(o){
 const color=o.s===4?'success':o.s===5||o.s===9?'danger':[2,3,7,8].includes(o.s)?'moving':[1,10].includes(o.s)?'success':''
 return '<span class="status '+color+'">'+stage(o)+'</span>'
}
function orderRow(o){
 const summary='<span class="grow"><b>№ '+o.id+'</b><small>'+shops[o.i]+'</small></span>'
 const amount='<span class="right"><b>'+rub(total(o))+'</b>'+statusTag(o)+'</span>'
 if(d.r===0)return repOrder(o,button(summary+amount,'openItem(2,'+o.id+')','row order-card'))
 return button('<span class="wl-pair"><b>№ '+o.id+'</b><b>'+rub(total(o))+'</b></span><span class="wl-customer">'+esc(shops[o.i])+'</span><small>'+esc(addr[o.i])+'</small><span class="wl-pair wl-order-meta">'+statusTag(o)+'<small>'+sum(o.q)+' шт.'+(o.boxes?' · '+o.boxes+' ящ.':'')+'</small></span>','openItem(2,'+o.id+')','row wl-order'+(o.s===4?' done':''))
}
const empty='<p class="box">Здесь пока нет заказов</p>',list=os=>os.map(orderRow).join('')||empty

let storeQuery='',storeSort=0,routeSelection=false,selectedStores=[],productQuery='',orderQuery='',orderGroup=0,repSubview=''
const storeSortNames=['По названию','По населённому пункту','По сумме долга','По последнему визиту']
function setStoreSort(value){
 storeSort=value
 closePanel()
 render()
}
function liveSearch(event,key){
 if(key==='store')storeQuery=event.target.value
 if(key==='product')productQuery=event.target.value
 if(key==='order')orderQuery=event.target.value
 const id=event.target.id,start=event.target.selectionStart,end=event.target.selectionEnd
 render()
 const next=$('#'+id)
 if(next){next.focus({preventScroll:true});next.setSelectionRange(start,end)}
}
const searchBar=(id,label,value,key)=>'<label class="search-bar">'+icon('Search')+'<input id="'+id+'" type="text" inputmode="search" aria-label="'+label+'" placeholder="'+label+'" value="'+esc(value)+'" oninput="liveSearch(event,&quot;'+key+'&quot;)"></label>'
function toggleSearch(){
 searchVisible=!searchVisible
 storeQuery=''
 render()
 if(searchVisible)$('#rep-store-search').focus()
}
function chooseGroup(i){storeGroup=i;render()}
function selectRouteMode(){
 routeSelection=!routeSelection
 selectedStores=[]
 render()
}
function toggleRouteStore(i){
 if(ownerOf(i)!==d.rep)return
 selectedStores=selectedStores.includes(i)?selectedStores.filter(x=>x!==i):selectedStores.concat(i)
 render()
}
function repDayShortcut(progress){
 const points=d.routes[0].filter(i=>!doneAt(i))
 const next=d.active??points[0]
 const face=row('Clock','Мой день',progress,'day=0;go(1)',icon('ChevronRight'),'day-card')
 const primary=next==null?'':swMain(d.active===next?'К визиту':'К точке','openItem(1,'+next+')','MapPin')
 return swRow(face,primary,swMap(points)+swAction('Завтра','go(1);changeDay(1)','Clock','sw-change'))
}
function shopShortcut(i){
 const face=row('MapPin',esc(addr[i]),'Последний визит · '+esc(last(i)),'storeHistory('+i+')')
 const more=swMap([i])+swAction('Оплата','debtSheet('+i+')','Coins','sw-change')+swAction('Задача','CRM.plan('+i+')','Clock','sw-history')
 return swRow(face,swMain('Новый заказ','startOrder()','Package'),more)
}
function repeatLine(id,i){
 const o=byId(id)
 if(d.r!==0||o?.rep!==d.rep||ownerOf(o.i)!==d.rep||!o.q[i])return
 idx=o.i
 startOrder(o.q.map((n,k)=>k===i?n:0))
}
function repLine(o,i){
 const p=products[i],qty=o.q[i]
 const action='lineInfo('+o.id+','+i+')'
 const face=row('Package',esc(p.name),qty+' шт. × '+rub(orderPrice(o,i)),action,'<b>'+rub(orderPrice(o,i)*qty)+'</b>')
 const primary=ownerOf(o.i)===d.rep?swMain('В новый заказ','repeatLine('+o.id+','+i+')','Package'):''
 return swRow(face,primary,swAction('Подробнее',action,'ClipboardList'))
}
function lineInfo(id,i){
 const p=products[i],o=byId(id)
 if(d.r!==0||o?.rep!==d.rep)return
 infoSheet(esc(p.name),wrap(esc(p.desc||'')+'<p>Заказ № '+id+' · '+o.q[i]+' шт. × '+rub(orderPrice(o,i))+'</p><b>'+rub(orderPrice(o,i)*o.q[i])+'</b>')+
 (ownerOf(o.i)===d.rep?button('В новый заказ','closePanel();repeatLine('+id+','+i+')'):''))
}
const myPoints=()=>shops.flatMap((_,i)=>ownerOf(i)===d.rep?[i]:[])
function myTasks(){
 return myPoints().flatMap(i=>CRM.profile(i).items.filter(x=>!x.done&&['visit','task','promise'].includes(x.kind)).map(x=>({i,x}))).sort((a,b)=>a.x.due.localeCompare(b.x.due)||b.x.priority-a.x.priority)
}
function repHome(){
 const pts=d.routes[0],left=pts.filter(i=>!doneAt(i)),os=repOrders(d.rep).filter(o=>![4,5,12].includes(o.s)),tasks=myTasks()
 const tiles=[
 [1,'MapPin','Маршрут','Точки и визиты',left.length],
 [0,'Store','Магазины','Поиск и условия',myPoints().length],
 [2,'ShoppingCart','Заказы','В работе',os.length],
 [6,'Wallet','Деньги','Оплаты и сдача'],
 [7,'ClipboardList','Задачи','Что нужно сделать',tasks.length]]
 const own=repOrders(d.rep),plan=agent().monthPlan,actual=sum(own.map(saleValue)),bonus=sum(own.filter(confirmed).map(orderBonus))
 return '<section class="repdesk"><small>Кабинет торгового</small>'+pageTitle('Главная',esc(agent().name)+' · '+dateLabel(stamp()))+
 deskGrid(tiles)+
 deskGrid([[9,'Gift','Мои результаты',planPercent(actual,plan)+' плана · '+rub(bonus)],[8,'Clock','История визитов','Посещения магазинов']],'Результаты и визиты')+'</section>'
}
function repResults(){
 const own=repOrders(d.rep),rates=activeRates(),priority=products.flatMap((p,i)=>rates[i]?[{p,rate:rates[i]}]:[])
 const pending=own.filter(o=>!confirmed(o)&&o.s!==5&&orderBonus(o)>0),awarded=own.filter(o=>confirmed(o)&&orderBonus(o)>0)
 const cards=xs=>xs.length?xs.map(o=>row('ShoppingCart','Заказ № '+o.id,esc(shops[o.i])+' · '+esc(stage(o)),'openItem(2,'+o.id+')','+'+rub(orderBonus(o)))).join(''):'<p class="empty-note">Пока нет заказов</p>'
 return pageTitle('Мои результаты',reportMonth)+monthKPIs(own,agent().monthPlan)+h('Что продвигать')+
 (priority.length?'<div class="flat-list">'+priority.map(({p,rate})=>'<div class="row"><span class="grow"><b>'+esc(p.name)+'</b><small>Ставка для новых заказов</small></span><b class="brand-rate">+'+rate+'%</b></div>').join('')+'</div>':'<p class="empty-note">Активных бонусных позиций нет</p>')+
 bonusPanel(own)+disclosure('Ожидают начисления · '+pending.length,cards(pending))+disclosure('Подтверждённые · '+awarded.length,cards(awarded))
}
function repChoose(mode){
 infoSheet('Выберите магазин','<div class="inventory crm"><input type="search" placeholder="Магазин или город" oninput="CRM.filterStores(this)">'+myPoints().map(i=>'<div data-client>'+row('Store',esc(shops[i]),esc(addr[i]),mode===0?'Fin.pay('+i+')':"CRM.plan("+i+",0,false,'"+(mode===1?'task':'visit')+"')")+'</div>').join('')+'</div>')
}
function repFunds(){
 return pageTitle('Мои деньги','Оплаты и сдача наличных')+button('Принять оплату','repChoose(0)')+Fin.wallet()+h('Долги магазинов')+myPoints().filter(i=>d.debt[i]>0).sort((a,b)=>d.debt[b]-d.debt[a]).map(i=>swRow(row('Store',esc(shops[i]),esc(zone({i})),'openItem(1,'+i+')',rub(d.debt[i])),swMain('Оплата','Fin.pay('+i+')','Coins'),swAction('Обещание',"CRM.plan("+i+",0,false,'promise')",'Clock','sw-change'))).join('')
}
function repTasks(){
 const tasks=myTasks()
 return pageTitle('Задачи','Открыто · '+tasks.length)+button('Добавить задачу','repChoose(1)')+tasks.map(({i,x})=>{
 const k=i+','+x.id
 return swRow(row('ClipboardList',esc(shops[i]),esc(x.text)+'<br>'+x.due+' '+(x.clock||'')+(x.due<dayKey(stamp())?' · Просрочено':''),'CRM.finish('+k+')'),swMain('Готово','CRM.finish('+k+')','Check'),swAction('Перенести','CRM.plan('+k+')','Clock','sw-change'))
 }).join('')+CRM.shortcut()
}
function repVisits(){
 return pageTitle('Визиты','Планирование и история')+button('Запланировать визит','repChoose(2)')+CRM.upcoming()+h('Журнал')+d.visits.filter(v=>v.rep===d.rep&&ownerOf(v.i)===d.rep).map(v=>swRow(row('Clock',esc(shops[v.i]),esc(v.t+' · '+v.text),'openItem(1,'+v.i+')'),swMain('Запланировать',"CRM.plan("+v.i+",0,false,'visit')",'MapPin'),swAction('История','storeHistory('+v.i+')','Clock','sw-history'))).join('')
}

function repStores(){
 const ids=shops.flatMap((_,i)=>ownerOf(i)===d.rep?[i]:[])
 const byName=(a,b)=>shops[a].localeCompare(shops[b],'ru')
 const latest=i=>d.visits.findIndex(v=>v.i===i&&(v.completed||v.text==='Визит завершён'))
 const byRecent=i=>latest(i)<0?Infinity:latest(i)
 const compare=[byName,(a,b)=>zone({i:a}).localeCompare(zone({i:b}),'ru')||byName(a,b),(a,b)=>d.debt[b]-d.debt[a]||byName(a,b),(a,b)=>byRecent(a)-byRecent(b)||byName(a,b)][storeSort]
 const groups=[ids,ids.filter(i=>d.debt[i]>0),ids.filter(i=>latest(i)<0)]
 const matches=groups[storeGroup].filter(i=>(shops[i]+' '+addr[i]).toLowerCase().includes(storeQuery.trim().toLowerCase())).sort(compare)
 const routeLink=selectedStores.length?'<div class="action-dock"><a class="btn" target="_blank" rel="noopener" href="'+directions(selectedStores)+'">'+icon('MapPin')+' Открыть в Яндекс Картах</a></div>':''
 const progress=d.routes[0].filter(doneAt).length+' из '+d.routes[0].length+' визитов'
 const controls=button(icon('Search'),'toggleSearch()','square').replace('<button','<button aria-label="Поиск"')+
  button(icon('SlidersHorizontal'),'openPanel(3)','square accent').replace('<button','<button aria-label="Сортировка"')
 return '<div class="flex"><h1 class="grow">Магазины</h1>'+controls+'</div>'+
 (searchVisible?searchBar('rep-store-search','Название или адрес',storeQuery,'store'):'')+
 tabs(['Все','С долгом','Без визита'].map((label,i)=>label+' '+groups[i].length),storeGroup,'chooseGroup')+

 '<div class="store-tools"><small>'+ (routeSelection?'Выбрано: '+selectedStores.length:'Мои магазины')+'</small>'+
 button(routeSelection?'Отмена':'Выбрать для маршрута','selectRouteMode()','tool-button accent')+'</div>'+
 '<div class="flat-list store-list">'+(matches.map(i=>{
  if(!routeSelection){
   const store='<span class="square wl-glyph" data-glyph="Store">'+icon('Store')+'</span><span class="grow"><b>'+shops[i]+'</b><small>'+addr[i]+'</small></span>'
   const debt='<span class="right"><b class="'+(d.debt[i]?'accent':'')+'">'+rub(d.debt[i])+'</b><small>'+last(i)+'</small></span>'
   return repStore(i,button(store+debt+icon('ChevronRight'),'openItem(1,'+i+')','row store-card'))
  }
  const chosen=selectedStores.includes(i)
  return '<button class="row choice-row" aria-pressed="'+chosen+'" onclick="toggleRouteStore('+i+')"><span class="choice">'+(chosen?selectedStores.indexOf(i)+1:'')+'</span><span class="grow"><b>'+shops[i]+'</b><small>'+addr[i]+'</small></span></button>'
 }).join('')||'<p class="empty-note">Магазины не найдены</p>')+'</div>'+routeLink
}
function showRepSubview(view){
 closePanel();tab=4;detail='';repSubview=view
 render(true)
}
function repProfile(){
 if(!repSubview)return settings()
 const previous=repSubview==='day'?button(icon('ArrowLeft')+' Магазины','go(0)','wl-back'):button(icon('ArrowLeft')+' Профиль','go(4)','wl-back')
 if(repSubview==='day')return previous+route()
 if(repSubview==='bonus')return previous+monthlyBonus()
 return previous+pageTitle('План продаж',reportMonth)+monthKPIs(repOrders(d.rep),agent().monthPlan)
}

function route(){
 const points=d.routes[day],visited=day?0:points.filter(doneAt).length
 const next=day?null:d.active??points.find(i=>!doneAt(i))
 const action=next==null?'':focusCard(d.active===next?'Визит продолжается':'Следующая точка',shops[next],addr[next],d.active===next?'Вернуться к визиту':'Открыть магазин','openItem(1,'+next+')')
 return pageTitle(day?'Завтра':'Сегодня',esc(agent().name))+
 '<div class="day-switch" data-day-swipe>'+tabs(['Сегодня','Завтра'],day,'changeDay')+
 (day?'<p>'+points.length+' точек в плане</p>':'<div class="wl-pair"><b>'+visited+' из '+points.length+' визитов</b><small>'+Math.round(100*visited/(points.length||1))+'%</small></div><progress max="'+(points.length||1)+'" value="'+visited+'"></progress>')+
 '</div>'+action+(points.length?'<h2>Точки маршрута</h2>'+points.map((i,j)=>repStore(i,shopRow(i,j),true)).join(''):'<p class="box">Точек в плане пока нет</p>')+
 (points.length?disclosure('Маршрут и долги',itinerary(points)+'<p>Долг точек маршрута · '+rub(sum(points.map(i=>d.debt[i])))+'</p>'):'')+(d.r===0?row('Clock','Планирование и история визитов','Будущие визиты и журнал','go(8)'):'')
}
const homeTab=r=>r===0?5:10
const profileTab=r=>navItems[r].at(-1)[0]
function deskGrid(tiles,title='Разделы'){
 return '<small>'+title+'</small><div class="repgrid '+(tiles.length%2?'odd':'even')+'">'+tiles.map(([n,k,s,sub,v])=>button('<span>'+icon(k)+'</span>'+(v?'<em>'+v+'</em>':'')+'<b>'+s+'</b><small>'+sub+'</small>',typeof n==='number'?'go('+n+')':n,'reptile')).join('')+'</div>'
}
function teamDesk(){
 const r=d.r
 const logistics=['Road.journal()','MapPin','Логистика','Маршруты и отчёты']
 const service=['CRM.hub()','RotateCcw',r===1||r===2?'Возвраты':'Сервис',r===1||r===2?'Обмен и брак':'Обращения и задачи']
 const docs=[2,'ClipboardList','Документы','Движение товара']
 const trips=[2,'Truck','Рейсы','Сборка и загрузка']
 const stock=[1,'Boxes','Товары','Остатки и комплекты']
 const purchase=[0,'Truck','Закупки','Заказы поставщикам']
 const supply=['Fin.providers()','Package','Поставщики','Оплата и доставка']
 const pay=['Fin.payroll()','Banknote','Зарплата','Начисления и авансы']
 const money=[[4,'House','Обзор','Показатели'],[5,'Wallet','Деньги','Касса и счета'],[6,'Landmark','Расчёты','Долги и оплаты'],['Fin.homeSheet()','HandCoins','Сдачи','Проверка платежей']]
 const contacts=['CRM.directory()','Store','Магазины','Условия и контакты']
 const sales=['CRM.funnel()','Percent','Повторные продажи','За 30 дней']
 const sections={
  1:[['Операции',[[1,'ClipboardList','Заказы','Сборка и проверка'],trips,[8,'PackageCheck','Приёмка','Поставки'],[7,'Boxes','Товары','Остатки и комплекты']]],
     ['Склад',[[0,'House','Сводка','Резервы и пересчёт'],[9,...docs.slice(1)],[3,'Truck','Водители','Грузы и деньги'],[4,'Settings','Справочники','Команда и машины'],service,logistics]]],
  2:[['Работа',[[0,'Truck','Рейсы','Маршрут и точки',d.trips.filter(t=>t.driver===d.driver&&t.phase==='sent'&&!t.end).length],[1,'Clock','История','Завершённые рейсы'],[2,'Wallet','Деньги','Итоги и сдача'],logistics,service]]],
  3:[['Продажи',[[0,'House','Сводка','Контроль'],[1,'Team','Команда','Сотрудники'],[8,'ClipboardList','Заказы','Статусы'],[3,'ShoppingCart','Продажи','Показатели'],[2,'Store','Магазины','Визиты и задачи'],[5,'Gift','Бонусы','Планы и KPI']]],
     ['Контроль',[[4,'Truck','Рейсы','Доставка по точкам'],logistics,service,sales]]],
  4:[['Закупки',[[4,'House','Обзор','Потребность в товаре'],purchase,stock,docs]],['Аналитика',[['Stock.reports()','ShoppingCart','К закупке','Рекомендации'],["Stock.reports('slow')",'Clock','Без продаж','От 30 дней']]]],
  5:[['Финансы',[...money,[7,'Percent','Отчёты','Прибыль и расходы'],[9,'Coins','Расходы','Обязательства'],supply,pay]],
     ['Склад и закупки',[[8,'LayoutGrid','Обзор закупок','Потребность в товаре'],purchase,stock,docs]],['Клиенты и доставка',[contacts,sales,service,logistics]]],
  6:[['Финансы',[...money,[7,'Coins','Расходы','Обязательства'],pay]],['Контрагенты',[supply,contacts,service,logistics]]]
 }[r]
 return '<section class="repdesk"><small>'+roles[r]+'</small>'+pageTitle('Главная',esc(names[r])+' · '+dateLabel(stamp()))+sections.map(([title,items])=>deskGrid(items,title)).join('')+(r===5?deskGrid([['openPanel(0)','Team','Кабинеты','Рабочие разделы'],['leave()','LayoutGrid','Импорт','МойСклад и данные'],['selectSource()','Package','Товары','Из копии'],["selectSource(\'counterparty\')",'Store','Магазины','Из копии']],'Управление'):'')+'</section>'
}
// Section renderers reuse the domain modules' markup. Only short forms stay in the dialog.
let sectionArgs=[],sectionOutput=null
const sectionRoutes=new Map()
function registerSection(n,module,key,roles){
 const draw=module[key]
 sectionRoutes.set(n,draw)
 module[key]=(...args)=>{
  if(!signedIn||!roles.includes(d.r))return
  sectionArgs=args
  go(n)
 }
}
registerSection(11,Road,'journal',[1,2,3,5,6])
registerSection(12,CRM,'hub',[0,1,2,3,5,6])
registerSection(13,CRM,'directory',[3,5,6])
registerSection(14,CRM,'funnel',[3,5])
registerSection(15,Fin,'homeSheet',[5,6])
registerSection(16,Fin,'providers',[5,6])
registerSection(17,Fin,'payroll',[5,6])
registerSection(18,Fin,'breakdown',[5])
registerSection(19,Fin,'cashflow',[5])
registerSection(20,Stock,'reports',[3,4,5])
registerSection(21,Fin,'rank',[5])
registerSection(22,Stock,'trace',[1,4,5])
registerSection(23,Stock,'timeline',[1,4,5])
registerSection(24,Stock,'prices',[4,5])
registerSection(25,Road,'report',[1,2,3,5,6])
registerSection(26,Stock,'item',[1,4,5])
function sectionContent(){
 sectionOutput=''
 try{
  sectionRoutes.get(tab)(...sectionArgs)
  return sectionOutput||'<p>Нет данных</p>'
 }finally{sectionOutput=null}
}
function homeTools(){
 return standalone()?'':row('Plus','Установить WorkLine','Добавить на главный экран','installApp()')
}
function settings(){
 return pageTitle('Профиль','')+'<div class="profile-identity"><span class="profile-avatar">'+esc(names[d.r].split(' ').slice(0,2).map(n=>n[0]).join(''))+'</span><div class="grow"><b>'+esc(names[d.r])+'</b><small>'+roles[d.r]+'</small></div></div>'+
 row(d.dark?'Moon':'Sun','Тема',d.dark?'Тёмная':'Светлая','openPanel(4)')+
 settingsList()+homeTools()+button(icon('LogOut')+' Выйти из аккаунта','logout()','btn alt exit')
}
function visitButton(i){
 if(d.active!=null&&d.active!==i)return button('Открыт визит · '+shops[d.active],'openItem(1,'+d.active+')','btn alt')
 return button(icon('MapPin')+(d.active===i?' Завершить визит':' Начать визит'),'toggleVisit()',d.active===i?'btn alt':'btn')
}
function toggleVisit(){
 const finish=d.active===idx
 agent().active=finish?null:idx
 mark(finish?'Визит завершён':'Начало визита')
}
function mark(text,redraw=true){
 const recent=d.visits.filter(v=>!v.date&&v.rep===d.rep&&v.i===idx)
 const started=recent.findIndex(v=>v.text==='Начало визита')
 const ordered=text==='Визит завершён'&&started>=0&&recent.slice(0,started).some(v=>v.text.startsWith('Заказ №'))
 d.visits.unshift({rep:d.rep,i:idx,t:time(),at:stamp(),text,ordered,completed:text.startsWith('Без заказа')});CRM.visited(idx,text)
 if(redraw)render(true)
}
const mapLink=i=>'<a class="btn alt" target="_blank" rel="noopener" href="'+directions([i])+'">'+icon('MapPin')+' Маршрут в Яндекс Картах</a>'
function shop(){
 let i=idx,task=esc(d.tasks[i]),vs=d.visits.filter(v=>v.i===i)
 const purchased=sum(d.orders.filter(o=>o.i===i&&o.s===4).map(saleValue))
 return '<h1>'+shops[i]+'</h1>'+(d.r===0?shopShortcut(i):'<p>'+addr[i]+'</p>')+'<div class="store-metrics"><div class="box"><small>Текущий долг</small><b>'+rub(d.debt[i])+'</b></div><div class="box"><small>Сумма доставок</small><b>'+rub(purchased)+'</b></div></div>'+(d.r===0?'':'<p>Последний визит · '+last(i)+'</p>')+
 (d.r===3?shopTools(i)+Fin.shopInfo(i):visitButton(i)+(d.active===i?'<p class="visit-active">Визит начат</p>':'')+(task?'<div class="box"><b>Задача от РОПа</b><p>'+task+'</p>'+button('Отметить выполнение','completeTask()','btn alt')+'</div>':'')+
 button('Создать заказ покупателя','startOrder()',d.active===i?'btn':'btn alt')+
 Fin.shopInfo(i)+
 disclosure('Адрес и навигация',mapLink(i))+(d.active===i?secondary('Визит без заказа','openPanel(9)'):'') )+
 CRM.card(i)+disclosure('История визитов',vs.map(v=>'<div class="log">'+v.t+' · '+person(d.reps,v.rep)+' · '+esc(v.text)+'</div>').join('')+(vs.length?'':'<p>Визитов пока нет</p>'))+disclosure('Заказы точки',list(d.orders.filter(o=>o.i===i&&(d.r===3||o.rep===d.rep))))
}
function completeTask(){const x=CRM.profile(idx).items.find(x=>x.legacy&&!x.done);if(x)CRM.finish(idx,x.id)}
function noOrder(){if(d.active!==idx)return alert('Сначала начните визит');const reason=$('input[name=reason]:checked').value;agent().active=null;closePanel();mark('Без заказа · '+reason)}
function startOrder(q=products.map(()=>0)){if(d.r!==0||ownerOf(idx)!==d.rep)return;paymentMode=0;approval=null;creditOrder=false;productQuery='';cart=products.map((p,i)=>q[i]||0);detail=3;render(true)}
function createOrder(){if(d.r!==0||ownerOf(idx)!==d.rep||!sum(cart))return;if(CRM.profile(idx).contact.status===7)return alert('Магазин заблокирован')
if(approval&&(!CRM.allowedDraft()||total(draftOrder())>approval.n||approval.type&&!creditOrder))return alert('Изменились условия. Повторно запросите согласование.')
const c=creditOrder?(approval?.type?{ok:true,days:CRM.profile(idx).days}:CRM.check(idx,cart)):null;if(c&&!c.ok)return alert(c.why);if(cart.some((n,i)=>n>Stock.free(i))&&!confirm('Часть позиций превышает доступный остаток. Отправить завскладу на согласование?'))return;let id=Math.max(0,...d.orders.map(o=>o.id))+1;d.orders.unshift({id,i:idx,rep:d.rep,today:true,created:stamp(),rates:activeRates(),prices:draftOrder().prices,credit:!!c,mode:paymentMode,exception:approval?.type?approval.n:0,creditDays:c?.days??0,q:cart.slice(),picked:[],boxes:0,s:11,events:[time()+' · Ожидает подтверждения склада']});if(approval)approval.status=3;mark('Заказ № '+id,false);openItem(2,id);notifyWL('Заказ № '+id+' отправлен на склад')}
const catalogueGroups=[
 ['Сверление и крепёж',['drill','impact']],
 ['Резка и шлифовка',['body','grinder','other']],
 ['Измерение',['laser']],['Наборы',['sets']],['Комплектующие',['parts','accessory']],['Сад и расходники',['garden']]
]
const normaliseProduct=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^a-zа-я0-9]/g,'')
function productPhoto(p){
 if(p.photo)return '<span class="photo"><img src="./img/'+p.photo+'.png" alt="'+esc(p.name)+'" loading="lazy" decoding="async"></span>'
 if(p.local)return '<span class="photo inv-photo">'+icon('Package')+'</span>'
 return '<span class="photo"><img src="./team-products/'+p.id+'.webp" alt="'+esc(p.name)+'" decoding="async" loading="lazy">'+(p.id===201?'<i>Иллюстрация</i>':'')+'</span>'
}
function skuLabel(p){
 const [model,...name]=p.name.split(' ')
 return [name.join(' ').replace('верт','вёрт'),model]
}
function productCard(i,rates){
 const p=products[i],[name,model]=skuLabel(p)
 const tap=(delta,word)=>'<button aria-label="'+word+' · '+esc(p.name)+'" onclick="adjust('+i+','+delta+')" '+(delta<0&&!cart[i]?'disabled':'')+'>'+(delta<0?'−':'+')+'</button>'
 return '<article id="sku-'+i+'" class="sku'+(cart[i]?' chosen':'')+'">'+
 button(productPhoto(p)+'<strong>'+esc(name)+'</strong><small>'+esc(model)+' · '+Stock.free(i)+' шт.</small><span class="sku-price">'+rub(draftPrice(i))+(rates[i]?'<span class="bonus">+'+rates[i]+'%</span>':'')+'</span>','openProduct('+i+')','sku-info')+
 '<div class="counter">'+tap(-1,'Убрать единицу')+'<output>'+cart[i]+'</output>'+tap(1,'Добавить единицу')+'</div></article>'
}
function catalogue(rates){
 const q=normaliseProduct(productQuery)
 const arrows=[-1,1].map(n=>'<button aria-label="'+(n<0?'Назад':'Вперёд')+'" onclick="shiftShelf(this,'+n+')">'+icon('ChevronRight')+'</button>').join('')
 return catalogueGroups.map(([name,cats])=>{
  const items=products.map((p,i)=>({p,i})).filter(({p})=>cats.includes(p.cat)&&(!q||normaliseProduct([p.name,p.desc,productBrand(p),name].join(' ')).includes(q)))
  if(!items.length)return ''
  return '<section class="shelf"><div class="flex"><h2 class="grow">'+name+'</h2>'+(items.length>2?arrows:'')+'</div><div class="rail" tabindex="0" aria-label="'+name+'">'+items.map(({i})=>productCard(i,rates)).join('')+'</div></section>'
 }).join('')||'<p class="empty-note">Товары не найдены</p>'
}
function shiftShelf(el,n){
 const rail=el.closest('section').querySelector('.rail')
 const last=rail.scrollWidth-rail.clientWidth
 if(n>0&&rail.scrollLeft>=last-2)rail.scrollLeft=0
 else if(n<0&&rail.scrollLeft<2)rail.scrollLeft=last
 else rail.scrollBy({left:n*(rail.firstElementChild.offsetWidth+12)})
}
function orderFooter(rates){
 const count=sum(cart)
 if(!count)return '<p id="order-foot" class="empty-note">Добавьте товар кнопкой «+»</p>'
 return '<div id="order-foot" class="action-dock order-foot">'+button('<span>В заказе · '+count+' шт. ›</span><b>'+rub(total(draftOrder()))+'</b>','openPanel(11)','order-summary')+'<small>Ожидаемый бонус · '+rub(orderBonus({...draftOrder(),rates}))+'</small>'+button('Отправить на склад','createOrder()')+'</div>'
}
function setAmount(i,value){
 cart[i]=value
 const tile=$('#sku-'+i)
 if(tile){
  const priceTag=tile.querySelector('.sku-price');if(priceTag?.firstChild)priceTag.firstChild.textContent=rub(draftPrice(i));tile.classList.toggle('chosen',value>0)
  tile.querySelector('output').textContent=value
  animateWL(tile.querySelector('output'),[{scale:1.32},{scale:1}],220)
  tile.querySelector('.counter button').disabled=!value
 }
 const foot=$('#order-foot')
 if(foot)foot.outerHTML=orderFooter(activeRates())
 else render()
}
function adjust(i,n){setAmount(i,Math.max(0,cart[i]+n))}
let editingProduct=0
function openProduct(i){editingProduct=i;openPanel(10)}
function productEditor(i){
 const p=products[i],qty=cart[i]||1,rate=activeRates()[i]
 return '<div class="sku-editor">'+productPhoto(p)+'<p>Доступно · '+Stock.free(i)+' шт.</p><p>'+esc(productBrand(p))+(p.id===201?'':' · '+esc(skuLabel(p)[1]))+' · '+esc(p.desc.replaceAll(' | ',' · '))+'</p>'+
 '<div class="flex"><strong>'+rub(draftPrice(i))+' / шт.</strong><div class="counter">'+
 button('−','draftStep(-1)','').replace('<button','<button aria-label="Уменьшить количество"')+
 '<input type="text" inputmode="numeric" id="skuQty" aria-label="Количество" value="'+qty+'" onfocus="this.select()" oninput="refreshDraft()">'+
 button('+','draftStep(1)','').replace('<button','<button aria-label="Увеличить количество"')+'</div></div>'+
 '<small id="skuReward">'+rewardText(i,qty,rate)+'</small><button class="btn" id="skuApply" onclick="applyProduct()">'+applyLabel(i,qty)+'</button></div>'
}
function rewardText(i,n,r){return r&&n?'Бонус '+r+'% · '+rub(Math.round(draftPrice(i)*n*r)/100):''}
function applyLabel(i,n){return n?(cart[i]?'Сохранить':'Добавить')+' · '+rub(n*draftPrice(i,n)):'Убрать из заказа'}
function draftStep(step){
 const input=$('#skuQty')
 input.value=Math.max(cart[editingProduct]?0:1,(parseInt(input.value,10)||0)+step)
 refreshDraft()
}
function refreshDraft(){
 const i=editingProduct,v=$('#skuQty').value,n=Number(v)
 const valid=/^\d+$/.test(v)&&Number.isSafeInteger(n*draftPrice(i,n))&&(n>0||cart[i]>0)
 $('#skuApply').disabled=!valid
 $('#skuApply').textContent=valid?applyLabel(i,n):'Укажите количество'
 $('#skuReward').textContent=valid?rewardText(i,n,activeRates()[i]):''
 return valid
}
function applyProduct(){
 if(!refreshDraft())return
 const n=Number($('#skuQty').value)
 if(!n&&!confirm('Убрать '+products[editingProduct].name+' из заказа?'))return
 closePanel();setAmount(editingProduct,n);notifyWL(n?'В заказе · '+n+' шт.':'Товар убран')
}
function compose(){
 const rates=activeRates(),prev=d.orders.find(o=>o.i===idx)
 return pageTitle('Новый заказ покупателя',shops[idx])+'<div class="flex total-line"><span class="grow">Задолженность</span><b>'+rub(d.debt[idx])+'</b></div>'+
 CRM.checkout(idx)+searchBar('rep-product-search','Найти товар',productQuery,'product')+
 (prev?button(icon('RotateCcw')+' Повторить № '+prev.id,'repeatOrder('+prev.id+')','btn repeat'):'')+
 catalogue(rates)+orderFooter(rates)
}
function repeatOrder(id){startOrder(d.orders.find(o=>o.id===id).q)}

const current=()=>d.orders.find(o=>o.id===idx)
const byId=id=>d.orders.find(o=>o.id===id), activeTrip=o=>d.trips.find(t=>!t.end&&t.ids.includes(o.id))
const shownOrder=()=>d.r===3?current():trip(runId)?.archive?.find(x=>x.id===idx)||current()
const stage=o=>states[o.s],nowStr=()=>new Date().toLocaleString('ru-RU'),dayKey=t=>new Date(t).toLocaleDateString('sv-SE')
const wrap=x=>'<div class="box">'+x+'</div>',h=x=>'<h2>'+x+'</h2>',secondary=(x,a)=>button(x,a,'btn alt')
const log=(msg,o)=>{const line=nowStr()+' · '+msg;if(o)o.events.unshift(line);d.audit.unshift((o?'№ '+o.id+' · ':'')+line)}
const logList=a=>a.map(e=>'<div class="log">'+esc(e)+'</div>').join('')
const options=(a,v)=>a.map(([id,n])=>'<option value="'+id+'" '+(String(id)===String(v)?'selected':'')+'>'+esc(n)+'</option>').join('')
const selectBox=(id,label,a,v,change='')=>'<label>'+label+'<select id="'+id+'" onchange="'+change+'">'+options(a,v)+'</select></label>'
const person=(a,i)=>esc(a[i].name),optPeople=a=>a.map((p,i)=>[i,p.name])

let search='',area='',when='',sales='',selected=[],subset=null,routeEdit=null,draft=[],book=0
function clearUI(){bulkMode=false;pickerId=null;search=area=when=sales='';selected=[];subset=null;routeEdit=null}
const zone=o=>addr[o.i].split(',')[0]
function workHome(){
 const tiles=[
 ['В резерве',d.orders.filter(o=>!o.s).length,'ordersAt(0)'],
 ['На сборке',d.orders.filter(o=>[7,9].includes(o.s)).length,'ordersAt(7)'],
 ['На проверке',d.orders.filter(o=>o.s===8).length,'ordersAt(8)'],
 ['Проверены',d.orders.filter(o=>o.s===1).length,'ordersAt(1)'],
 ['В пути',d.trips.filter(t=>t.start&&!t.end).length,'go(2);changeFilter(3)'],
 ['Недоставка',d.orders.filter(o=>o.s===5).length,'ordersAt(5)']]
 const check=d.orders.find(o=>o.s===8)
 const openRun=d.trips.find(t=>t.phase==='open')
 const free=d.orders.filter(o=>!o.s).length
 const action=check?focusCard('Сейчас на складе','Проверить заказ № '+check.id,shops[check.i],'Открыть заказ','openItem(2,'+check.id+')'):
 free?focusCard('Сейчас на складе','Заказы ждут сборки','Свободных заказов: '+free,'Выбрать заказы','ordersAt(0)'):
 openRun?focusCard('Рейс на складе',esc(openRun.name),titleOf(openRun),'Открыть рейс','showTrip('+openRun.id+')'):
 focusCard('Склад','Очередь свободна','Можно подготовить следующий рейс','Создать рейс','newForm()')
 return pageTitle('Склад','Основной склад')+action+row('Truck','Приёмка поставок','Фактические поступления и сверка','go(8)')+disclosure('Ещё операции склада',Stock.home(true))+h('Заказы и рейсы')+'<div class="tiles">'+tiles.map(([n,v,a])=>button('<b>'+v+'</b><small>'+n+'</small>',a,'box')).join('')+'</div>'+

 disclosure('Кто занят сборкой',d.team.map((p,k)=>{
 const busy=d.orders.filter(o=>[7,9].includes(o.s)&&o.staff.includes(k))
 return busy.length?busy.map(o=>row('Clock',esc(p.name)+' · № '+o.id,shops[o.i]+' · '+Math.max(0,Math.floor((stamp()-o.since)/60000))+' мин','openItem(2,'+o.id+')')).join(''):wrap('<div class="flex"><b class="grow">'+esc(p.name)+'</b><span class="done">Свободен</span></div>')
 }).join(''))+disclosure('Текущие рейсы',tripList(d.trips.filter(t=>!t.end)))
}
function ordersAt(s){go(1);subset=s;render()}
let pickerId=null, batch=[]
const canPick=o=>o.s===6&&activeTrip(o)?.phase==='open'
const canRoute=o=>o.s===0&&!activeTrip(o)
function choosePicker(i){
 bulkMode=false
 pickerId=pickerId===i?null:i
 selected=[]
 render()
}
symbols.WLPrint='<path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z"/>'
// Swipe rows share a single pointer controller with open warehouse trips.
function swRow(face,primary,more,managerRow=false){
 if((d.r===3&&!managerRow)||!primary&&!more)return face
 return '<div class="sw-order"><div class="sw-tools start">'+primary+'</div><div class="sw-tools end">'+more+'</div>'+face.replace('<button class="','<button class="sw-face sw-standard ')+'</div>'
}
const swAction=(label,fn,key='ChevronRight',cl='')=>button(icon(key)+label,fn,cl)
const swMain=(label,fn,key)=>swAction(label,fn,key,'sw-next')
const swMap=ids=>ids.length?'<a target="_blank" rel="noopener noreferrer" href="'+directions(ids)+'">'+icon('MapPin')+'Маршрут</a>':''
let sheetTitle='',sheetContent=''
function infoSheet(title,content){
 if(sectionOutput!==null){
  sectionOutput=pageTitle(title,'')+(content||'<p>Записей пока нет</p>')
  return
 }
 sheetTitle=title;sheetContent=content||'<p>Записей пока нет</p>';openPanel(24)
}
function orderHistory(id){
 const o=byId(id)
 infoSheet('История · № '+id,logList(o.events||[]))
}
function storeHistory(i){
 infoSheet(esc(shops[i]),d.visits.filter(v=>v.i===i).map(v=>'<div class="log">'+esc(v.t)+' · '+person(d.reps,v.rep)+' · '+esc(v.text)+'</div>').join(''))
}
function debtSheet(i){Fin.pay(i)}
function repStore(i,face,inDay=false){
 if(d.r!==0||routeSelection&&!inDay)return face
 const active=d.active===i
 const create='idx='+i+';startOrder()'
 const next=inDay?(!day&&(active||d.active==null&&!doneAt(i))?swMain(active?'Завершить визит':'Начать визит','idx='+i+';toggleVisit()','MapPin'):''):swMain('Новый заказ',create,'Package')
 const more=swMap([i])+(inDay?swAction('Новый заказ',create,'Package','sw-change')+(active&&!day?swAction('Без заказа','idx='+i+';openPanel(9)','X','sw-remove'):''):
 swAction('Оплата','debtSheet('+i+')','Coins','sw-change')+swAction('Задача','CRM.plan('+i+')','Clock','sw-history'))
 return swRow(face,next,more)
}
function repOrder(o,face){
 return swRow(face,swMain('Повторить','idx='+o.i+';repeatOrder('+o.id+')','Package'),(o.s===4?swAction('Возврат','CRM.newCase('+o.id+')','Package'):swAction('История','orderHistory('+o.id+')','Clock'))+swAction('Магазин','openItem(1,'+o.i+')','Store','sw-change'))
}
function driverCash(id,orderId){
 const t=trip(id),o=byId(orderId)
 if(d.r!==2||running()!==t||!t.ids.includes(orderId)||![2,3,4].includes(o.s))return
 idx=orderId
 Fin.pay(o.i,o.id)
}
function tripMoney(id){
 const t=trip(id)
 if(d.r!==2||t.driver!==d.driver)return
 infoSheet('Платежи · '+titleOf(t),cashLog(d.cash.filter(c=>c.run===id)))
}
function tripSwipe(t,face){
 const id=t.id,show='showTrip('+id+')'
 if(d.r===2&&t.driver===d.driver){
  if(t.end)return swRow(face,swMain('Отчёт',show,'ClipboardList'),swAction('Платежи','tripMoney('+id+')','Coins'))
  const pts=t.route.filter(i=>pending(t).some(o=>o.i===i))
  const next=swMain('Открыть',show,'Truck')
  return swRow(face,next,swMap(pts)+swAction('Загрузка','Road.report('+id+')','Truck','sw-change'))
 }
 if(d.r!==1||t.end)return face
 if(t.phase==='open')return swRow(face,swMain('Добавить заказы','clearUI();runId='+id+';detail=6;render(true)','Package'),t.ids.length?swAction('Порядок погрузки','loadSheet('+id+')','ClipboardList'):swAction('Удалить','dropRun('+id+')','X','sw-remove'))
 if(t.phase==='ready')return swRow(face,swMain('Выдать','sendTrip('+id+')','Truck'),swAction('Порядок','runId='+id+';detail=4;editRoute('+id+')','ClipboardList'))
 return face
}
function loadSheet(id){
 const t=trip(id)
 infoSheet('Погрузка · '+titleOf(t),t.load.map((n,j)=>wrap((j+1)+'. '+esc(shops[byId(n).i])+' · № '+n)).join('')||'<p>Нет загруженных заказов</p>')
}
function arrive(id,i){
 const t=trip(id)
 if(d.r!==2||running()!==t||!pending(t).some(o=>o.i===i))return
 t.arrivals??={}
 if(t.arrivals[i])return
 t.arrivals[i]=stamp();log(titleOf(t)+' · Прибытие · '+shops[i]);render();notifyWL('Прибытие отмечено')
}
function pointSheet(id,i){
 const t=trip(id)
 if(d.r!==2||t.driver!==d.driver)return
 infoSheet(esc(shops[i]),cargo(t).filter(o=>o.i===i).map(o=>row('Package','№ '+o.id,stage(o),'closePanel();runId='+id+';openItem(2,'+o.id+')')).join(''))
}
function driverPoint(t,i,j,face){
 if(t.end||routeEdit!==null)return face
 const open='pointSheet('+t.id+','+i+')'
 const here=t.arrivals?.[i]
 const next=t===running()&&!here&&pending(t).some(o=>o.i===i)?swMain('Прибыл','arrive('+t.id+','+i+')','MapPin'):''
 return swRow(button(face+(here?'<small>Прибытие · '+clock(here)+'</small>':''),open,'sw-point'),next+swMap([i]),swAction('Заказы точки',open,'Package'))
}
function driverOrder(t,o,face){
 if(t!==running()||routeEdit!==null)return face
 const set='idx='+o.id+';runId='+t.id+';'
 if(o.s===5)return swRow(face,swMain('Повторить выезд',set+'advance(3)','Truck'),swAction('Причина','orderHistory('+o.id+')','Clock'))
 const cash=swAction('Принять деньги','driverCash('+t.id+','+o.id+')','Coins')
 if(o.s===4)return swRow(face,cash,swAction('История','orderHistory('+o.id+')','Clock'))
 if(![2,3].includes(o.s))return face
 return swRow(face,swMain('Доставлено',set+'advance(4)','Check'),cash+swAction('Недоставка',set+'openPanel(5)','X','sw-remove'))
}
function driverLedger(i){
 if(d.r!==1)return
 infoSheet(person(d.drivers,i),cashLog(d.cash.filter(c=>trip(c.run)?.driver===i)))
}
function driverBalance(i,face){
 const t=d.trips.find(t=>t.driver===i&&t.start&&!t.end)||d.trips.find(t=>t.driver===i&&!t.end)
 const tel=String(d.drivers[i].phone||'').replace(/[^+0-9]/g,'')
 return swRow(button(face,'driverLedger('+i+')','sw-point'),t?swMain('Рейс','showTrip('+t.id+')','Truck'):'',tel?'<a href="tel:'+tel+'">'+icon('Smartphone')+'Позвонить</a>':'')
}
let bulkMode=false
function toggleBulk(){
 bulkMode=!bulkMode;pickerId=null;selected=[];render()
}
function warehouseSwipe(o){
 const id=o.id,open=activeTrip(o)?.phase==='open',working=[7,9].includes(o.s)
 let next='',extra=''
 if(o.s===11)next=swMain('Сверить','Stock.approve('+id+')','Check')
 else if(canRoute(o)){next=swMain('В рейс','startBatch(['+id+'],21)','Truck');if(o.s===0)extra=swAction('Резерв','Stock.approve('+id+')','Boxes','sw-change')}
 else if(canPick(o))next=swMain('Назначить','editCrew('+id+')','Team')
 else if(open&&working){
  next=swMain('Собран','idx='+id+';changeStep(8)','PackageCheck')
  extra=swAction('Сменить сборщика','editCrew('+id+')','Team','sw-change')
 }else if(open&&[1,8].includes(o.s)){
  next=swMain(o.s===8?'Проверить':'Загрузить','idx='+id+';openPanel(22)','Package')
  if(o.s===8)extra=swAction('Доработка','idx='+id+';openPanel(25)','X','sw-remove')
 }else if(o.s===5&&trip(o.run)?.end)next=swMain('Принять возврат','receiveBack('+id+')','Package')
 const print=swAction('Накладная','printBatch(['+id+'])','WLPrint')
 const history=swAction('История','orderHistory('+id+')','Clock','sw-history')
 const face=orderRow(o).replace('</button>',packing(o)+(o.workers?.length?'<small class="sw-workers">'+esc(o.workers.join(', '))+'</small>':'')+'</button>')
 return swRow(face,next,print+history+extra)
}
function swipeOrder(o){
 const id=o.id,working=[7,9].includes(o.s)
 const action=(title,key,handler,cl='')=>button(icon(key)+title,handler,cl)
 const next=canPick(o)?action('Назначить','Team','editCrew('+id+')','sw-next'):
 working?action('Собран','PackageCheck','idx='+id+';changeStep(8)','sw-next'):
 [8,1].includes(o.s)?action(o.s===8?'Проверить':'Загрузить','Package','idx='+id+';openPanel(22)','sw-next'):''
 const other=action('Печать','WLPrint','printBatch(['+id+'],true)')+
 (working?action('Сменить сборщика','Team','editCrew('+id+')','sw-change'):'')+
 (canPick(o)?action('Убрать из рейса','X','removeFromTrip('+id+')','sw-remove'):'')
 const title='<span><strong>№ '+id+' · '+esc(shops[o.i])+'</strong><b>'+rub(total(o))+'</b></span>'
 const info='<span class="wl-pair wl-order-meta">'+statusTag(o)+'<small>'+sum(o.q)+' шт.</small></span>'
 const crew=o.workers?.length?'<small>'+esc(o.workers.join(', '))+'</small>':''
 return '<div class="sw-order"><div class="sw-tools start">'+next+'</div><div class="sw-tools end">'+other+'</div>'+button(title+info+crew+packing(o),'openItem(2,'+id+')','sw-face')+'</div>'
}
function removeFromTrip(id){
 const o=byId(id)
 if(d.r!==1||!canPick(o)||activeTrip(o).id!==runId||!confirm('Убрать заказ № '+id+' из рейса?'))return
 idx=id;detach()
}
let crewDraft=[]
function editCrew(id){
 idx=id
 crewDraft=canPick(current())?[]:current().staff.slice()
 openPanel(23)
}
function toggleCrew(el,i){
 if(crewDraft.includes(i))crewDraft=crewDraft.filter(k=>k!==i)
 else crewDraft.push(i)
 el.setAttribute('aria-pressed',String(crewDraft.includes(i)))
}
function saveCrew(){
 const o=current(),t=activeTrip(o)
 if(d.r!==1||t?.phase!=='open'||!(detail===4&&t.id===runId||!detail&&tab===1))return
 if(canPick(o))return giveOrders([o.id],crewDraft)
 if(![7,9].includes(o.s))return
 if(!crewDraft.length)return alert('Выберите сборщика')
 o.staff=crewDraft.slice();o.workers=o.staff.map(i=>d.team[i].name)
 log('Смена сборщиков · '+o.workers.join(', '),o)
 closePanel();render();notifyWL('Сборщики обновлены')
}
function crewSheet(){
 return d.team.map((p,i)=>{
  const busy=d.orders.filter(o=>[7,9].includes(o.s)&&o.staff.includes(i)).length
  const initials=p.name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase()
  return '<button class="sw-person" aria-pressed="'+crewDraft.includes(i)+'" onclick="toggleCrew(this,'+i+')"><b>'+esc(initials)+'</b><span>'+esc(p.name)+'<small>В работе · '+busy+'</small></span></button>'
 }).join('')+button(canPick(current())?'Передать на сборку':'Сохранить','saveCrew()')
}
// Keep vertical scrolling native. Capture only after horizontal intent is clear.
let swDrag=null,swOpen=null,swBlock=null
function shiftOrder(face,x){
 face.parentElement.dataset.side=Math.sign(x)
 face.style.transform='translate3d('+x+'px,0,0)'
}
function snapOrder(face,x){
 face.style.transition=''
 shiftOrder(face,x)
 swOpen=x?face:null
}
// Touch owns its gesture until touchend/touchcancel. Safari may cancel
// the parallel pointer stream when the finger drifts vertically.
function beginSwipe(target,p,id,touch){
 const face=target.closest('.sw-face')
 swBlock=null
 if(swOpen&&!swOpen.parentElement.contains(target))snapOrder(swOpen,0)
 if(!face||p.clientX<32)return
 const row=face.parentElement
 swDrag={face,id,touch,x:p.clientX,y:p.clientY,base:face.getBoundingClientRect().left-row.getBoundingClientRect().left,
 left:-row.querySelector('.end').offsetWidth,right:row.querySelector('.start').offsetWidth}
}
function moveSwipe(g,p,event){
 const dx=p.clientX-g.x,dy=p.clientY-g.y
 if(!g.active){
  if(Math.max(Math.abs(dx),Math.abs(dy))<5)return
  if(Math.abs(dx)<=Math.abs(dy)){swDrag=null;return}
  g.active=true
  if(!g.touch)g.face.setPointerCapture(g.id)
  g.face.style.transition='none'
 }
 // Never reclassify a horizontal drag from its later Y displacement.
 if(g.touch){
  if(event.cancelable)event.preventDefault()
  event.stopPropagation()
 }
 g.offset=Math.max(g.left,Math.min(g.right,g.base+dx))
 shiftOrder(g.face,g.offset)
}
function endSwipe(g,p,cancel){
 swDrag=null
 if(!g.active)return
 swBlock=g.face
 const dx=cancel?0:p.clientX-g.x
 const open=Math.abs(dx)>Math.min(42,g.face.offsetWidth*.13)
 const x=open?(dx>0?(g.base<0&&g.offset<=0?0:g.right):(g.base>0&&g.offset>=0?0:g.left)):g.base
 snapOrder(g.face,x)
}
const nativeTouch='ontouchstart' in window||navigator.maxTouchPoints>0
document.addEventListener('pointerdown',e=>{
 if((nativeTouch&&e.pointerType==='touch')||!e.isPrimary||e.button!==0)return
 beginSwipe(e.target,e,e.pointerId,false)
},true)
document.addEventListener('pointermove',e=>{
 const g=swDrag
 if(g&&!g.touch&&g.id===e.pointerId)moveSwipe(g,e,e)
},true)
function finishSwipe(e){
 const g=swDrag
 if(g&&!g.touch&&g.id===e.pointerId)endSwipe(g,e,e.type!=='pointerup')
}
document.addEventListener('pointerup',finishSwipe,true)
document.addEventListener('pointercancel',finishSwipe,true)
function moveFinger(e){
 const g=swDrag
 if(!g?.touch)return
 const p=Array.from(e.touches).find(t=>t.identifier===g.id)
 if(!p||e.touches.length!==1){endSwipe(g,null,true);return}
 moveSwipe(g,p,e)
}
function finishFinger(e){
 const g=swDrag
 if(!g?.touch)return
 const p=Array.from(e.changedTouches).find(t=>t.identifier===g.id)
 if(p||e.type==='touchcancel')endSwipe(g,p,e.type==='touchcancel')
}
if(nativeTouch){
 window.addEventListener('touchstart',e=>{
  if(e.touches.length!==1){
   if(swDrag?.touch)endSwipe(swDrag,null,true)
   return
  }
  const p=e.touches[0]
  beginSwipe(e.target,p,p.identifier,true)
 },{capture:true,passive:true})
 window.addEventListener('touchend',finishFinger,true)
 window.addEventListener('touchcancel',finishFinger,true)
}
// Register before the first move, only while a swipe surface is mounted.
function bindSwipeScroll(enabled){
 if(!nativeTouch)return
 if(enabled)window.addEventListener('touchmove',moveFinger,{capture:true,passive:false})
 else window.removeEventListener('touchmove',moveFinger,true)
}
document.addEventListener('click',e=>{
 if(swBlock?.contains(e.target)){e.stopImmediatePropagation();e.preventDefault();swBlock=null}
 else if(e.target.closest('.sw-tools')&&swOpen)snapOrder(swOpen,0)
},true)
document.addEventListener('focusin',e=>{
 const tools=e.target.closest('.sw-tools')
 if(tools&&e.target.matches(':focus-visible')){
  if(swOpen)snapOrder(swOpen,0)
  snapOrder(tools.parentElement.querySelector('.sw-face'),tools.offsetWidth*(tools.classList.contains('start')?1:-1))
 }
})
function warehouseList(os){
 const towns=[...new Set(addr.map(x=>x.split(',')[0]))]
 const visible=os.filter(o=>(!area||zone(o)===area)&&(!when||when===dayKey(o.created))&&(!sales||String(o.rep??0)===sales)&&(shops[o.i]+' '+o.id).toLowerCase().includes(search.toLowerCase()))
 const shown=new Set(visible.map(o=>o.id))
 selected=selected.filter(id=>shown.has(id))
 const chosen=selected.map(byId)
 const crew=d.team.map((p,i)=>{
  const count=d.orders.filter(o=>[7,9].includes(o.s)&&o.staff.includes(i)).length
  const initials=p.name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase()
  return '<button aria-pressed="'+(pickerId===i)+'" onclick="choosePicker('+i+')"><b>'+esc(initials)+'</b>'+esc(p.name)+'<small>В работе · '+count+'</small></button>'
 }).join('')
 const dock=chosen.length?'<div class="bulk">'+button('Выбрано · '+chosen.length+'　 Снять выбор','selected=[];render()','')+
 '<button '+(chosen.every(canPick)?'':'disabled')+' onclick="startBatch(selected,20)">Сборщик</button>'+
 button('Накладные','printBatch()','')+'<button '+(chosen.every(canRoute)?'':'disabled')+' onclick="startBatch(selected,21)">В рейс</button>'+'</div>':''
 return '<div class="flex"><h1 class="grow">Заказы</h1>'+button(bulkMode?'Отмена':'Выбрать','toggleBulk()','tool-button accent')+'</div><div class="crew">'+crew+'</div>'+
 (pickerId===null?'<small>Выберите сборщика для назначения касанием</small>':secondary(person(d.team,pickerId)+' · Завершить назначение','choosePicker(pickerId)'))+
 (selectBox('status','Статус',[['','Все статусы'],...states.map((n,i)=>[i,i===7?'На сборке и доработке':n])],subset??'','subset=this.value===\'\'?null:+this.value;render()'))+
 '<details class="box" '+(area||when||sales||search?'open':'')+'><summary>Поиск и фильтры</summary><label>Магазин или номер<input value="'+esc(search)+'" onchange="search=this.value.trim();render()"></label>'+
 selectBox('area','Населённый пункт',[['','Все'],...towns.map(n=>[n,n])],area,'area=this.value;render()')+
 selectBox('sales','Торговый',[['','Все'],...optPeople(d.reps)],sales,'sales=this.value;render()')+
 '<label>Дата заказа<input type="date" value="'+when+'" onchange="when=this.value;render()"></label>'+secondary('Сбросить фильтры','clearUI();render()')+'</details>'+
 (visible.map(warehouseRow).join('')||empty)+dock
}
function warehouseRow(o){
 if(!bulkMode&&pickerId===null)return warehouseSwipe(o)
 const id=o.id, quick=pickerId!==null
 const tap='giveOrders(['+id+'],[pickerId])'
 let card=orderRow(o),action=''
 if(quick&&canPick(o)){
  card=card.replace('openItem(2,'+id+')',tap)
  action=button('Назначить · '+person(d.team,pickerId),tap)
 }else if(canRoute(o))action=button('В рейс','startBatch(['+id+'],21)')
 else if(canPick(o))action=button('Назначить сборщика','startBatch(['+id+'],20)')
 else if(activeTrip(o)?.phase==='open'){
  if([7,9].includes(o.s))action=button('Собран','idx='+id+';changeStep(8)')
  if([8,1].includes(o.s))action=button(o.s===8?'Проверить':'Загрузить','idx='+id+';openPanel(22)')
 }
 return '<div class="wh-card"><div class="flex">'+(quick?'':'<input class="tick" type="checkbox" aria-label="Выбрать заказ '+id+'" '+(selected.includes(id)?'checked':'')+' onchange="selectOrder('+id+',this.checked)">')+card+'</div>'+
 (o.workers?'<small>Сборка · '+esc(o.workers.join(', '))+'</small>':'')+action+'</div>'
}
function startBatch(ids,kind){batch=ids.slice();openPanel(kind)}
function routeBatch(id){
 if(d.r!==1||!batch.length||!batch.map(byId).every(canRoute))return
 selected=batch.slice()
 closePanel()
 if(id==null)newForm()
 else attach(id)
}
function assignStaff(o,staff){
   o.staff=staff;o.workers=staff.map(i=>d.team[i].name);o.since=stamp();log('Выдано на сборку · '+o.workers.join(', '),o)
 o.s=7
}
function giveOrders(ids,staff){
 if(d.r!==1||!ids.length||!ids.map(byId).every(canPick))return
 if(!staff.length||staff.some(i=>!d.team[i]))return alert('Выберите сборщика')
 ids.forEach(id=>assignStaff(byId(id),staff))
 selected=selected.filter(id=>!ids.includes(id))
 closePanel();render();notifyWL('Передано на сборку · '+ids.length)
}
function printBatch(ids=selected,picking=false){
 if(d.r!==1||!ids.length)return
 document.getElementById('invoices')?.remove()
 const sheets=document.createElement('div')
 sheets.id='invoices'
 sheets.innerHTML=ids.map(byId).map(o=>'<article><h2>'+(picking?'Лист сборки':'Накладная')+' № '+o.id+'</h2><p>'+esc(shops[o.i])+' · '+esc(addr[o.i])+'</p><p>'+esc((o.workers||[]).join(', '))+'</p>'+
 o.q.map((n,i)=>n?'<p>'+(picking?'☐ ':'')+esc(products[i].name)+' · '+n+(picking?' шт.':' × '+rub(orderPrice(o,i))+' = '+rub(n*orderPrice(o,i)))+'</p>':'').join('')+'<strong>Итого · '+(picking?sum(o.q)+' шт.':rub(total(o)))+'</strong></article>').join('')
 document.body.append(sheets)
 window.addEventListener('afterprint',()=>sheets.remove(),{once:true})
 window.print()
}
function orderSelect(t=null){
 let os=d.orders.filter(o=>t?o.s===0:subset==null||o.s===subset||subset===7&&o.s===9)
 const towns=[...new Set(addr.map(x=>x.split(',')[0]))]
 if(!t)return warehouseList(os)
 return '<h1>'+(t?'Добавить заказы':'Заказы')+'</h1>'+

 '<details class="box" '+(area||when||sales||search?'open':'')+'><summary>Поиск и фильтры</summary><label>Магазин или номер<input value="'+esc(search)+'" onchange="search=this.value.trim();render()"></label>'+
 selectBox('area','Населённый пункт',[['','Все'],...towns.map(n=>[n,n])],area,'area=this.value;render()')+
 selectBox('sales','Торговый',[['','Все'],...optPeople(d.reps)],sales,'sales=this.value;render()')+
 '<label>Дата заказа<input type="date" value="'+when+'" onchange="when=this.value;render()"></label>'+secondary('Сбросить фильтры','clearUI();render()')+'</details>'+
 (os.filter(o=>(!area||zone(o)===area)&&(!when||when===dayKey(o.created))&&(!sales||String(o.rep??0)===sales)&&(shops[o.i]+' '+o.id).toLowerCase().includes(search.toLowerCase())).map(o=>'<div class="flex">'+(!o.s?'<input class="tick" type="checkbox" aria-label="Выбрать заказ '+o.id+'" '+(selected.includes(o.id)?'checked':'')+' onchange="selectOrder('+o.id+',this.checked)">':'')+orderRow(o)+'</div>').join('')||empty)+
 (selected.length?button((t?'Добавить в рейс':'Создать рейс')+' · '+selected.length,t?'attach('+t.id+')':'newForm()','btn sticky'):'')
}
function selectOrder(id,on){selected=selected.filter(n=>n!==id);if(on)selected.push(id);render()}
function newForm(){detail=5;render(true)}
function tripForm(){
 if(!d.drivers.length||!d.cars.length)return secondary('Добавьте машину и водителя','go(4)')
 return '<h1>Новый рейс</h1>'+wrap('<p>Выбрано заказов: '+selected.length+'</p><label>Направление<input id="dest" maxlength="60" placeholder="Например, Избербаш" value="'+[...new Set(selected.map(i=>zone(byId(i))))].join(', ')+'"></label><label>Дата выезда<input type="date" id="depart" value="'+dayKey(stamp())+'"></label>'+selectBox('car','Автомобиль',optPeople(d.cars),0,'document.getElementById(\'who\').value=d.cars[this.value].driver')+selectBox('who','Водитель',optPeople(d.drivers),d.cars[0].driver))+button('Создать рейс','makeRun()')
}
function makeRun(){
 const name=$('#dest').value.trim(),date=$('#depart').value,driver=+$('#who').value,car=+$('#car').value
 if(!name||!date)return alert('Укажите направление и дату')
 if(selected.some(id=>byId(id).s))return alert('Выберите свободные заказы')
 const t=newTrip([],name)
 Object.assign(t,{date:new Date(date+'T12:00').getTime(),driver,car,who:d.drivers[driver].name,truck:d.cars[car].name,phase:'open',load:[],route:[],plan:[]})
 log(titleOf(t)+' · создан · '+name);const batch=selected;go(2);selected=batch;attach(t.id);notifyWL('Рейс создан')
}
function attach(id){
 const t=trip(id)
 if(d.r!==1||t.phase!=='open'||selected.some(n=>byId(n).s!==0||activeTrip(byId(n))))return
 for(const n of selected){const o=byId(n);o.run=id;o.s=6;t.ids.push(n);log(titleOf(t)+' · добавлен',o)}
 clearUI();showTrip(id)
}
function detach(){
 const o=current(),t=activeTrip(o)
 if(!t||t.phase!=='open'||o.s!==6||d.r!==1)return
 t.ids=t.ids.filter(n=>n!==o.id);o.run=null;o.s=0;log('Снят с рейса',o);showTrip(t.id)
}
function changeStep(action){
 const o=current(),t=activeTrip(o)
 if(d.r!==1||!t||t.phase!=='open')return
 if(action===7&&o.s===6){
  const staff=d.team.map((p,i)=>i).filter(i=>$('#staff'+i).checked)
  if(!staff.length)return alert('Выберите сборщика')
  assignStaff(o,staff)
 }else if(action===8&&[7,9].includes(o.s)){
  o.actual=o.q.map(()=>0);log('Передано на проверку',o)
 }else if(action===9&&o.s===8){
  const note=$('#why').value.trim();if(!note)return alert('Укажите причину доработки')
  o.packed=0;o.since=stamp();log('На доработку · '+note+' · '+o.q.map((n,i)=>n&&n!==o.actual[i]?products[i].name+' '+o.actual[i]+'/'+n:'').filter(Boolean).join(', '),o)
 }else if(action===1&&o.s===8){
  if(!o.q.every((n,i)=>n===o.actual[i]))return alert('Сверьте каждую позицию или верните заказ на доработку')
  o.checkedBy=names[1];log('Проверил '+names[1],o)
 }else if(action===10&&o.s===1){
  const n=Number($('#boxCount').value),m=Number($('#labelNo').value)
  if(![n,m].every(v=>Number.isSafeInteger(v)&&v>0))return alert('Укажите целые положительные числа')
  if(cargo(t).some(x=>x.mark===m))return alert('Номер уже занят в этом рейсе')
  if(!confirm('На каждом ящике номер '+m+'. Ящиков: '+n+'. Подтвердить погрузку?'))return
  o.boxes=n;o.mark=m;t.load.push(o.id);log('Загрузил '+names[1]+' · маркировка '+m+' · ящиков '+n,o)
 }else return
 o.s=action
 if(detail===4||!detail&&tab===1){closePanel();render();notifyWL(states[action]);return}
 if(action===10)showTrip(t.id);else render(true)
}
function setActual(i,n){
 const o=current()
 if(o.s!==8||d.r!==1)return
 o.actual[i]=Number.isSafeInteger(n)&&n>=0?n:0;if(panel.open&&(!detail||detail===4)){
 const lines=[...panel.querySelectorAll('.row')]
 const line=lines[o.q.slice(0,i).filter(Boolean).length]
 line.querySelector('.tick').checked=o.actual[i]===o.q[i]
 line.querySelector('input[type=number]').value=o.actual[i]
 }else render()
}
function checkLine(o,i){
 const n=o.q[i],ok=o.actual[i]===n
 return '<div class="row"><input class="tick" aria-label="Сверено '+products[i].name+'" type="checkbox" '+(ok?'checked':'')+' onchange="setActual('+i+',this.checked?'+n+':0)"><span class="grow"><b>'+products[i].name+'</b><small>Заказано: '+n+' шт.</small></span><label style="width:76px">Факт<input type="number" min="0" inputmode="numeric" value="'+o.actual[i]+'" onchange="setActual('+i+',+this.value)"></label></div>'
}
function nextMark(t){
 const used=t.load.map(id=>byId(id).mark);let k=(used.at(-1)||0)+1;while(used.includes(k))k++;return k
}
function workActions(o){
 let t=activeTrip(o)
 if(o.s===11)return button('Проверить и подтвердить','Stock.approve('+o.id+')')
 if(!o.s)return secondary('Изменить резерв или отменить','Stock.approve('+o.id+')')+button('Создать рейс с заказом','selected=[idx];newForm()')+d.trips.filter(t=>t.phase==='open').map(t=>secondary('Добавить в '+titleOf(t).toLowerCase()+' · '+esc(t.name),'selected=[idx];attach('+t.id+')')).join('')
 if(o.s===5&&trip(o.run)?.end)return button('Принять груз на склад','receiveBack('+o.id+')')
 if(!t||t.phase!=='open')return ''
 if(o.s===6)return h('Кому выдать накладную')+wrap(d.team.map((p,i)=>'<label class="flex picker"><input type="checkbox" class="tick" id="staff'+i+'"><span>'+esc(p.name)+'<small>'+workload(i)+'</small></span></label>').join(''))+button('Передать на сборку','changeStep(7)')+secondary('Убрать из рейса','detach()')
 if([7,9].includes(o.s))return wrap('<label>Собрано из '+sum(o.q)+' шт.<input type="number" inputmode="numeric" min="0" max="'+sum(o.q)+'" value="'+(o.packed||0)+'" onchange="savePacking('+o.id+',this.value)"></label>')+(o.s===9?wrap(esc(o.events[0])):'')+button('Принять на проверку','changeStep(8)')
 if(o.s===8)return button('Подтвердить проверку','changeStep(1)')+wrap('<label>Причина расхождения<input id="why" maxlength="200" placeholder="Что нужно исправить"></label>'+secondary('Вернуть на доработку','changeStep(9)'))
 if(o.s===1)return wrap('<label>Количество ящиков<input id="boxCount" type="number" min="1" value="'+(o.previousBoxes||1)+'"></label><label>Один номер на всех ящиках заказа<input id="labelNo" type="number" min="1" value="'+nextMark(t)+'"></label>')+button('Загружено в машину','changeStep(10)')
 return ''
}
function receiveBack(id){
 const o=byId(id),t=trip(o.run)
 if(d.r!==1||!t?.end||o.s!==5||!confirm('Груз № '+o.mark+' вернулся на склад? Заказ станет доступен для нового рейса.'))return
 t.returned??=[];t.returned.push(id);log(titleOf(t)+' · возврат принят · '+o.boxes+' ящ. № '+o.mark,o)
 Stock.ship(o,1);Object.assign(o,{s:0,run:null,workers:null,staff:[],actual:[],mark:null,boxes:0,checkedBy:null});go(1)
}
function relatedShipment(o,t){
 const isShipped=shipped(o)||!!o.outbound
 const number=o.outbound?' № '+o.outbound:''
 const returns=d.crm?.[o.i]?.cases?.filter(x=>x.order===o.id)||[]
 const canSeeReturn=[3,5,6].includes(d.r)||d.r===0&&ownerOf(o.i)===d.rep
 const returnLinks=canSeeReturn&&returns.length?disclosure('Возвраты и обращения',returns.map(x=>row('ClipboardList',x.kind==='exchange'?'Обмен':x.kind==='claim'?'Рекламация':'Возврат',x.qty+' шт. · '+(x.state==='done'?'Завершено':x.state==='reject'?'Отклонено':'В работе'),'CRM.caseView('+o.i+','+x.id+')')).join('')):''
 const relation='<div class="inv-line"><span>Заказ покупателя</span><b>№ '+o.id+'</b></div>'+
  (o.mark?'<div class="inv-line"><span>Маркировка груза</span><b>№ '+o.mark+'</b></div>':'')+
  (o.shipDate?'<p>Дата отгрузки: '+dateLabel(o.shipDate)+'</p>':'')+
  (o.workers?.length?'<p>Сборка: '+esc(o.workers.join(', '))+'</p>':'')+
  (o.checkedBy?'<p>Проверил: '+esc(o.checkedBy)+'</p>':'')+
  (t?'<p>Доставка: '+esc(t.who)+' · '+esc(t.truck)+'</p>':'')+
  (sum(o.returned||[])?'<p>Возврат покупателя: '+sum(o.returned)+' шт.</p>':'')+
  (o.exchangeSource?'<p>Замена по заказу № '+o.exchangeSource+'</p>':'')
 return disclosure('Связанные документы',wrap(relation)+
  (isShipped?wrap('<b>'+(shipped(o)?'Отгрузка':'Ранее проведённая отгрузка')+number+'</b>'+Stock.shipmentDoc(o)+(d.r===1?button('Печать накладной № '+o.id,'printBatch(['+o.id+'])','btn alt'):'') ):'<p>Документ отгрузки ещё не проведён.</p>')+
  Fin.shipmentPayments(o)+returnLinks)
}
function order(){
 const o=shownOrder(),t=trip(o.run),check=d.r===1&&o.s===8
 return '<div class="flex"><h1 class="grow">Заказ покупателя № '+o.id+'</h1>'+statusTag(o)+'</div><b>'+shops[o.i]+'</b><p>'+addr[o.i]+'</p>'+
 '<div class="flex total-line"><span class="grow">Итого</span><b>'+rub(total(o))+'</b></div>'+
 (d.r===3?'<p>Торговый · '+person(d.reps,o.rep??0)+'</p>':'')+(t?'<p>'+titleOf(t)+' · '+esc(t.who)+' · '+esc(t.truck)+'</p>':'')+
 (o.mark?wrap('<div class="shipment">'+cargoLabel(o,false)+'</div>'):'')+
 (o.workers?'<p>Сборка · '+esc(o.workers.join(', '))+'</p>':'')+(o.checkedBy?'<p>Проверил · '+esc(o.checkedBy)+'</p>':'')+
 (d.r===2?runOrder(o)+mapLink(o.i):'')+relatedShipment(o,t)+orderKPI(o)+h(check?'Проверка':'Товары')+
 o.q.map((n,i)=>!n?'':check?checkLine(o,i):d.r===0&&o.rep===d.rep?repLine(o,i):'<div class="row"><span class="grow">'+products[i].name+'<small>'+rub(orderPrice(o,i))+' за шт.</small></span><b>'+n+' шт.</b><b>'+rub(orderPrice(o,i)*n)+'</b></div>').join('')+
 (d.r===1?packing(o)+workActions(o)+secondary('Печать листа сборки','window.print()'):'')+
 (d.r===2?'':cashLog(d.cash.filter(c=>c.order===o.id)))+
 ([1,3].includes(d.r)&&t?secondary('Открыть рейс','showTrip('+t.id+')'):'')+
 ((d.r===3||d.r===0&&ownerOf(o.i)===d.rep)?secondary('Карточка магазина','openItem(1,'+o.i+')'):'')+
 Road.evidence(o)+(o.mode!=null?wrap(['Оплата при получении','Предоплата','Отсрочка · '+o.creditDays+' дн.'][o.mode]+(o.paid?' · оплачено':'')):'')+CRM.orderLink(o)+secondary(d.r===2?'Детали доставки':'История заказа','openPanel(2)')
}
function advance(s){
 const o=current(),t=running()
 if(d.r!==2||!t?.ids.includes(o.id)||!(o.s===5?s===3:[2,3].includes(o.s)&&[4,5].includes(s)))return
 if(s===4&&[0,1].includes(o.mode)&&!o.paid)return alert('Сначала подтвердите оплату при получении')
 if(s===4&&!o.proof)return Road.proof()
 if(s===5)o.failure=$('#failure').value
 if(s===3&&t.arrivals)delete t.arrivals[o.i]
 o.s=s;Fin.sync(o);log(states[s]+(s===5?' · '+$('#failure').value:''),o)
 if(s===5)closePanel()
 if(s===3)render(true);else if(runId)showTrip(runId);else go(0)
}
const phase=t=>t.end?'Завершён':t.start?'В пути':t.phase==='sent'?'У водителя':t.phase==='ready'?'Готов к выдаче':t.ids.some(i=>byId(i).s!==6)?'На сборке':'Формируется'
const tripList=ts=>ts.map(tripRow).join('')||'<p class="box">Рейсов пока нет</p>'
function tripRow(t){
 const a=cargo(t)
 return tripSwipe(t,row(t.end?'Clock':'Truck',esc(t.name),titleOf(t)+' · '+dateLabel(t.start||t.date)+'<br>'+esc(t.who)+' · '+unique(a).length+' точ. · '+boxes(a)+' ящ.'+(a.some(o=>o.s===5)?'<br><span class="accent">Есть недоставка</span>':''),'showTrip('+t.id+')','<span class="status '+(t.end?'success':'moving')+'">'+phase(t)+'</span>','wl-trip'))
}
function runs(){
 const tabs=['Все','Формируется','На сборке','В пути','Готов к выдаче','У водителя','Завершён']
 return '<h1>Рейсы</h1>'+button('Создать рейс','newForm()')+selectBox('phase','Состояние',tabs.map((n,i)=>[i,n]),filter,'changeFilter(+this.value)')+tripList(d.trips.slice().reverse().filter(t=>!filter||phase(t)===tabs[filter]))
}
function seal(id){
 const t=trip(id)
 if(d.r!==1||t.phase!=='open'||!t.ids.length||t.load.length!==t.ids.length||cargo(t).some(o=>o.s!==10))return
 t.route=unique(t.load.slice().reverse().map(byId));t.phase='ready';log(titleOf(t)+' · погрузка завершена');showTrip(id)
}
function sendTrip(id){
 const t=trip(id)
 if(d.r!==1||t.phase!=='ready'||routeEdit!==null||cargo(t).some(o=>o.s!==10))return
 if(Road.load(t).full)return alert("Перегруз. Проверьте вес, объём и число ящиков в логистике рейса.")
 const why=CRM.gate(cargo(t));if(why)return alert(why)
 if(!confirm('Выдать '+titleOf(t)+' водителю '+t.who+'?'))return
 t.plan=t.route.slice();t.phase='sent'
 for(const o of cargo(t)){Stock.ship(o,-1);o.s=2;o.shipDate=stamp();Fin.sync(o);log(titleOf(t)+' · передан водителю · '+t.who,o)}
 log(titleOf(t)+' · передан водителю');showTrip(id)
}
function editRoute(id){
 const t=trip(id)
 if(t.end||!(d.r===1&&t.phase==='ready'||d.r===2&&t.driver===d.driver&&t.phase==='sent'))return
 routeEdit=id;draft=t.route.filter(i=>d.r===1||pending(t).some(o=>o.i===i));render()
}
function shiftStop(from,to){
 if(from<0||to<0||from>=draft.length||to>=draft.length)return
 draft.splice(to,0,draft.splice(from,1)[0]);render()
}
function saveRoute(id,restore=false){
 const t=trip(id)
 if(t.end||!(d.r===1&&t.phase==='ready'||d.r===2&&t.driver===d.driver&&t.phase==='sent'))return
 const slots=t.route.filter(i=>d.r===1||pending(t).some(o=>o.i===i))
 const order=restore?t.plan.filter(i=>slots.includes(i)):draft
 if((!restore&&routeEdit!==id)||order.length!==slots.length||!slots.every(i=>order.includes(i)))return
 let k=0;t.route=t.route.map(i=>slots.includes(i)?order[k++]:i)
 log(titleOf(t)+' · '+roles[d.r]+' · '+t.route.map(i=>shops[i]).join(' → '));routeEdit=null;render()
}
function routePanel(t){
 const id=t.id,editing=routeEdit===id
 const pts=editing?draft:t.route.filter(i=>t.phase==='ready'||pending(t).some(o=>o.i===i))
 if(!pts.length)return ''
 const can=d.r===1&&t.phase==='ready'||d.r===2&&!t.end
 return (editing?wrap(secondary('Сократить маршрут','Road.optimize('+id+')')+'<b>Порядок доставки</b><small>Перетащите строку или нажмите стрелку</small>'+draft.map((i,j)=>'<div class="flex picker" draggable="true" ondragstart="event.dataTransfer.setData(\'text/plain\',\''+j+'\')" ondragover="event.preventDefault()" ondrop="event.preventDefault();shiftStop(Number(event.dataTransfer.getData(\'text/plain\')),'+j+')"><span class="grow">'+(j+1)+'. '+shops[i]+'</span>'+button('↑','shiftStop('+j+','+(j-1)+')','square')+button('↓','shiftStop('+j+','+(j+1)+')','square')+'</div>').join('')+button('Сохранить порядок','saveRoute('+id+')')+secondary('Отмена','routeEdit=null;render()')):'')+
 (pts.every(i=>addr[i])?'<a class="btn alt" href="'+directions(pts)+'" target="_blank" rel="noopener noreferrer">'+icon('MapPin')+' Маршрут в Яндекс Картах</a>':'<small>У этого маршрута есть точки без координат</small>')+
 (can&&!editing&&pts.length>1?secondary('Изменить порядок','editRoute('+id+')'):'')+
 (d.r===2&&!editing&&pts.join()!==t.plan.filter(i=>pts.includes(i)).join()?secondary('Вернуть маршрут завсклада','saveRoute('+id+',true)'):'')
}
function cargoLabel(o,showOrder=true){
 const n=o.boxes,word=n%100>=11&&n%100<=14?'ящиков':n%10===1?'ящик':n%10>=2&&n%10<=4?'ящика':'ящиков'
 return '<span class="cargo-tag">Маркировка<span>№ '+o.mark+'</span></span><span class="grow"><b>'+n+' '+word+'</b>'+
 (showOrder?'<small>Заказ № '+o.id+'</small><small>'+stage(o)+(o.s===5?' · '+esc(o.events[0]):'')+'</small>':'')+'</span>'
}
function tripView(t){
 const a=cargo(t),left=pending(t),fail=a.filter(o=>o.s===5),money=d.cash.filter(c=>c.run===t.id),id=t.id,loaded=a.filter(o=>o.s===10)
 const warehouse=d.r===1,driver=d.r===2,open=t.phase==='open',ready=t.phase==='ready'
 const nextPoint=driver&&t===running()?t.route.find(i=>left.some(o=>o.i===i)):null
 const nextOrder=nextPoint==null?null:left.find(o=>o.i===nextPoint)
 const nextAction=nextOrder?focusCard(titleOf(t)+' · Следующая точка',shops[nextPoint],addr[nextPoint]+' · '+boxes(left.filter(o=>o.i===nextPoint))+' ящ.','Открыть заказ № '+nextOrder.id,'runId='+id+';openItem(2,'+nextOrder.id+')'):''
 let html=Road.tile(t)+nextAction+(nextOrder?mapLink(nextPoint):'')+hero(titleOf(t)+' · '+phase(t),esc(t.name),[unique(a).length,'Магазинов'],[boxes(a),'Ящиков'])+
 wrap('<b>'+esc(t.truck)+'</b><p>'+esc(t.who)+' · '+dateLabel(t.date)+(t.start?' · Выезд '+clock(t.start):'')+(t.end?' · Финиш '+clock(t.end):'')+'</p><b>'+a.length+' зак. · '+sum(a.map(o=>sum(o.q)))+' шт. · '+rub(sum(a.map(total)))+'</b>'+
 (open?'<p>Загружено: '+loaded.length+' из '+a.length+' · '+unique(loaded).length+' точ. · '+rub(sum(loaded.map(total)))+'</p>':ready?'<p>Проверьте обратный порядок погрузки перед выдачей</p>':'<progress max="'+a.length+'" value="'+(a.length-left.length)+'"></progress><p>Доставлено: '+a.filter(o=>o.s===4).length+' · Недоставка: '+fail.length+' · Осталось: '+boxes(left)+' ящ.</p>'))
 if(open){
  if(warehouse)html+=button('Добавить заказ','clearUI();detail=6;render(true)')
  html+=h('Заказы рейса')+(warehouse&&a.length?a.map(swipeOrder).join(''):list(a))+h('Порядок погрузки')+t.load.map((n,j)=>wrap('<b>'+(j+1)+'. '+shops[byId(n).i]+'</b><div class="row shipment">'+cargoLabel(byId(n))+'</div>')).join('')
  if(warehouse&&a.length&&a.length===loaded.length)html+=button('Завершить погрузку','seal('+id+')')
  if(warehouse&&!a.length)html+=secondary('Удалить пустой рейс','dropRun('+id+')')
  return html
 }
 if(driver&&!t.start&&routeEdit===null)html=(running()?'<p>Сначала завершите текущий рейс.</p>':focusCard(titleOf(t)+' · Назначен',esc(t.name),'Точек · '+unique(a).length+' · '+boxes(a)+' ящ.','Начать рейс','begin('+id+')'))+disclosure('Подробнее о рейсе',html)
 html+=routePanel(t)
 if(warehouse&&ready&&routeEdit===null)html+=button('Передать водителю','sendTrip('+id+')')+secondary('Продолжить погрузку','reopen('+id+')')
 if(driver&&t===running()&&!left.length)html+=button('Завершить рейс','finish('+id+')')
 html+=h(t.end?'Итоги по магазинам':'Порядок разгрузки')
 t.route.forEach((i,j)=>{
  const os=a.filter(o=>o.i===i)
  const point='<b class="stop-title"><span class="stop'+(nextPoint===i?' next':'')+'">Точка '+(j+1)+'</span>'+shops[i]+'</b><p>'+addr[i]+'</p>'
  html+=wrap((driver?driverPoint(t,i,j,point):point)+os.map(o=>{
   const face=button(cargoLabel(o)+icon('ChevronRight'),'runId='+id+';openItem(2,'+o.id+')','row shipment '+(o.s===4?'done':''))
   return (driver?driverOrder(t,o,face):face)+(o.s===5&&t.end?(t.returned?.includes(o.id)?'<small>Принято на складе</small>':warehouse?secondary('Принять груз № '+o.mark,'receiveBack('+o.id+')'):'<small>Вернуть на склад</small>'):'')
  }).join(''))
 })
 return html+disclosure('Деньги по рейсу','<p>Принято '+rub(cashSum(money))+' · Сдано '+rub(cashSum(money.filter(c=>c.received)))+'</p>'+cashLog(money)+(driver&&money.some(c=>!c.received)?secondary('К сдаче денег','go(2)'):''),money.some(c=>!c.received))
}
function reopen(id){
 const t=trip(id)
 if(d.r!==1||t.phase!=='ready'||!confirm('После погрузки порядок доставки будет предложен заново. Продолжить?'))return
 t.phase='open';t.route=[];log(titleOf(t)+' · погрузка продолжена');showTrip(id)
}
function dropRun(id){
 const t=trip(id);if(d.r===1&&t.phase==='open'&&!t.ids.length&&confirm('Удалить пустой рейс?')){d.trips=d.trips.filter(x=>x!==t);go(2)}
}

function people(){
 return '<h1>Водители</h1>'+d.drivers.map((p,i)=>{
 const ts=d.trips.filter(t=>t.driver===i&&!t.end),a=ts.find(t=>t.start)
 return driverBalance(i,'<b>'+esc(p.name)+'</b><small>'+esc(p.phone)+'</small>'+(a?'В пути · осталось '+boxes(pending(a))+' ящ.':ts.length?'Назначено рейсов: '+ts.length:'Свободен'))+ts.map(tripRow).join('')+cashPanel(true,i)
 }).join('')+h('Недоставленные грузы')+tripList(d.trips.filter(t=>t.end&&cargo(t).some(o=>o.s===5&&!t.returned?.includes(o.id))))
}
const directories=['Сборщики','Водители','Автомобили']
function workProfile(){
 const a=[d.team,d.drivers,d.cars][book]
 return '<h1>Справочники</h1>'+tabs(directories,book,'changeBook')+
 a.concat([{name:'',phone:'',driver:0}]).map((p,i)=>'<details class="box"><summary>'+esc(p.name||'+ Добавить')+'</summary><label>'+(book===2?'Модель и госномер':'Имя')+'<input maxlength="55" id="entry'+i+'" value="'+esc(p.name)+'"></label>'+(book===1?'<label>Телефон<input type="tel" id="extra'+i+'" value="'+esc(p.phone)+'"></label>':book===2?selectBox('extra'+i,'Водитель',optPeople(d.drivers),p.driver):'')+button('Сохранить','saveEntry('+i+')')+'</details>').join('')+
 disclosure('История действий',logList(d.audit)||'<p>Пока нет записей</p>')
}
function changeBook(i){book=i;render()}
function saveEntry(i){
 const a=[d.team,d.drivers,d.cars][book],name=$('#entry'+i).value.trim()
 if(!name||a.some((p,j)=>j!==i&&p.name.toLowerCase()===name.toLowerCase()))return alert('Введите уникальное имя или автомобиль')
 a[i]={name,...(book===1?{phone:$('#extra'+i).value}:book===2?{driver:+$('#extra'+i).value}:{})}
 log(directories[book]+' · '+name);render()
}
const truck='Транспорт не выбран'
const stamp=()=>Date.now(),dateLabel=t=>new Date(t).toLocaleDateString('ru-RU'),clock=t=>new Date(t).toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'})
const trip=id=>d.trips.find(t=>t.id===id),cargo=t=>t.archive||t.ids.map(id=>d.orders.find(o=>o.id===id))
const unique=os=>[...new Set(os.map(o=>o.i))],boxes=os=>sum(os.map(o=>o.boxes))
const pending=t=>cargo(t).filter(o=>o.s===2||o.s===3)
const running=()=>d.trips.find(t=>t.driver===d.driver&&t.start&&!t.end)
const titleOf=t=>'Рейс № '+String(t.id).padStart(2,'0')
function newTrip(os,name){
 const t={id:Math.max(0,...d.trips.map(x=>x.id))+1,name,truck,ids:os.map(o=>o.id),date:stamp(),start:null,end:null}
 d.trips.push(t);return t
}

const cashSum=a=>sum(a.map(c=>c.n)),held=(i=d.r===2?d.driver:null)=>d.cash.filter(c=>!c.received&&(i===null||trip(c.run).driver===i))
function cashLog(a){
 return a.map(c=>'<div class="box"><div class="flex"><b class="grow">'+shops[c.shop]+'</b><b>'+rub(c.n)+'</b></div><small>'+titleOf(trip(c.run))+' · № '+c.order+' · '+clock(c.at)+'</small>'+esc(c.reason)+(c.note?'<p>'+esc(c.note)+'</p>':'')+'<small class="'+(c.received?'done':'')+'">'+(c.received?'Сдача подтверждена · '+clock(c.received):c.sent?'Ожидает подтверждения':'У водителя')+'</small></div>').join('')
}
function cashPanel(receiver=false){return receiver?'':Fin.wallet()}
function runOrder(o){
 const t=trip(o.run)
 if(!t)return ''
 const a=d.cash.filter(c=>c.order===o.id&&c.run===t.id)
 let html=a.length?disclosure('Принятые деньги',cashLog(a)):''
 if(running()!==t||d.r!==2)return html
 if(o.s===5)return html+button('Повторить выезд','advance(3)')
 if(o.s!==4)html+=button('Доставлено','advance(4)')
 html+=secondary('Принять оплату','Fin.pay('+o.i+','+o.id+')')
 if(o.s!==4)html+=secondary('Не удалось доставить','openPanel(5)')
 return html
}
let runId=null,historyDay=''
function showTrip(id){if(d.r===1){selected=[];pickerId=null}if(d.r===3)trail.push([detail,idx,runId,day]);routeEdit=null;runId=id;detail=4;render(true)}
function begin(id){
 const t=trip(id)
 if(d.r!==2||running()||!t||t.start||t.phase!=='sent'||t.driver!==d.driver)return
 t.start=stamp();cargo(t).forEach(o=>{o.s=3;o.events.unshift(time()+' · В пути')});showTrip(id)
}
function finish(id){
 const t=trip(id)
 if(!t||d.r!==2||running()!==t||pending(t).length)return
 const missed=boxes(cargo(t).filter(o=>o.s===5))
 if(!confirm('Завершить рейс?'+(missed?' Вернуть на склад ящиков: '+missed:' Работа по точкам закончена.')))return
 Road.stop();t.end=stamp();t.archive=structuredClone(cargo(t));log(titleOf(t)+' · завершён');tab=1;historyDay='';showTrip(id)
}
function driver(){
 const current=running()
 const queue=d.trips.filter(t=>t.driver===d.driver&&t.phase==='sent'&&!t.start).sort((a,b)=>a.date-b.date)
 const first=current||queue[0]
 if(!first)return pageTitle('Рейсы',esc(names[2]))+'<p class="box">Назначенных рейсов пока нет</p>'
 return pageTitle('Мои рейсы',esc(names[2]))+tripView(first)+
 (queue.length>(current?0:1)?disclosure('Следующие рейсы',queue.slice(current?0:1).map(tripRow).join('')):'')
}
function tripHistory(){
 const all=d.trips.filter(t=>t.driver===d.driver&&t.end).sort((a,b)=>b.end-a.end)
 return '<h1>История рейсов</h1><label>Дата завершения<input type="date" value="'+historyDay+'" onchange="historyDay=this.value;render()"></label>'+
 (historyDay?button('Все даты','historyDay=\'\';render()','btn alt'):'')+
 (all.filter(t=>!historyDay||dateLabel(t.end)===dateLabel(new Date(historyDay+'T12:00'))).map(tripRow).join('')||'<p class="box">Нет завершённых рейсов</p>')
}
function driverProfile(){
 const all=d.trips.filter(t=>t.driver===d.driver&&t.end)
 return hero('Водитель · '+esc(running()?.truck||d.cars.find(c=>c.driver===d.driver)?.name||'Без машины'),esc(names[2]),[all.length,'Завершено рейсов'],[all.reduce((n,t)=>n+cargo(t).filter(o=>o.s===4).length,0),'Доставлено заказов'])+
 cashPanel()
}
let repFilter='',tripFilter='',brandFilter='',trail=[]
const agent=()=>d.reps[d.rep],ownerOf=i=>d.owners[i],ongoing=i=>d.reps.some(p=>p.active===i),doneAt=i=>visit(i)&&!ongoing(i)

const repSelect=()=>selectBox('repFilter','Торговый',[['','Все сотрудники'],...optPeople(d.reps)],repFilter,'repFilter=this.value;render()')
const jump=(n,f)=>{go(n);filter=f;render()}
const activity=vs=>vs.map(v=>row('Clock',v.t+' · '+shops[v.i],person(d.reps,v.rep)+' · '+esc(v.text),'openItem(1,'+v.i+')')).join('')||'<p>Пока нет событий</p>'
function score(p,i){
 const revenue=sum(repOrders(i).map(saleValue))
 const initials=p.name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('')

 const a=p.routes[0],v=d.visits.find(v=>v.rep===i&&(v.completed||v.text==='Визит завершён'))
 return button('<span class="wl-initials">'+esc(initials)+'</span><span class="grow"><b>'+person(d.reps,i)+'</b><span class="wl-pair wl-sales"><b>'+rub(revenue)+'</b><small>'+planPercent(revenue,p.monthPlan)+' плана</small></span><progress max="'+(p.monthPlan||1)+'" value="'+revenue+'"></progress><small>'+a.filter(j=>doneAt(j)&&visit(j).rep===i).length+' из '+a.length+' точек · Заказы '+d.orders.filter(o=>o.today&&o.rep===i).length+' из '+p.target+'<br>'+(p.active!=null?'Сейчас · '+shops[p.active]+' · '+(d.visits.find(x=>x.i===p.active&&x.text==='Начало визита')?.t||''):v?'Последний визит · '+shops[v.i]+' · '+v.t:'Визитов пока нет')+'</small></span>','openItem(7,'+i+')','row wl-person')
}
function planGap(actual,plan){
 if(!plan)return 'План не задан'
 return actual>plan?'Сверх плана '+rub(actual-plan):actual===plan?'План выполнен':'До плана '+rub(plan-actual)
}
let reportDays=30
function visitAlerts(){
 const late=d.reps.flatMap((p,r)=>p.routes[0].flatMap((i,j)=>!doneAt(i)&&!ongoing(i)&&stamp()>daysAgo(0,10+j)?[row('Clock',shops[i],person(d.reps,r)+' · до '+(10+j)+':00','openItem(1,'+i+')')]:[]))
 const delayed=d.trips.filter(t=>!t.end&&t.date<daysAgo(0))
 return disclosure('Просроченные визиты · '+late.length,'<small>План с 10:00, по часу на точку</small>'+late.join(''))+
 (delayed.length?disclosure('Задержаны рейсы · '+delayed.length,tripList(delayed)):'')
}
function salesTrend(os,a){
 const value=o=>sum(a.map(x=>netQuantity(o,x.i)*orderPrice(o,x.i)))
 const daily=new Map(Array.from({length:reportDays},(_,i)=>[dayKey(daysAgo(reportDays-1-i)),0]))
 const totals=d.reps.map(()=>0)
 for(const o of os){
  const k=dayKey(o.shipDate||o.created),v=value(o)
  daily.set(k,(daily.get(k)||0)+v);totals[o.rep]+=v
 }
 const peak=Math.max(1,...daily.values()),max=Math.max(1,...totals)
 const bars=[...daily].map(([k,v])=>'<i style="height:'+Math.max(1,v/peak*100)+'%" title="'+k+' · '+rub(v)+'"></i>').join('')
 const rows=[...daily].reverse().map(([k,v])=>'<p class="flex"><span class="grow">'+k.slice(5).split('-').reverse().join('.')+'</span>'+rub(v)+'</p>').join('')
 return wrap('<b>Отгрузки по дням</b><div class="trend">'+bars+'</div><small>'+dateLabel(daysAgo(reportDays-1))+' — '+dateLabel(stamp())+'</small>')+
 disclosure('Суммы по дням',rows)+disclosure('Сравнение торговых',totals.map((v,i)=>({v,i})).filter(x=>!repFilter||+repFilter===x.i).sort((a,b)=>b.v-a.v).map(({i,v})=>'<p>'+person(d.reps,i)+' · '+rub(v)+'<progress value="'+v+'" max="'+max+'"></progress></p>').join(''))
}
function manager(){
 const points=d.reps.flatMap(p=>p.routes[0])
 const tasks=[
  ['Truck','Не доставлено',d.orders.filter(o=>o.s===5).length,'jump(8,6)'],
  ['Boxes','На доработке',d.orders.filter(o=>o.s===9).length,'jump(8,10)'],
  ['MapPin','Осталось посетить',points.filter(i=>!doneAt(i)).length,'jump(2,1)'],
  ['ClipboardList','Открытые поручения',d.tasks.filter(Boolean).length,'jump(2,2)']
 ]
 const plan=sum(d.reps.map(p=>p.monthPlan)),actual=sum(d.orders.map(saleValue))
 const scale=Math.max(1,actual,plan)
 return pageTitle('Сводка',reportMonth)+
 '<div class="overview"><section class="focus-card sales-report"><div class="target"><small>Отгрузки за вычетом возвратов</small>'+(plan?'<b>'+planPercent(actual,plan)+' плана</b>':'')+'</div><div class="amount">'+rub(actual)+'</div>'+
 (plan?'<div class="comparison" aria-hidden="true"><span><i style="width:'+actual/scale*100+'%"></i></span><span><i style="width:'+plan/scale*100+'%"></i></span></div><p>План '+rub(plan)+'</p>':'')+
 '<p>'+planGap(actual,plan)+'</p>'+secondary('Открыть продажи '+icon('ArrowRight'),'go(3)')+'</section><div class="control-list">'+
 h('На контроле')+(tasks.some(t=>t[2])?tasks.filter(t=>t[2]).map(([glyph,title,count,act])=>row(glyph,title,count+'',''+act)).join(''):'<p class="box">Открытых вопросов нет</p>')+'</div></div>'+
 visitAlerts()+disclosure('Ассортимент',Stock.rop())+disclosure('Цифры за 30 дней','<p>Заказано '+rub(sum(d.orders.filter(o=>o.s!==12).map(total)))+' · '+d.orders.filter(o=>o.s!==12).length+' заказов</p><p>'+shops.length+' магазинов · '+d.trips.length+' рейсов</p>')+
 disclosure('Последние события',activity(d.visits.slice(0,12)))+
 secondary('Команда','go(1)')
}
let leadGroup=0,leadWorker=-1,leadProduct=-1
function leadRow(face,left,right){
 return swRow(face,left,right,true)
}
function leadJump(n,fields={}){
 go(n)
 if(fields.rep!=null)repFilter=String(fields.rep)
 if(fields.driver!=null)tripFilter=String(fields.driver)
 if(fields.worker!=null)leadWorker=fields.worker
 if(fields.state!=null)filter=fields.state+1
 if(fields.product!=null)leadProduct=fields.product
 if(fields.sales){repFilter=fields.sales.rep;saleStore=fields.sales.shop}
 render(true)
}
function leadMember(group,i){
 const isDriver=group===2,isPicker=group===4
 const name=isDriver?person(d.drivers,i):isPicker?person(d.team,i):esc(names[1])
 const a=isDriver?d.trips.filter(t=>t.driver===i):isPicker?d.orders.filter(o=>o.staff?.includes(i)):d.orders.filter(o=>[0,1,6,7,8,9,10].includes(o.s))
 const summary=isDriver?a.filter(t=>!t.end).length+' активных · '+a.filter(t=>t.end).length+' завершено':isPicker?a.filter(o=>[7,9].includes(o.s)).length+' в работе · '+a.length+' назначено':a.length+' на складе · '+a.filter(o=>o.s===8).length+' на проверке'
 const link=isDriver?'leadJump(4,{driver:'+i+'})':isPicker?'leadJump(8,{worker:'+i+'})':'leadJump(8,{state:8})'
 const title=isDriver?'Рейсы':isPicker?'Заказы':'Проверка'
 const view='leadMemberInfo('+group+','+i+')'
 return {name,summary,a,link,title,html:leadRow(row(isDriver?'Truck':isPicker?'Package':'Boxes',name,summary,view),swMain(title,link,isDriver?'Truck':'ClipboardList'),swAction('Сводка',view,'UserRound'))}
}
function leadMemberInfo(group,i){
 const m=leadMember(group,i)
 infoSheet(m.name,'<p>'+m.summary+'</p>'+button(m.title,m.link)+(group===2?m.a.slice(0,8).map(t=>row('Truck',titleOf(t),phase(t),'closePanel();showTrip('+t.id+')')).join(''):m.a.slice(0,10).map(o=>row('Package','№ '+o.id,stage(o),'closePanel();openItem(2,'+o.id+')')).join('')))
}
function leadSetGroup(n){leadGroup=n;render()}
function teamPage(){
 const groups=['Все','Торговые','Водители','Склад','Сборщики']
 const section=(k,a)=>!leadGroup||leadGroup===k?h(groups[k]+' · '+a.length)+a.join(''):''
 return pageTitle('Команда',(d.reps.length+d.drivers.length+d.team.length+1)+' чел.')+
 '<div class="lead-chips">'+groups.map((x,i)=>button(x,'leadSetGroup('+i+')',i===leadGroup?'chosen':'')).join('')+'</div>'+
 section(1,d.reps.map((p,i)=>leadRow(score(p,i),swMain('План','openItem(7,'+i+')','UserRound'),swAction('Заказы','leadJump(8,{rep:'+i+'})','ClipboardList')+swAction('Продажи','leadJump(3,{rep:'+i+'})','Percent'))))+
 section(2,d.drivers.map((p,i)=>leadMember(2,i).html))+section(3,[leadMember(3,0).html])+section(4,d.team.map((p,i)=>leadMember(4,i).html))+
 (!leadGroup||leadGroup===1?disclosure('Добавить торгового','<label>Имя и фамилия<input id="newRep" maxlength="45"></label>'+button('Добавить','addRep()')):'')
}
function leadFilters(){
 return repSelect()+selectBox('saleStore','Магазин',[['','Все'],...shops.map((name,i)=>[i,name])],saleStore,'saleStore=this.value;render()')
}
function leadAllOrders(){
 const q=orderQuery.trim().toLowerCase()
 const os=d.orders.filter(o=>(!repFilter||o.rep===+repFilter)&&(saleStore===''||o.i===+saleStore)&&(!filter||o.s===filter-1)&&(leadWorker<0||o.staff?.includes(leadWorker))&&(leadProduct<0||o.q[leadProduct])&&(!q||('№ '+o.id+' '+shops[o.i]+' '+addr[o.i]).toLowerCase().includes(q)))
 const active=!!(repFilter||saleStore!==''||leadWorker>=0||leadProduct>=0)
 return pageTitle('Заказы',os.length+' из '+d.orders.length)+searchBar('lead-q','Номер, магазин или адрес',orderQuery,'order')+
 selectBox('leadState','Статус',[['0','Все статусы'],...states.map((s,i)=>[i+1,s])],filter,'changeFilter(+this.value)')+
 disclosure('Фильтры'+(active?' · активны':''),leadFilters()+selectBox('leadWorker','Сборщик',[[-1,'Все'],...optPeople(d.team)],leadWorker,'leadWorker=+this.value;render()')+
 selectBox('leadProduct','Товар',[[-1,'Все'],...products.map((p,i)=>[i,p.name])],leadProduct,'leadProduct=+this.value;render()'),active)+
 (active||filter||q?secondary('Сбросить фильтры','go(8)'):'')+
 (os.map(o=>leadRow(button('<span class="grow"><b>№ '+o.id+' · '+esc(shops[o.i])+'</b><small>'+person(d.reps,o.rep)+' · '+sum(o.q)+' шт.</small></span><span class="right"><b>'+rub(total(o))+'</b>'+statusTag(o)+'</span>','openItem(2,'+o.id+')','row order-card'),swMain('Магазин','openItem(1,'+o.i+')','Store'),swAction('История','orderHistory('+o.id+')','Clock')+(o.run&&trip(o.run)?swAction('Рейс','showTrip('+o.run+')','Truck'):''))).join('')||empty)
}
const leadBrand=p=>p.name.startsWith('Ruiba')?'Ruiba':/FengBao|\bFB/i.test(p.name)?'FengBao':'Другие товары'
const leadSales=()=>d.orders.filter(o=>shipped(o)&&(o.shipDate||o.created)>=daysAgo(reportDays-1)&&(!repFilter||o.rep===+repFilter)&&(saleStore===''||o.i===+saleStore))
function leadProductOrders(i){leadJump(8,{product:i,sales:{rep:repFilter,shop:saleStore}})}
function leadProductInfo(i){
 const a=leadSales().filter(o=>o.q[i]),units=sum(a.map(o=>netQuantity(o,i)))
 infoSheet(esc(products[i].name),wrap('<b>'+rub(sum(a.map(o=>netQuantity(o,i)*orderPrice(o,i))))+'</b><p>Отгружено за вычетом возвратов: '+units+' шт.</p><small>Возвращено: '+sum(a.map(o=>o.returned?.[i]||0))+' шт. · Цена: '+rub(price(i))+'</small>')+button('Все заказы с товаром','leadProductOrders('+i+')')+secondary('Бонусы команды','go(5)'))
}
function leadOrders(){
 const os=leadSales(),a=products.map((p,i)=>({i,p,qty:sum(os.map(o=>netQuantity(o,i))),value:sum(os.map(o=>netQuantity(o,i)*orderPrice(o,i)))})).filter(x=>!brandFilter||leadBrand(x.p)===brandFilter).sort((a,b)=>b.value-a.value)
 const amount=sum(a.map(x=>x.value))
 return pageTitle('Продажи','')+selectBox('period','Период',[[1,'Сегодня'],[7,'7 дней'],[14,'14 дней'],[30,'30 дней']],reportDays,'reportDays=+this.value;render(true)')+wrap('<small>Отгрузки за вычетом возвратов</small><h2>'+rub(amount)+'</h2><small>'+sum(a.map(x=>x.qty))+' шт. · '+os.filter(o=>a.some(x=>netQuantity(o,x.i)>0)).length+' заказов с отгрузкой</small>')+
 disclosure('Фильтры',leadFilters(),!!repFilter||saleStore!=='')+
 '<div class="lead-chips">'+['',...new Set(products.map(leadBrand))].map((b,j)=>button(esc(b||'Все бренды'),'brandFilter=this.innerText===&quot;Все бренды&quot;?&quot;&quot;:this.innerText;render()',brandFilter===b?'chosen':'')).join('')+'</div>'+
 (!brandFilter?disclosure('Отгрузки по брендам',[...new Set(products.map(leadBrand))].map(b=>'<p>'+b+' · '+rub(sum(a.filter(x=>leadBrand(x.p)===b).map(x=>x.value)))+'</p>').join('')):'')+
 salesTrend(os,a)+h('Товары по сумме отгрузок')+a.map(({i,p,qty,value})=>{
 const val=value,share=amount?Math.round(val/amount*100):0,act='leadProductInfo('+i+')'
 return leadRow(button('<span class="grow"><b>'+esc(p.name)+'</b><small>'+qty+' шт. · '+share+'% от суммы</small><span class="lead-bar"><i style="width:'+share+'%"></i></span></span><b>'+rub(val)+'</b>',act,'row'),swMain('Заказы','leadProductOrders('+i+')','ClipboardList'),swAction('Детали',act,'Package')+swAction('Бонусы','go(5)','Percent'))
 }).join('')
}
function addRep(){
 const name=$('#newRep').value.trim()
 if(!name||d.reps.some(p=>p.name.toLowerCase()===name.toLowerCase()))return alert('Введите уникальное имя')
 d.reps.push({name,active:null,target:5,monthPlan:360000,routes:[[],[]]});openItem(7,d.reps.length-1)
}
function setTarget(){
 const n=+$('#goal').value
 if(!Number.isInteger(n)||n<0||n>999)return alert('Укажите от 0 до 999 заказов')
 const plan=$('#monthPlan').valueAsNumber
 if(!Number.isInteger(plan)||plan<0)return alert('Укажите месячный план в рублях')
 Object.assign(d.reps[idx],{target:n,monthPlan:plan});back()
}
function swapShop(j,k){
 const a=d.reps[idx].routes[day]
 if(k>=0&&k<a.length){[a[j],a[k]]=[a[k],a[j]];render()}
}
function agentPage(){
 const p=d.reps[idx],a=p.routes[day]
 return '<h1>'+person(d.reps,idx)+'</h1>'+monthKPIs(repOrders(idx),p.monthPlan) +bonusPanel(repOrders(idx))+repVisitStats(idx)+wrap('<label>План заказов на сегодня<input id="goal" type="number" value="'+p.target+'"></label>'+'<label>План месяца, ₽<input id="monthPlan" type="number" min="0" value="'+p.monthPlan+'"></label>'+secondary('Сохранить план','setTarget()'))+
 h('Маршрут')+tabs(['Сегодня','Завтра'],day,'changeDay')+
 (a.length?itinerary(a)+a.map((i,j)=>'<div class="flex">'+shopRow(i,j)+(j?button('↑','swapShop('+j+','+(j-1)+')','square'):'')+(j<a.length-1?button('↓','swapShop('+j+','+(j+1)+')','square'):'')+'</div>').join(''):'<p>Нет точек на этот день</p>')+
 secondary('Распределить магазины','go(2)')+h('Визиты за 30 дней')+activity(d.visits.filter(v=>v.rep===idx).slice(0,20))
}
function shopTools(i){
 const r=ownerOf(i),n=d.reps[r].routes.findIndex(route=>route.includes(i))
 return wrap(((ongoing(i)||visit(i))?'<b>'+(ongoing(i)?'Идёт визит':'Точка посещена')+' · '+person(d.reps,r)+'</b>':selectBox('whoRep','Ответственный',optPeople(d.reps),r)+selectBox('planDay','День визита',[[-1,'Без даты'],[0,'Сегодня'],[1,'Завтра']],n))+
 '<label>Поручение<input id="task" maxlength="120" value="'+esc(d.tasks[i])+'" placeholder="Что сделать в магазине?"></label>'+button('Сохранить','assignStore()')+(d.tasks[i]?secondary('Снять поручение','document.getElementById(&quot;task&quot;).value=\'\';assignStore()'):''))
}
function assignStore(){
 const i=idx,r=ownerOf(i),p=d.reps[r],n=p.routes.findIndex(route=>route.includes(i)),to=(ongoing(i)||visit(i))?r:+$('#whoRep').value,b=(ongoing(i)||visit(i))?n:+$('#planDay').value,t=$('#task').value.trim()
 const note=text=>d.visits.unshift({rep:to,i,t:time(),text:'РОП · '+text})
 if(to!==r||n!==b){
  if(n>=0)p.routes[n].splice(p.routes[n].indexOf(i),1)
  d.owners[i]=to
  if(b>=0)d.reps[to].routes[b].push(i)
  note((b<0?'Без даты':'Назначено на '+(b?'завтра':'сегодня'))+' · '+d.reps[to].name)
 }
 if(to!==r){for(const route of p.routes){const pos=route.indexOf(i);if(pos!==-1)route.splice(pos,1)}CRM.schedule(i)}
 if(t!==d.tasks[i]){note(t?'Поручение · '+t:'Поручение снято');CRM.link(i,t)}
 back()
}
function leadStores(){
 const ids=shops.map((_,i)=>i).filter(i=>(!repFilter||ownerOf(i)===+repFilter)&&(!area||addr[i].split(',')[0]===area)&&[true,d.reps[ownerOf(i)].routes[0].includes(i)&&!doneAt(i),d.tasks[i],ongoing(i),visit(i),d.reps[ownerOf(i)].routes[1].includes(i)][filter])
 return '<h1>Магазины</h1>'+CRM.upcoming()+repSelect()+selectBox('town','Населённый пункт',[['','Все'],...[...new Set(addr.map(x=>x.split(',')[0]))].map(x=>[x,x])],area,'area=this.value;render()')+selectBox('scope','Показать',['Все точки','Осталось сегодня','Есть поручение','Идёт визит','Посещены сегодня','План на завтра'].map((x,i)=>[i,x]),filter,'changeFilter(+this.value)')+h('Точки · '+ids.length)+ids.map(i=>shopRow(i)).join('')
}
function leadTrips(){
 return '<h1>Рейсы</h1>'+selectBox('fleet','Водитель',[['','Все'],...optPeople(d.drivers)],tripFilter,'tripFilter=this.value;render()')+selectBox('phaseFilter','Показать',['Все рейсы','На складе','У водителя','В пути','Завершены','С недоставкой'].map((x,i)=>[i,x]),filter,'changeFilter(+this.value)')+tripList(d.trips.filter(t=>(!tripFilter||+tripFilter===t.driver)&&[true,t.phase!=='sent',t.phase==='sent'&&!t.start,t.start&&!t.end,t.end,cargo(t).some(o=>o.s===5)][filter]))
}
function setOrderGroup(group){orderGroup=group;filter=0;render()}
function repOrdersPage(orders){
 const query=orderQuery.trim().toLowerCase()
 const items=orders.filter(o=>(o.id+' '+shops[o.i]).toLowerCase().includes(query)&&
  (!filter||o.s===filter-1)&&(!orderGroup||(orderGroup===2?o.s===4:![4,5,12].includes(o.s))))
 return pageTitle('Заказы','')+searchBar('rep-order-search','Найти заказ',orderQuery,'order')+
 tabs(['Все','В работе','Доставлены'],orderGroup,'setOrderGroup')+
 row('SlidersHorizontal','Статус заказа',filter?states[filter-1]:'','openPanel(8)')+
 '<div class="flat-list">'+list(items)+'</div>'
}
function ordersPage(orders){
 let os=orders||d.orders.filter(o=>d.r===3?!repFilter||o.rep===+repFilter:o.rep===d.rep)
 if(d.r===0)return repOrdersPage(os)
 return '<h1>Заказы</h1><select aria-label="Статус" onchange="changeFilter(+this.value)">'+['Все статусы',...states].map((s,i)=>'<option value="'+i+'" '+(filter===i?'selected':'')+'>'+s+'</option>').join('')+'</select>'+list(os.filter(o=>!filter||o.s===filter-1))
}
function back(){
 if(resumePrevious())return
 if(d.r===3&&trail.length){[detail,idx,runId,day]=trail.pop();render(true);return}
 if(detail===6){clearUI();showTrip(runId);return}
 if(detail===2&&runId){showTrip(runId);return}
 if(detail===3)detail=1;else {detail='';runId=null;routeEdit=null}
 render(true)
}
const reportMonth='Последние 30 дней'
function daysAgo(n,hour=0){
 const dt=new Date()
 dt.setDate(dt.getDate()-n)
 return dt.setHours(hour,0,0,0)
}
function workload(i){
 const a=d.orders.filter(o=>[7,9].includes(o.s)&&o.staff?.includes(i))
 return a.length?'Заказов в работе · '+a.length+' · '+sum(a.map(o=>sum(o.q)))+' шт.':'Свободен'
}
function packing(o){
 if(![7,8,9,1,10].includes(o.s))return ''
 const n=sum(o.q),working=[7,9].includes(o.s)
 return '<small>Собрано '+(working?o.packed||0:n)+' из '+n+(o.s===8?' · Проверено '+sum(o.actual):'')+' · Ящиков '+o.boxes+'</small>'
}
function savePacking(id,value){
 const o=byId(id),n=Number(value)
 if(d.r!==1||![7,9].includes(o.s))return
 if(value!==''&&Number.isInteger(n)&&n>=0&&n<=sum(o.q))o.packed=n
 else alert('Введите от 0 до '+sum(o.q))
 render()
}

const netQuantity=(o,i)=>Math.max(0,(o.q[i]||0)-(o.returned?.[i]||0))
const shipped=o=>o.s===4||o.s===2||o.s===3
const saleValue=o=>shipped(o)?sum(o.q.map((_,i)=>netQuantity(o,i)*orderPrice(o,i))):0
const orderBonus=o=>o.s===12?0:sum(o.q.map((_,i)=>Math.round(netQuantity(o,i)*orderPrice(o,i)*(o.rates?.[i]||0))))/100
const confirmed=o=>o.s===4&&o.paid
const repOrders=i=>d.orders.filter(o=>o.rep===i)
const planPercent=(actual,plan)=>plan?Math.round(actual/plan*100)+'%':'—'
function monthKPIs(os,plan){
 os=os.filter(o=>o.s!==12)
 const actual=sum(os.map(saleValue))
 return wrap('<b>Отгрузки за вычетом возвратов</b><h2>'+rub(actual)+' из '+rub(plan)+' · '+planPercent(actual,plan)+'</h2>'+
 '<small>'+planGap(actual,plan)+'</small><small>Заказано '+rub(sum(os.map(total)))+' · '+os.length+' заказов</small>')
}
function bonusPanel(os){
 const units=sum(os.filter(shipped).map(o=>sum(o.q.map((_,i)=>o.rates?.[i]?netQuantity(o,i):0))))
 return wrap('<b>Приоритетные товары</b><small>Отгружено '+units+' из '+d.unitGoal+' шт. за 30 дней</small>'+
 '<p>Подтверждено '+rub(sum(os.filter(confirmed).map(orderBonus)))+'</p><p>Ожидается '+rub(sum(os.filter(o=>!confirmed(o)&&o.s!==5).map(orderBonus)))+'</p>')
}
function saveBonusRules(){
 if(d.r!==3)return
 const rates=products.map((_,i)=>$('#rate'+i).valueAsNumber),goal=$('#bonusGoal').valueAsNumber
 if(!rates.every(v=>Number.isFinite(v)&&v>=0&&v<=100)||!Number.isInteger(goal)||goal<1)return alert('Укажите ставки от 0 до 100% и цель в целых штуках')
 d.rates=rates;d.unitGoal=goal;render()
}
function monthlyBonus(){
 const os=d.r===3?d.orders:repOrders(d.rep)
 return pageTitle(d.r===3?'Бонусы команды':'Мои бонусы',reportMonth)+(d.r===0?monthKPIs(os,agent().monthPlan):'')+bonusPanel(os)+
 (d.r===3?disclosure('Настроить бонусы',campaignForm()+wrap('<label>Цель отдела, шт.<input id="bonusGoal" type="number" min="1" value="'+d.unitGoal+'"></label>'+
 products.map((p,i)=>'<label>'+esc(p.name)+' · бонус, %<input id="rate'+i+'" type="number" step="0.1" min="0" max="100" value="'+d.rates[i]+'"></label>').join('')+
 '<small>Ставки применяются к новым заказам. Оплата отмечается в доставленном заказе.</small>'+button('Сохранить ставки','saveBonusRules()')))+
 h('Бонусы торговых')+d.reps.map((p,i)=>row('UserRound',person(d.reps,i),rub(sum(repOrders(i).filter(confirmed).map(orderBonus)))+' подтверждено','openItem(7,'+i+')')).join(''):
 h('Действующие ставки')+activeRates().map((rate,i)=>rate?wrap(esc(products[i].name)+' · '+rate+'%'):'').join(''))+
 h('Заказы с бонусом')+list(os.filter(o=>orderBonus(o)>0).slice(0,15))
}
function orderKPI(o){
 if(o.s===12)return ''
 if(![0,3].includes(d.r))return ''
 return wrap('<b>'+ (confirmed(o)?'Подтверждённый бонус':o.s===5?'Возможный бонус при повторной доставке':'Ожидаемый бонус')+' · '+rub(orderBonus(o))+'</b>'+
 '<small>Отгружено за вычетом возвратов '+rub(saleValue(o))+'</small>'+
 (sum(o.returned||[])?'<small>Возвращено '+sum(o.returned)+' шт.</small>':'')+
 (d.r===3&&o.s===4?(o.paid?'<p>Оплата подтверждена</p>':'<p>Ожидается оплата</p>'):''))
}


let saleStore = ''
const productBrand = product => product.local?'WorkLine':product.name.startsWith('Ruiba') ? 'Ruiba' : 'FengBao'
function activeRates(day = new Date().getDate()) {
 const rule = d.brandCampaign
 return products.map((p,i)=>rule&&rule.from<=day&&day<=rule.to&&productBrand(p)===rule.brand?rule.rate:d.rates[i])
}
function saveCampaign(){
 if(d.r!==3)return
 const brand=$('#campaignBrand').value
 const [rate,from,to]=['campaignRate','campaignFrom','campaignTo'].map(i=>$('#'+i).valueAsNumber)
 if(!Number.isFinite(rate)||rate<0||rate>100||!Number.isInteger(from)||!Number.isInteger(to)||from<1||to>31||to<from)return alert('Укажите процент и даты с 1 по 31 текущего месяца')
 d.brandCampaign={brand,rate,from,to}
 render(true)
}
function campaignForm(){
 const {brand,rate,from,to}=d.brandCampaign||{brand:'Ruiba',rate:2,from:1,to:31}
 return wrap('<b>Кампания по бренду</b>'+selectBox('campaignBrand','Бренд',[['Ruiba','Ruiba'],['FengBao','FengBao']],brand)+
 '<label>Бонус, %<input id="campaignRate" type="number" min="0" max="100" step="0.1" value="'+rate+'"></label>'+
 '<div class="flex"><label class="grow">С числа<input id="campaignFrom" type="number" min="1" max="31" value="'+from+'"></label><label class="grow">По число<input id="campaignTo" type="number" min="1" max="31" value="'+to+'"></label></div>'+
 '<p>В дни кампании ставка бренда действует на его товары в новых заказах.</p>'+secondary('Сохранить кампанию','saveCampaign()'))
}
function repVisitStats(i){
 const visits=d.visits.filter(v=>v.rep===i&&(v.completed||v.text==='Визит завершён'))
 const generated=visits.filter(v=>v.ordered||v.text.startsWith('Заказ №')).length
 return wrap('<b>Визитов за 30 дней · '+visits.length+'</b><p>Магазинов купили · '+unique(repOrders(i).filter(o=>o.s===4)).length+'</p><p>Визитов с заказом в истории · '+generated+'</p>')
}
const pageTitle=(title,caption)=>'<div class="page-title"><h1>'+title+'</h1>'+(caption?'<p>'+caption+'</p>':'')+'</div>'
const disclosure=(title,body,open=false)=>'<details class="box disclosure"'+(open?' open':'')+'><summary><span>'+title+'</span>'+icon('ChevronDown')+'</summary><div class="disclosure-body">'+body+'</div></details>'
const focusCard=(label,title,sub,action,handler)=>'<section class="focus-card"><small class="wl-kicker">'+icon(d.r===1?'Boxes':d.r===2?'Truck':'MapPin')+label+'</small><h2>'+title+'</h2><p>'+sub+'</p>'+button(action+' '+icon('ArrowRight'),handler)+'</section>'
function morePage(showTitle=true){
 return (showTitle?pageTitle('Ещё',roles[d.r]):'')+(d.r===3?
 row('Store','Точки','Магазины, визиты и поручения','go(2)')+
 row('Truck','Рейсы','Доставка по магазинам','go(4)')+
 row('Percent','Бонусы','Цели, ставки и начисления','go(5)'):
 row('UserRound','Водители','Грузы и сдача денег','go(3)')+
 row('Settings','Профиль склада','Сборщики, машины и история','go(4)'))
}
function enableDaySwipe(){
 const view=$('[data-day-swipe]')
 if(!view)return
 let start
 view.addEventListener('touchstart',event=>{
  const touch=event.touches[0]
  start=event.touches.length===1&&touch.clientX>=32?{x:touch.clientX,y:touch.clientY}:null
 },{passive:true})
 view.addEventListener('touchend',event=>{
  if(!start)return
  const touch=event.changedTouches[0],x=touch.clientX-start.x,y=touch.clientY-start.y
  start=null
  if(Math.abs(x)>75&&Math.abs(x)>2*Math.abs(y)){
   const next=x<0?1:0
   if(next!==day)changeDay(next)
  }
 },{passive:true})
 view.addEventListener('touchcancel',()=>{start=null},{passive:true})
}
// Framework7 controls the view and interactive back gestures. Only navigation
// state belongs to a page. All roles keep sharing the same live order data.
let core,view,stack=[],serial=0,noticeTimer,tabMemory=new Map(),resuming=false
const motionOK=()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches
function animateWL(node,frames,ms=260){
 if(!node?.animate||!motionOK())return
 return node.animate(frames,{duration:ms,easing:'cubic-bezier(.2,.8,.25,1)'})
}
function notifyWL(message){
 const box=$('#wl-note')
 if(!box)return
 clearTimeout(noticeTimer)
 box.innerHTML=icon('Check')+esc(message)
 animateWL(box,[{opacity:0,translate:'0 -25px'},{opacity:1,translate:'0 0'}])
 noticeTimer=setTimeout(()=>{box.textContent=''},1950)
}
function releaseView(){
 if(view){view.destroy();view=null}
 stack=[];tabMemory.clear()
 document.documentElement.classList?.remove('wl-live')
}
function remember(){
 const values=[sectionArgs,reportDays,tab,detail,idx,runId,day,repSubview,storeGroup,searchVisible,storeQuery,orderQuery,orderGroup,filter,historyDay,repFilter,tripFilter,brandFilter,search,area,when,sales,subset,saleStore,leadGroup,leadWorker,leadProduct,book,routeSelection,selectedStores.slice(),trail.slice()]
 return ()=>{[sectionArgs,reportDays,tab,detail,idx,runId,day,repSubview,storeGroup,searchVisible,storeQuery,orderQuery,orderGroup,filter,historyDay,repFilter,tripFilter,brandFilter,search,area,when,sales,subset,saleStore,leadGroup,leadWorker,leadProduct,book,routeSelection,selectedStores,trail]=values;routeEdit=null}
}
function switchTab(n){
 const saved=tabMemory.get(n)
 if(!saved||n===tab){go(n);return}
 closePanel();clearUI();saved.restore();render(true)
}
function paintTabs(nav,active){
 const list=navItems[d.r]
 nav.style.setProperty('--at',list.findIndex(x=>x[0]===active))
 nav.style.setProperty('--items',list.length)
 Array.from(nav.children).forEach((el,i)=>{
  const on=list[i][0]===active
  el.classList.toggle('active',on)
  if(on)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')
 })
}
function pageShell(record){
 return '<div class="page" data-name="wl-'+record.id+'"><div class="page-content"><div class="sheet-body">'+record.html+'</div></div></div>'
}
function compactHeader(){
 const scroller=$('.page-current .page-content')
 if(!scroller)return
 const h=scroller.querySelector('h1')
 const caption=$('.wl-caption')
 if(!caption)return
 caption.textContent=h?.textContent||''
 $('header').classList.toggle('compact',!!h&&h.getBoundingClientRect().bottom<=scroller.getBoundingClientRect().top+12)
}
function makeView(){
 if(!window.Framework7||!core){$('main').dataset.engine='basic';return}
 try{
  view=core.views.create('.view-main',{
   url:'/wl/0/',browserHistory:false,iosDynamicNavbar:false,iosSwipeBack:true,iosSwipeBackActiveArea:32,
   iosSwipeBackAnimateShadow:false,iosSwipeBackAnimateOpacity:false,restoreScrollTopOnBack:false,
   animate:motionOK(),preloadPreviousPage:true,
   routes:[{path:'/wl/:pageId/',async({to,resolve,reject}){
    const target=stack.find(x=>x.id===Number(to.params.pageId))
    if(target)resolve({content:pageShell(target)});else reject()
   }}]
  })
  view.router.on('swipebackAfterChange',()=>resumePrevious(true))
  view.router.on('pageBeforeIn',page=>{
   const target=stack.find(x=>'wl-'+x.id===page.name)
   if(target)page.el.querySelector('.page-content').scrollTop=target.y
  })
  view.router.on('routeChanged',compactHeader)
  $('main').dataset.engine='framework7'
 }catch(e){console.warn('Framework7 view',e);view=null}
}
function bindEdgeReturn(pane){
 let edge
 pane.addEventListener('touchstart',e=>{
  const p=e.touches[0]
  edge=!view&&!panel.open&&stack.length>1&&e.touches.length===1&&p.clientX<32?
   {x:p.clientX,y:p.clientY,page:stack.at(-1),locked:false}:null
 },{passive:true})
 pane.addEventListener('touchmove',e=>{
  if(!edge)return
  const p=e.touches[0],x=p.clientX-edge.x,y=Math.abs(p.clientY-edge.y)
  if(e.touches.length!==1||(!edge.locked&&(x< -6||y>Math.max(7,x)))){edge=null;return}
  if(x>8)edge.locked=true
  if(edge.locked&&e.cancelable)e.preventDefault()
 },{passive:false})
 pane.addEventListener('touchcancel',()=>{edge=null})
 pane.addEventListener('touchend',e=>{
  const g=edge
  edge=null
  if(g?.locked&&g.page===stack.at(-1)&&!panel.open&&e.changedTouches[0].clientX-g.x>60){
   if(e.cancelable)e.preventDefault()
   back()
  }
 },{passive:false})
}
function mountShell(header,nav){
 const main=$('main')
 main.innerHTML=header+'<div class="view view-main"></div>'+nav+'<div id="wl-note" role="status" class="wl-note"></div>'
 document.documentElement.classList.add('wl-live')
 if(window.Framework7&&!core){
  try{core=new window.Framework7({el:'#workline',name:'WorkLine',theme:'ios',autoDarkMode:false,touch:{tapHold:false},clicks:{externalLinks:'a'}})}
  catch(e){console.warn('Framework7',e)}
 }
 const head=$('header')
 head.insertAdjacentHTML('beforeend','<span aria-hidden="true" class="wl-caption"></span>')
 const pane=$('.view-main')
 pane.addEventListener('scroll',e=>{
  if(!e.target.matches('.page-current .page-content'))return
  const rec=stack.at(-1)
  if(rec)rec.y=e.target.scrollTop
  compactHeader()
 },true)
}
function rootPage(record,top){
 if(view){view.destroy();view=null}
 stack=[record];record.id=0
 const pane=$('.view-main')
 pane.innerHTML=pageShell(record)
 pane.firstElementChild.classList.add('page-current')
 makeView()
 const area=pane.querySelector('.page-content')
 area.scrollTop=record.y
 if(top)animateWL(area,[{opacity:.42,translate:'0 7px'},{opacity:1,translate:'0 0'}],200)
}
function resumePrevious(swiped=false){
 if(stack.length<2)return false
 if(!swiped&&view&&!view.router.allowPageChange)return true
 if(d.r===1){selected=[];pickerId=null}
 stack.pop()
 const target=stack.at(-1)
 target.restore()
 if(view&&!swiped)view.router.back()
 if(!view){
  const pane=$('.view-main')
  pane.innerHTML=pageShell(target)
  pane.firstElementChild.classList.add('page-current')
 }
 resuming=true
 try{render()}finally{resuming=false}
 return true
}
function displayScreen(header,body,nav,activeTab,top){
 if(!document.createElement){
  $('main').innerHTML=header+body+nav
  return
 }
 if(!$('.view-main')){mountShell(header,nav);bindEdgeReturn($('.view-main'))}
 const head=$('header')
 head.querySelector('.wl-back')?.remove()
 {
 head.querySelector('.repstart')?.remove()
 head.insertAdjacentHTML('beforeend',tab===homeTab(d.r)&&!detail?button('<span class="rep-avatar" aria-hidden="true">'+esc(names[d.r].trim().split(/\s+/).slice(0,2).map(n=>n[0]).join(''))+'</span><span class="rep-sr">Профиль</span>','go('+profileTab(d.r)+')','repstart rep-profile-open'):button(icon('House')+' Главная','go('+homeTab(d.r)+')','repstart'))
 }
 body=body.replace(/<button class="wl-back"[^>]*>.*?<\/button>/,markup=>{
  head.insertAdjacentHTML('afterbegin',markup)
  return ''
 })
 head.classList.toggle('has-back',!!head.querySelector('.wl-back'))
 const key=[tab,repSubview,detail,sectionRoutes.has(tab)&&![12,20].includes(tab)?JSON.stringify(sectionArgs):'',detail===4||detail===6?runId:detail?idx:''].join('/')
 const root=!detail&&!repSubview&&tab===homeTab(d.r)
 const last=stack.at(-1)
 const record={html:body,key,id:++serial,y:0,restore:remember(),root}
 let current=record
 if(last?.key===key){
  current=last
  Object.assign(last,{html:body,restore:record.restore})
  const page=view?.router.currentPageEl||$('.page-current')
  const area=page.querySelector('.page-content')
  const y=top?0:resuming?last.y:area.scrollTop
  const visible=[...area.querySelectorAll('details')].map(e=>e.open)
  area.querySelector('.sheet-body').innerHTML=body
  if(!top&&!resuming)area.querySelectorAll('details').forEach((el,i)=>{if(visible[i])el.open=true})
  last.y=area.scrollTop=y
 }else if(!last||root){
  if(root&&tabMemory.has(tab)&&last?.key!==key)record.y=tabMemory.get(tab).y
  rootPage(record,top)
 }else if(stack.at(-2)?.key===key){
  resumePrevious()
  return
 }else{
  const replace=(detail===2&&last.key.split('/')[2]==='3')||(detail===4&&last.key.split('/')[2]==='5')
  if(replace)stack.pop()
  stack.push(record)
  if(view){
   view.router.navigate('/wl/'+record.id+'/',{reloadCurrent:replace,animate:motionOK()&&!replace})
  }else{
   const pane=$('.view-main')
   pane.innerHTML=pageShell(record);pane.firstElementChild.classList.add('page-current')
   animateWL(pane.firstElementChild,[{transform:'translateX(100%)'},{transform:'translateX(0)'}])
  }
 }
 if(current.root)tabMemory.set(tab,current)
 paintTabs($('nav'),activeTab)
 compactHeader()
}

const navItems=[
 [[1,'Мой день','Clock'],[0,'Магазины','Store'],[2,'Заказы','ClipboardList'],[4,'Профиль','UserRound']],
 [[0,'Склад','Boxes'],[1,'Заказы','ClipboardList'],[7,'Товары','Package'],[2,'Рейсы','Truck'],[5,'Профиль','UserRound']],
 [[0,'Рейсы','Truck'],[1,'История','Clock'],[3,'Профиль','UserRound']],
 [[0,'Сводка','House'],[1,'Команда','Team'],[8,'Заказы','ClipboardList'],[3,'Продажи','Percent'],[6,'Профиль','UserRound']]
]
function render(top=false){
 if(!signedIn)return
 names[0]=agent().name
 names[2]=d.drivers[d.driver]?.name||'Водитель'
 d.routes=agent().routes
 d.active=agent().active
 if(document.documentElement.classList)document.documentElement.classList.toggle('dark',d.dark);else document.documentElement.className=d.dark?'dark':''
 const themeTag=document.querySelector('meta[name="theme-color"]')
 if(themeTag)themeTag.content=d.dark?'#17191b':'#f7f7f9'
 const r=d.r
 document.documentElement.dataset.role=String(r)
 const pages=r>=5?[Stock.purchases,Stock.list,Stock.history,settings,Fin.home,Fin.money,Fin.clients,r===5?Fin.report:Fin.costs,Stock.overview,Fin.costs]:r>=4?[Stock.purchases,Stock.list,Stock.history,settings,Stock.overview]:[[repStores,route,ordersPage,monthlyBonus,repProfile,repHome,repFunds,repTasks,repVisits,repResults],[workHome,orderSelect,runs,people,workProfile,settings,morePage,Stock.list,Stock.purchases,Stock.history],[driver,tripHistory,driverProfile,settings],[manager,teamPage,leadStores,leadOrders,leadTrips,monthlyBonus,settings,morePage,leadAllOrders]][r]
 const content=!detail&&sectionRoutes.has(tab)?sectionContent():tab===10&&!detail?teamDesk():detail?button(icon('ArrowLeft')+' Назад','back()','wl-back')+[null,shop,order,compose,()=>tripView(trip(runId)),tripForm,()=>orderSelect(trip(runId)),agentPage][detail]():pages[tab]()
 const activeTab=r>=5&&[0,1,2,8,9].includes(tab)?4:r>=4&&tab===2?3:r===1&&tab>7?0:r===0&&repSubview==='day'?0:r===0&&tab===3?4:r===3&&[2,4,5,7].includes(tab)?6:r===1&&[3,4,6].includes(tab)?5:r===2&&tab===2?3:tab
 const header='<header><strong class="grow wl-header-brand"><img class="brand-art ink-light" src="./bar-light.svg" alt="WorkLine" width="584" height="90"><img class="brand-art ink-dark" src="./bar-dark.svg" alt="WorkLine" width="584" height="90"></strong><span class="badge">Кабинет</span>'+'<span class="role-button">'+roles[r]+'</span>'+'</header>'
 const home=!detail&&!repSubview&&tab===homeTab(r)
 const body=(!home&&!detail&&!repSubview?button(icon('ArrowLeft')+' Назад','stack.length>1?back():go('+homeTab(r)+')','wl-back'):'')+
 '<div class="screen">'+content+'</div>'
 const nav='<nav aria-label="Разделы">'+navItems[r].map(([n,label,glyph])=>button(icon(glyph)+'<span>'+label+'</span>','switchTab('+n+')',activeTab===n?'active':'').replace('<button','<button'+(activeTab===n?' aria-current="page"':''))).join('')+'</nav>'
 bindSwipeScroll(body.includes('sw-order'))
 displayScreen(header,body,nav,activeTab,top)
 enableDaySwipe()
 if(top&&!document.createElement)scrollTo(0,0)
 queueMicrotask(persist)
}

let installPrompt
const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone
window.addEventListener('pageshow',event=>{
 if(event.persisted)location.reload()
})
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault()
 installPrompt=event
})
window.addEventListener('appinstalled',()=>{installPrompt=null;closePanel();render()})
async function installApp(){
 if(!installPrompt){openPanel(1);return}
 const prompt=installPrompt
 installPrompt=null
 try {await prompt.prompt()} catch {openPanel(1)}
}
function removeSku(i){
 if(!confirm('Убрать '+products[i].name+' из заказа?'))return
 setAmount(i,0)
 if(sum(cart))openPanel(11)
 else closePanel()
}
function reviewRow(p,i){
 const edit='openProduct('+i+')'
 return swRow(row('Boxes',esc(p.name),cart[i]+' шт. · '+rub(draftPrice(i)*cart[i]),edit),swMain('Изменить',edit,'Boxes'),swAction('Убрать','removeSku('+i+')','X','sw-remove'))
}
function openPanel(kind){
 const panel=$('#workline-panel')
 let title,content
 if(kind===24){
  title=sheetTitle;content=sheetContent
 }else if(kind===25){
  title='Доработка · № '+idx
  content=wrap('<label>Причина расхождения<input id="why" maxlength="200"></label>')+button('Вернуть на доработку','changeStep(9)')
 }else if(kind===23){
  title=(canPick(current())?'Назначить':'Сменить сборщика')+' · № '+idx
  content=crewSheet()
 }else if(kind===20){
  title='На сборку · '+batch.length
  content=wrap(d.team.map((p,i)=>'<label class="flex picker"><input type="checkbox" class="tick" id="staff'+i+'"><span>'+esc(p.name)+'<small>'+workload(i)+'</small></span></label>').join(''))+button('Передать на сборку','giveOrders(batch,d.team.map((p,i)=>i).filter(i=>panel.querySelector(\'#staff\'+i).checked))')
 }else if(kind===21){
  title='В рейс · '+batch.length
  content=button('Создать рейс','routeBatch()')+d.trips.filter(t=>t.phase==='open').map(t=>secondary(titleOf(t)+' · '+esc(t.name),'routeBatch('+t.id+')')).join('')
 }else if(kind===22){
  const o=current()
  title=(o.s===8?'Проверка':'Погрузка')+' · № '+o.id
  content=(o.s===8?o.q.map((n,i)=>n?checkLine(o,i):'').join(''):'')+workActions(o)
 }else if(kind===10){
  title=esc(skuLabel(products[editingProduct])[0])
  content=productEditor(editingProduct)
 }else if(kind===11){
  title='В заказе · '+sum(cart)+' шт.'
  content=products.map((p,i)=>cart[i]?reviewRow(p,i):'').join('')+wrap('Итого · '+rub(total(draftOrder())))
 }else if(kind===0){
  title='Кабинеты владельца'
  content=roles.map((name,i)=>row(icons[i],name,['Магазины, визиты и заказы','Сборка, приёмка и остатки','Маршруты и доставка','Команда, продажи и KPI','План закупок и поставки','Финансы и отчёты','Платежи, сверка и расходы'][i],'chooseRole('+i+')')).join('')
 }else if(kind===6||kind===7){
  const rep=kind===6
  title=rep?'Торговый представитель':'Водитель'
  content=(rep?d.reps:d.drivers).map((p,i)=>row('UserRound',esc(p.name),rep?'Магазинов: '+d.owners.filter(id=>id===i).length:'','enterAs('+(rep?0:2)+','+i+')')).join('')
 }else if(kind===8){
  title='Статус заказа'
  content=['Все статусы',...states].map((name,i)=>row('ClipboardList',name,'','closePanel();orderGroup=0;changeFilter('+i+')',filter===i?icon('Check'):'')).join('')
 }else if(kind===9){
  title='Визит без заказа'
  content=['Остался товар','Нет денег','Закрыто','Цена высокая','Нет владельца','Купили у конкурента','Договорились позже','Другое'].map((name,i)=>'<label class="picker flex"><input type="radio" class="tick" name="reason" value="'+name+'" '+(i===0?'checked':'')+'>'+name+'</label>').join('')+button('Зафиксировать визит','noOrder()')
 }else if(kind===1){
  title='Установить WorkLine'
  content='<p><b>iPhone</b> · Откройте в Safari, нажмите «Поделиться» и выберите «На экран Домой».</p><p><b>Android</b> · В меню Chrome выберите «Установить приложение» или «Добавить на главный экран».</p>'
 }else if(kind===3){
  title='Сортировка'
  content='<div class="flat-list">'+storeSortNames.map((name,i)=>row('SlidersHorizontal',name,'','setStoreSort('+i+')',i===storeSort?icon('Check'):'')).join('')+'</div>'
 }else if(kind===4){
  title='Тема'
  content=row('Sun','Светлая','','setTheme(false)',!d.dark?icon('Check'):'')+row('Moon','Тёмная','','setTheme(true)',d.dark?icon('Check'):'')
 }else if(kind===5){
  title='Не удалось доставить'
  content='<label>Причина<select id="failure"><option>Магазин закрыт</option><option>Отказ клиента</option><option>Перенос доставки</option></select></label>'+button('Сохранить','advance(5)')
 }else{
  const o=shownOrder()
  title=d.r===2?'Детали доставки':'История заказа'
  content='<p>'+shops[o.i]+' · № '+o.id+'</p><p>'+addr[o.i]+' · '+stage(o)+'</p>'+
   (o.mark?'<p>'+o.boxes+' ящ. · маркировка № '+o.mark+'</p>':'')+logList(o.events)
 }
 if(content.includes('sw-order'))bindSwipeScroll(true)
 panel.querySelector('.panel-inner').innerHTML='<div class="panel-grip" aria-hidden="true"></div><div class="panel-head"><h2 id="panel-title">'+title+'</h2>'+button(icon('X'),'closePanel()','square').replace('<button','<button aria-label="Закрыть" autofocus')+'</div>'+content
 const shown=panel.open
 if(!shown)panel.showModal()
 if(shown&&![0,6,7].includes(kind))animateWL(panel.querySelector('.panel-inner'),[{opacity:.25,translate:'18px 0'},{opacity:1,translate:'0 0'}],200)
 else if([0,6,7].includes(kind)){
  // Keep the tap targets at their final position throughout role selection.
  animateWL(panel,[{opacity:.25},{opacity:1}],230)
 }else animateWL(panel,[{transform:'translateY(100%)'},{transform:'translateY(0)'}],310)
 panel.scrollTop=0
 document.body.classList.add('wl-sheet-open')
}
function setTheme(dark){try{localStorage.setItem(themeKey,dark?'dark':'light')}catch{}d.dark=dark;closePanel();render()}
function closePanel(){
 const panel=$('#workline-panel')
 if(panel.open){panel.close();bindSwipeScroll(!!document.querySelector('.page-current .sw-order'));if(panel.style)panel.style.transform=''}
 document.body.classList.remove('wl-sheet-open')
}
const panel=$('#workline-panel')
panel.addEventListener('close',()=>document.body.classList.remove('wl-sheet-open'))
panel.addEventListener('click',event=>{if(event.target===panel)closePanel()})
let dragStart,dragTime
panel.addEventListener('pointermove',event=>{
 if(dragStart==null)return
 panel.style.transform='translateY('+Math.max(0,event.clientY-dragStart)+'px)'
})
panel.addEventListener('pointerdown',event=>{
 if(!event.target.matches('.panel-grip'))return
 dragStart=event.clientY;dragTime=performance.now()
 event.target.setPointerCapture(event.pointerId)
})
panel.addEventListener('pointerup',event=>{
 if(dragStart==null)return
 const delta=Math.max(0,event.clientY-dragStart)
 const dismiss=delta>88||delta>25&&delta/(performance.now()-dragTime)>.5
 dragStart=null
 const fx=animateWL(panel,[{transform:panel.style.transform||'translateY(0)'},{transform:dismiss?'translateY(100%)':'translateY(0)'}],210)
 panel.style.transform=''
 if(dismiss){if(fx)fx.onfinish=closePanel;else closePanel()}
})
panel.addEventListener('pointercancel',()=>{dragStart=null;panel.style.transform=''})

roles.push('Закупщик','Владелец','Бухгалтер')
names.push('Закупщик','Владелец','Бухгалтер')
icons.push('Package','Landmark','Wallet')
for(let i=0;i<1;i++)navItems.push([[4,'Обзор','House'],[0,'Закупки','Truck'],[1,'Товары','Boxes'],[3,'Профиль','UserRound']])
for(let r=5;r<=6;r++)navItems.push([[4,'Обзор','House'],[5,'Деньги','Coins'],[6,'Расчёты','Store'],[7,r===5?'Отчёты':'Расходы','ClipboardList'],[3,'Профиль','UserRound']])
