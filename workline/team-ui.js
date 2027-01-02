// Demo-only UI and session data. No production endpoints or credentials.
const Studio=(()=>{
 const hidden=new Map(),staff=[],partners=[],urls=new Set()
 
 const owner=()=>signedIn&&d.r===5
 function reset(){
  urls.forEach(u=>URL.revokeObjectURL(u));urls.clear()
  hidden.clear();staff.length=partners.length=0
 }
 function dialog(message,mode){
  return new Promise(resolve=>{
   const el=document.createElement('dialog')
   el.className='decision'
   const ask=mode==='prompt',warn=mode==='warn'
   el.innerHTML='<form method="dialog"><h2>'+ (ask?'Укажите основание':warn?'Обратите внимание':'Подтвердите действие')+'</h2><p></p>'+
    (ask?'<input required maxlength="200" aria-label="Основание" placeholder="Комментарий" autofocus>':'')+
    '<footer>'+(warn?'':'<button value="cancel" formnovalidate>Отмена</button>')+'<button value="yes">'+(warn?'Понятно':ask?'Сохранить':'Подтвердить')+'</button></footer></form>'
   el.querySelector('p').textContent=message
   el.setAttribute('aria-label',message)
   document.body.append(el)
   el.onclose=()=>{const ok=el.returnValue==='yes';el.remove();resolve(ask?(ok?el.querySelector('input').value.trim():null):ok)}
   el.showModal()
  })
 }
 const warn=m=>dialog(m,'warn')
 const field=(id,label,type='text')=>'<label>'+label+'<input id="ux-'+id+'" type="'+type+'" maxlength="90"></label>'
 const value=id=>$('#ux-'+id).value.trim()
 const valid=s=>s&&!/[<>&"']/.test(s)
 function home(sections){

  const [cash,late,held]=Fin.snapshot()
  return '<div class="owner-hub">'+pageTitle('Обзор бизнеса',esc(names[5])+' · '+dateLabel(stamp()))+
   '<div class="pulse">'+button('<small>На счетах и в кассах</small><strong>'+cash+'</strong>'+icon('Wallet'),'go(5)','funds')+
   button('<small>Просрочено</small><b>'+late+'</b>','go(6)','metric')+
   button('<small>У сотрудников</small><b>'+held+'</b>','Fin.homeSheet()','metric')+'</div>'+
   '<div class="hub-groups">'+sections.map(([title,items])=>'<section>'+h(title)+'<div class="group-list">'+items.map(([a,k,label,sub])=>row(k,label,sub,typeof a==='number'?'go('+a+')':a)).join('')+'</div></section>').join('')+'</div></div>'
 }
 function side(){
  document.querySelector('.owner-side')?.remove()
  if(!signedIn)return
  const dest=owner()?[[10,'Главная','House'],[4,'Обзор','Wallet'],[6,'Расчёты','Landmark'],[7,'Отчёты','Percent'],[0,'Закупки','Truck'],[1,'Товары','Boxes'],[2,'Документы','ClipboardList'],[13,'Магазины','Store'],[12,'Сервис','RotateCcw'],[11,'Логистика','MapPin'],[3,'Профиль','UserRound']]:[[homeTab(d.r),'Главная','House'],...navItems[d.r]]
  $('main').insertAdjacentHTML('beforeend','<aside class="owner-side">'+dest.map(([n,t,k])=>button(icon(k)+t,'go('+n+')',n===tab?'chosen':'side-link')).join('')+'</aside>')
 }
 const tools=()=>h('Управление')+row('Team','Сотрудники и коды','Доступ в этой демосессии','Studio.people()')+row('Store','Добавить магазин','Назначить торгового','Studio.shop()')+row('Landmark','Контрагенты','Покупатели и поставщики','Studio.book()')+archiveLink()
 const stores=()=>secondary('Добавить магазин','Studio.shop()')
 function shop(save=false){
  if(!owner())return
  if(!save)return infoSheet('Новый магазин',field('shop','Название')+field('addr','Адрес')+field('phone','Телефон','tel')+selectBox('ux-rep','Торговый представитель',d.reps.map((r,i)=>[i,r.name]),0)+button('Добавить','Studio.shop(true)'))
  const title=value('shop'),address=value('addr'),phone=value('phone')
  if(!valid(title)||!valid(address)||shops.includes(title)||phone&&!valid(phone))return warn('Проверьте название, адрес и телефон. Название должно быть уникальным.')
  const i=shops.length
  shops.push(title);addr.push(address);stops.push([address,'']);d.owners.push(+value('rep'));d.debt[i]=0;d.tasks[i]=''
  Object.assign(CRM.profile(i),{brand:{},tiers:{},contact:{name:'',phone,buyer:'',hours:'',address,coords:'',status:2}})
  CRM.directory();CRM.open(i)
 }
 function directory(vendor=false){
  return secondary(vendor?'Добавить поставщика':'Добавить контрагента','Studio.partner('+vendor+')')+
   partners.map((x,i)=>vendor&&!x.vendor?'':row('Landmark',esc(x.title),esc(x.phone),'Studio.partner('+x.vendor+','+i+')')).join('')
 }
 function book(){if(owner())infoSheet('Контрагенты',directory()+secondary('Добавить поставщика','Studio.partner(true)'))}
 function partner(vendor=false,i=-1,save=false){
  if(!owner())return
  if(!save){
   infoSheet(vendor?'Поставщик':'Контрагент',field('title','Название')+field('inn','ИНН')+field('phone','Телефон','tel')+field('note','Контактное лицо')+button('Сохранить','Studio.partner('+vendor+','+i+',true)'))
   if(i>=0)for(const k of ['title','inn','phone','note'])$('#ux-'+k).value=partners[i][k]
   return
  }
  const title=value('title'),inn=value('inn')
  if(!valid(title)||inn&&!/^\d{10}(\d{2})?$/.test(inn)||partners.some((p,j)=>j!==i&&p.title===title))return warn('Проверьте уникальность названия и ИНН из 10 или 12 цифр.')
  partners[i<0?partners.length:i]={title,inn,phone:value('phone'),note:value('note'),vendor}
  closePanel();render();book()
 }
 function people(){
  if(!owner())return
  infoSheet('Сотрудники и коды',button('Новый сотрудник','Studio.person()')+'<p>Коды действуют до перезагрузки страницы.</p>'+staff.map((x,i)=>row('Team',esc(x.name),roles[x.role]+' · '+(x.code||'Отключён'),'Studio.access('+i+')')).join('')+h('Команда')+d.reps.concat(d.drivers).map((x,j)=>staff.some(s=>s.person===x)?'':row('Team',esc(x.name),'Создать демо-код','Studio.enroll('+j+')')).join(''))
 }
 function enroll(j){
  if(!owner())return
  const role=j<d.reps.length?0:2,index=role?j-d.reps.length:j,person=(role?d.drivers:d.reps)[index]
  staff.push({person,name:person.name,role,index});access(staff.length-1,1)
 }
 function person(save=false){
  if(!owner())return
  if(!save)return infoSheet('Новый сотрудник',field('name','Имя и фамилия')+selectBox('ux-role','Роль',[[0,roles[0]],[2,roles[2]]],0)+button('Создать и выдать код','Studio.person(true)'))
  const name=value('name'),role=+value('role')
  if(!valid(name)||[...d.reps,...d.drivers].some(x=>x.name===name))return warn('Укажите уникальное имя сотрудника.')
  const list=role?d.drivers:d.reps,index=list.length
  list.push(role?{name,phone:''}:{name,routes:[[],[]],target:5,active:null,monthPlan:360000})
  Fin.addWorker({name,id:(role?200:100)+index})
  enroll(role?d.reps.length+index:index)
 }
 function access(i,op=0){
  if(!owner())return
  const x=staff[i]
  if(op===1)do{x.code=String(100000000+crypto.getRandomValues(new Uint32Array(1))[0]%900000000)}while(staff.some(y=>x!==y&&x.code===y.code))
  if(op===2)x.code=''
  infoSheet(esc(x.name),wrap('<strong>'+ (x.code?x.code.match(/.../g).join(' '):'Доступ по коду отключён')+'</strong>')+button('Новый код','Studio.access('+i+',1)')+(x.code?secondary('Отключить код','Studio.access('+i+',2)'):'')+secondary('Все сотрудники','Studio.people()'))
 }
 function login(save=false){
  if(signedIn)return
  if(!save)return infoSheet('Демо-код',field('code','9 цифр','tel')+button('Войти','Studio.login(true)'))
  const x=staff.find(s=>s.code&&s.code===value('code').replace(/\D/g,''))
  if(!x)return warn('Код не найден или отключён.')
  enterAs(x.role,x.index)
 }
 const archiveLink=()=>row('ClipboardList','Архив документов','Записей · '+hidden.size,'Studio.archive()')
 const archiveButton=(id,title)=>secondary(hidden.has(id)?'Восстановить':'В архив','Studio.move('+id+')').replace('<button','<button data-doc="'+esc(title)+'"')
 function archive(){
  if(owner())infoSheet('Архив документов','<p>Архивирование не меняет остатки и расчёты.</p>'+([...hidden].map(([id,title])=>row('ClipboardList','№ '+id,esc(title),'Stock.trace('+id+')')).join('')||wrap('Архив пуст')))
 }
 async function move(id){
  if(!owner())return
  const title=document.querySelector('.page-current [data-doc]')?.dataset.doc
  if(hidden.has(id))hidden.delete(id)
  else if(await dialog('Переместить документ № '+id+' в архив? Проводки сохранятся.','confirm'))hidden.set(id,title||'Документ')
  else return
  go(2)
 }
 const photo=()=>'<label class="photo-choice">+ Выбрать фото товара<input type="file" accept="image/jpeg,image/png,image/webp" id="ux-photo" onchange="Studio.preview(this)"></label><div id="ux-preview"></div>'
 function preview(el){
  const file=el.files[0],box=$('#ux-preview')
  box.replaceChildren();delete el.dataset.url
  if(!file)return
  if(file.size>8*1024*1024||!/^image\/(jpeg|png|webp)$/.test(file.type)){el.value='';return warn('Выберите JPEG, PNG или WebP до 8 МБ.')}
  const img=new Image();img.src=URL.createObjectURL(file);urls.add(img.src);el.dataset.url=img.src;box.append(img)
 }
 const image=()=>$('#ux-photo')?.dataset.url
 function replacePhoto(i,save=false){
  if(!owner())return
  if(!save)return infoSheet('Фото товара',photo()+button('Сохранить','Studio.replacePhoto('+i+',true)'))
  if(!image())return warn('Выберите фото.')
  products[i].preview=image();closePanel();render()
 }
 return {reset,home,side,tools,staff,stores,shop,book,partner,partners:directory,vendors:()=>partners.filter(p=>p.vendor).map(p=>p.title),people,person,enroll,access,login,archiveLink,archiveButton,hidden,archive,move,photo,preview,image,replacePhoto,warn,confirm:m=>dialog(m,'confirm'),prompt:m=>dialog(m,'prompt')}
})()
// Observe the actual visible cards, including lazy pages, sheets and expanded rows.
document.addEventListener('DOMContentLoaded',()=>{
 const cards='.role-summary>button,.role-links h2,.role-main,.pulse>button,.page-title,.group-list>.row,.hub-groups h2,.box,.row,.sw-order,.reptile,.hero,.focus-card,.wh-card,.stock-image,.repdesk>small,.screen h2,.btn,.panel-inner label,.screen label,.inv-pair,.profile-identity,.screen input[type=search],.panel-inner input[type=search],.panel-head,.welcome .brand,.welcome h1'
 const values='strong,b,.wl-value,.metric b,.reptile em,.inv-line>span,.hero span,output,.focus-card h2'
 const selector=cards+','+values
 const pending=new Map(),seen=new WeakSet(),running=new Map()
 if(!window.IntersectionObserver||!Element.prototype.animate)return
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const format=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:0})
 function counter(el){
  if(el.childElementCount||el.closest('input,textarea,select,[contenteditable],.panel-head,.page-title'))return
  const text=el.textContent.trim()
  const m=text.match(/^([−+-]?)(\d[\d \u00a0\u202f]*?)(?:[,.](\d{1,2}))?\s*(₽|%|шт\.?|кг|км|л|м³|заказов|точек)?$/u)
  if(!m||(!m[4]&&!el.matches('strong,em,output,.wl-value,.inv-line b,.metric b')))return
  const amount=Number(m[2].replace(/\s/g,'')+'.'+(m[3]||'0'))
  if(!amount||!Number.isFinite(amount))return
  const decimals=m[3]?.length||0,scale=10**decimals
  const suffix=m[4]?(m[4]==='%'?'':' ')+m[4]:''
  return {text,draw:p=>{
   const n=Math.floor(amount*scale*p)
   return (n?m[1]:'')+format.format(Math.floor(n/scale))+(decimals?','+String(n%scale).padStart(decimals,'0'):'')+suffix
  }}
 }
 function clear(el){
  el.removeAttribute('data-wl-count')
  el.style.removeProperty('--count-ink')
  running.delete(el)
 }
 let frame=0
 function tick(now){
  frame=0
  for(const [el,c] of running){
   const t=Math.max(0,(now-c.start)/1250)
   if(t>=1||!el.isConnected||reduced.matches||el.textContent.trim()!==c.text){clear(el);continue}
   el.dataset.wlCount=c.draw(1-(1-t)**2.4)
  }
  if(running.size)frame=requestAnimationFrame(tick)
 }
 const observer=new IntersectionObserver(entries=>{
  let order=0
  const delays=new Map()
  for(const e of entries){
   const el=e.target,item=pending.get(el)
   if(!item||!e.isIntersecting||!e.intersectionRect.height)continue
   observer.unobserve(el);pending.delete(el)
   el.classList.remove('wl-await')
   if(!el.isConnected||reduced.matches)continue
   const parent=el.parentElement?.closest(cards)
   const delay=item.block?Math.min(order++,7)*58:delays.get(parent)||0
   if(item.block){
    delays.set(el,delay)
    el.animate([{opacity:0,transform:'translate3d(0,32px,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],{duration:720,delay,easing:'cubic-bezier(.19,.74,.27,1)',fill:'backwards'})
   }
   if(item.count){
    el.style.setProperty('--count-ink',getComputedStyle(el).color)
    el.dataset.wlCount=item.count.draw(0)
    running.set(el,{...item.count,start:performance.now()+delay+85})
    if(!frame)frame=requestAnimationFrame(tick)
   }
  }
 },{threshold:0})
 function track(el){
  if(seen.has(el)||!el.closest('.screen,.panel-inner,.welcome')||el.closest('.sw-tools,.action-dock'))return
  seen.add(el)
  const count=el.matches(values)?counter(el):null
  const parent=el.parentElement?.closest(cards)
  const block=el.matches(cards)&&(!parent||parent.matches('details')&&el.closest('.disclosure-body'))
  if(!block&&!count)return
  if(block)el.classList.add('wl-await')
  pending.set(el,{block,count});observer.observe(el)
 }
 function scan(n){
  if(n.nodeType!==1||reduced.matches)return
  if(n.matches(selector))track(n)
  n.querySelectorAll(selector).forEach(track)
 }
 new MutationObserver(records=>{
  for(const r of records)r.addedNodes.forEach(scan)
  for(const el of pending.keys())if(!el.isConnected){
   observer.unobserve(el);pending.delete(el);seen.delete(el);el.classList.remove('wl-await')
  }
 }).observe(document.body,{subtree:true,childList:true})
 reduced.addEventListener?.('change',()=>{
  if(!reduced.matches)return
  observer.disconnect()
  for(const el of pending.keys())el.classList.remove('wl-await')
  pending.clear()
  for(const el of running.keys())clear(el)
 })
 // iOS may resume the same document without loading any resources.
 let backgrounded=document.hidden
 function resume(){
  if(!backgrounded||document.hidden)return
  backgrounded=false
  if(reduced.matches)return
  const root=document.querySelector('dialog[open] .panel-inner')||document.querySelector('.page-current .screen,.welcome')
  if(!root)return
  for(const el of root.querySelectorAll(selector)){
   if(running.has(el))clear(el)
   seen.delete(el)
  }
  scan(root)
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)backgrounded=true
  else resume()
 })
 window.addEventListener('pagehide',()=>{backgrounded=true})
 window.addEventListener('pageshow',resume)
 scan(document.body)
})
Studio.trend=function(sales,days,start){
 const width=Math.ceil(days/7),count=Math.ceil(days/width)
 const buckets=Array(count).fill(0)
 for(const {o,revenue} of sales){
  const i=Math.floor(((o.shipDate||o.created)-start)/(86400000*width))
  if(i>=0&&i<count)buckets[i]+=revenue/100
 }
 const max=Math.max(1,...buckets)
 const label=i=>new Date(start+Math.round(i*width)*86400000).toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'})
 return wrap('<b>Выручка по отгрузкам</b><p class="trend-read" aria-live="polite">'+(sales.length?'Всего · '+rub(sum(buckets)):'Нет отгрузок за период')+'</p><div class="trend">'+buckets.map((n,i)=>{
  const caption=label(i)+(width>1?' – '+label(Math.min(i+1-1/width,(days-1)/width)):'')+' · '+rub(n)
  return '<button aria-label="'+caption+'" onclick="Studio.inspect(this)"><i style="height:'+Math.max(2,78*n/max)+'%"></i><small>'+label(i)+'</small></button>'
 }).join('')+'</div>')
}
Studio.inspect=el=>{
 const plot=el.parentElement
 for(const b of plot.children)b.setAttribute('aria-pressed',String(el===b))
 plot.previousElementSibling.textContent=el.getAttribute('aria-label')
}

