const Office=(()=>{
 symbols.PhoneCall ||= '<path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.9 19.9 0 0 1 11.1 18a19.5 19.5 0 0 1-6-6 19.9 19.9 0 0 1-3.9-8.7A2 2 0 0 1 3.2 1h3a2 2 0 0 1 2 1.7l.7 3.2a2 2 0 0 1-.6 2l-1.3 1.3a16 16 0 0 0 7 7l1.3-1.3a2 2 0 0 1 2-.6l3.2.7a2 2 0 0 1 1.5 1.9Z"/>'
 symbols.KeyRound ||= '<circle cx="8" cy="8" r="5"/><path d="m12 12 9 9m-4-4 3-3m-6 0 3-3"/>'
 const val=k=>(document.querySelector('dialog[open] #op-'+k)||document.querySelector('.page-current #op-'+k)||document.getElementById('op-'+k))?.value?.trim()||'',num=k=>Number(val(k).replace(',','.')),money=k=>Math.round(num(k)*100)
 const input=(k,t,v='',type='text')=>'<label>'+esc(t)+'<input id="op-'+k+'" type="'+type+'" '+(type==='number'?'inputmode="decimal" step="any" ':'')+'value="'+esc(v)+'"></label>'
 const sel=(k,t,x,v='',change='')=>'<label>'+t+'<select id="op-'+k+'" onchange="'+change+'">'+x.map(([id,n])=>'<option value="'+esc(id)+'" '+(String(id)===String(v)?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>'
 const btn=(t,a,alt=false)=>button(icon(actionIcon(a))+'<span>'+esc(t)+'</span>','Office.'+a,alt?'btn alt':'btn'),tiny=t=>'<small>'+esc(t)+'</small>',card=s=>'<article>'+s+'</article>',pair=s=>'<div class="pair">'+s+'</div>',title=s=>'<b>'+esc(s)+'</b>',empty='<p>Пока нет записей</p>'
 const actionIcon=a=>/^(shop|product|tripForm|newOrder|account|income|receive|planAdd)\(/.test(a)?'Plus':/^(save|post|confirm|pack|load|decision|adjust|act)/.test(a)?'Check':/^(edit|target)/.test(a)?'Pencil':/^(print)/.test(a)?'WLPrint':/^(history|shopHistory)/.test(a)?'Clock':/^(cancel|back|deliver)/.test(a)?'RotateCcw':'ChevronRight'
 const open=(key,i)=>"Office.tile('"+key+"',"+i+")"
 const thumb=(k,image='',initial='')=>'<span class="office-thumb">'+(initial?esc(initial):icon(k))+(image?'<img loading="lazy" decoding="async" alt="" src="'+esc(image)+'" onerror="this.hidden=true">':'')+'</span>'
 const record=({key='Package',name,sub='',value='',note='',act='',image='',initial='',primary='',more='',find='',group='',kind='',balance='',state='',tone=''})=>{
  const valueBlock=kind==='product'?(note?'<small class="wl-row-stock">'+esc(note)+'</small>':'')+'<b>'+esc(value)+'</b>':'<b class="'+(balance==='overdue'?'wl-overdue':'')+'">'+esc(value)+'</b>'+(note?'<small>'+esc(note)+'</small>':'')
  const body=thumb(key,image,initial)+'<span class="office-main"><b>'+esc(name)+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+(state?'<span class="wl-status" data-tone="'+esc(tone)+'">'+esc(state)+'</span>':'')+'</span>'+(value!==''?'<span class="office-value">'+valueBlock+'</span>':'')+(act?'<span class="office-chevron">'+icon('ChevronRight')+'</span>':'')
  const face=act?button(body,act,'row office-face'):'<div class="office-face">'+body+'</div>'
  return '<div class="office-record'+(kind?' wl-record-'+esc(kind):'')+'" data-find data-group="'+esc(group)+'" data-balance="'+esc(balance)+'" data-search="'+esc(find)+'">'+(act?swRow(face,primary,more,true):face)+(act&&(primary||more)?'<button type="button" class="wl-row-more" aria-label="Действия" aria-expanded="false" onclick="Office.rowActions(this)">'+icon('MoreHorizontal')+'</button>':'')+'</div>'
 }
 symbols.MoreHorizontal ||= '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
 function rowActions(button){
  const row=button.closest('.office-record').querySelector('.sw-order'),face=row?.querySelector('.sw-face')
  if(!face)return
  const side=row.querySelector('.sw-tools.end').children.length?'end':'start',tools=row.querySelector('.sw-tools.'+side)
  if(swOpen===face){snapOrder(face,0);button.setAttribute('aria-expanded','false');return}
  if(swOpen)snapOrder(swOpen,0)
  document.querySelectorAll('.wl-row-more[aria-expanded=true]').forEach(x=>x.setAttribute('aria-expanded','false'))
  snapOrder(face,tools.offsetWidth*(side==='end'?-1:1))
  button.setAttribute('aria-expanded','true')
 }
 const groupList=rows=>'<div class="office-list">'+(rows?rows+'<div class="office-empty" data-no-results hidden>Ничего не найдено</div>':'<div class="office-empty">Пока нет записей</div>')+'</div>'
 const chips=(values,label,dimension='group')=>'<div class="wl-list-chips" role="group" aria-label="'+esc(label)+'" data-chip-dimension="'+dimension+'">'+[['','Все'],...values].map(([value,label],i)=>'<button type="button" class="wl-list-chip" data-office-chip="'+esc(value)+'" aria-pressed="'+(i===0)+'" onclick="Office.pickFilter(this)">'+esc(label)+'</button>').join('')+'</div>'
 const toolbar=(count,add='',filters=[],options={})=>'<div class="office-tools">'+filterBox(options.search)+(add?button(icon('Plus'),add,'office-add').replace('<button','<button aria-label="Добавить" title="Добавить"'):'')+'</div>'+
  (options.chips?.length?chips(options.chips,options.chipLabel||'Категории',options.dimension||'group'):'')+
  '<div class="office-list-meta"><small data-count>'+count+' записей</small>'+(filters.length?'<select aria-label="Фильтр по торговому" data-office-filter onchange="Office.filter(this)"><option value="">Все торговые</option>'+filters.map(([k,n])=>'<option value="'+esc(k)+'">'+esc(n)+'</option>').join('')+'</select>':'')+'</div>'

 const detailItem=(label,value)=>value==null||value===''?'':'<div class="office-detail-line"><small>'+esc(label)+'</small><b>'+esc(value)+'</b></div>'
 const formGroup=(label,items,extra='')=>'<section class="office-form-group '+extra+'"><h3>'+esc(label)+'</h3>'+items+'</section>'
 const detailGroup=(label,items)=>items?'<section class="office-detail"><h3>'+esc(label)+'</h3>'+items+'</section>':''
 const metric=(label,value)=>'<div class="office-metric"><small>'+esc(label)+'</small><b>'+esc(value)+'</b></div>'
 const hero=(key,name,sub,image='')=>'<div class="office-hero">'+thumb(key,image)+'<div><h2>'+esc(name)+'</h2>'+tiny(sub)+'</div></div>'
 const swipe=(label,a,k)=>swAction(label,'Office.'+a,k)
 const stampText=t=>new Date(t).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'})
 const byId=id=>d.orders.find(x=>x.id===id),run=id=>d.trips.find(t=>t.id===id)
 const repOptions=()=>d.reps.map((p,i)=>[i,p.name]).slice(1),accounts=()=>Fin.snapshot().accounts.map(a=>[a.id,a.title])
 const contactData=i=>d.crm?.[i]?.contact||{},pending=i=>sum((d.collections||[]).filter(p=>p.state==='wait'&&p.i===i).map(p=>p.n))/100
 const lead=()=>[3,5].includes(myRole),warehouse=()=>[1,5].includes(myRole),dispatch=()=>[1,3,5].includes(myRole),office=()=>[5,6].includes(myRole)
 let busy=false,livePage='',active=false,watch=null,lastFix=0
 const routes={moves,localOrders,newLocal,localCard,agentRates,balances,counterparties,cpCard,shopCard,productCard,repCard,shopHistory,order,trip,orders,trips,archive:()=>trips(true),wallet,shopsList,goods,receive,adjustments,stats,team,returns,receipts,newOrder,refusals,history,journal,account,income,plan,
  shift:()=>panel('Рабочий день',card(title(active?'Смена открыта':'Смена не начата')+tiny('Во время смены ваши координаты доступны владельцу и РОПу. После завершения передача останавливается.'))+btn(active?'Завершить день':'Начать день','shift()')),
  map:()=>remote('Карта сотрудников',map),
  staff:()=>remote('Сотрудники',accessList)
 }
 function remote(label,load){
  infoSheet(label,'<div class="ops" id="office-remote">Загрузка…</div>')
  queueMicrotask(()=>{const target=document.querySelector('.page-current #office-remote');if(target)load(target)})
 }
 sectionRoutes.set(30,(key,...args)=>routes[key](...args))
 function tile(key,...args){
  if(!Object.hasOwn(routes,key))return
  sectionArgs=[key,...args];go(30)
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
   document.querySelector('.page-current .screen').innerHTML=sectionOutput;bindSwipeScroll(sectionOutput.includes('sw-order'))
  }finally{sectionOutput=null}
 }
 function panel(t,s,live=''){
  livePage=live
  infoSheet(t,'<div class="ops">'+(s||empty)+'</div>')
  const box=document.querySelector('#workline-panel');if(box)box.scrollTop=0
 }
 function live(){
  if(tab===30&&!$('#workline-panel').open)livePage=['order','trip','shopCard','productCard','repCard','shopHistory','cpCard'].includes(sectionArgs[0])?sectionArgs.join(':'):['orders','trips','refusals','returns','team','goods','receipts','history','journal','shopsList','counterparties'].includes(sectionArgs[0])?sectionArgs[0]:''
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
 // Display-only metrics derived from the app's existing delivered-order and debt rules.
 function dayRevenue(key){return sum(d.orders.filter(o=>o.s===4&&o.shipDate&&todayKey(o.shipDate)===key).map(saleValue))}
 function ownerSummary(){
  const key=todayKey(Date.now()),orders=d.orders.filter(o=>o.created&&todayKey(o.created)===key).length
  const cells=[['Заказы сегодня',String(orders),'ClipboardList'],['Выручка сегодня',rub(dayRevenue(key)),'Percent'],['Долги магазинов',rub(sum(d.debt)),'Landmark'],['Рейсы в работе',String(d.trips.filter(t=>t.phase==='sent'&&!t.end).length),'Truck']]
  return '<div class="wl-summary">'+cells.map(([label,value,glyph])=>'<div class="office-metric"><small>'+icon(glyph)+esc(label)+'</small><b>'+esc(value)+'</b></div>').join('')+'</div>'
 }
 function revenueTrend(){
  const days=Array.from({length:7},(_,i)=>todayKey(Date.now()-(6-i)*86400000))
  const values=days.map(dayRevenue),peak=Math.max(1,...values)
  return '<section class="wl-trend"><h3>Динамика выручки</h3><div class="wl-trend-total">'+esc(rub(sum(values)))+'</div><small>За 7 дней · по доставленным заказам, за вычетом возвратов</small><div class="wl-trend-plot">'+values.map((v,i)=>'<div class="wl-trend-column'+(i===6?' current':'')+'" role="img" aria-label="'+esc(days[i]+' · '+rub(v))+'" title="'+esc(rub(v))+'" style="height:'+Math.max(1,Math.min(100,v/peak*100))+'%"></div>').join('')+'</div><div class="wl-trend-axis">'+days.map(k=>'<span>'+k.slice(8)+'.'+k.slice(5,7)+'</span>').join('')+'</div></section>'
 }
 function home(){
  const m=['wallet()','HandCoins','Сдачи','Деньги сотрудников',(d.collections||[]).filter(p=>p.state==='wait').length]
  const o=['orders()','ClipboardList','Заказы покупателей','Сборка и статусы',d.orders.filter(x=>x.request).length]
  const tr=['trips()','Truck','Рейсы','Водители и маршрут']
  const stockReport=['balances()','Boxes','Остатки','Резерв и доступно']
  const cp=['counterparties()','Store','Контрагенты','Магазины и поставщики']
  const items=['goods()','Boxes','Товары','Цены и остатки']
  const receipt=['receive()','PackageCheck','Приёмка','Поступление товара']
  const adj=['adjustments()','ListFilter','Расхождения','Проверка остатков',(d.adjustments||[]).filter(a=>!a.result).length]
  const map=['map()','MapPin','Карта','Сотрудники и смены']
  const stat=['stats()','Percent','Продажи','Прибыль и маржа']
  const team=['team()','Team','Команда','План и визиты']
  const finance=[[4,'House','Обзор','Показатели'],[5,'Wallet','Деньги','Касса и счета'],[6,'Landmark','Расчёты','Долги и оплаты'],m,[7,'Percent','Отчёты','Прибыль и расходы'],[9,'Coins','Расходы','Обязательства'],(myRole===6?cp:['!Fin.providers()','Package','Расчёты с поставщиками','Оплата и доставка']),['!Fin.payroll()','Banknote','Зарплата','Начисления и авансы']]
  const extra=[['account()','Coins','Создать кассу','Наличные'],['income()','Wallet','Доход','Внести поступление']]
  const moveTile=['moves()','Truck','Перемещения','Между складами']
  const localTile=['localOrders()','Package','Закупки в ₽','У контрагентов']
  const groups={
   1:[['Операции',[o,tr,receipt,items]],['Склад',[cp,stockReport,moveTile,localTile,adj,['returns()','RotateCcw','Возвраты','Принять на склад'],['receipts()','ClipboardList','Документы','История приёмки']]]],
   2:[['Работа',[tr,['trips(true)','Clock','История','Завершённые рейсы'],m,shiftTile()]]],
   3:[['Продажи',[stat,team,o,cp,['newOrder()','ShoppingCart','Новый заказ','За торгового'],items]],['Контроль',[stockReport,moveTile,tr,map,['refusals()','RotateCcw','Отказы','Согласование'],['history()','Clock','Журнал рейсов','Изменения']]]],
   5:[['Финансы',finance],['Склад',[items,stockReport,moveTile,adj,[2,'Clock','Движения','История товара']]],['Закупки',[localTile,receipt,['receipts()','ClipboardList','Приёмки','Документы'],[0,'Package','Закупки из Китая','Юань и карго']]],['Продажи',[cp,o,stat,['agentRates()','Coins','Цены торговых','Индивидуальные']]],['Доставка и команда',[tr,map,team]],['Управление',[['staff()','Team','Сотрудники','Роли и коды'],['journal()','Clock','Журнал','Изменения'],...extra]]],
   6:[['Финансы',finance],['Кассы и поступления',[...extra,localTile]]]
  }
  const nav=groups[myRole].length<2?'':'<div role="navigation" class="wl-sections" aria-label="Разделы">'+groups[myRole].map(([label],i)=>button(esc(label),'Office.jump(this,'+i+')','wl-section')).join('')+'</div>'
  return '<section class="repdesk"><small>'+roles[myRole]+'</small>'+pageTitle('Главная',esc(myName)+' · '+dateLabel(stamp()))+nav+(myRole===5&&isOwner?ownerSummary():'')+'<div class="wl-home-sections">'+groups[myRole].map(([label,tiles])=>'<section class="wl-home-group">'+deskGrid(tiles.map(([a,...t])=>[link(a),...t]),label)+'</section>').join('')+'</div>'+'</section>'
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
 const filtersByScreen=new Map()
 const screenKey=()=>JSON.stringify([myRole,sectionArgs])
 function restoreFilters(){
  if(tab!==30)return
  const root=document.querySelector('.page-current .ops'),saved=filtersByScreen.get(screenKey())
  if(!root||!saved)return
  const input=root.querySelector('.office-search input')
  if(!input)return
  input.value=saved.q
  root.querySelectorAll('[data-chip-dimension]').forEach(g=>g.querySelectorAll('[data-office-chip]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.officeChip===(saved[g.dataset.chipDimension]||'')))))
  const select=root.querySelector('[data-office-filter]');if(select)select.value=saved.select
  filter(input)
 }
 function resetFilters(el){
  const root=el.closest('.ops'),input=root?.querySelector('.office-search input')
  if(!input)return
  input.value=''
  root.querySelectorAll('[data-office-chip]').forEach(b=>b.setAttribute('aria-pressed',String(!b.dataset.officeChip)))
  const select=root.querySelector('[data-office-filter]');if(select)select.value=''
  filter(input);input.focus()
 }
 const filterBox=(placeholder='Поиск')=>'<div class="office-search">'+icon('Search')+'<input type="search" aria-label="'+esc(placeholder)+'" placeholder="'+esc(placeholder)+'" oninput="Office.filter(this)"><button type="button" class="wl-clear-filter" aria-label="Сбросить поиск и фильтры" onclick="Office.resetFilters(this)" hidden>'+icon('X')+'</button></div>'
 function pickFilter(el){
  const group=el.closest('[data-chip-dimension]')
  if(!group)return
  group.querySelectorAll('[data-office-chip]').forEach(x=>x.setAttribute('aria-pressed',String(x===el)))
  filter(el)
 }
 function filter(el){
  const root=el.closest('.ops')||el.parentElement,q=(root.querySelector('input[type=search]')?.value||'').trim().toLowerCase()
  const group=root.querySelector('[data-chip-dimension=group] [aria-pressed=true]')?.dataset.officeChip||root.querySelector('[data-office-filter]')?.value||''
  const balance=root.querySelector('[data-chip-dimension=balance] [aria-pressed=true]')?.dataset.officeChip||''
  const searchInput=root.querySelector('.office-search input'),clear=root.querySelector('.wl-clear-filter')
  if(clear)clear.hidden=!(q||group||balance)
  if(tab===30&&root.closest('.page-current')&&searchInput){
   filtersByScreen.set(screenKey(),{q:searchInput.value,group,balance,select:root.querySelector('[data-office-filter]')?.value||''})
   if(filtersByScreen.size>40)filtersByScreen.delete(filtersByScreen.keys().next().value)
  }
  let count=0
  root.querySelectorAll('[data-find]').forEach(x=>{
   const debt=x.dataset.balance
   const balanceMatch=!balance||(balance==='owed'?debt==='owed'||debt==='overdue':debt===balance)
   x.hidden=!!(group&&!(x.dataset.group||'').split('|').includes(group))||!balanceMatch||!(x.textContent+' '+(x.dataset.search||'')).toLowerCase().includes(q)
   if(!x.hidden)count++
  })
  const label=root.querySelector('[data-count]');if(label)label.textContent=count+' записей'
  const empty=root.querySelector('[data-no-results]');if(empty)empty.hidden=count!==0
  if(swOpen?.isConnected){snapOrder(swOpen,0)}
 }

 const findCard=s=>'<article data-find>'+s+'</article>'
 function contact(i){
  const c=contactData(i),n=pending(i)
  return '<div class="ops">'+preview(c.photo)+tiny([addr[i],c.name,c.phone,c.comment].filter(Boolean).join(' · '))+
   (c.phone?'<a href="tel:'+c.phone.replace(/[^0-9+]/g,'')+'">Позвонить</a>':'')+(c.whatsapp?'<a target="_blank" rel="noopener" href="https://wa.me/'+c.whatsapp.replace(/\D/g,'')+'">WhatsApp</a>':'')+
   (n?title('На проверке · '+rub(n)):'')+'</div>'
 }
 // One identity with optional existing buyer index and a supplier role.
 const cpCatalog=()=>Array.isArray(d.counterparties)?d.counterparties:shops.map((name,i)=>({id:-i-1,title:name,shop:i,supplier:false,contact:{}})).filter(p=>p.title)
 const cpFind=id=>cpCatalog().find(p=>p.id===id)
 const cpName=p=>p.shop===null?p.title:shops[p.shop]||p.title
 const cpBuyer=p=>p.buyer??p.shop!==null
 const activeBuyer=i=>!!shops[i]&&cpBuyer(cpCatalog().find(p=>p.shop===i)||{shop:i})
 const cpRoles=p=>[cpBuyer(p)?'Покупатель':'',p.supplier?'Поставщик':''].filter(Boolean).join(' · ')
 const cpContact=p=>p.shop!==null?{...p.contact,...Object.fromEntries(Object.entries(contactData(p.shop)).filter(([,v])=>v!==''&&v!=null))}:p.contact||{}
 function counterparties(){
  if(![1,3,5,6].includes(myRole))return shopsList()
  const rows=cpCatalog().map(p=>{
   const c=cpContact(p),buyer=cpBuyer(p)
   return record({key:buyer?'Store':'Truck',name:cpName(p),sub:[cpRoles(p),c.address||c.phone].filter(Boolean).join(' · '),value:(office()||myRole===3)&&buyer?rub(d.debt[p.shop]||0):'',note:(office()||myRole===3)&&buyer?'Долг покупателя':'',image:c.photo,kind:'counterparty',group:[buyer?'buyer':'',p.supplier?'supplier':''].filter(Boolean).join('|'),find:[c.name,c.phone,c.address].join(' '),act:open('cpCard',p.id)})
  })
  panel('Контрагенты',toolbar(rows.length,'',[],{search:'Найти контрагента',chips:[['buyer','Покупатели'],['supplier','Поставщики']],chipLabel:'Роль контрагента'})+(myRole===5?'<div class="office-quick">'+btn('Новый магазин','shop()')+btn('Новый поставщик','cpEdit()',true)+'</div>':'')+groupList(rows.join(''))+(myRole===5?button('Распределение магазинов',"Office.tile('shopsList')",'btn alt'):'')+(office()?button('Расчёты с поставщиками','Fin.providers()','btn alt'):''))
 }
 function cpCard(id){
  const p=cpFind(id);if(!p||![1,3,5,6].includes(myRole))return counterparties()
  const i=p.shop,c=cpContact(p),buyer=cpBuyer(p),fin=office(),docs=fin?Stock.snapshot().docs||[]:d.purchaseHistory||d.purchaseQueue||[],buys=docs.filter(b=>b.counterpartyId===p.id),receiptsList=(d.receipts||[]).filter(r=>r.counterpartyId===p.id)
  const contactLines=[['Контактное лицо',c.name],['Телефон',c.phone],['WhatsApp',c.whatsapp],['Адрес',c.address||(buyer?addr[i]: '')],['Комментарий',c.comment]].map(x=>detailItem(...x)).join('')
  const purchases=buys.map(b=>card(title('Заказ поставщику № '+b.id)+tiny([b.date||b.eta,b.cancel?'Отменён':b.done?'Принято':b.sent||myRole===1?'В пути':'Подготовка'].filter(Boolean).join(' · '))+(fin&&b.sent&&!b.cancel||fin&&b.stage&&!b.cancel?button('Расчёты','Fin.vendor('+b.id+')','btn alt'):'')+(myRole===5?button('Документ','Stock.open('+b.id+')','btn alt'):'') )).join('')
  const supplierBills=fin?Stock.supplierBills().filter(b=>buys.some(x=>x.id===b.id)):[]
  const dues=fin?Fin.snapshot().dues||[]:[]
  const supplierDebt=sum(supplierBills.map(b=>b.cn-(dues.find(x=>x.id===b.id)?.paid||0)))
  const shippingDebt=sum(supplierBills.map(b=>b.shipping-(dues.find(x=>x.id===b.id)?.shipping||0)))
  const rec=receiptsList.map(r=>card(title('Приёмка № '+r.id)+tiny([products[r.i]?.name,r.n+' шт.',stampText(r.at)].filter(Boolean).join(' · ')))).join('')
  const orders=buyer?d.orders.filter(o=>o.i===i):[]
  const buyerDocs=orders.map(o=>fin||myRole===3?orderRow(o):card(title('Заказ № '+o.id)+tiny(status(o)+' · '+sum(o.q||[])+' шт.'))).join('')
  const source=cpCatalog().filter(x=>x.shop===null&&x.supplier)
  panel('Контрагент',hero(buyer?'Store':'Truck',cpName(p),cpRoles(p),c.photo)+detailGroup('Контакты',contactLines)+
   (buyer&&fin?detailGroup('Расчёты покупателя',metric('Задолженность',rub(d.debt[i]||0))+metric('Просрочено',rub(Fin.overdue(i)))+button('Взаиморасчёты','Fin.client('+i+')','btn alt')):'')+
   (fin&&i!==null?button('История МоегоСклада','MSDocs.open({shop:'+i+'})','btn alt'):'')+
   (buyer&&myRole===3?detailGroup('Задолженность',metric('Долг покупателя',rub(d.debt[i]||0))):'')+
   (buyer&&[3,5].includes(myRole)?button('Карточка магазина',open('shopCard',i),'btn alt'):'')+
   (buyer?detailGroup('Продажи и отгрузки',buyerDocs||tiny('Документов пока нет')):'')+
   (p.supplier&&fin?detailGroup('Расчёты поставщика',metric('Долг поставщику',(supplierDebt/100).toLocaleString('ru')+' ¥')+metric('Карго и расходы',rub(shippingDebt/100))):'')+
   (myRole===5?button('Создать заказ поставщику в ₽',open('newLocal',p.id),'btn alt'):'')+
   ((d.localBuys||[]).some(b=>b.counterpartyId===p.id)?detailGroup('Закупки в рублях',groupList(d.localBuys.filter(b=>b.counterpartyId===p.id).map(localRow).join(''))):'')+
   (p.supplier?detailGroup('Закупки и приёмки',purchases+rec||tiny('Документов пока нет')):'')+
   (myRole===5?button(p.supplier?'Редактировать данные поставщика':'Добавить роль поставщика','Office.cpEdit('+p.id+')','btn alt'):'')+
   (myRole===5&&buyer&&source.length?formGroup('Связать с существующим поставщиком',tiny('Выберите только если это одна и та же компания. Документы и суммы сохраняются.')+sel('cp-source','Поставщик',source.map(x=>[x.id,cpName(x)]))+btn('Объединить','cpLink('+p.id+')',true)):'')+
   (myRole===5&&buyer&&p.supplier?btn('Оставить только роль поставщика','cpRole('+p.id+',false)',true):'')+
   (myRole===5&&!buyer?(p.shop!==null?btn('Добавить роль магазина','cpRole('+p.id+',true)',true):btn('Добавить роль магазина','shop(-1,'+p.id+')',true)):''))
 }
 function cpEdit(id=0){
  if(myRole!==5)return
  const p=cpFind(id),c=p?cpContact(p):{}
  panel(id?'Данные поставщика':'Новый поставщик',formGroup('Основные данные',(p&&p.shop!==null?title(cpName(p)):input('title','Название',p?.title||''))+['name','phone','whatsapp','address','comment'].map((k,i)=>input(k,['Контактное лицо','Телефон','WhatsApp','Адрес','Комментарий'][i],c[k]||'')).join(''))+btn('Сохранить','cpSave('+id+')'))
 }
 function cpSave(id){
  send('counterparty',{id,...Object.fromEntries(['title','name','phone','whatsapp','address','comment'].map(k=>[k,val(k)]))},'counterparties')
 }
 function cpRole(id,buyer){if(confirm(buyer?'Добавить роль магазина?':'Оставить только роль поставщика? Магазин не должен иметь истории или назначения.'))send('counterpartyRole',{id,buyer},'counterparties')}
 function cpLink(target){const source=num('cp-source');if(source&&confirm('Связать поставщика с этим магазином? Все документы сохранятся.'))send('counterpartyLink',{source,target},'counterparties')}
 function supplierField(selected=0){
  return sel('counterparty','Поставщик',[[0,'Новый поставщик'],...cpCatalog().filter(p=>p.supplier).map(p=>[p.id,cpName(p)])],selected)+input('supplier','Название нового поставщика (если выбран «Новый»)')
 }
 function supplierArgs(){
  const counterpartyId=num('counterparty')||0,cp=cpFind(counterpartyId)
  return {counterpartyId,supplier:cp?cpName(cp):val('supplier')}
 }
 function purchaseSupplierField(selected){
  return sel('purchase-supplier','Поставщик',[[0,'Выберите из контрагентов'],...cpCatalog().filter(p=>p.supplier).map(p=>[p.id,cpName(p)])],selected||0)+tiny('Нового поставщика добавьте в разделе «Контрагенты».')
 }
 function purchaseSupplier(){const p=cpFind(num('purchase-supplier'));return p&&p.supplier?{supplier:cpName(p),counterpartyId:p.id}:null}
 function shopsList(){
  const areas=[...new Set(shops.map((_,i)=>activeBuyer(i)?contactData(i).district:'').filter(Boolean))],canSeeOverdue=[5,6].includes(d.r)
  const rows=shops.map((name,i)=>{if(!activeBuyer(i))return '';const c=contactData(i),assigned=d.owners[i]>0,rep=assigned?d.reps[d.owners[i]]?.name:'Не назначен',debt=d.debt[i]||0,late=canSeeOverdue&&debt>0?Fin.overdue(i):0
   return record({key:'Store',name,sub:[addr[i],rep].filter(Boolean).join(' · '),value:rub(debt),note:late>0?'Просрочено '+rub(late):debt>0?'Долг':debt<0?'Аванс':'Без долга',image:c.photo,initial:c.photo?'':name.trim().slice(0,1).toUpperCase(),kind:'shop',balance:late>0?'overdue':debt>0?'owed':'clear',act:open('shopCard',i),find:[c.phone,c.name,c.district,c.town].join(' '),group:String(d.owners[i]||0),primary:lead()&&assigned?swMain('Заказ','Office.edit(-1,'+i+')','ShoppingCart'):'',more:swipe('Изменить','shop('+i+')','Pencil')+swAction('История',open('shopHistory',i),'Clock')})
  })
  panel('Магазины',toolbar(shops.filter((_,i)=>activeBuyer(i)).length,'Office.shop()',[['0','Не назначены'],...repOptions()],{search:'Найти магазин',chips:[['owed','С долгом'],...(canSeeOverdue?[['overdue','Просрочено']]:[]),['clear','Без долга']],chipLabel:'Задолженность',dimension:'balance'})+groupList(rows.join(''))+(areas.length?card(title('Назначение района')+sel('district','Район',areas.map(a=>[a,a]))+sel('to','Торговый',repOptions())+btn('Назначить весь район','district()',true)):''),'shopsList')
 }
 function shopCard(i){
  if(!activeBuyer(i))return shopsList()
  const c=contactData(i),rep=d.reps[d.owners[i]]?.name
  const lines=[['Контактное лицо',c.name],['Телефон',c.phone],['WhatsApp',c.whatsapp],['Район',c.district],['Населённый пункт',c.town],['Адрес',c.address||addr[i]],['Координаты',c.coords],['Комментарий',c.comment]].map(x=>detailItem(...x)).join('')
  panel('Карточка магазина','<div class="wl-shop-profile">'+hero('Store',shops[i],addr[i]||'',c.photo)+'<p class="wl-shop-owner">'+icon('UserRound')+esc(d.owners[i]>0?rep||'—':'Не назначен')+'</p></div><div class="office-metrics wl-shop-metrics">'+metric('Задолженность',rub(d.debt[i]||0))+([5,6].includes(d.r)?metric('Просрочено',rub(Fin.overdue(i))):'')+metric('На проверке',rub(pending(i)))+'</div>'+
   '<div class="office-quick">'+(lead()&&d.owners[i]>0?btn('Заказ','edit(-1,'+i+')'):'')+btn('Изменить','shop('+i+')',true)+button(icon('Clock')+'<span>История</span>',open('shopHistory',i),'btn alt')+'</div>'+
   detailGroup('Ответственный',detailItem('Торговый',d.owners[i]>0?rep||'—':'Не назначен'))+detailGroup('Контакты и адрес',lines)+
   '<div class="office-quick">'+(c.phone?'<a class="btn alt" href="tel:'+c.phone.replace(/[^0-9+]/g,'')+'">'+icon('PhoneCall')+' Позвонить</a>':'')+(c.whatsapp?'<a class="btn alt" target="_blank" rel="noopener" href="https://wa.me/'+c.whatsapp.replace(/\D/g,'')+'">'+icon('MessageCircle')+' WhatsApp</a>':'')+(addr[i]?mapLink(i):'')+'</div>')
 }
 function shopHistory(i){
  panel(shops[i],(office()?button('История МоегоСклада','MSDocs.open({shop:'+i+'})','btn alt'):'')+d.orders.filter(o=>o.i===i).map(orderRow).join('')+(d.collections||[]).filter(x=>x.i===i).map(x=>card(tiny(stampText(x.at)+' · '+x.who+' · '+rub(x.n/100)+' · '+cashState(x)))).join('')+d.visits.filter(v=>v.i===i).map(v=>card(tiny(stampText(v.at)+' · '+v.text))).join(''))
 }
 function district(){if(confirm('Передать все магазины района «'+val('district')+'» выбранному торговому?'))send('district',{district:val('district'),to:num('to')},'shopsList')}
 function shop(i=-1,cpId=0){
  
  const cp=cpId?cpFind(cpId):null,c=cp?cp.contact||{}:contactData(i)
  const addrFields=[['district','Район'],['town','Населённый пункт'],['address','Адрес'],['coords','Широта, долгота']]
  const contacts=[['name','Контактное лицо'],['phone','Телефон'],['whatsapp','WhatsApp']]
  const fieldList=fields=>fields.map(([k,t])=>input(k,t,c[k]||'')).join('')
  panel(i<0?'Новый магазин':'Карточка магазина',
   formGroup('Фото магазина',(c.photo?preview(c.photo):'')+input('photo','Фото','','file'),'office-form-photo')+
   formGroup('Основные данные',input('title','Название',cp?.title||shops[i]||'')+fieldList(addrFields))+
   formGroup('Контакты',fieldList(contacts))+
   formGroup('Условия',sel('to','Ответственный торговый',(d.owners[i]>0?repOptions():[[0,'Не назначен'],...repOptions()]),d.owners[i]||0)+(i<0?input('opening','Начальный долг, ₽',0,'number'):'')+input('comment','Комментарий',c.comment||''))+
   btn('Сохранить','saveShop('+i+(cpId?','+cpId:'')+')'))

 }
 async function saveShop(i,cpId=0){
  const data={i,counterpartyId:cpId,to:num('to'),opening:money('opening'),photo:await photo()}
  for(const k of ['title','district','town','address','name','phone','whatsapp','coords','comment'])data[k]=val(k)
  send('shop',data,cpId?'counterparties':'shopsList')
 }
 const balance=i=>'Склад '+Stock.snapshot().site.on[i]+' · Резерв '+(d.reserved?.[i]||0)+' · Доступно '+Stock.free(i)
 function lookup(k,label,placeholder,selected){
  const row=lookupRows(k).find(x=>x[0]===selected)
  return '<div class="wl-lookup" data-key="'+k+'"><label>'+esc(label)+'<input type="search" autocomplete="off" placeholder="'+esc(placeholder)+'" value="'+esc(row?.[1]||'')+'" onfocus="this.select();Office.lookupSearch(this,false)" oninput="Office.lookupSearch(this,true)" onkeydown="if(event.key===\'Escape\')this.closest(\'.wl-lookup\').querySelector(\'.wl-choices\').hidden=true"></label><input id="op-'+k+'" type="hidden" value="'+(row?row[0]:'')+'"><div class="wl-choices" hidden></div></div>'
 }
 function lookupRows(k){
  if(k==='i')return products.map((p,i)=>[i,p.name,[p.sku,p.barcode,p.brand].filter(Boolean).join(' · ')])
  return cpCatalog().map(p=>{const c=cpContact(p);return [p.id,cpName(p),[c.phone,c.address].filter(Boolean).join(' · ')]})
 }
 function lookupSearch(el,changed){
  const root=el.closest('.wl-lookup'),k=root.dataset.key,box=root.querySelector('.wl-choices')
  if(changed)root.querySelector('[type=hidden]').value=''
  const q=(changed?el.value:'').trim().toLowerCase().split(/\s+/)
  const rows=lookupRows(k).filter(x=>q.every(word=>(x[1]+' '+x[2]).toLowerCase().includes(word)))
  box.hidden=false
  box.innerHTML=rows.slice(0,40).map(([id,name,sub])=>button('<b>'+esc(name)+'</b>'+tiny(sub),'Office.lookupPick(this,'+id+')','wl-choice')).join('')+(rows.length>40?tiny('Найдено '+rows.length+' · уточните запрос'):!rows.length?tiny('Ничего не найдено'):'')
  if(changed)docPreview(root)
 }
 function lookupPick(el,id){
  const root=el.closest('.wl-lookup')
  root.querySelector('[type=hidden]').value=String(id)
  root.querySelector('[type=search]').value=el.querySelector('b').textContent
  root.querySelector('.wl-choices').hidden=true
  docPreview(root)
 }
 function docPreview(el){
  const form=el.closest('.ops'),out=form.querySelector('.wl-checkline')
  if(!out)return
  const read=k=>form.querySelector('#op-'+k)?.value||''
  const i=read('i'),from=read('from')
  if(i===''){out.textContent='Выберите товар из списка';return}
  if(from!==''){
   const free=depotQty(Number(from),Number(i))
   out.textContent='Доступно '+free+' шт. · После перемещения '+(free-Number(read('n')))+' шт.'
  }else if(read('agent')){
   const rate=d.agentPrices?.[read('agent')]?.[i]
   out.textContent='Оптовая '+products[i].price+' · Для торгового '+(rate?cashText(rate):'оптовая')
  }else out.textContent='Сумма заказа '+cashText(Math.round(Number(read('cost'))*100)*Number(read('n')))
 }
 const checkedFields=html=>'<div class="wl-doc-fields" oninput="Office.docPreview(this)">'+html+'<small class="wl-checkline" aria-live="polite">Выберите товар из списка</small></div>'
 const depotOptions=()=>[[0,'Основной склад'],...(d.depots||[]).map(x=>[x.id,x.name])]
 const depotQty=(id,i)=>id?sum((d.depots.find(x=>x.id===id)?.lots?.[i]||[]).map(x=>x.n)):Stock.free(i)
 function moves(){
  const sites=depotOptions()
  const form=warehouse()&&sites.length>1&&products.length?formGroup('Новое перемещение',
   checkedFields(pair(sel('from','Со склада',sites,0)+sel('to','На склад',sites,1))+lookup('i','Товар','Название, артикул или штрихкод',null)+input('n','Количество',1,'number'))+
   tiny('Перемещать можно только свободный товар. Продажи и приёмки идут через основной склад.')+btn('Провести перемещение','submitDoc(1)')):''
  panel('Перемещения',form+detailGroup('Склады',sites.map(([id,name])=>record({key:'Boxes',name,sub:'Открыть остатки',act:open('balances',id)})).join(''))+
   (myRole===5?formGroup('Добавить склад',input('warehouse','Название')+btn('Создать склад','submitDoc(0)',true)):'')+
   title('История')+groupList((d.transfers||[]).map(t=>record({name:'№ '+t.id+' · '+products[t.i]?.name,sub:[t.details,stampText(t.before),t.who].join(' · '),value:t.n+' шт.'})).join('')))
 }
 const cashText=n=>(n/100).toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2})+' ₽'
 const buyLeft=b=>b.received*b.cost-b.paid
 const localRow=b=>record({key:'Package',name:'№ '+b.id+' · '+b.supplier,sub:[products[b.i]?.name,b.cancel?'Отменён':'Принято '+b.received+' из '+b.n,stampText(b.at)].join(' · '),value:b.cost?cashText(b.n*b.cost):'',note:b.cost&&!b.cancel?'К оплате '+cashText(buyLeft(b)):'',group:b.cancel?'cancel':[b.received<b.n?'wait':'done',buyLeft(b)>0?'due':''].join('|'),act:open('localCard',b.id)})
 function localOrders(){
  const rows=d.localBuys||[]
  panel('Закупки в рублях',toolbar(rows.length,myRole===5?"Office.tile('newLocal')":'',[],{search:'Поставщик, товар или номер',chips:[['wait','Ожидают приёмки'],['done','Приняты'],...(office()?[['due','К оплате']]:[])]})+groupList(rows.map(localRow).join('')))
 }
 function newLocal(cp=0){
  if(myRole!==5)return
  const list=cpCatalog().map(p=>[p.id,cpName(p)])
  if(!list.length||!products.length)return panel('Новая закупка',tiny('Сначала добавьте товар и контрагента.'))
  panel('Заказ поставщику в ₽',lookup('cp','Контрагент','Название, телефон или адрес',cp)+tiny('При заказе у покупателя он также станет поставщиком.')+checkedFields(lookup('i','Товар','Название, артикул или штрихкод',null)+pair(input('n','Количество',1,'number')+input('cost','Цена за шт., ₽','','number')))+btn('Создать заказ','submitDoc(2)'))
 }
 function localCard(id){
  const b=(d.localBuys||[]).find(x=>x.id===id)
  if(!b)return localOrders()
  const left=buyLeft(b),wait=b.n-b.received
  const names={localCancel:'Отмена',localPay:'Оплата',localReceive:'Приёмка',localOffset:'Взаимозачёт'}
  const cp=cpFind(b.counterpartyId)
  panel('Закупка в ₽ № '+id,hero('Package',b.supplier,stampText(b.at)+' · '+b.by)+
   detailGroup(products[b.i]?.name||'Товар',detailItem('Заказано',b.n+' шт.')+detailItem('Принято',b.received+' шт.')+(b.cost?detailItem('Цена',cashText(b.cost))+detailItem('Сумма заказа',cashText(b.cost*b.n))+detailItem('Оплачено и зачтено',cashText(b.paid))+detailItem('К оплате',cashText(left)):'') )+
   (b.cancel?title('Заказ отменён'):
    (warehouse()&&wait?formGroup('Приёмка на основной склад',input('receiveN','Количество',wait,'number')+btn('Провести приёмку','submitDoc(3,'+id+')')):'')+
    (office()&&left>0?formGroup('Расчёты',input('payN','Сумма, ₽',left/100,'number')+
     (accounts().length?sel('account','Списать со счёта',accounts())+btn('Оплатить поставщику','submitDoc(4,'+id+')'):'')+
     (cp?.shop!=null&&d.debt[cp.shop]>0?tiny('Долг покупателя '+rub(d.debt[cp.shop]))+btn('Зачесть без движения денег','submitDoc(5,'+id+')',true):'')):'')+
    (myRole===5&&!b.received?btn('Отменить заказ','submitDoc(6,'+id+')',true):''))+
   (b.events?.length?groupList(b.events.map(e=>record({name:names[e.op],sub:[e.details,e.who,stampText(e.before)].join(' · '),value:e.op==='localReceive'?e.n+' шт.':e.n?cashText(e.n):''})).join('')):''))
 }
 function agentRates(){
  if(myRole!==5)return
  const rows=[]
  for(const [agent,rates] of Object.entries(d.agentPrices||{}))for(const [i,n] of Object.entries(rates))
   rows.push(record({name:products[i]?.name,sub:d.reps[agent]?.name,value:cashText(n)}))
  panel('Цены торговых',repOptions().length&&products.length?checkedFields(sel('agent','Торговый',repOptions())+lookup('i','Товар','Название, артикул или штрихкод',null)+input('rate','Цена, ₽','','number'))+tiny('Для новых позиций. Сброс возвращает оптовую цену.')+btn('Установить цену','submitDoc(7)')+btn('Сбросить цену','submitDoc(8)',true)+toolbar(rows.length)+groupList(rows.join('')):tiny('Добавьте торгового и товар.'))
 }
 function submitDoc(k,id){
  if([1,2,7,8].includes(k)&&val('i')==='')return alert('Выберите товар из списка.')
  if(k===2&&!num('cp'))return alert('Выберите контрагента из списка.')
  const [op,args,next]=[
   ['warehouseNew',{name:val('warehouse')},'moves'],
   ['warehouseMove',{from:num('from'),to:num('to'),i:num('i'),n:num('n')},'moves'],
   ['localBuy',{cp:num('cp'),i:num('i'),n:num('n'),cost:money('cost')},'localOrders'],
   ['localReceive',{id,n:num('receiveN')}],
   ['localPay',{id,n:money('payN'),from:num('account')}],
   ['localOffset',{id,n:money('payN')}],
   ['localCancel',{id}],
   ['rateSet',{agent:num('agent'),i:num('i'),rate:money('rate')},'agentRates'],
   ['rateSet',{agent:num('agent'),i:num('i'),rate:0},'agentRates']
  ][k]
  if(k===7&&!(args.rate>0))return alert('Введите цену больше нуля.')
  const prompt=['Создать склад?','Переместить '+args.n+' шт.?','Создать заказ поставщику?','Принять '+args.n+' шт.?','Списать '+cashText(args.n)+' со счёта?','Провести взаимозачёт на '+cashText(args.n)+' без списания денег?','Отменить закупку?','Установить цену '+cashText(args.rate)+'?','Вернуть оптовую цену?'][k]
  if(confirm(prompt))send(op,args,next||'localCard:'+id)
 }
 function balances(id=0){
  if(![1,3,5].includes(myRole))return
  const on=Stock.snapshot().site.on
  const rows=products.map((p,i)=>{
   const free=depotQty(id,i),reserved=id?0:d.reserved?.[i]||0
   return record({name:p.name,sub:'На складе '+(id?free:on[i]||0)+' · Резерв '+reserved,
    value:free+' шт.',note:'Доступно',image:p.image||p.images?.[0],act:open('productCard',i),
    group:[free>0?'free':'zero',reserved?'held':''].join('|'),find:[p.sku,p.barcode,p.brand,p.category].join(' ')})
  })
  panel('Остатки',sel('depot','Склад',depotOptions(),id,"Office.tile('balances',Number(this.value))")+toolbar(rows.length,'',[],{search:'Товар, артикул или штрихкод',chips:[['free','Доступны'],['held','В резерве'],['zero','Нет свободных']]})+groupList(rows.join('')))
 }
 function goods(){
  const categories=[...new Set(products.map(p=>p.category||'Без категории'))].sort()
  panel('Товары',toolbar(products.length,warehouse()?'Office.product()':'',[],{search:'Найти товар',chips:categories.map(x=>[x,x]),chipLabel:'Категории товаров'})+groupList(products.map((p,i)=>record({name:p.name,sub:[p.category,p.sku].filter(Boolean).join(' · '),image:p.image||p.images?.[0],value:rub(price(i)),note:Stock.free(i)+' шт. доступно',kind:'product',act:open('productCard',i),group:p.category||'Без категории',find:[p.brand,p.barcode,p.desc].join(' '),primary:warehouse()?swMain('Принять','Office.receive('+i+')','PackageCheck'):'',more:warehouse()?swipe('Изменить','product('+i+')','Pencil'):''})).join('')),'goods')
 }
 function productCard(i){
  const p=products[i];if(!p)return goods()
  const photos=[...new Set([p.image,...(p.images||[])].filter(Boolean))]
  const available=Stock.free(i)
  const gallery=photos.length?'<div class="office-gallery wl-product-gallery">'+photos.map(src=>'<img alt="Фото товара" decoding="async" src="'+esc(src)+'" onerror="this.hidden=true">').join('')+'</div>'+(photos.length>1?'<small class="wl-photo-count">Фото · '+photos.length+' · листайте</small>':''):'<div class="wl-product-empty-photo">'+icon('Package')+'<small>Нет фотографии</small></div>'
  panel('Карточка товара',gallery+
   '<div class="wl-product-title"><h2>'+esc(p.name)+'</h2><p>'+esc([p.sku?'Арт. '+p.sku:'',p.brand,p.category].filter(Boolean).join(' · '))+'</p></div>'+
   '<div class="office-metrics wl-product-metrics">'+metric('Доступно',available+' шт.')+metric('Оптовая цена',rub(price(i)))+metric('Розничная цена',p.retailPrice==null?'—':rub(p.retailPrice))+'</div>'+
   detailGroup('Остатки',detailItem('Основной склад',Stock.snapshot().site.on[i]||0)+(d.depots||[]).map(x=>detailItem(x.name,depotQty(x.id,i))).join('')+detailItem('В резерве',d.reserved?.[i]||0)+detailItem('Доступно',available))+
   detailGroup('Цены',detailItem('Оптовая',rub(price(i)))+detailItem('Розничная',p.retailPrice==null?'—':rub(p.retailPrice))+detailItem('Закупочная',rub(p.buy||0))+detailItem('Себестоимость',rub(Stock.snapshot().lots[i]?.[0]?.cost??p.fifo??p.buy??0)))+
   detailGroup('Информация',[['Артикул',p.sku],['Категория',p.category],['Бренд',p.brand],['Штрихкод',p.barcode],['Характеристики',p.desc]].map(x=>detailItem(...x)).join(''))+
   (office()?button('История МоегоСклада','MSDocs.open({product:'+i+'})','btn alt'):'')+(warehouse()?'<div class="wl-product-actions">'+btn('Редактировать','product('+i+')')+btn('Приёмка','receive('+i+')',true)+'</div>':''))

 }
 function product(i=-1){
  const p=products[i]||{}
  panel(i<0?'Новый товар':'Карточка товара',
   formGroup('Фото товара',[...new Set([p.image,...(p.images||[])].filter(Boolean))].map(preview).join('')+input('photo','Фотография','','file'),'office-form-photo')+
   formGroup('Основные данные',input('title','Название',p.msId?p.name:p.sku?p.name.slice(p.sku.length+1):p.name||'')+
     [['sku','Артикул'],['brand','Бренд'],['category','Категория'],['barcode','Штрихкод']].map(([k,t])=>input(k,t,p[k]||'')).join(''))+
   formGroup('Цены',input('price','Цена продажи, ₽',i<0?'':price(i),'number')+input('retail','Розничная цена, ₽',p.retailPrice??'','number'),'office-form-price-grid')+
   formGroup('Характеристики',input('desc','Характеристики',p.desc||''))+
   btn('Сохранить','saveProduct('+i+')'))

 }
 async function saveProduct(i){
  const data={i,photo:await photo(),price:money('price')};if(val('retail')!=='')data.retail=money('retail');for(const k of ['title','sku','brand','category','desc','barcode'])data[k]=val(k)
  send('product',data,'goods')
 }
 const sku=i=>sel('i','Товар',products.map((p,j)=>[j,p.name]),i)
 function receive(i=0){
  if(!products.length)return product()
  const queue=d.purchaseQueue||[]
  panel('Приёмка',(queue.length?title('Ожидаемые закупки')+groupList(queue.map(b=>record({key:'Truck',name:'Заказ поставщику № '+b.id+' · '+b.supplier,sub:(b.eta?'Ожидается '+b.eta+' · ':'')+'Осталось принять',value:sum(b.lines.map(l=>l.left))+' шт.',act:'Office.purchaseReceipt('+b.id+')'})).join('')):'')+
   title('Отдельная приёмка')+sku(i)+(typeof supplierField==='function'?supplierField():input('supplier','Поставщик'))+input('n','Количество',1,'number')+input('cost','Закупочная цена за штуку, ₽','','number')+tiny('Без заказа поставщику. После проведения товар сразу появится в остатках.')+btn('Провести приёмку','postReceipt()'))
 }
 function postReceipt(){send('receive',{i:num('i'),...(typeof supplierArgs==='function'?supplierArgs():{supplier:val('supplier')}),n:num('n'),cost:money('cost')},'receipts')}
 function purchaseReceipt(id){
  const b=(d.purchaseQueue||[]).find(x=>x.id===id);if(!b)return receive()
  panel('Приёмка по закупке № '+id,title(b.supplier)+tiny('Количество без брака. Непринятый остаток останется в ожидаемых поставках.')+
   b.lines.map((l,j)=>l.left?card(title(products[l.i]?.name||'Товар')+tiny('Осталось '+l.left+' из '+l.n+' шт.')+input('pr'+j,'Получено',l.left,'number')):'').join('')+btn('Провести приёмку','postPurchaseReceipt('+id+')'))
 }
 function postPurchaseReceipt(id){
  const b=(d.purchaseQueue||[]).find(x=>x.id===id);if(!b)return
  const q=b.lines.map((l,j)=>l.left?num('pr'+j):0)
  if(q.some((n,j)=>!Number.isSafeInteger(n)||n<0||n>b.lines[j].left)||!sum(q))return alert('Проверьте полученное количество.')
  if(confirm('Принять '+sum(q)+' шт. по заказу № '+id+'?'))send('purchaseReceive',{id,q},'receipts')
 }
 function receipts(){const list=d.receipts||[];panel('Приёмки',toolbar(list.length)+groupList(list.map(x=>record({key:'PackageCheck',name:'№ '+x.id+' · '+x.supplier,sub:[products[x.i]?.name,stampText(x.at),x.by,x.purchase?'Заказ поставщику № '+x.purchase:'',x.stockDoc?'Складской документ № '+x.stockDoc:''].filter(Boolean).join(' · '),value:x.n+' шт.',note:office()&&x.cost!=null?rub(x.cost):'',act:'Office.receiptCard('+x.id+')'})).join('')))}
 function receiptCard(id){
  const x=(d.receipts||[]).find(v=>v.id===id);if(!x)return receipts()
  panel('Приёмка № '+id,title(x.supplier)+tiny(stampText(x.at)+' · '+x.by)+title(products[x.i]?.name||'Товар')+tiny(x.n+' шт.')+
   (office()&&x.cost!=null?tiny('Себестоимость '+rub(x.cost)+' / шт.'):'')+
   (x.purchase?card(title('Заказ поставщику № '+x.purchase)+(isOwner?button('Открыть закупку','Stock.open('+x.purchase+')','btn alt'):'') ):'')+
   (x.stockDoc?card(title('Складской документ № '+x.stockDoc)+(isOwner?button('Движение партии','Stock.trace('+x.stockDoc+')','btn alt'):'')):'')+
   btn('К списку приёмок',"tile('receipts')",true))
 }
 function adjustments(){
  panel('Расхождения',(products.length?card(sku(0)+sel('kind','Тип',['Недостача','Излишек','Брак'].map(x=>[x,x]))+input('n','Количество',1,'number')+input('why','Причина')+btn('Отправить владельцу','adjust()')):'')+
   [...d.adjustments||[]].reverse().map(x=>card(title(x.kind+' · '+products[x.i].name+' × '+x.n)+tiny(x.by+' · '+x.why)+(x.result?tiny(x.result):isOwner?pair(btn('Подтвердить','decideAdj('+x.id+',true)')+btn('Отклонить','decideAdj('+x.id+',false)',true)):tiny('Ждёт владельца')))).join(''))
 }
 function adjust(){send('adjust',{i:num('i'),kind:val('kind'),n:num('n'),why:val('why')},'adjustments')}
 function decideAdj(id,yes){send('adjustDecision',{id,yes},'adjustments')}
 const status=o=>o.request?'Ожидает согласования':o.s===3?'В пути':o.s===4&&o.returned?.some(Boolean)?'Принято частично':states[o.s]
 const orderRow=o=>record({group:status(o),key:'ClipboardList',name:'№ '+o.id+' · '+shops[o.i],sub:[o.channel,o.author].filter(Boolean).join(' · '),state:status(o),tone:o.s===4?'ok':o.request||o.s===5||o.s===12?'alert':'pending',value:rub(total(o)),act:open('order',o.id),more:dispatch()?swipe('Накладная','printOrder('+o.id+')','WLPrint'):''})
 function orders(){panel('Заказы покупателей',toolbar(d.orders.length,lead()?'Office.tile(\'newOrder\')':'',[],{search:'Номер или покупатель',chips:[...new Set(d.orders.map(status))].filter(Boolean).map(x=>[x,x]),chipLabel:'Статус заказа'})+groupList(d.orders.map(orderRow).join('')),'orders')}
 function order(id){panel('Заказ № '+id,orderBody(byId(id)),'order:'+id)}
 function orderDocuments(o){
  const links=o.stockDocuments||[],t=run(o.run)
  const docs=links.map(x=>card(title((x.kind==='back'?'Возврат':'Складская выдача')+' № '+x.id)+(isOwner?button('Открыть документ','Stock.trace('+x.id+')','btn alt') : ''))).join('')
  const statusText=o.s===4?'Доставка подтверждена '+(o.shipDate?stampText(o.shipDate):'') :o.s===5?'Доставка не принята':o.s===3?'Товар в рейсе':'Доставка ещё не проведена'
  return disclosure('Связанные документы',card(title('Заказ покупателя № '+o.id)+tiny(statusText)+(t?tiny('Рейс № '+t.id+' · '+t.name):'')+(o.backAt?tiny('Возврат принят '+stampText(o.backAt)):'')+(o.s===4&&myRole===3?tiny(o.paid?'Оплачен':'Не полностью оплачен'):'') )+
   docs+([0,5,6].includes(myRole)?Fin.shipmentPayments(o):''))
 }
 function orderBody(o){
  if(!o)return empty
  const canEdit=myRole===0?[0,11].includes(o.s)&&o.rep===myUid:dispatch()&&(!isOwner||[0,11].includes(o.s))&&[0,11,7,1,6,8,9].includes(o.s)
  return '<div class="ops">'+title(shops[o.i]+' · '+status(o))+tiny([stampText(o.created),o.channel,'Автор '+(o.author||'—'),d.reps[o.rep]?.name].filter(Boolean).join(' · '))+
   groupList(o.q.map((n,j)=>n?record({name:products[j].name,image:products[j].image,sub:n+' × '+rub(o.prices[j])+(o.returned?.[j]?' · Возврат '+o.returned[j]:''),value:rub(n*o.prices[j])}):'').join(''))+
   title('Заказ · '+rub(total(o)))+(o.s===4?title('Принято · '+rub(saleValue(o))):'')+
   (canEdit?pair(btn('Изменить','edit('+o.id+','+o.i+')')+btn('Отменить','cancel('+o.id+')',true)):'')+
   (warehouse()&&[0,11].includes(o.s)?btn('Начать сборку',"act('pick',"+o.id+")"):'')+
   (warehouse()&&o.s===7?input('boxes','Количество ящиков',1,'number')+btn('Собрано и проверено','pack('+o.id+')'):'')+
   (warehouse()&&o.s===1?(o.run?btn('Подтвердить погрузку','load('+o.id+')'):btn('Назначить рейс','tripForm(-1,'+o.id+')')):'')+
   (warehouse()&&!o.backAt&&o.returned?.some(Boolean)?btn('Принять возврат на склад','backStock('+o.id+')'):'')+
   (o.request?card(title('Запрос водителя')+tiny(o.request.reason)+o.q.map((n,j)=>n?tiny(products[j].name+' · принять '+o.request.q[j]+' из '+n):'').join('')+([1,3].includes(myRole)?pair(btn('Согласовать','decision('+o.id+',true)')+btn('Отклонить','decision('+o.id+',false)',true)):tiny('Ожидается решение склада или РОПа'))):'')+
   (dispatch()?btn('Печать накладной','printOrder('+o.id+')',true):'')+orderDocuments(o)+o.events.map(tiny).join('')+'</div>'
 }
 function printOrder(id){const o=byId(id);panel('Накладная № '+id,title(shops[o.i])+tiny(addr[o.i])+o.q.map((n,i)=>n?card(title(products[i].name)+tiny(n+' шт. × '+rub(o.prices[i]))):'').join('')+title('Итого '+rub(total(o)))+tiny('Собрал ______________   Проверил ______________')+btn('Печать','printNow()'))}
 function printNow(){window.print()}
 function act(op,id){send(op,{id},'orders')}
 function cancel(id){if(confirm('Отменить заказ № '+id+' и снять резерв?'))act('cancel',id)}
 function pack(id){send('pack',{id,boxes:num('boxes')},'orders')}
 function load(id){if(confirm('Товар загружен в машину?'))act('load',id)}
 function backStock(id){if(confirm('Возврат физически принят на складе?'))act('back',id)}
 function decision(id,yes){send('decision',{id,yes},'refusals')}
 function refusals(){panel('Отказы',groupList(d.orders.filter(x=>x.request).map(orderRow).join('')),'refusals')}
 function returns(){panel('Возвраты',groupList(d.orders.filter(x=>!x.backAt&&x.returned?.some(Boolean)).map(orderRow).join('')),'returns')}
 function newOrder(){panel('Выберите магазин',toolbar(d.owners.filter(x=>x>0).length)+groupList(shops.map((name,i)=>d.owners[i]>0?record({key:'Store',name,sub:addr[i],act:'Office.edit(-1,'+i+')'}):'').join('')))}
 const channel=i=>sel('channel','Источник',myRole===0&&agent().active===i?[[1,'Визит'],[2,'Телефон'],[3,'WhatsApp']]:[[2,'Телефон'],[3,'WhatsApp']])
 const orderSource=()=>['','Визит','Телефон','WhatsApp'][num('channel')]
 function edit(id,i){
  const o=byId(id)
  panel(shops[i],(o?'':channel(i))+filterBox()+'<div class="office-list">'+products.map((p,j)=>'<div class="office-qty" data-find>'+thumb('Package',p.image)+'<div class="office-main"><b>'+esc(p.name)+'</b>'+tiny('Доступно '+Stock.free(j)+' · '+(o?.q[j]?cashText(Math.round(o.prices[j]*100)):d.agentPrices?.[o?.rep??d.owners[i]]?.[j]?cashText(d.agentPrices[o?.rep??d.owners[i]][j]):p.price))+'</div>'+input('q'+j,'Кол-во',o?.q[j]||0,'number')+'</div>').join('')+'</div>'+btn('Сохранить заказ','postOrder('+id+','+i+')'))
 }
 const quantities=()=>products.map((_,j)=>num('q'+j))
 function postOrder(id,i){send('order',{id,i,q:quantities(),channel:orderSource()},myRole===0?'':'orders')}
 function place(i,q){
  if(!sum(q))return
  panel('Подтвердить заказ',title(shops[i])+channel(i)+tiny('После оформления товар сразу резервируется.')+btn('Оформить на '+rub(sum(q.map((n,j)=>n*price(j)))),'sendCart('+i+')'))
 }
 function sendCart(i){send('order',{id:-1,i,q:cart.slice(),channel:orderSource()})}
 function trips(done=false){
  const list=d.trips.filter(t=>dispatch()||!!t.end===done)
  panel(done?'История рейсов':'Рейсы',toolbar(list.length,dispatch()&&!done?'Office.tripForm()':'')+groupList(list.map(t=>record({key:'Truck',name:t.name,sub:[d.drivers[t.driver]?.name,t.ids.length+' заказов'].filter(Boolean).join(' · '),state:t.end?'Завершён':t.blocked?'Ждёт согласования':'В работе',tone:t.end?'ok':t.blocked?'alert':'pending',act:open('trip',t.id),more:dispatch()&&!t.end&&!t.blocked?swipe('Изменить','tripForm('+t.id+')','Pencil'):''})).join(''))+(dispatch()&&!done?button(icon('Clock')+'<span>История изменений</span>',"Office.tile('history')",'btn alt'):''),done?'':'trips')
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
 function history(){const list=d.tripHistory||[];panel('Изменения рейсов',toolbar(list.length)+groupList(list.map(e=>record({key:'Clock',name:e.text,sub:stampText(e.at)+' · '+e.who})).join('')))}
 function journal(){const list=d.changes||[];panel('Журнал изменений',toolbar(list.length)+groupList(list.map(e=>record({key:'ClipboardList',name:e.op+(e.id>0?' № '+e.id:''),sub:stampText(e.at)+' · '+e.by+' · '+(e.details||'')})).join('')))}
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
  const today=todayKey(Date.now()),list=repOptions()
  panel('Торговые · сегодня',toolbar(list.length)+groupList(list.map(([i,n])=>record({key:'UserRound',name:n,initial:n.slice(0,1).toUpperCase(),sub:d.owners.filter(x=>x===i).length+' магазинов',value:d.orders.filter(o=>o.rep===i&&todayKey(o.created)===today).length+' зак.',note:'сегодня',act:open('repCard',i),more:swipe('План','target('+i+')','ClipboardList')})).join('')))
 }
 function repCard(i){
  const n=d.reps[i]?.name;if(!n)return team()
  const today=todayKey(Date.now())
   const a=d.reps[i],v=d.visits.filter(x=>x.rep===i&&x.at&&todayKey(x.at)===today),os=d.orders.filter(o=>o.rep===i&&todayKey(o.created)===today)
   const reasons=new Map()
   for(const visit of v)if(visit.text.startsWith('Без заказа · ')){
    const why=visit.text.split(' · ')[1]
    reasons.set(why,(reasons.get(why)||0)+1)
   }
   const actual=sum(d.orders.filter(o=>o.rep===i&&o.s===4&&o.shipDate&&todayKey(o.shipDate).slice(0,7)===today.slice(0,7)).map(saleValue))
   panel(n,hero('UserRound',n,'Торговый представитель')+card(tiny('Доставлено за месяц · '+rub(actual))+
    [...reasons].map(([why,count])=>tiny(why+' · '+count)).join('')+btn('План продаж · '+rub(a.monthPlan),'target('+i+')',true)+tiny('В плане '+a.routes[0].length+' · завершено '+v.filter(x=>x.completed).length+' · заказов '+os.length)+
    tiny('Маршрут · '+a.routes[0].map(k=>shops[k]).join(' → '))+tiny('Долг магазинов · '+rub(sum(d.debt.filter((_,k)=>d.owners[k]===i))))+
    v.map(x=>tiny(x.t+' · '+shops[x.i]+' · '+x.text+(x.completed?' · '+Math.round(x.duration/60000)+' мин':''))).join('')+
    os.map(o=>tiny('№ '+o.id+' · '+shops[o.i]+' · '+(o.channel||'—')+' · '+rub(total(o)))).join('')))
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
   const [key,id,period]=saved.split(':')
   if(key==='payroll'){Payroll.resume(Number(id),period);return}
   if(Object.hasOwn(routes,key)&&!['order','trip'].includes(key))tile(key,...(id===undefined?[]:[Number(id)]))
   else if(['order','trip'].includes(key)){
    tile(key+'s')
    if(key==='trip'?run(Number(id)):byId(Number(id)))Office[key](Number(id))
   }
  }
  setInterval(()=>{const el=document.querySelector('.page-current #office-remote');if(!document.hidden&&el?.querySelector('#geo-map'))map(el)},30000)
 }
 function jump(el,i){
  const grid=el.closest('.repdesk').querySelectorAll('.repgrid[data-section]')[i]
  if(!grid)return
  const heading=grid.previousElementSibling
  heading.tabIndex=-1
  heading.focus({preventScroll:true})
  heading.scrollIntoView({block:'start'})
 }
 return {rowActions,restoreFilters,resetFilters,lookupSearch,lookupPick,docPreview,submitDoc,jump,counterparties,cpCard,cpEdit,cpSave,cpLink,cpRole,activeBuyer,supplierField,supplierArgs,purchaseSupplierField,purchaseSupplier,record,groupList,toolbar,home,revenueTrend,pickFilter,boot,tile,target,postTarget,todayKey,repTools,send,live,filter,shopsList,shopHistory,shop,district,saveShop,contact,goods,product,saveProduct,receive,postReceipt,purchaseReceipt,postPurchaseReceipt,receiptCard,receipts,adjustments,adjust,decideAdj,balance,orders,order,orderBody,printOrder,printNow,act,cancel,pack,load,backStock,decision,refusals,returns,newOrder,edit,postOrder,place,sendCart,trips,trip,tripForm,saveTrip,move,deliver,postDelivery,history,journal,cash,collect,wallet,walletBody,confirmCash,account,postAccount,income,postIncome,plan,planMove,planAdd,savePlan,visit,reason,endVisit,team,stats,recalc,map,shift}
})()
