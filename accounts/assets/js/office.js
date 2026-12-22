const Office=(()=>{
 const val=k=>document.getElementById('op-'+k)?.value.trim()||'',num=k=>Number(val(k).replace(',','.')),money=k=>Math.round(num(k)*100)
 const input=(k,t,v='',type='text')=>'<label>'+esc(t)+'<input id="op-'+k+'" type="'+type+'" '+(type==='number'?'inputmode="decimal" step="any" ':'')+'value="'+esc(v)+'"></label>'
 const sel=(k,t,x,v='',change='')=>'<label>'+t+'<select id="op-'+k+'" onchange="'+change+'">'+x.map(([id,n])=>'<option value="'+esc(id)+'" '+(String(id)===String(v)?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>'
 const btn=(t,a,alt=false)=>button(t,'Office.'+a,alt?'btn alt':'btn'),tiny=t=>'<small>'+esc(t)+'</small>',card=s=>'<article>'+s+'</article>',pair=s=>'<div class="pair">'+s+'</div>',title=s=>'<b>'+esc(s)+'</b>',empty='<p>Пока нет записей</p>'
 const stampText=t=>new Date(t).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'})
 const byId=id=>d.orders.find(x=>x.id===id),run=id=>d.trips.find(t=>t.id===id)
 const repOptions=()=>d.reps.map((p,i)=>[i,p.name]).slice(1),accounts=()=>Fin.snapshot().accounts.map(a=>[a.id,a.title])
 const contactData=i=>d.crm?.[i]?.contact||{},pending=i=>sum((d.collections||[]).filter(p=>p.state==='wait'&&p.i===i).map(p=>p.n))/100
 const lead=()=>[3,5].includes(myRole),warehouse=()=>[1,5].includes(myRole),dispatch=()=>[1,3,5].includes(myRole),office=()=>[5,6].includes(myRole)
 let busy=false,livePage='',active=false,watch=null,lastFix=0
 const routes={orders,trips,archive:()=>trips(true),wallet,shopsList,goods,receive,adjustments,stats,team,returns,receipts,newOrder,refusals,history,journal,account,income,plan,
  shift:()=>panel('Рабочий день',card(title(active?'Смена открыта':'Смена не начата')+tiny('Во время смены ваши координаты доступны владельцу и РОПу. После завершения передача останавливается.'))+btn(active?'Завершить день':'Начать день','shift()')),
  map:()=>remote('Карта сотрудников',map),
  staff:()=>remote('Сотрудники',accessList)
 }
 function remote(label,load){
  infoSheet(label,'<div class="ops" id="office-remote">Загрузка…</div>')
  queueMicrotask(()=>{const target=document.querySelector('.page-current #office-remote');if(target)load(target)})
 }
 sectionRoutes.set(30,key=>routes[key]())
 function tile(key){
  if(!Object.hasOwn(routes,key))return
  sectionArgs=[key];go(30)
 }
 function link(action){
  if(typeof action==='number')return action
  if(action.startsWith('!'))return action.slice(1)
  const key=action==='trips(true)'?'archive':action.split('(')[0]
  return "Office.tile('"+key+"')"
 }
 function repeat(fn){
  if(tab!==30)return fn()
  sectionOutput=''
  try{
   fn()
   document.querySelector('.page-current .screen').innerHTML=sectionOutput
  }finally{sectionOutput=null}
 }
 function panel(t,s,live=''){
  livePage=live
  infoSheet(t,'<div class="ops">'+(s||empty)+'</div>')
  const box=document.querySelector('#workline-panel');if(box)box.scrollTop=0
 }
 function live(){
  if(tab===30&&!$('#workline-panel').open)livePage=['orders','trips','refusals','returns','team','goods','receipts','history','journal','shopsList'].includes(sectionArgs[0])?sectionArgs[0]:''
  if(!livePage)return false;sessionStorage.setItem('wl.view.'+myUid,livePage);return true}
 async function send(op,args={},next=''){
  if(previewMode)return alert('Режим просмотра: изменения не сохраняются.')
  if(busy)return
  busy=true
  try{
   await persist()
   if(unsafe())throw Error('Дождитесь сохранения изменений.')
   const res=await backend('operate',{op,version,...args})
   isLoading=true
   if(next)sessionStorage.setItem('wl.view.'+myUid,next)
   location.reload()
  }catch(e){busy=false;alert(e.message)}
 }
 function home(){
  const m=['wallet()','HandCoins','Сдачи','Деньги сотрудников',(d.collections||[]).filter(p=>p.state==='wait').length]
  const o=['orders()','ClipboardList','Заказы','Сборка и статусы',d.orders.filter(x=>x.request).length]
  const tr=['trips()','Truck','Рейсы','Водители и маршрут']
  const st=['shopsList()','Store','Магазины','Районы и контакты']
  const items=['goods()','Boxes','Товары','Цены и остатки']
  const receipt=['receive()','PackageCheck','Приёмка','Поступление товара']
  const adj=['adjustments()','ListFilter','Расхождения','Проверка остатков',(d.adjustments||[]).filter(a=>!a.result).length]
  const map=['map()','MapPin','Карта','Сотрудники и смены']
  const stat=['stats()','Percent','Продажи','Прибыль и маржа']
  const team=['team()','Team','Команда','План и визиты']
  const finance=[[4,'House','Обзор','Показатели'],[5,'Wallet','Деньги','Касса и счета'],[6,'Landmark','Расчёты','Долги и оплаты'],m,[7,'Percent','Отчёты','Прибыль и расходы'],[9,'Coins','Расходы','Обязательства'],['!Fin.providers()','Package','Поставщики','Оплата и доставка'],['!Fin.payroll()','Banknote','Зарплата','Начисления и авансы']]
  const extra=[['account()','Coins','Создать кассу','Наличные'],['income()','Wallet','Доход','Внести поступление']]
  const groups={
   1:[['Операции',[o,tr,receipt,items]],['Склад',[adj,['returns()','RotateCcw','Возвраты','Принять на склад'],['receipts()','ClipboardList','Документы','История приёмки']]]],
   2:[['Работа',[tr,['trips(true)','Clock','История','Завершённые рейсы'],m,shiftTile()]]],
   3:[['Продажи',[stat,team,o,st,['newOrder()','ShoppingCart','Новый заказ','За торгового'],items]],['Контроль',[tr,map,['refusals()','RotateCcw','Отказы','Согласование'],['history()','Clock','Журнал рейсов','Изменения']]]],
   5:[['Финансы',finance],['Склад и закупки',[items,receipt,adj,['receipts()','ClipboardList','Приёмки','Документы'],[0,'Package','Закупки','Поставщики'],[2,'Clock','История','Движение товара']]],['Клиенты и доставка',[st,o,tr,map,team,stat]],['Управление',[['staff()','Team','Сотрудники','Роли и коды'],['journal()','Clock','Журнал','Изменения'],...extra]]],
   6:[['Финансы',finance],['Кассы и поступления',extra]]
  }
  return '<section class="repdesk"><small>'+roles[myRole]+'</small>'+pageTitle('Главная',esc(myName)+' · '+dateLabel(stamp()))+groups[myRole].map(([label,tiles])=>deskGrid(tiles.map(([a,...t])=>[link(a),...t]),label)).join('')+'</section>'
 }
 function shiftTile(){return ['shift()','Clock',active?'Завершить день':'Начать день',active?'Смена открыта':'Рабочая смена']}
 function repTools(){return deskGrid([[ link("shift()"),...shiftTile().slice(1)],[link("plan()"),'MapPin','План дня','Мои точки']],'Рабочий день')}
 function preview(src){return src?'<img class="preview" alt="Фото" src="'+esc(src)+'">':''}
 async function photo(){
  const file=document.getElementById('op-photo').files[0];if(!file)return ''
  const img=await createImageBitmap(file),c=document.createElement('canvas'),scale=Math.min(1,460/Math.max(img.width,img.height))
  c.width=img.width*scale;c.height=img.height*scale;c.getContext('2d').drawImage(img,0,0,c.width,c.height)
  return c.toDataURL('image/jpeg',.65)
 }
 const filterBox=()=>'<input type="search" placeholder="Поиск" oninput="Office.filter(this)">'
 function filter(el){el.parentElement.querySelectorAll('[data-find]').forEach(x=>x.hidden=!x.textContent.toLowerCase().includes(el.value.toLowerCase()))}
 const findCard=s=>'<article data-find>'+s+'</article>'
 function contact(i){
  const c=contactData(i),n=pending(i)
  return '<div class="ops">'+preview(c.photo)+tiny([addr[i],c.name,c.phone,c.comment].filter(Boolean).join(' · '))+
   (c.phone?'<a href="tel:'+c.phone.replace(/[^0-9+]/g,'')+'">Позвонить</a>':'')+(c.whatsapp?'<a target="_blank" rel="noopener" href="https://wa.me/'+c.whatsapp.replace(/\D/g,'')+'">WhatsApp</a>':'')+
   (n?title('На проверке · '+rub(n)):'')+'</div>'
 }
 function shopsList(){
  const areas=[...new Set(shops.map((_,i)=>contactData(i).district).filter(Boolean))]
  panel('Магазины',btn('Добавить магазин','shop()')+(areas.length?card(sel('district','Район',areas.map(a=>[a,a]))+sel('to','Торговый',repOptions())+btn('Назначить весь район','district()',true)):'')+filterBox()+shops.map((v,i)=>findCard(title(v)+tiny(addr[i])+tiny((d.owners[i]>0?d.reps[d.owners[i]]?.name:'Не назначен')+' · Долг '+rub(d.debt[i]))+contact(i)+pair(btn('Изменить','shop('+i+')',true)+(d.owners[i]>0?btn('Заказ','edit(-1,'+i+')'):''))+btn('История магазина','shopHistory('+i+')',true))).join(''))
 }
 function shopHistory(i){
  panel(shops[i],d.orders.filter(o=>o.i===i).map(orderRow).join('')+(d.collections||[]).filter(x=>x.i===i).map(x=>card(tiny(stampText(x.at)+' · '+x.who+' · '+rub(x.n/100)+' · '+cashState(x)))).join('')+d.visits.filter(v=>v.i===i).map(v=>card(tiny(stampText(v.at)+' · '+v.text))).join(''))
 }
 function district(){if(confirm('Передать все магазины района «'+val('district')+'» выбранному торговому?'))send('district',{district:val('district'),to:num('to')},'shopsList')}
 function shop(i=-1){
  
  const c=contactData(i)
  panel(i<0?'Новый магазин':'Карточка магазина',input('title','Название',shops[i]||'')+sel('to','Ответственный торговый',(d.owners[i]>0?repOptions():[[0,'Не назначен'],...repOptions()]),d.owners[i]||0)+
   [['district','Район'],['town','Населённый пункт'],['address','Адрес'],['name','Контактное лицо'],['phone','Телефон'],['whatsapp','WhatsApp'],['coords','Широта, долгота'],['comment','Комментарий']].map(([k,t])=>input(k,t,c[k]||'')).join('')+
   input('photo','Фото','','file')+(i<0?input('opening','Начальный долг, ₽',0,'number'):'')+btn('Сохранить','saveShop('+i+')'))
 }
 async function saveShop(i){
  const data={i,to:num('to'),opening:money('opening'),photo:await photo()}
  for(const k of ['title','district','town','address','name','phone','whatsapp','coords','comment'])data[k]=val(k)
  send('shop',data,'shopsList')
 }
 const balance=i=>'Склад '+Stock.snapshot().site.on[i]+' · Резерв '+(d.reserved?.[i]||0)+' · Доступно '+Stock.free(i)
 function goods(){
  const lots=Stock.snapshot().lots
  panel('Товары',(warehouse()?btn('Добавить товар','product()'):'')+filterBox()+products.map((p,i)=>findCard(preview(p.image)+title(p.name)+tiny([p.category,p.brand,p.desc,p.barcode].filter(Boolean).join(' · '))+tiny(balance(i))+tiny('Опт '+p.price+(p.retailPrice!=null?' · Розница '+rub(p.retailPrice):'')+' · Закупка '+rub(p.buy||0)+' · Себестоимость '+rub(lots[i]?.[0]?.cost??p.fifo??p.buy??0))+(warehouse()?pair(btn('Изменить','product('+i+')',true)+btn('Принять','receive('+i+')')):'') )).join(''))
 }
 function product(i=-1){
  const p=products[i]||{}
  panel('Карточка товара',input('title','Название',p.msId?p.name:p.sku?p.name.slice(p.sku.length+1):p.name||'')+[['sku','Артикул'],['brand','Бренд'],['category','Категория'],['desc','Характеристики'],['barcode','Штрихкод']].map(([k,t])=>input(k,t,p[k]||'')).join('')+input('price','Цена продажи, ₽',i<0?'':price(i),'number')+input('retail','Розничная цена, ₽',p.retailPrice??'','number')+(p.images||[]).map(preview).join('')+input('photo','Фотография','','file')+btn('Сохранить','saveProduct('+i+')'))
 }
 async function saveProduct(i){
  const data={i,photo:await photo(),price:money('price')};if(val('retail')!=='')data.retail=money('retail');for(const k of ['title','sku','brand','category','desc','barcode'])data[k]=val(k)
  send('product',data,'goods')
 }
 const sku=i=>sel('i','Товар',products.map((p,j)=>[j,p.name]),i)
 function receive(i=0){
  if(!products.length)return product()
  panel('Приёмка',sku(i)+input('supplier','Поставщик')+input('n','Количество',1,'number')+input('cost','Закупочная цена за штуку, ₽','','number')+tiny('После проведения товар сразу появится в остатках.')+btn('Провести приёмку','postReceipt()'))
 }
 function postReceipt(){send('receive',{i:num('i'),supplier:val('supplier'),n:num('n'),cost:money('cost')},'receipts')}
 function receipts(){panel('Приёмки',(d.receipts||[]).map(x=>card(title('№ '+x.id+' · '+x.supplier)+tiny(products[x.i].name+' · '+x.n+' × '+rub(x.cost))+tiny(stampText(x.at)+' · '+x.by))).join(''))}
 function adjustments(){
  panel('Расхождения',(products.length?card(sku(0)+sel('kind','Тип',['Недостача','Излишек','Брак'].map(x=>[x,x]))+input('n','Количество',1,'number')+input('why','Причина')+btn('Отправить владельцу','adjust()')):'')+
   [...d.adjustments||[]].reverse().map(x=>card(title(x.kind+' · '+products[x.i].name+' × '+x.n)+tiny(x.by+' · '+x.why)+(x.result?tiny(x.result):isOwner?pair(btn('Подтвердить','decideAdj('+x.id+',true)')+btn('Отклонить','decideAdj('+x.id+',false)',true)):tiny('Ждёт владельца')))).join(''))
 }
 function adjust(){send('adjust',{i:num('i'),kind:val('kind'),n:num('n'),why:val('why')},'adjustments')}
 function decideAdj(id,yes){send('adjustDecision',{id,yes},'adjustments')}
 const status=o=>o.request?'Ожидает согласования':o.s===3?'В пути':o.s===4&&o.returned?.some(Boolean)?'Принято частично':states[o.s]
 const orderRow=o=>findCard(title('№ '+o.id+' · '+shops[o.i])+tiny([status(o),o.channel,o.author,rub(total(o))].filter(Boolean).join(' · '))+btn('Открыть','order('+o.id+')',true))
 function orders(){panel('Заказы',(lead()?btn('Новый заказ','newOrder()'):'')+filterBox()+d.orders.map(orderRow).join(''),'orders')}
 function order(id){panel('Заказ № '+id,orderBody(byId(id)),'order:'+id)}
 function orderBody(o){
  if(!o)return empty
  const canEdit=myRole===0?[0,11].includes(o.s)&&o.rep===myUid:dispatch()&&(!isOwner||[0,11].includes(o.s))&&[0,11,7,1,6,8,9].includes(o.s)
  return '<div class="ops">'+title(shops[o.i]+' · '+status(o))+tiny([stampText(o.created),o.channel,'Автор '+(o.author||'—'),d.reps[o.rep]?.name].filter(Boolean).join(' · '))+
   o.q.map((n,j)=>n?card(title(products[j].name)+tiny(n+' × '+rub(o.prices[j])+' · '+rub(n*o.prices[j]))+(o.returned?.[j]?tiny('Возврат · '+o.returned[j]):'')):'').join('')+
   title('Заказ · '+rub(total(o)))+(o.s===4?title('Принято · '+rub(saleValue(o))):'')+
   (canEdit?pair(btn('Изменить','edit('+o.id+','+o.i+')')+btn('Отменить','cancel('+o.id+')',true)):'')+
   (warehouse()&&[0,11].includes(o.s)?btn('Начать сборку',"act('pick',"+o.id+")"):'')+
   (warehouse()&&o.s===7?input('boxes','Количество ящиков',1,'number')+btn('Собрано и проверено','pack('+o.id+')'):'')+
   (warehouse()&&o.s===1?(o.run?btn('Подтвердить погрузку','load('+o.id+')'):btn('Назначить рейс','tripForm(-1,'+o.id+')')):'')+
   (warehouse()&&!o.backAt&&o.returned?.some(Boolean)?btn('Принять возврат на склад','backStock('+o.id+')'):'')+
   (o.request?card(title('Запрос водителя')+tiny(o.request.reason)+o.q.map((n,j)=>n?tiny(products[j].name+' · принять '+o.request.q[j]+' из '+n):'').join('')+([1,3].includes(myRole)?pair(btn('Согласовать','decision('+o.id+',true)')+btn('Отклонить','decision('+o.id+',false)',true)):tiny('Ожидается решение склада или РОПа'))):'')+
   (dispatch()?btn('Печать накладной','printOrder('+o.id+')',true):'')+o.events.map(tiny).join('')+'</div>'
 }
 function printOrder(id){const o=byId(id);panel('Накладная № '+id,title(shops[o.i])+tiny(addr[o.i])+o.q.map((n,i)=>n?card(title(products[i].name)+tiny(n+' шт. × '+rub(o.prices[i]))):'').join('')+title('Итого '+rub(total(o)))+tiny('Собрал ______________   Проверил ______________')+btn('Печать','printNow()'))}
 function printNow(){window.print()}
 function act(op,id){send(op,{id},'orders')}
 function cancel(id){if(confirm('Отменить заказ № '+id+' и снять резерв?'))act('cancel',id)}
 function pack(id){send('pack',{id,boxes:num('boxes')},'orders')}
 function load(id){if(confirm('Товар загружен в машину?'))act('load',id)}
 function backStock(id){if(confirm('Возврат физически принят на складе?'))act('back',id)}
 function decision(id,yes){send('decision',{id,yes},'refusals')}
 function refusals(){panel('Отказы',d.orders.filter(x=>x.request).map(orderRow).join(''),'refusals')}
 function returns(){panel('Возвраты',d.orders.filter(x=>!x.backAt&&x.returned?.some(Boolean)).map(orderRow).join(''),'returns')}
 function newOrder(){panel('Выберите магазин',filterBox()+shops.map((n,i)=>d.owners[i]>0?findCard(title(n)+tiny(addr[i])+btn('Оформить','edit(-1,'+i+')')):'').join(''))}
 const channel=i=>sel('channel','Источник',myRole===0&&agent().active===i?[[1,'Визит'],[2,'Телефон'],[3,'WhatsApp']]:[[2,'Телефон'],[3,'WhatsApp']])
 const orderSource=()=>['','Визит','Телефон','WhatsApp'][num('channel')]
 function edit(id,i){
  const o=byId(id)
  panel(shops[i],(o?'':channel(i))+filterBox()+products.map((p,j)=>findCard(title(p.name)+tiny(balance(j)+' · '+p.price)+input('q'+j,'Количество',o?.q[j]||0,'number'))).join('')+btn('Сохранить заказ','postOrder('+id+','+i+')'))
 }
 const quantities=()=>products.map((_,j)=>num('q'+j))
 function postOrder(id,i){send('order',{id,i,q:quantities(),channel:orderSource()},myRole===0?'':'orders')}
 function place(i,q){
  if(!sum(q))return
  panel('Подтвердить заказ',title(shops[i])+channel(i)+tiny('После оформления товар сразу резервируется.')+btn('Оформить на '+rub(sum(q.map((n,j)=>n*price(j)))),'sendCart('+i+')'))
 }
 function sendCart(i){send('order',{id:-1,i,q:cart.slice(),channel:orderSource()})}
 function trips(done=false){
  panel(done?'История рейсов':'Рейсы',(dispatch()&&!done?btn('Сформировать рейс','tripForm()')+btn('История изменений','history()',true):'')+
   d.trips.filter(t=>dispatch()||!!t.end===done).map(t=>card(title(t.name)+tiny([d.drivers[t.driver]?.name,t.ids.length+' заказов',t.end?'Завершён':t.blocked?'Ждёт согласования':'В работе'].join(' · '))+btn('Открыть рейс','trip('+t.id+')',true))).join(''),done?'':'trips')
 }
 function tripForm(id=-1,pre=-1){
  if(!d.drivers.length)return alert('Владелец должен добавить водителя')
  const t=run(id),all=[...(t?.ids||[]).map(byId),...d.orders.filter(o=>!o.run&&[0,7,1].includes(o.s))]
  panel('Состав рейса',input('name','Название рейса',t?.name||'Рейс '+(d.trips.length+1))+sel('driver','Водитель',d.drivers.map((p,i)=>[i,p.name]),t?.driver)+
   all.map(o=>'<label class="check"><input type="checkbox" class="op-check" value="'+o.id+'" '+(t?.ids.includes(o.id)||o.id===pre?'checked':'')+'>'+esc('№ '+o.id+' · '+shops[o.i]+' · '+status(o))+'</label>').join('')+btn('Сохранить рейс','saveTrip('+id+')'))
 }
 function saveTrip(id){send('trip',{id,driver:num('driver'),name:val('name'),ids:[...document.querySelectorAll('.op-check:checked')].map(e=>+e.value)},'trips')}
 function trip(id){
  const t=run(id);if(!t)return trips()
  panel(t.name,(t.blocked?title('Заказ № '+t.blocked+' · дождитесь решения у магазина'):'')+
   (dispatch()&&!t.end&&!t.blocked?btn('Состав и водитель','tripForm('+id+')'):'')+
   t.ids.map((v,k)=>{
    const o=byId(v),i=o.i
    return card(title((k+1)+'. '+shops[i]+' · № '+v)+tiny(status(o)+' · '+o.boxes+' ящ.')+contact(i)+
     (myRole===2?title('Долг '+rub(d.debt[i])):'')+
     btn('Состав заказа','order('+v+')',true)+
     (!t.end&&!t.blocked?pair((k?btn('↑ Выше','move('+id+','+k+',-1)',true):'')+(k<t.ids.length-1?btn('↓ Ниже','move('+id+','+k+',1)',true):'')):'')+
     (!t.blocked||t.blocked===v?mapLink(i):'')+
     (myRole===2&&!t.blocked&&o.s===3?btn('Передать товар','deliver('+v+')'):'')+
     (myRole===2&&!t.blocked&&[3,4].includes(o.s)?btn('Получить деньги','cash('+i+')',true):''))
   }).join(''),'trip:'+id)
 }
 function move(id,k,dir){const ids=run(id).ids.slice();ids.splice(k+dir,0,ids.splice(k,1)[0]);send('move',{id,ids},'trip:'+id)}
 function deliver(id){
  const o=byId(id)
  panel('Доставка № '+id,title(shops[o.i])+tiny('Укажите принятое количество. При отказе дождитесь согласования на месте.')+
   o.q.map((n,i)=>n?input('q'+i,products[i].name+' · из '+n,n,'number'):'').join('')+input('why','Причина полного или частичного отказа')+btn('Подтвердить или запросить согласование','postDelivery('+id+')'))
 }
 async function postDelivery(id){
  const q=quantities(),o=byId(id),partial=q.some((n,i)=>n!==o.q[i])
  if(!confirm(partial?'Отправить запрос и ждать у магазина?':'Подтвердить полную доставку и начислить долг?'))return
  await locate('Доставка № '+id);send('deliver',{id,q,why:val('why')},'trip:'+o.run)
 }
 function history(){panel('Изменения рейсов',(d.tripHistory||[]).map(e=>card(title(e.text)+tiny(stampText(e.at)+' · '+e.who))).join(''))}
 function journal(){panel('Журнал изменений',(d.changes||[]).map(e=>card(title(e.op+(e.id>0?' № '+e.id:''))+tiny(stampText(e.at)+' · '+e.by)+tiny(e.details))).join(''))}
 const cashState=x=>({ok:'Сдано',wait:'На руках',no:'Отклонено'})[x.state]
 function cash(i){panel('Получение денег',title(shops[i])+tiny('Долг '+rub(d.debt[i])+' · ожидает сдачи '+rub(pending(i)))+input('n','Получено наличными, ₽','','number')+tiny('Долг уменьшится после подтверждения владельцем или бухгалтером.')+btn('Записать','collect('+i+')'))}
 function collect(i){if(confirm('Получено '+rub(money('n')/100)+'?'))send('cash',{i,n:money('n')},'wallet')}
 function walletBody(){
  const cash=(d.collections||[]).filter(x=>office()||x.uid===myUid)
  const wait=cash.filter(p=>p.state==='wait')
  const staff=[...new Set(wait.map(p=>p.who))]
  return '<div class="ops">'+title('На руках · '+rub(sum(wait.map(p=>p.n))/100))+
   (office()?staff.map(name=>tiny(name+' · '+rub(sum(wait.filter(p=>p.who===name).map(p=>p.n))/100))).join(''):'')+
   (myRole===0?myPoints().map(i=>card(title(shops[i])+tiny('Долг '+rub(d.debt[i])+' · на проверке '+rub(pending(i)))+btn('Принять оплату','cash('+i+')',true))).join(''):'')+
   cash.map(x=>card(title(shops[x.i]+' · '+rub(x.n/100))+tiny([stampText(x.at),x.who,cashState(x),x.checked].filter(Boolean).join(' · '))+
    (office()&&x.state==='wait'?sel('to'+x.id,'Зачислить на счёт',accounts())+pair(btn('Подтвердить','confirmCash('+x.id+',true)')+btn('Отклонить','confirmCash('+x.id+',false)',true)):'') )).join('')+'</div>'
 }
 function wallet(){panel('Деньги и сдачи',walletBody(),'wallet')}
 function confirmCash(id,yes){if(confirm(yes?'Деньги получены? Сумма будет учтена в кассе.':'Отклонить платёж?'))send('confirmCash',{id,yes,to:num('to'+id)},'wallet')}
 function account(){panel('Создать кассу',input('name','Название')+btn('Создать','postAccount()'))}
 function postAccount(){send('account',{name:val('name')})}
 function income(){panel('Доход',sel('to','Счёт',accounts())+input('name','Основание')+input('n','Сумма, ₽','','number')+btn('Провести','postIncome()'))}
 function postIncome(){send('income',{name:val('name'),to:num('to'),n:money('n')})}
 const todayKey=t=>new Date(t+10800000).toISOString().slice(0,10)
 function plan(ids){
  ids=ids||agent().routes[0].slice()
  panel('План на сегодня',tiny('Выберите магазины и расположите их в порядке визитов.')+ids.map((i,k)=>card(title(shops[i])+pair((k?btn('↑','planMove('+k+',-1)',true):'')+(k<ids.length-1?btn('↓','planMove('+k+',1)',true):'')+btn('Убрать','planMove('+k+',0)',true)))).join('')+
   btn('Сохранить маршрут','savePlan()')+filterBox()+myPoints().filter(i=>!ids.includes(i)).map(i=>findCard(title(shops[i])+tiny(addr[i])+btn('Добавить','planAdd('+i+')',true))).join(''))
  plan.ids=ids
 }
 function planMove(k,v){const ids=plan.ids,n=ids.splice(k,1)[0];if(v)ids.splice(k+v,0,n);repeat(()=>plan(ids))}
 function planAdd(i){repeat(()=>plan([...plan.ids,i]))}
 function savePlan(){send('route',{ids:plan.ids})}
 function visit(i){
  if(agent().active===i&&!d.orders.some(o=>o.i===i&&o.created>=agent().since&&o.channel==='Визит'&&o.s!==12))return reason(i)
  postVisit(i,'')
 }
 function reason(i){
  panel('Визит без заказа',sel('why','Причина',['Товар ещё есть','Нет денег','Магазин закрыт','Нет ответственного','Отказ','Только оплата','Другое'].map(x=>[x,x]))+input('comment','Комментарий')+btn('Завершить визит','endVisit('+i+')'))
 }
 function endVisit(i){if(val('why')==='Другое'&&!val('comment'))return alert('Добавьте комментарий');postVisit(i,[val('why'),val('comment')].filter(Boolean).join(' · '))}
 async function postVisit(i,why){await locate((agent().active===i?'Завершение · ':'Визит · ')+shops[i]);send('visit',{i,why})}
 function team(){
  const today=todayKey(Date.now())
  panel('Торговые · сегодня',repOptions().map(([i,n])=>{
   const a=d.reps[i],v=d.visits.filter(x=>x.rep===i&&x.at&&todayKey(x.at)===today),os=d.orders.filter(o=>o.rep===i&&todayKey(o.created)===today)
   const reasons=new Map()
   for(const visit of v)if(visit.text.startsWith('Без заказа · ')){
    const why=visit.text.split(' · ')[1]
    reasons.set(why,(reasons.get(why)||0)+1)
   }
   const actual=sum(d.orders.filter(o=>o.rep===i&&o.s===4&&o.shipDate&&todayKey(o.shipDate).slice(0,7)===today.slice(0,7)).map(saleValue))
   return card(title(n)+tiny('Доставлено за месяц · '+rub(actual))+
    [...reasons].map(([why,count])=>tiny(why+' · '+count)).join('')+btn('План продаж · '+rub(a.monthPlan),'target('+i+')',true)+tiny('В плане '+a.routes[0].length+' · завершено '+v.filter(x=>x.completed).length+' · заказов '+os.length)+
    tiny('Маршрут · '+a.routes[0].map(k=>shops[k]).join(' → '))+tiny('Долг магазинов · '+rub(sum(d.debt.filter((_,k)=>d.owners[k]===i))))+
    v.map(x=>tiny(x.t+' · '+shops[x.i]+' · '+x.text+(x.completed?' · '+Math.round(x.duration/60000)+' мин':''))).join('')+
    os.map(o=>tiny('№ '+o.id+' · '+shops[o.i]+' · '+(o.channel||'—')+' · '+rub(total(o)))).join(''))
  }).join(''))
 }
 function target(id){
  const r=d.reps[id]
  panel(r.name,input('target','Заказов в день',r.target,'number')+input('plan','План месяца, ₽',r.monthPlan,'number')+btn('Сохранить','postTarget('+id+')'))
 }
 function postTarget(id){send('targets',{id,target:num('target'),plan:num('plan')},'team')}
 function stats(days=30,group='sku'){
  const bins=new Map(),now=Date.now(),span=days*86400000
  let rev=0,cost=0,old=0
  for(const o of d.orders){
   if(o.s!==4||!o.shipDate||now-o.shipDate>2*span)continue
   o.q.forEach((v,j)=>{
    const n=netQuantity(o,j);if(!n)return
    const p=products[j],name=({sku:p.name,brand:p.brand,cat:p.category,shop:shops[o.i],rep:d.reps[o.rep]?.name})[group]||'Без группы'
    const b=bins.get(name)||{rev:0,cost:0,old:0,qty:0,unknown:false},amount=n*o.prices[j]
    if(now-o.shipDate>span){b.old+=amount;old+=amount}
    else{b.qty+=n;b.rev+=amount;rev+=amount;if(o.costs?.[j]==null)b.unknown=true;else{b.cost+=n*o.costs[j];cost+=n*o.costs[j]}}
    bins.set(name,b)
   })
  }
  const lines=[...bins.entries()],missing=lines.some(([,x])=>x.unknown)
  const profit=(r,c,u)=>u?'Себестоимость не указана':('Себестоимость '+rub(c)+' · Валовая прибыль '+rub(r-c)+' · Маржа '+(r?((r-c)/r*100).toFixed(1):'0')+' %')
  panel('Аналитика продаж',sel('days','Период',[1,7,30,90].map(x=>[x,x+' дн.']),days,'Office.recalc()')+sel('group','Разрез',[['sku','Товары'],['brand','Бренды'],['cat','Категории'],['rep','Торговые'],['shop','Магазины']],group,'Office.recalc()')+
   card(title('Выручка '+rub(rev))+tiny(profit(rev,cost,missing))+tiny('За предыдущий период '+rub(old)+' · изменение '+rub(rev-old)))+
   lines.sort(([,a],[,b])=>(b.rev-b.cost)-(a.rev-a.cost)).map(([k,b])=>card(title(k)+tiny('Продано '+b.qty+' · '+rub(b.rev)+' · ранее '+rub(b.old))+'<span class="'+(b.cost>b.rev?'warn':'')+'">'+esc(profit(b.rev,b.cost,b.unknown))+'</span>')).join(''))
 }
 function recalc(){repeat(()=>stats(num('days'),val('group')))}
 function track(){
  if(previewMode||!active||watch!==null||!navigator.geolocation)return
  watch=navigator.geolocation.watchPosition(pos=>{
   if(active&&Date.now()-lastFix>60000){lastFix=Date.now();point(pos,'')}
  },()=>syncText('Геопозиция недоступна'),{maximumAge:30000,enableHighAccuracy:true})
 }
 async function point(pos,note){
  if(!active)return
  try{await backend('geo',{lat:pos.coords.latitude,lon:pos.coords.longitude,note})}catch{
   try{if(!(await backend('geo')).on){active=false;navigator.geolocation.clearWatch(watch);watch=null;render()}}catch{}
  }
 }
 function locate(note){
  if(!active||!navigator.geolocation)return
  return new Promise(resolve=>navigator.geolocation.getCurrentPosition(p=>point(p,note).finally(resolve),()=>resolve(),{timeout:4000,maximumAge:25000}))
 }
 async function shift(){
  if(previewMode)return alert('Режим просмотра: изменения не сохраняются.')
  if(!confirm(active?'Завершить день и остановить передачу геопозиции?':'Начать день? Пока смена открыта, вашу геопозицию и маршрут видят владелец и РОП.'))return
  try{
   const r=await backend('geo',{on:!active});active=r.on
   if(!active&&watch!==null){navigator.geolocation.clearWatch(watch);watch=null}
   if(active)track();syncText('');render(true)
  }catch(e){alert(e.message)}
 }
 async function map(target){
  try{
   const staff=(await backend('map')).map(x=>({...x,pts:JSON.parse(x.points)}))
   if(!target?.isConnected)return
   target.innerHTML=tiny('Обновляется каждые 30 секунд. В фоне iPhone может приостанавливать геолокацию.')+'<div id="geo-map" class="geo"></div>'+
    staff.map(s=>{const p=s.pts.at(-1);return card(title(s.label+' · '+(+s.active?'На смене':'Завершил'))+(p?tiny('Последняя точка '+stampText(p[2]))+'<a target="_blank" rel="noopener" href="https://yandex.ru/maps/?pt='+p[1]+','+p[0]+'&z=16">Открыть на карте</a>':tiny('Нет координат'))+s.pts.filter(x=>x[3]).map(x=>tiny(stampText(x[2])+' · '+x[3])).join(''))}).join('')+
    d.trips.filter(t=>!t.end).map(t=>tiny(t.name+' · '+d.drivers[t.driver]?.name+' · '+t.ids.map(id=>shops[byId(id)?.i]).join(' → '))).join('')
   const el=target.querySelector('#geo-map'),pts=staff.flatMap(s=>s.pts)
   if(!pts.length){el.hidden=true;return}
   const w=el.clientWidth||300,h=320
   let z=16,base,px,py
   const xy=([lat,lon])=>[(lon+180)/360*base,(1-Math.asinh(Math.tan(Math.max(-85,Math.min(85,lat))*Math.PI/180))/Math.PI)/2*base]
   for(;z>=0;z--){
    base=256*2**z
    const all=pts.map(xy),xs=all.map(p=>p[0]),ys=all.map(p=>p[1])
    px=(Math.max(...xs)+Math.min(...xs)-w)/2;py=(Math.max(...ys)+Math.min(...ys)-h)/2
    if(Math.max(...xs)-Math.min(...xs)<w-60&&Math.max(...ys)-Math.min(...ys)<h-80)break
   }
   let html=''
   for(let x=Math.floor(px/256);x*256<px+w;x++)for(let y=Math.floor(py/256);y*256<py+h;y++)if(x>=0&&y>=0&&x<2**z&&y<2**z)html+='<img alt="" style="left:'+(256*x-px)+'px;top:'+(256*y-py)+'px" src="https://tile.openstreetmap.org/'+z+'/'+x+'/'+y+'.png">'
   for(const s of staff)if(s.pts.length){
    const line=s.pts.map(xy).map(([x,y])=>[x-px,y-py]),[x,y]=line.at(-1)
    html+='<svg><polyline fill="none" stroke="#cf2828" stroke-width="3" points="'+line.join(' ')+'"/></svg><b style="left:'+x+'px;top:'+y+'px">'+esc(s.label)+'</b>'
   }
   el.innerHTML=html+'<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>'
  }catch(e){alert(e.message)}
 }
 async function boot(){
  if(typeof sessionStorage==='undefined')return
  if(!previewMode&&[0,2].includes(myRole)){
   try{active=(await backend('geo')).on;track();render()}catch{}
  }
  const saved=sessionStorage.getItem('wl.view.'+myUid);sessionStorage.removeItem('wl.view.'+myUid)
  if(saved){
   const [key,id]=saved.split(':')
   if(Object.hasOwn(routes,key))tile(key)
   else if(['order','trip'].includes(key)){
    tile(key+'s')
    if(key==='trip'?run(Number(id)):byId(Number(id)))Office[key](Number(id))
   }
  }
  setInterval(()=>{const el=document.querySelector('.page-current #office-remote');if(!document.hidden&&el?.querySelector('#geo-map'))map(el)},30000)
 }
 return {home,boot,tile,target,postTarget,todayKey,repTools,send,live,filter,shopsList,shopHistory,shop,district,saveShop,contact,goods,product,saveProduct,receive,postReceipt,receipts,adjustments,adjust,decideAdj,balance,orders,order,orderBody,printOrder,printNow,act,cancel,pack,load,backStock,decision,refusals,returns,newOrder,edit,postOrder,place,sendCart,trips,trip,tripForm,saveTrip,move,deliver,postDelivery,history,journal,cash,collect,wallet,walletBody,confirmCash,account,postAccount,income,postIncome,plan,planMove,planAdd,savePlan,visit,reason,endVisit,team,stats,recalc,map,shift}
})()