// Role-specific summaries share the same list, progress and action controls.
Studio.workspace=function(sections){
 const r=d.r
 const titles=['Мой день','Склад','Мои рейсы','Отдел продаж','Закупки','','Бухгалтерия']
 const card=(k,label,value,caption,act,ratio)=>button('<span class="role-label">'+icon(k)+esc(label)+icon('ChevronRight')+'</span><strong>'+esc(value)+'</strong>'+(ratio==null?'':'<progress max="1" value="'+Math.max(0,Math.min(1,ratio))+'"></progress>')+'<small>'+esc(caption)+'</small>',act,'role-main')
 const stat=(label,n,a)=>button('<small>'+label+'</small><b>'+esc(n)+'</b>',a,'role-stat')
 let top='',stats=''
 if(r===0){
  const pts=d.routes[0],left=pts.filter(i=>!doneAt(i)),i=d.active??left[0]
  top=card('MapPin',d.active!=null?'Визит продолжается':i!=null?'Следующая точка':'Маршрут',i!=null?shops[i]:pts.length?'Визиты завершены':'Нет точек на сегодня',i!=null?addr[i]:'Открыть план визитов',i!=null?'openItem(1,'+i+')':'go(1)',pts.length?(pts.length-left.length)/pts.length:null)
  stats=stat('Посещено',pts.length-left.length+' из '+pts.length,'go(1)')+stat('Задачи',myTasks().length,'go(7)')
 }
 if(r===1){
  const ready=d.orders.filter(o=>o.s===8),free=d.orders.filter(o=>o.s===0)
  top=ready.length?card('ClipboardList','На проверке · '+ready.length,'Заказ № '+ready[0].id,shops[ready[0].i],'openItem(2,'+ready[0].id+')'):card('Boxes','Сборка',free.length?'В резерве · '+free.length:'Очередь свободна',free.length?'Выбрать заказы для сборки':'Открыть сводку склада',free.length?'ordersAt(0)':'go(0)')
  stats=stat('В резерве',free.length,'ordersAt(0)')+stat('На проверке',ready.length,'ordersAt(8)')
 }
 if(r===2){
  const trips=d.trips.filter(t=>t.driver===d.driver),t=running()||trips.filter(t=>t.phase==='sent'&&!t.end).sort((a,b)=>a.date-b.date)[0]
  if(t){
   const stops=t.route||[],left=pending(t),i=t.start?stops.find(j=>left.some(o=>o.i===j)):stops[0]
   const count=cargo(t).length
   top=card('Truck',titleOf(t)+' · '+phase(t),i!=null?shops[i]:t.name,i!=null?addr[i]:t.truck,'go(0)',t.start&&count?(count-left.length)/count:null)
  }else top=card('Truck','Назначения','Нет активных рейсов','Открыть историю доставок','go(1)')
  stats=stat('Завершено рейсов',trips.filter(t=>t.end).length,'go(1)')+stat('На руках',Fin.onHand(),'go(2)')
 }
 if(r===3){
  const plan=sum(d.reps.map(p=>p.monthPlan)),actual=sum(d.orders.map(saleValue))
  top=card('Percent','Отгрузки за 30 дней',rub(actual),plan?planPercent(actual,plan)+' плана · '+rub(plan):'План не задан','go(0)',plan?actual/plan:null)
  stats=stat('Не доставлено',d.orders.filter(o=>o.s===5).length,'jump(8,6)')+stat('Осталось посетить',d.reps.flatMap(p=>p.routes[0]).filter(i=>!doneAt(i)).length,'jump(2,1)')
 }
 if(r===4){
  const x=Stock.summary()
  top=card('Package','К закупке',x.need+' поз.','Рекомендации по спросу и остаткам','Stock.reports()')
  stats=stat('Ожидаются',x.wait,"Stock.showBuys('wait')")+stat('Без продаж · 30 дней',x.slow,"Stock.reports('slow')")
 }
 if(r===6){
  const [cash,late,heldCash]=Fin.snapshot()
  top=card('Wallet','На счетах и в кассах',cash,'Кассы, счета и операции','go(5)')
  stats=stat('Просрочено',late,'go(6)')+stat('У сотрудников',heldCash,'Fin.homeSheet()')
 }
 const actions=[
  [['Визиты','go(1)'],['Принять оплату','repChoose(0)']],
  [['Выбрать заказы','go(1)'],['Рейсы','go(2)']],
  [['Мои рейсы','go(0)'],['Сдача денег','go(2)']],
  [['Продажи','go(3)'],['Команда','go(1)']],
  [['Новая закупка','Stock.create()'],['Черновики',"Stock.showBuys('draft')"]],
  [],
  [['Принять оплату','Fin.pickClient()'],['Проверить · '+Fin.reviewCount(),'Fin.homeSheet()']]
 ][r]
 const links=sections.map(([title,items])=>'<section>'+h(title)+'<div class="group-list">'+items.map(([a,k,label,sub,n])=>row(k,label,sub+(n!=null?' · '+n:''),typeof a==='number'?'go('+a+')':a)).join('')+'</div></section>').join('')
 return '<div class="role-hub">'+pageTitle(titles[r],esc(names[r])+' · '+dateLabel(stamp()))+'<div class="role-summary">'+top+stats+'</div><div class="role-actions">'+actions.map(([label,action],i)=>button(label,action,i?'btn alt':'btn')).join('')+'</div><div class="role-links">'+links+'</div></div>'
}
