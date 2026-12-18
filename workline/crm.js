/* WorkLine demo CRM; no external data, storage or money movement. */
const CRM=(()=>{
 const writable=()=>[3,5,6].includes(d.r)
 const rep=i=>d.r===0&&ownerOf(i)===d.rep
 const valid=i=>Number.isInteger(i)&&i>=0&&i<shops.length
 const can=i=>valid(i)&&(writable()||rep(i))
 const profile=i=>(d.crm??={})[i]??={type:0,discount:0,prices:{},limit:null,days:14,items:[],cases:[]}
 const kinds=['Без специальной цены','Оптовая −5%','Партнёрская −10%']
 const label=(title,id,v='',type='text')=>'<label>'+title+'<input type="'+type+'" maxlength="160" id="crm-'+id+'" value="'+esc(v)+'"></label>'
 const get=id=>$('#crm-'+id)?.value?.trim()||''
 const act=(title,code,alt=false)=>button(title,'CRM.'+code,alt?'btn alt':'btn')
 const sheet=(title,html)=>infoSheet(title,'<div class="inventory crm">'+html+'</div>')
 const integer=(s,max)=>/^\d+$/.test(s)&&Number(s)<=max
 const base=i=>price(i)
 const money=n=>Math.round(n*100)/100
 const cost=(i,sku)=>{
  const p=profile(i),b=base(sku),min=Math.ceil(b*.8),def=Math.round(b*(1-(p.type*.05+p.discount/100)))
  return Math.max(min,p.prices[sku]??def)
 }
 const labels={task:'Задача',visit:'Запланированный визит',call:'Звонок',message:'Сообщение',sale:'Повторная продажа'}
 const todo=x=>['task','visit'].includes(x.kind)&&!x.done
 const sorts=(a,b)=>a.due.localeCompare(b.due)||a.id-b.id
 const cases={return:'Возврат',exchange:'Обмен',claim:'Рекламация'}
 const today=()=>dayKey(stamp())
 const dateOK=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
 const settings=i=>[0,1,2].map(n=>[n,kinds[n]])
 const available=i=>Math.max(0,money(profile(i).limit-d.debt[i]-pipeline(i)))
 const pipeline=i=>d.orders.filter(o=>o.i===i&&![4,5,12].includes(o.s)&&!shipped(o)&&o.credit).reduce((a,o)=>a+total(o),0)
 function check(i,units){
  const p=profile(i)
  if(p.limit===null)return {ok:false,why:'Отсрочка не включена для клиента'}
  if(Fin.overdue(i)>0)return {ok:false,why:'Есть просроченный долг'}
  const n=money(units.reduce((a,x,j)=>a+x*cost(i,j),0))
  return n<=available(i)?{ok:true,days:p.days}:{ok:false,why:'Доступно по лимиту: '+rub(available(i))}
 }
 function card(i){
  if(!can(i))return ''
  const p=profile(i),next=p.items.filter(todo).sort(sorts)[0]
  return row('ClipboardList','Клиент и условия',next?labels[next.kind]+' · '+esc(next.text):p.limit===null?'Прайс, история и обращения':'Доступно по отсрочке · '+rub(available(i)),'CRM.open('+i+')')
 }
 function open(i){
  if(!can(i))return
  const p=profile(i),active=p.items.filter(todo).sort(sorts)
  const acts=p.items.filter(x=>!todo(x)).map(x=>({...x,title:labels[x.kind]}))
  const visits=d.visits.filter(v=>v.i===i).slice(0,25).map(v=>({text:v.text,at:v.date?dayKey(v.date):today(),title:'Визит'}))
  const orders=d.orders.filter(o=>o.i===i&&(writable()||o.rep===d.rep))
  sheet(esc(shops[i]),
   wrap('<b>'+kinds[p.type]+(p.discount?' · скидка '+p.discount+'%':'')+'</b><p>'+(p.limit===null?'Отсрочка выключена':rub(available(i))+' доступно из '+rub(p.limit)+' · '+p.days+' дн.')+'</p>'+
    (writable()?act('Настроить условия','edit('+i+')',true):'')+act('Открыть прайс','prices('+i+')',true))+
   h('Задачи и визиты')+(active.map(x=>todoRow(i,x)).join('')||'<p>Нет открытых задач</p>')+
   act('Добавить задачу или контакт','add('+i+')')+
   disclosure('История взаимодействий',acts.concat(visits).sort((a,b)=>b.at.localeCompare(a.at)).slice(0,35).map(x=>wrap('<b>'+esc(x.title)+'</b><p>'+esc(x.at)+' · '+esc(x.text)+'</p>')).join('')||'<p>История пока пуста</p>')+
   disclosure('Продажи и повторные заказы',orders.slice(0,20).map(o=>wrap('<b>№ '+o.id+' · '+rub(total(o))+'</b>'+ (rep(i)?act('Повторить заказ','repeat('+i+','+o.id+')',true):'')+(o.s===4?act('Обращение по заказу','newCase('+o.id+')',true):''))).join('')||'<p>Нет заказов</p>')+
   h('Обращения')+(p.cases.map(x=>caseRow(i,x)).join('')||'<p>Нет возвратов, обменов и рекламаций</p>'))
 }
 function todoRow(i,x){
  const done='CRM.finish('+i+','+x.id+')'
  const edit='CRM.open('+i+')'
  const subtitle=labels[x.kind]+' · '+x.due+(x.due<today()?' · Просрочено':'')
  return swRow(row('Clock',esc(x.text),subtitle,edit),swMain('Выполнено',done,'Check'),'',true)+act('Отметить выполненным','finish('+i+','+x.id+')',true)
 }
 function upcoming(){
  if(![0,3].includes(d.r))return ''
  const rows=shops.flatMap((_,i)=>can(i)?profile(i).items.filter(todo).map(x=>({i,x})):[]).sort((a,b)=>sorts(a.x,b.x))
  return rows.length?disclosure('Задачи и план визитов · '+rows.length,rows.slice(0,20).map(({i,x})=>row('Store',esc(shops[i]),labels[x.kind]+' · '+x.due+' · '+esc(x.text),'CRM.open('+i+')')).join('')):''
 }
 function edit(i,save=false){
  if(!can(i)||!writable())return
  const p=profile(i)
  if(!save)return sheet('Условия клиента',selectBox('crm-type','Прайс',settings(i),p.type)+label('Дополнительная скидка, %','discount',p.discount,'number')+'<p>Индивидуальная цена товара важнее цены прайса и скидки. Действует минимальная цена.</p>'+
    '<label><input id="crm-on" type="checkbox" '+(p.limit!==null?'checked':'')+'> Разрешить заказы с отсрочкой</label>'+
    label('Кредитный лимит, ₽','limit',p.limit??'','number')+label('Срок отсрочки, дней','days',p.days,'number')+
    '<p>Просроченный долг блокирует новые заказы с отсрочкой. Обычные продажи не блокируются.</p>'+act('Сохранить','edit('+i+',true)'))
  const on=$('#crm-on').checked,limit=get('limit'),days=get('days'),type=+get('type'),discount=get('discount')
  if(!kinds[type]||!integer(discount,20)||on&&(!integer(limit,100000000)||+limit<1||!integer(days,999)))return alert('Проверьте лимит и срок')
  Object.assign(p,{type,discount:+discount,limit:on?+limit:null,days:on?+days:p.days})
  return open(i)
 }
 function prices(i){
  if(!can(i))return
  sheet('Прайс · '+esc(shops[i]),'<p>'+kinds[profile(i).type]+' · скидка '+profile(i).discount+'% · '+products.length+' позиций</p>'+products.map((p,j)=>{
   const display=profile(i).prices[j]!==undefined?'Индивидуальная цена':'Базовая '+rub(base(j))
   return writable()?swRow(row('Package',esc(p.name),display,'CRM.override('+i+','+j+')',rub(cost(i,j))),swMain('Цена','CRM.override('+i+','+j+')','Package'),'',true):wrap('<b>'+esc(p.name)+'</b><p>'+rub(cost(i,j))+'</p>')
  }).join('')+act('К карточке','open('+i+')',true))
 }
 function override(i,j,save=false){
  if(!can(i)||!writable()||!products[j])return
  const p=profile(i),min=Math.ceil(base(j)*.8)
  if(!save)return sheet(esc(products[j].name),'<p>Демо-минимум: '+rub(min)+'. Пустое поле возвращает цену прайса.</p>'+label('Индивидуальная цена, ₽','price',p.prices[j]??'','number')+act('Сохранить','override('+i+','+j+',true)'))
  const n=get('price')
  if(n&&(!integer(n,10000000)||+n<min))return alert('Цена не может быть ниже '+rub(min))
  if(n)p.prices[j]=+n;else delete p.prices[j]
  return prices(i)
 }
 function add(i,save=false){
  if(!can(i))return
  if(!save)return sheet('Запись о клиенте',selectBox('crm-kind','Тип',Object.entries(labels),'task')+label('Описание','text')+label('Дата задачи или визита','due',today(),'date')+act('Сохранить','add('+i+',true)'))
  const kind=get('kind'),msg=get('text'),due=get('due')
  if(!Object.hasOwn(labels,kind)||!msg||['task','visit'].includes(kind)&&!dateOK(due))return alert('Введите описание и дату задачи')
  const a=profile(i).items
  a.unshift({id:(a[0]?.id||0)+1,kind,text:msg,at:today(),due,done:false})
  return open(i)
 }
 function finish(i,id){
  if(!can(i))return
  const x=profile(i).items.find(x=>x.id===id&&todo(x))
  if(x){x.done=true;x.at=today()}
  return open(i)
 }
 function repeat(i,id){
  const o=byId(id)
  if(!rep(i)||o?.i!==i||o.rep!==d.rep)return
  const a=profile(i).items
 a.unshift({id:(a[0]?.id||0)+1,kind:'sale',text:'Повтор заказа № '+id+' · открыт черновик',at:today(),due:'',done:true})
 closePanel();idx=i;startOrder(o.q)
 }
 function orderLink(o){return o.s===4&&can(o.i)?act('Возврат, обмен или рекламация','newCase('+o.id+')',true):''}
 function newCase(id,save=false){
  const o=byId(id)
  if(o?.s!==4||!can(o.i))return
  const p=profile(o.i)
  const left=j=>Math.max(0,netQuantity(o,j)-p.cases.filter(x=>x.order===id&&x.state==='new'&&['return','exchange'].includes(x.kind)&&x.sku===j).reduce((a,x)=>a+x.qty,0))
  if(!save)return sheet('Обращение · заказ № '+id,selectBox('crm-case','Тип',Object.entries(cases),'return')+
   selectBox('crm-sku','Товар',o.q.flatMap((n,j)=>n?[[j,products[j].name+' · доступно '+left(j)]]:[]),o.q.findIndex(Boolean))+label('Количество, шт.','qty',1,'number')+label('Причина','why')+act('Зарегистрировать','newCase('+id+',true)'))
  const kind=get('case'),j=+get('sku'),n=get('qty'),why=get('why')
  if(!Object.hasOwn(cases,kind)||!integer(n,netQuantity(o,j))||+n<1||['return','exchange'].includes(kind)&&+n>left(j)||!why)return alert('Укажите товар, доступное количество и причину')
  const changelog=p.cases
  changelog.unshift({id:(changelog[0]?.id||0)+1,order:id,kind,sku:j,qty:+n,why,at:today(),state:'new'})
  log(cases[kind]+' · зарегистрировано '+n+' шт.',o)
  return open(o.i)
 }
 function caseRow(i,x){
  const status=x.state==='done'?'Завершено':x.state==='reject'?'Отклонено':'На проверке'
  const f='caseView('+i+','+x.id+')'
  return swRow(row('ClipboardList',cases[x.kind]+' · № '+x.order,status+' · '+esc(products[x.sku].name)+' · '+x.qty+' шт.','CRM.'+f),swMain('Карточка','CRM.'+f,'ClipboardList'),'',true)
 }
 function caseView(i,id){
  if(!can(i))return
  const x=profile(i).cases.find(x=>x.id===id)
  if(!x)return
  sheet(cases[x.kind],wrap('<b>Заказ № '+x.order+' · '+x.qty+' шт.</b><p>'+esc(products[x.sku].name)+'</p><p>'+esc(x.why)+'</p>')+
   (x.state==='new'&&writable()?label(x.kind!=='claim'?'Решение / состояние товара':'Решение по обращению','decision')+
    (x.kind!=='claim'?'<label><input id="crm-good" type="checkbox"> Товар годен и принят на склад</label><p>Долг уменьшится по накладной, переплата станет авансом. Деньги из кассы автоматически не выдаются.</p>'+(x.kind==='exchange'?'<p>Будет создан связанный заказ на замену того же товара по цене исходной накладной, без разницы в цене. Склад должен подтвердить остаток.</p>':''):'<p>Записывается решение по рекламации без движения товара и денег.</p>')+
    act(x.kind==='return'?'Провести возврат':x.kind==='exchange'?'Провести обмен':'Закрыть обращение','resolve('+i+','+id+',true)')+act('Отклонить','resolve('+i+','+id+',false)',true):
    '<p>'+esc(x.decision||'Ожидает решения')+'</p>'+(x.replacement?'<p>Заказ на замену № '+x.replacement+'</p>':''))+(x.kind==='return'&&x.state==='done'&&[5,6].includes(d.r)?'<p>Возвращено деньгами: '+rub((x.refunded||0)/100)+'</p>'+button('Оформить возврат денег','Fin.refundCustomer('+i+','+id+')','btn alt'):'')+act('К карточке','open('+i+')',true))
 }
 function resolve(i,id,ok){
  if(!can(i)||!writable())return
  const x=profile(i).cases.find(x=>x.id===id),decision=get('decision')
  if(x?.state!=='new'||!decision)return alert('Укажите решение')
  const o=byId(x.order)
  if(ok&&['return','exchange'].includes(x.kind)){
   if(o?.s!==4||netQuantity(o,x.sku)<x.qty)return alert('Количество превышает отгрузку')
   if(!confirm('Провести '+(x.kind==='exchange'?'обмен':'возврат')+' по заказу № '+x.order+'?'))return
   if($('#crm-good').checked){Stock.customerReturn(o,x.sku,x.qty);o.restocked??={};o.restocked[x.sku]=(o.restocked[x.sku]||0)+x.qty}
   o.returned??=o.q.map(()=>0)
   o.returned[x.sku]=(o.returned[x.sku]||0)+x.qty
   Fin.sync(o)
   if(x.kind==='exchange'){
    const id=Math.max(...d.orders.map(z=>z.id))+1
    const replacement={id,i,rep:o.rep,today:true,created:stamp(),rates:[],prices:products.map((_,j)=>orderPrice(o,j)),q:products.map((_,j)=>j===x.sku?x.qty:0),
      picked:[],boxes:0,s:11,exchangeSource:o.id,events:[time()+' · Замена по заказу № '+o.id]}
    d.orders.unshift(replacement)
    x.replacement=id
    log('Замена · заказ № '+id,o)
   }
  }
  x.state=ok?'done':'reject';x.decision=decision
  log(cases[x.kind]+' · '+(ok?'завершено':'отклонено')+' · '+decision,o)
  return open(i)
 }
 return {upcoming,profile,cost,check,card,open,edit,prices,override,add,finish,repeat,orderLink,newCase,caseView,resolve}
})()
