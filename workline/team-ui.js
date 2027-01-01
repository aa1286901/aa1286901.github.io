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
  if(!owner())return
  const dest=[[10,'Главная','House'],[4,'Обзор','Wallet'],[6,'Расчёты','Landmark'],[7,'Отчёты','Percent'],[0,'Закупки','Truck'],[1,'Товары','Boxes'],[2,'Документы','ClipboardList'],[13,'Магазины','Store'],[12,'Сервис','RotateCcw'],[11,'Логистика','MapPin'],[3,'Профиль','UserRound']]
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
// Keep amounts exact for screen readers, printing and copying. Animate only their visual entrance.
document.addEventListener('DOMContentLoaded',()=>{
 const seen=new WeakSet()
 const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(!isIntersecting)continue
   observer.unobserve(target)
   if(motionOK())target.animate([{opacity:.12,translate:'0 7px',filter:'blur(3px)'},{opacity:1,translate:'0 0',filter:'blur(0)'}],{duration:410,easing:'cubic-bezier(.17,.88,.22,1)'})
  }
 })
 const detect=n=>{
  if(n.nodeType!==1)return
  for(const el of [n,...n.querySelectorAll('strong,b,.wl-value,span')]){
   if(el.children.length||seen.has(el)||!/[0-9].*(₽|%|шт\.|кг)|^\d+$/.test(el.textContent)||!el.closest('.screen,dialog'))continue
   seen.add(el);observer.observe(el)
  }
 }
 new MutationObserver(records=>records.forEach(r=>{
  r.addedNodes.forEach(detect)
  r.removedNodes.forEach(n=>{if(n.nodeType===1)for(const el of [n,...n.querySelectorAll('strong,b,.wl-value,span')])observer.unobserve(el)})
 })).observe(document.body,{subtree:true,childList:true})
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
