/* WorkLine demo CRM; no external data, storage or money movement. */
const CRM=(()=>{
 const writable=()=>[3,5,6].includes(d.r)
 const rep=i=>d.r===0&&ownerOf(i)===d.rep
 const valid=i=>Number.isInteger(i)&&i>=0&&i<shops.length
 const can=i=>valid(i)&&(writable()||rep(i))
 const profile=i=>(d.crm??={})[i]??={type:0,discount:0,prices:{},limit:null,days:Fin.term(),items:[],cases:[]}
 const label=(title,id,v='',type='text')=>'<label>'+title+'<input type="'+type+'" maxlength="160" id="crm-'+id+'" value="'+esc(v)+'"></label>'
 const get=id=>$('#crm-'+id)?.value?.trim()||''
 const act=(title,code,alt=false)=>button(title,'CRM.'+code,alt?'btn alt':'btn')
 const sheet=(title,html)=>infoSheet(title,'<div class="inventory crm">'+html+'</div>')
 const integer=(s,max)=>/^\d+$/.test(s)&&Number(s)<=max
 const base=i=>price(i)
 const money=n=>Math.round(n*100)/100
 const labels={promise:'Обещанный платёж',task:'Задача',visit:'Запланированный визит',call:'Звонок',message:'Сообщение',sale:'Повторная продажа'}
 const todo=x=>['task','visit','promise'].includes(x.kind)&&!x.done
 const sorts=(a,b)=>a.due.localeCompare(b.due)||a.id-b.id
 const cases={return:'Возврат',exchange:'Обмен',claim:'Рекламация'}
 const today=()=>dayKey(stamp())
 const dateOK=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
 function check(i,units){
  const p=profile(i)
  if(limit(i)===null)return {ok:false,why:'Отсрочка не включена для клиента'}
  if(overdue(i))return {ok:false,why:'Есть просроченный долг'}
  const n=money(units.reduce((a,x,j)=>a+x*cost(i,j,x,allowedDraft()?approval.rate:0),0))
  return n<=available(i)?{ok:true,days:p.days}:{ok:false,why:'Доступно по лимиту: '+rub(available(i))}
 }
 function card(i){
  if(!can(i))return ''
  const p=profile(i),next=p.items.filter(todo).sort(sorts)[0]
  return row('ClipboardList','Клиент и условия',next?labels[next.kind]+' · '+esc(next.text):limit(i)===null?'Прайс, история и обращения':'Доступно по отсрочке · '+rub(available(i)),'CRM.open('+i+')')
 }
 function open(i,from='',to=''){
  if(!can(i))return
  const p=profile(i),active=p.items.filter(todo).sort(sorts)
  const acts=p.items.filter(x=>!todo(x)).map(x=>({...x,title:labels[x.kind]}))
  const visits=d.visits.filter(v=>v.i===i).map(v=>({text:v.text,at:v.date?dayKey(v.date):today(),title:'Визит'}))
  const orders=d.orders.filter(o=>o.i===i&&(writable()||o.rep===d.rep))
  sheet(esc(shops[i]),summary(i)+
   wrap('<b>'+esc(namesOf()[p.type])+' −'+state().lists[p.type].rate+'%'+(p.discount?' · скидка '+p.discount+'%':'')+'</b><p>'+(limit(i)===null?'Отсрочка выключена':rub(available(i))+' доступно из '+rub(limit(i))+' · '+p.days+' дн.')+'</p>'+
    (writable()?act('Настроить условия','edit('+i+')',true)+nav('Скидки по брендам','rules('+i+')')+nav('История условий','historyLog('+i+')'):'')+act('Открыть прайс','prices('+i+')',true))+
   h('Задачи и визиты')+(active.map(x=>todoRow(i,x)).join('')||'<p>Нет открытых задач</p>')+
   act('Добавить задачу или контакт','plan('+i+')')+
   disclosure('История взаимодействий',label('От','from',from,'date')+label('До','to',to,'date')+nav('Применить период','period('+i+')')+(acts.concat(visits).filter(x=>(!from||x.at>=from)&&(!to||x.at<=to)).sort((a,b)=>b.at.localeCompare(a.at)).map(x=>wrap('<b>'+esc(x.title)+'</b><p>'+esc(x.at)+' · '+esc(x.text)+'</p>')).join('')||'<p>История пока пуста</p>'),!!(from||to))+
   disclosure('Продажи и повторные заказы',orders.sort((a,b)=>b.created-a.created).map(o=>wrap('<b>№ '+o.id+' · '+rub(total(o))+'</b>'+ (rep(i)?act('Повторить заказ','repeat('+i+','+o.id+')',true):'')+(o.s===4?act('Обращение по заказу','newCase('+o.id+')',true):''))).join('')||'<p>Нет заказов</p>')+
   h('Обращения')+(p.cases.map(x=>caseRow(i,x)).join('')||'<p>Нет возвратов, обменов и рекламаций</p>'))
 }
 function upcoming(){
  if(![0,3].includes(d.r))return ''
  const rows=shops.flatMap((_,i)=>can(i)?profile(i).items.filter(todo).map(x=>({i,x})):[]).sort((a,b)=>sorts(a.x,b.x))
  return rows.length?disclosure('Задачи и план визитов · '+rows.length,rows.map(({i,x})=>row('Store',esc(shops[i]),labels[x.kind]+' · '+x.due+' · '+esc(x.text),'CRM.open('+i+')')).join('')):''
 }
 function edit(i,save=false){
  if(!can(i)||!writable())return
  const p=profile(i)
  if(!save)return sheet('Условия клиента',selectBox('crm-type','Прайс',namesOf().map((n,j)=>[j,n+' −'+state().lists[j].rate+'%']),p.type)+label('Дополнительная скидка, %','discount',p.discount,'number')+'<p>Индивидуальная цена товара важнее цены прайса и скидки. Действует минимальная цена.</p>'+
    '<label><input id="crm-on" type="checkbox" '+(p.limit!==null?'checked':'')+'> Разрешить заказы с отсрочкой</label>'+
    label('Кредитный лимит, ₽','limit',p.limit??'','number')+label('Срок отсрочки, дней','days',p.days,'number')+
    '<p>Просроченный долг блокирует новые заказы с отсрочкой. Остальные заказы требуют оплаты до отгрузки или при получении.</p>'+act('Сохранить','edit('+i+',true)'))
  const on=$('#crm-on').checked,limit=get('limit'),days=get('days'),type=+get('type'),discount=get('discount')
  if(!namesOf()[type]||!integer(discount,20)||on&&(!integer(limit,100000000)||+limit<1||!integer(days,999)))return Studio.warn('Проверьте лимит и срок')
  audit(i,namesOf()[p.type]+' +'+p.discount+'% → '+namesOf()[type]+' +'+discount+'% · лимит '+(on?limit:'выкл.'))
  Object.assign(p,{customTerm:true,type,discount:+discount,limit:on?+limit:null,days:on?+days:p.days});render()
  return open(i)
 }
 function prices(i){
  if(!can(i))return
  sheet('Прайс · '+esc(shops[i]),nav('Поделиться · CSV для Excel','exportList('+i+')')+nav('Печать / PDF','exportList('+i+',true)')+'<input type="search" placeholder="Название товара" oninput="CRM.filterStores(this)">'+'<p>'+esc(namesOf()[profile(i).type])+' · скидка '+profile(i).discount+'% · '+products.length+' позиций</p>'+products.map((p,j)=>{
   const display=profile(i).prices[j]!==undefined?'Индивидуальная цена':'Базовая '+rub(base(j))
   return '<div data-client>'+(writable()?swRow(row('Package',esc(p.name),display,'CRM.override('+i+','+j+')',rub(cost(i,j))),swMain('Цена','CRM.override('+i+','+j+')','Package'),swAction('История','CRM.historyLog('+i+')','Clock'),true):wrap('<b>'+esc(p.name)+'</b><p>'+rub(cost(i,j))+'</p>'))+'</div>'
  }).join('')+act('К карточке','open('+i+')',true))
 }
 function repeat(i,id){
  const o=byId(id)
  if(!rep(i)||o?.i!==i||o.rep!==d.rep)return
  const a=profile(i).items
 a.unshift({id:(a[0]?.id||0)+1,kind:'sale',text:'Повтор заказа № '+id+' · открыт черновик',at:today(),due:'',done:true})
 closePanel();idx=i;startOrder(o.q)
 }
 function orderLink(o){return o.s===4&&can(o.i)?act('Возврат, обмен или рекламация','newCase('+o.id+')',true):''}
const state=()=>d.sales
const staff=()=>roles[d.r]+(d.r===0?' · '+agent().name:'')
const namesOf=()=>state().lists.map(x=>x.name)
const future=n=>dayKey(daysAgo(-n,12))
const pair=(k,v)=>'<div class="crm-pair"><span>'+esc(k)+'</span><b>'+esc(String(v))+'</b></div>'
const pick=(id,title,items,v)=>selectBox('crm-'+id,title,items.map((x,j)=>[j,x]),v)
const nav=(title,code)=>act(title,code,true)
const note=(i,text)=>profile(i).items.unshift({id:++state().seq,kind:'message',at:today(),text:staff()+' · '+text,done:true})
const audit=(i,text)=>{state().history.unshift({i,text,at:nowStr(),who:staff()});if(i>=0)note(i,text)}
const list=(a,fn)=>a.map(fn).join('')||'<p>Нет записей</p>'
const brands=()=>[...new Set(products.map(productBrand))]
const floor=j=>state().min[j]??Math.ceil(price(j)*.8)
function seed(){
 d.sales={seq:500,lists:[{name:'Базовая',rate:0},{name:'Оптовая',rate:5},{name:'Партнёрская',rate:10}],min:{},history:[],requests:[],groups:[],returns:[],exceptions:[]}
 d.crm={}
 shops.forEach((s,i)=>{
 const p=profile(i)
 p.brand={};p.tiers={};p.contact={name:'',phone:'',buyer:'',hours:'',address:addr[i],coords:'',status:2}
 if(i%4===0){p.type=1;p.limit=180000;p.brand.FengBao=5;p.brand.Ruiba=10;p.tiers[0]=[[5,10],[20,15]]}
 if(i%6===1){p.type=2;p.limit=300000;p.days=21;p.customTerm=true}
 if(d.tasks[i])link(i,d.tasks[i])
 })
 for(let r=0;r<d.reps.length;r++){
 let i=d.reps[r].routes[0][0];if(!valid(i))continue
 profile(i).items.push({id:++state().seq,kind:'call',at:future(-2),text:'Обсудили поставку аккумуляторов',done:true},{id:++state().seq,kind:'task',at:future(-1),due:today(),text:'Уточнить остаток аккумуляторов',priority:1,author:'РОП',done:false})
 }
 const samples=d.orders.filter(o=>o.s===4&&o.q.some(Boolean))
 samples.slice(0,6).forEach((o,j)=>{const sku=o.q.findIndex(Boolean);profile(o.i).cases.push({id:++state().seq,order:o.id,kind:['claim','return','exchange'][j%3],sku,swap:sku,qty:1,why:['Не включается','Ошибка комплектации','Повреждение корпуса'][j%3],at:today(),state:j===1?'collect':'new',driver:0,log:['Демо · принято обращение']})})
}
function link(i,text){
 const p=profile(i),x=p.items.find(y=>y.legacy&&!y.done)
 if(x){x.done=true;x.result='Снято или заменено';x.at=today()}
 if(text)p.items.unshift({legacy:true,kind:'task',id:++state().seq,at:today(),due:future(d.reps[ownerOf(i)].routes[1].includes(i)?1:0),text,author:'РОП',priority:1})
 d.tasks[i]=text
}
function schedule(i){
 const p=profile(i),r=d.reps[ownerOf(i)]
 for(let n=0;n<2;n++){
 const a=r.routes[n],needed=p.items.some(x=>todo(x)&&x.kind==='visit'&&x.due===future(n))
 if(needed&&!a.includes(i)){a.push(i);p['auto'+n]=true}
 if(!needed&&p['auto'+n]){if(a.includes(i)&&!ongoing(i)&&!(n===0&&visit(i)))a.splice(a.indexOf(i),1);delete p['auto'+n]}
 }
}
function complete(i,x,result){
 x.done=true;x.at=today();x.result=result;x.text+=' · '+result+' · '+staff()
 if(x.legacy)d.tasks[i]=''
 schedule(i)
}
function visited(i,text){
 if(text==='Визит завершён'||text.startsWith('Без заказа'))profile(i).items.filter(x=>todo(x)&&x.kind==='visit'&&x.due<=today()).forEach(x=>complete(i,x,text))
}
function plan(i,id=0,save=false,kind='task'){
 if(!can(i))return
 const p=profile(i),x=id?p.items.find(y=>y.id===id&&todo(y)):{kind,text:'',due:today(),id:++state().seq,author:staff()}
 if(!x)return
 if(!save)return sheet('План и контакты',pair('Ответственный',d.reps[ownerOf(i)].name)+selectBox('crm-kind','Действие',Object.entries(labels),x.kind)+label('Описание','text',x.text)+label('Дата','due',x.due,'date')+label('Время','clock',x.clock,'time')+pick('priority','Приоритет',['Обычный','Высокий'],x.priority||0)+label('Обещанный платёж, ₽','promise',x.promise||'','number')+act('Сохранить','plan('+i+','+id+',true)'))
 const k=get('kind'),msg=get('text'),due=get('due'),promise=get('promise')
 if(!labels[k]||!msg||!dateOK(due)||k==='promise'&&(!integer(promise,1e9)||!+promise))return Studio.warn('Проверьте описание, дату и сумму обещания')
 if(x.legacy)d.tasks[i]=msg
 Object.assign(x,{kind:k,text:msg,due,at:today(),clock:get('clock'),priority:+get('priority'),promise:k==='promise'?+promise:0,done:!['task','visit','promise'].includes(k)})
 if(!id)p.items.unshift(x)
 if(x.done&&x.legacy)d.tasks[i]=''
 schedule(i);render();open(i)
}
function finish(i,id,save=false){
 if(!can(i))return
 const x=profile(i).items.find(x=>x.id===id&&todo(x));if(!x)return
 if(!save)return sheet('Результат',wrap(esc(x.text))+label('Комментарий','result','Выполнено')+(x.promise?'<p>Закрытие задачи не проводит оплату.</p>':'')+act('Завершить','finish('+i+','+id+',true)')+nav('Изменить или перенести','plan('+i+','+id+')'))
 if(!get('result'))return Studio.warn('Укажите результат')
 complete(i,x,get('result'));render();open(i)
}
function todoRow(i,x){
 const key=i+','+x.id,done='CRM.finish('+key+')',edit='CRM.plan('+key+')'
 return swRow(row('Clock',esc(x.text)+(x.promise?' · '+rub(x.promise):''),(x.priority?'Важно · ':'')+labels[x.kind]+' · '+x.due+' '+(x.clock||'')+(x.due<today()?' · Просрочено':'')+'<br>'+esc(x.author)+' → '+esc(d.reps[ownerOf(i)].name),done),swMain('Готово',done,'Check'),swAction('Перенести',edit,'Clock','sw-change'),true)
}
const group=i=>state().groups.find(g=>g.ids.includes(i))
const members=i=>group(i)?.shared?group(i).ids:[i]
const debt=i=>sum(members(i).map(j=>d.debt[j]))
const limit=i=>group(i)?.shared?group(i).limit:profile(i).limit
const pending=o=>![4,5,12].includes(o.s)&&!shipped(o)
const reserved=(i,skip)=>sum(d.orders.filter(o=>members(i).includes(o.i)&&o!==skip&&pending(o)&&o.credit).map(total))
const available=i=>Math.max(0,money(limit(i)-debt(i)-reserved(i)))
const overdue=i=>members(i).some(j=>Fin.overdue(j)>0)
const modes=['Оплата при получении','Предоплата','Отсрочка']
function checkout(i){
 const p=profile(i)
 return '<div class="inventory crm">'+(approval?pair('Согласовано',approval.type?'Отсрочка':approval.rate+'%'):'')+selectBox('mode','Оплата',modes.map((v,k)=>[k,v]),paymentMode,'paymentMode=+this.value;creditOrder=paymentMode===2;render()')+(paymentMode===2?pair('Доступно · '+p.days+' дн.',rub(available(i)))+(overdue(i)?'<p>Есть просрочка</p>':'')+nav('Запросить исключение','request('+i+',1)'):'')+nav('Запросить скидку','request('+i+',0)')+suggest(i)+'</div>'
}
function gate(orders){
 const prepaid={}
 for(const o of orders){
 if(profile(o.i).contact.status===7)return 'Отгрузка заблокирована · '+shops[o.i]
 if(o.mode===1){prepaid[o.i]=(prepaid[o.i]||0)+total(o);if(prepaid[o.i]>Fin.advanceBalance(o.i))return '№ '+o.id+' · недостаточно подтверждённого аванса'}
 if(o.credit&&(!o.exception||total(o)>o.exception)&&(limit(o.i)==null||overdue(o.i)||debt(o.i)+reserved(o.i,o)+total(o)>limit(o.i)))return '№ '+o.id+' · требуется согласование владельца. Проверьте лимит и просрочку.'
 }
 return ''
}
function request(i,type,save=false){
 if(!rep(i)||i!==idx||!sum(cart))return Studio.warn('Сначала добавьте товары')
 if(!save)return sheet(type?'Разовая отсрочка':'Дополнительная скидка',pair('Сумма',rub(total(draftOrder())))+(type?'':label('Дополнительно, %','rate',2,'number'))+label('Обоснование','reason')+act('Отправить','request('+i+','+type+',true)'))
 const rate=type?0:+get('rate')
 if(!get('reason')||!type&&(!Number.isInteger(rate)||rate<1||rate>20))return Studio.warn('Укажите причину и скидку от 1 до 20%')
 state().requests.unshift({id:++state().seq,i,type,rate,why:get('reason'),q:cart.slice(),rep:d.rep,n:total(draftOrder()),status:0})
 note(i,'Запрос · '+get('reason'));closePanel();notifyWL('Запрос отправлен')
}
function review(id,action=0){
 const x=state().requests.find(y=>y.id===id);if(!x||!can(x.i))return
 const allowed=d.r===5||d.r===3&&!x.type
 if(action===3&&rep(x.i)&&x.status===1&&x.rep===d.rep){closePanel();idx=x.i;startOrder(x.q);approval=x;paymentMode=x.type?2:0;creditOrder=!!x.type;render();return}
 if([1,2].includes(action)&&allowed&&!x.status){x.status=action;audit(x.i,'Запрос № '+id+(action===1?' одобрен':' отклонён'));render();return hub()}
 sheet('Запрос № '+id,pair(shops[x.i],rub(x.n))+wrap(esc(x.why)+' · '+(x.type?'Отсрочка':'Скидка '+x.rate+'%'))+x.q.map((n,j)=>n?pair(products[j].name,n+' шт.'):'').join('')+(!x.status&&allowed?act('Одобрить','review('+id+',1)')+nav('Отклонить','review('+id+',2)'):x.status===1&&rep(x.i)?act('Открыть согласованный заказ','review('+id+',3)'):''))
}
function allowedDraft(){
 return approval&&approval.status===1&&approval.i===idx&&approval.rep===d.rep&&approval.q.every((n,j)=>n===cart[j])
}
function cost(i,j,n=1,extra=0){
 const p=profile(i),rate=p.brand[productBrand(products[j])]??state().lists[p.type].rate
 const tier=Math.max(0,...(p.tiers[j]||[]).filter(([qty])=>qty<=n).map(x=>x[1]))
 return Math.max(floor(j),p.prices[j]??Math.round(price(j)*(100-Math.max(rate,tier)-p.discount-extra)/100))
}
function rules(i,save=false){
 if(!writable())return
 const p=profile(i)
 if(!save)return sheet('Скидки по брендам','<p>Пустое поле оставляет ставку прайса. Для объёма используется большая из двух скидок. Дополнительная скидка суммируется до минимальной цены.</p>'+brands().map((b,j)=>label(b+' · %','brand'+j,p.brand[b]??'','number')).join('')+act('Применить','rules('+i+',true)'))
 const values=brands().map((b,j)=>get('brand'+j))
 if(values.some(v=>v&&!integer(v,100)))return Studio.warn('Введите от 0 до 100')
 const old=JSON.stringify(p.brand);p.brand=Object.fromEntries(brands().flatMap((b,j)=>values[j]?[[b,+values[j]]]:[]));audit(i,old+' → '+JSON.stringify(p.brand));open(i)
}
function tariff(j=-1,save=false){
 if(d.r!==5)return
 const x=state().lists[j]||{name:'',rate:0}
 if(!save)return sheet('Прайс-лист',label('Название','title',x.name)+label('Скидка, %','rate',x.rate,'number')+act('Сохранить','tariff('+j+',true)'))
 const name=get('title'),rate=get('rate')
 if(!name||!integer(rate,100))return Studio.warn('Проверьте название и процент')
 audit(-1,x.name+' '+x.rate+'% → '+name+' '+rate+'%');state().lists[j<0?state().lists.length:j]={name,rate:+rate};render();hub()
}
function override(i,j,save=false){
 if(!writable())return
 const p=profile(i),v=p.prices[j],m=floor(j),tiers=p.tiers[j]||[]
 if(!save)return sheet(esc(products[j].name),pair('Базовая',rub(price(j)))+label('Фиксированная цена, ₽ · пусто для сброса','price',v??'','number')+(d.r===5?label('Минимум для всех точек, ₽','min',m,'number'):pair('Минимум',rub(m)))+'<p>Количество и скидка в процентах. Например 5=10, 20=15. Фиксированная цена имеет приоритет.</p>'+label('Объёмные скидки','tiers',tiers.map(x=>x.join('=')).join(', '))+act('Сохранить','override('+i+','+j+',true)')+nav('История изменений','historyLog('+i+')'))
 const n=get('price'),min=d.r===5?get('min'):String(m),t=get('tiers')?get('tiers').split(',').map(s=>s.trim().split('=')):[]
 if(!integer(min,price(j))||+min<1||n&&(!integer(n,1e8)||+n<+min)||t.some(a=>a.length!==2||!integer(a[0],1e6)||!+a[0]||!integer(a[1],100)))return Studio.warn('Проверьте минимум, цену и пороги')
 if(m!==+min)audit(-1,products[j].name+' · минимум '+m+' → '+min)
 state().min[j]=+min;p.tiers[j]=t.map(a=>a.map(Number));if(n)p.prices[j]=+n;else delete p.prices[j]
 audit(i,products[j].name+' · '+(v??'прайс')+' → '+(n||'прайс')+' · '+JSON.stringify(tiers)+' → '+JSON.stringify(t));prices(i)
}
function historyLog(i){
 if(writable())sheet('История условий',list(state().history.filter(x=>x.i===i||x.i===-1),x=>wrap(esc(x.text)+'<p>'+esc(x.at+' · '+x.who)+'</p>')))
}
function exportList(i,print=false){
 if(!can(i))return
 const rows=[['Товар','Бренд','Цена, ₽','Условия по количеству'],...products.map((p,j)=>[p.name,productBrand(p),cost(i,j),(profile(i).tiers[j]||[]).map(([q])=>q+' шт. — '+cost(i,j,q)+' ₽').join(', ')])]
 if(print){const w=window.open('','_blank');if(!w)return Studio.warn('Разрешите всплывающие окна');w.document.write('<meta charset=utf-8><title>Прайс</title><h2>WorkLine · '+esc(shops[i])+' · '+today()+'</h2><table cellpadding=6>'+rows.map(a=>'<tr>'+a.map(v=>'<td>'+esc(String(v))+'</td>').join('')+'</tr>').join('')+'</table>');w.document.close();w.print();return}
 const file=new File(['\ufeff'+rows.map(a=>a.map(v=>'"'+String(v).replace(/^[=+@-]/,"' $&").replaceAll('"','""')+'"').join(';')).join('\r\n')],shops[i]+'.csv',{type:'text/csv'})
 if(navigator.canShare?.({files:[file]}))return navigator.share({files:[file]}).catch(()=>{})
 const a=document.createElement('a');a.download=file.name;a.href=URL.createObjectURL(file);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
const statuses=['Новый','Потенциальный','Активный','Постоянный','VIP','Засыпающий','Потерянный','Заблокирован']
function contacts(i,save=false){
 if(!can(i))return
 const p=profile(i),c=p.contact
 if(!save)return sheet('Торговая точка',pair('Торговый',d.reps[ownerOf(i)].name)+label('Владелец','name',c.name)+label('Телефон WhatsApp','phone',c.phone,'tel')+label('Закупщик и телефон','buyer',c.buyer)+label('Часы работы','hours',c.hours)+label('Адрес','address',c.address)+label('Координаты · широта, долгота','coords',c.coords)+label('Комментарий','comment',c.comment)+(writable()?pick('status','Статус',statuses,c.status):'')+'<label>Фото точки<input type=file accept="image/*" id=crm-photo></label>'+media(c.photo)+act('Сохранить','contacts('+i+',true)'))
 if(/[<>&"']/.test(get('address'))||!get('address')||get('coords')&&!/^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(get('coords')))return Studio.warn('Проверьте адрес и координаты')
 const photo=file();if(photo===false)return
 for(const k of ['name','phone','buyer','hours','address','coords','comment'])c[k]=get(k)
 if(writable())c.status=+get('status')
 if(photo)c.photo=photo
 if(c.address!==addr[i]||c.coords){addr[i]=c.address;stops[i]=[c.address,c.coords.replace(/\s/g,'')]}
 note(i,'Контакт обновлён');render();open(i)
}
function network(i,save=false){
 if(!writable())return
 const g=group(i)
 if(!save)return sheet('Сеть магазинов',label('Владелец сети','owner',g?.name||'')+pick('shared','Учёт',['Раздельный','Сводный долг и общий лимит'],+!!g?.shared)+label('Общий лимит, ₽','limit',g?.limit||0,'number')+'<p>Оплаты относятся к накладным конкретных точек. Для разъединения оставьте одну точку.</p>'+act('Сохранить','network('+i+',true)')+shops.map((s,j)=>j!==i&&(!group(j)||group(j)===g)?'<label><input type=checkbox id="crm-point'+j+'" '+(g?.ids.includes(j)?'checked':'')+'> '+esc(s)+' · '+esc(addr[j])+'</label>':'').join(''))
 const ids=shops.map((_,j)=>j).filter(j=>j===i||$('#crm-point'+j)?.checked),name=get('owner'),shared=!!+get('shared')
 if(ids.length>1&&(!name||shared&&!integer(get('limit'),1e9)))return Studio.warn('Проверьте название и лимит')
 state().groups=state().groups.filter(x=>x!==g)
 if(ids.length>1)state().groups.push({name,shared,limit:+get('limit'),ids})
 audit(i,'Изменена сеть · '+name);open(i)
}
function summary(i){
 const p=profile(i),c=p.contact,g=group(i),phone=c.phone.replace(/\D/g,'').replace(/^8(?=\d{10}$)/,'7'),l=limit(i),a=Fin.age(i)
 return wrap(pair('Статус',statuses[c.status])+pair('Торговый',d.reps[ownerOf(i)].name)+esc([c.name,c.buyer,c.hours,c.comment].filter(Boolean).join(' · '))+(phone?'<p><a href="tel:+'+phone+'">Позвонить</a> · <a target="_blank" rel="noopener" href="https://wa.me/'+phone+'">WhatsApp</a></p>':'')+nav('Контакты и адрес','contacts('+i+')')+(g?pair(g.name+' · '+g.ids.length+' точек',rub(sum(g.ids.map(j=>d.debt[j]))))+g.ids.filter(j=>can(j)).map(j=>nav(esc(shops[j]),'open('+j+')')).join(''):'')+(writable()?nav('Сеть магазинов','network('+i+')'):'') )+
 wrap(pair('Долг'+(g?.shared?' сети':''),rub(debt(i)))+pair('В обработке с отсрочкой',rub(reserved(i)))+(l!==null?'<progress max="'+(l||1)+'" value="'+Math.min(l,debt(i)+reserved(i))+'"></progress>'+pair('Доступно из '+rub(l),rub(available(i))):'')+disclosure('Платёжная дисциплина точки',['В срок','1–7 дней','8–30 дней','Более 30 дней'].map((s,j)=>pair(s,rub(a[j]))).join('')+pair('Просрочено накладных',a[4])+pair('Среднее время погашения',a[5])+pair('Пик долга за 30 дней',rub(a[6])))+promiseRow(i))
}
const deliveries=i=>d.orders.filter(o=>o.i===i&&o.s===4&&saleValue(o)>0).sort((a,b)=>b.created-a.created)
function suggest(i){
 const a=deliveries(i),ids=products.map((p,j)=>j).filter(j=>a.filter(o=>netQuantity(o,j)>0).length>=2&&!cart[j]).slice(0,4)
 return ids.length?disclosure('Часто покупают',ids.map(j=>row('Package',esc(products[j].name),'Последняя покупка · '+dateLabel(a.find(o=>netQuantity(o,j)).created),'openProduct('+j+')',rub(cost(i,j)))).join('')):''
}
function lapse(i){
 const a=deliveries(i);if(!a.length)return false
 const gap=a.length>1?Math.max(7,Math.round((a[0].created-a[a.length-1].created)/(a.length-1)/864e5)):20
 return stamp()-a[0].created>gap*1.5*864e5
}
function remind(){
 shops.forEach((s,i)=>{const p=profile(i)
 if(lapse(i)&&!p.reminded&&p.contact.status!==7){p.reminded=true;p.items.push({id:++state().seq,kind:'task',at:today(),due:today(),text:'Связаться · последняя покупка '+dateLabel(deliveries(i)[0].created),author:'WorkLine',done:false})}})
}
function funnel(k=-1,r=-1){
 if(![3,5].includes(d.r))return
 const ids=shops.map((_,i)=>i).filter(i=>r<0||ownerOf(i)===r)
 const a=ids.map(i=>{const os=d.orders.filter(o=>o.i===i&&o.created>=daysAgo(29)&&o.s!==12),ds=os.filter(o=>o.s===4&&saleValue(o)>0)
 return [true,d.visits.some(v=>v.i===i&&(v.date||v.at||stamp())>=daysAgo(29)&&!v.text.startsWith('РОП')),!!os.length,!!ds.length,ds.length>0&&ds.every(o=>o.paid),ds.length>1,lapse(i)]})
 const titles=['Закреплено','Посещено','С заказами','Получили товар','Все доставки оплачены','Повторные покупки','Давно не покупали']
 const reasons={}
 for(const v of d.visits)if(ids.includes(v.i)&&v.text.startsWith('Без заказа')&&(v.at||v.date||stamp())>=daysAgo(29))reasons[v.text]=(reasons[v.text]||0)+1
 sheet('Продажи за 30 дней',selectBox('crm-agent','Торговый',[[-1,'Все'],...d.reps.map((x,j)=>[j,x.name])],r,'CRM.funnel(-1,+this.value)')+(k<0?list(titles,(v,j)=>row('Store',v,'Магазинов','CRM.funnel('+j+','+r+')',String(a.filter(x=>x[j]).length)))+h('Причины отказов')+list(Object.entries(reasons),([v,n])=>pair(v,n)):nav('Все показатели','funnel(-1,'+r+')')+h(titles[k])+list(ids.filter((i,j)=>a[j][k]),i=>row('Store',esc(shops[i]),esc(addr[i]),'CRM.open('+i+')'))))
}
function file(){
 const f=$('#crm-photo')?.files?.[0]
 if(!f)return
 if(f.size>20e6||!/^image\/(png|jpeg|webp|heic)$|^video\/(mp4|quicktime|webm)$/.test(f.type)){Studio.warn('Фото или видео до 20 МБ');return false}
 return {url:URL.createObjectURL(f),video:f.type.startsWith('video')}
}
const media=f=>f?(f.video?'<video controls src="'+f.url+'"></video>':'<img alt="Фото" src="'+f.url+'">'):''
const stages={new:'Согласование',collect:'Забрать',stock:'Приёмка',account:'Бухгалтерия',done:'Завершено',reject:'Отклонено'}
const grades=['Годен','Брак','На диагностике','В ремонте','К списанию','Поставщику']
const active=x=>!['reject','done'].includes(x.state)
const left=(o,j)=>netQuantity(o,j)-sum(profile(o.i).cases.filter(x=>x.order===o.id&&active(x)&&x.kind!=='claim'&&x.sku===j).map(x=>x.qty))
function newCase(id,save=false){
 const o=byId(id);if(o?.s!==4||!can(o.i))return
 const ids=o.q.flatMap((n,j)=>n?[j]:[])
 if(!save)return sheet('Обращение · № '+id,selectBox('crm-case','Тип',Object.entries(cases),'return',"document.querySelectorAll('.crm-swap').forEach(e=>e.hidden=this.value!=='exchange')")+'<p>Для каждой позиции создаётся отдельная строка общего обращения.</p>'+ids.map((j,k)=>wrap('<b>'+esc(products[j].name)+'</b>'+pair('Доступно',left(o,j))+label('Количество','qty'+j,!k&&left(o,j)>0?1:0,'number')+'<div class="crm-swap" hidden>'+pick('swap'+j,'Заменить на',products.map(x=>x.name),j)+'</div>'+label('Серийный номер','serial'+j))).join('')+label('Причина','why')+label('Гарантия до','warranty','','date')+label('Комплектность','kit')+'<label>Фото или видео<input type=file accept="image/*,video/*" id=crm-photo></label>'+act('Зарегистрировать','newCase('+id+',true)'))
 const kind=get('case'),why=get('why'),lines=ids.filter(j=>get('qty'+j)&&get('qty'+j)!=='0')
 if(!Object.hasOwn(cases,kind)||!why||!lines.length||lines.some(j=>!integer(get('qty'+j),kind==='claim'?netQuantity(o,j):left(o,j))||+get('qty'+j)<1))return Studio.warn('Проверьте причину и доступное количество')
 const f=file();if(f===false)return
 const batch=++state().seq
 for(const j of lines)profile(o.i).cases.unshift({id:++state().seq,batch,order:id,kind,why,sku:j,swap:kind==='exchange'?+get('swap'+j):j,serial:get('serial'+j),kit:get('kit'),warranty:get('warranty'),photo:f,qty:+get('qty'+j),state:'new',at:today(),due:future(7),log:[staff()+' · '+nowStr()]})
 log('Обращение № '+batch,o);render();open(o.i)
}
const visible=(i,x)=>can(i)||d.r===1&&['stock','account','done'].includes(x.state)||d.r===2&&x.driver===d.driver&&x.state==='collect'
function caseRow(i,x){
 const key=i+','+x.id,view='CRM.caseView('+key+')'
 return swRow(row('ClipboardList',cases[x.kind]+' · № '+x.order,esc(shops[i])+' · '+esc(products[x.sku].name)+' · '+x.qty+' шт.<br>'+stages[x.state]+(active(x)&&x.due&&x.due<today()?' · Просрочено':''),view),swMain('Проверить',view,'Check'),writable()&&x.state==='collect'?swAction('Назначить','CRM.assign('+key+')','UserRound','sw-change'):'',true)
}
const findCase=(i,id)=>profile(i).cases.find(x=>x.id===id)
function assign(i,id,save=false){
 const x=findCase(i,id);if(!writable()||x?.state!=='collect')return
 if(!save)return sheet('Кто заберёт товар',selectBox('crm-worker','Сотрудник',[[-1,'Торговый'],...d.drivers.map((u,j)=>[j,u.name])],x.driver)+label('Срок','due',x.due||future(7),'date')+act('Назначить','assign('+i+','+id+',true)'))
 if(!dateOK(get('due')))return Studio.warn('Проверьте срок')
 x.driver=+get('worker');x.due=get('due');x.log.push(staff()+' · назначено · '+nowStr());render();caseView(i,id)
}
const handler=(i,x)=>({new:[3,5].includes(d.r),collect:x.driver===-1?rep(i):d.r===2&&x.driver===d.driver,stock:d.r===1,account:[5,6].includes(d.r)})[x.state]
function caseView(i,id){
 const x=findCase(i,id);if(!x||!visible(i,x))return
 const o=byId(x.order),key=i+','+id,j=x.swap??x.sku,v=orderPrice(o,x.sku),a=x.price??(j===x.sku?v:cost(i,j,x.qty))
 sheet(cases[x.kind]+' № '+(x.batch||x.id),wrap(pair(shops[i],'№ '+x.order)+pair(products[x.sku].name,x.qty+' шт.')+pair('Статус',stages[x.state])+(x.due?pair('Срок',x.due):'')+esc(addr[i])+'<p>'+esc(x.why)+'</p>'+esc([x.serial,x.kit,x.warranty?'Гарантия до '+x.warranty:''].filter(Boolean).join(' · '))+media(x.photo)+(x.grade!==undefined?pair('Состояние',grades[x.grade]):'')+(x.kind==='exchange'?pair('Замена',products[j].name)+pair('Разница, ₽',(a-v)*x.qty):'')+(x.replacement?pair('Заказ на замену',x.replacement):''))+
 (x.state==='collect'?pair('Заберёт',x.driver===-1?d.reps[ownerOf(i)].name:d.drivers[x.driver].name)+(writable()?nav('Переназначить','assign('+key+')'):''):'')+
 (handler(i,x)?(x.state==='stock'?pick('grade','Состояние',grades,0):'')+label('Комментарий / решение','decision')+act(({new:x.kind==='claim'?'Закрыть рекламацию':'Согласовать',collect:'Товар забран',stock:'Принять на склад',account:'Провести корректировку'})[x.state],'resolve('+key+',true)')+(x.state==='new'?nav('Отклонить','resolve('+key+',false)'):''):'')+
 (x.grade!==undefined?nav('Акт приёмки · печать','printAct('+key+')'):'')+
 (x.kind==='return'&&x.state==='done'&&[5,6].includes(d.r)?pair('Выдано',rub((x.refunded||0)/100))+secondary('Оформить возврат денег','Fin.refundCustomer('+key+')'):'')+
 h('История')+x.log.map(v=>'<p>'+esc(v)+'</p>').join('')+nav('Журнал','hub()'))
}
function printAct(i,id){
 const x=findCase(i,id);if(!x||!visible(i,x))return
 const w=window.open('','_blank');if(!w)return Studio.warn('Разрешите всплывающие окна')
 w.document.write('<meta charset=utf-8><h2>WorkLine · Акт приёмки № '+id+'</h2>'+[shops[i],addr[i],'Заказ № '+x.order,products[x.sku].name+' · '+x.qty+' шт.',x.serial,x.kit,x.why,grades[x.grade],...x.log,'Принял __________ Передал __________'].map(s=>'<p>'+esc(s||'')+'</p>').join(''));w.document.close();w.print()
}
async function resolve(i,id,ok){
 const x=findCase(i,id),decision=get('decision');if(!x||!handler(i,x)||!ok&&x.state!=='new')return
 if(!decision)return Studio.warn('Укажите результат')
 const o=byId(x.order),j=x.sku
 if(!o||o.s!==4||x.kind!=='claim'&&netQuantity(o,j)<x.qty)return Studio.warn('Проверьте отгрузку')
 if(!await Studio.confirm('Подтвердить действие по заказу № '+x.order+'?'))return
 if(!ok)x.state='reject'
 else if(x.kind==='claim')x.state='done'
 else if(x.state==='new'){x.state='collect';x.driver=-1;x.price=x.swap===j?orderPrice(o,j):cost(i,x.swap,x.qty)}
 else if(x.state==='collect')x.state='stock'
 else if(x.state==='stock'){
 x.grade=+get('grade')
 if(!Number.isInteger(x.grade)||!grades[x.grade])return Studio.warn('Выберите состояние товара');if(!x.grade){Stock.customerReturn(o,j,x.qty);o.restocked??={};o.restocked[j]=(o.restocked[j]||0)+x.qty}
 x.state='account'
 }else if(x.state==='account'){
 o.returned??=o.q.map(()=>0);o.returned[j]=(o.returned[j]||0)+x.qty;Fin.sync(o)
 if(x.kind==='exchange'){
 const id=Math.max(...d.orders.map(z=>z.id))+1
 d.orders.unshift({id,i,rep:o.rep,today:true,created:stamp(),rates:activeRates(),prices:products.map((_,k)=>k===x.swap?x.price:cost(i,k)),q:products.map((_,k)=>k===x.swap?x.qty:0),picked:[],boxes:0,s:11,mode:0,creditDays:0,exchangeSource:o.id,events:[time()+' · Замена по № '+o.id]})
 x.replacement=id
 }
 x.state='done'
 }
 x.log.push(nowStr()+' · '+staff()+' · '+decision+' · '+stages[x.state]);log(cases[x.kind]+' · '+stages[x.state],o);render();hub()
}
function hub(filter=0){
 if(d.r===4)return
 const all=shops.flatMap((_,i)=>profile(i).cases.filter(x=>visible(i,x)).map(x=>({i,x})))
 const tasks=shops.flatMap((_,i)=>can(i)?profile(i).items.filter(todo).map(x=>({i,x})):[]).sort((a,b)=>sorts(a.x,b.x))
 const req=state().requests.filter(x=>can(x.i)&&x.status!==3)
 const exceptions=d.orders.filter(o=>d.r===5&&o.credit&&pending(o)&&gate([o])&&profile(o.i).contact.status!==7)
 const content=(exceptions.length?disclosure('Задержаны перед отгрузкой · '+exceptions.length,exceptions.map(o=>row('Package',esc(shops[o.i]),'№ '+o.id+' · согласовать разово','CRM.permit('+o.id+')',rub(total(o)))).join('')):'')+(writable()?nav('Выбрать клиента','directory()'):'')+([3,5].includes(d.r)?nav('Продажи и повторные покупки','funnel()'):'')+
 (d.r===5?disclosure('Управление прайсами',state().lists.map((x,j)=>row('Package',esc(x.name),x.rate+'%','CRM.tariff('+j+')')).join('')+nav('Новый прайс','tariff()')+nav('История','historyLog(-1)')):'')+
 (req.length?h('Согласования')+list(req,x=>row('ClipboardList',esc(shops[x.i]),(x.type?'Отсрочка':'Скидка '+x.rate+'%')+([' · Ожидает',' · Одобрено',' · Отклонено'][x.status]),'CRM.review('+x.id+')',rub(x.n))):'')+
 h('Обращения · '+all.length)+pick('filter','Показать',['Все','В работе','Завершённые','Негодный товар'],filter).replace('onchange=""','onchange="CRM.hub(+this.value)"')+
 list(all.filter(({x})=>[true,active(x),!active(x),x.grade>0][filter]),({i,x})=>caseRow(i,x))+
 ([1,3,5].includes(d.r)?disclosure('Брак по брендам',brands().map(b=>pair(b,sum(all.filter(({x})=>x.grade===1&&productBrand(products[x.sku])===b).map(({x})=>x.qty))+' шт.')).join('')):'')+
 (tasks.length?h('План · '+tasks.length)+list(tasks,({x,i})=>'<small>'+esc(shops[i])+'</small>'+todoRow(i,x)):'')
 sheet('Продажи и сервис',content)
}
function directory(){
 if(!writable())return
 sheet('Магазины',(d.r===5?Studio.stores():'')+'<input type=search placeholder="Магазин или город" oninput="CRM.filterStores(this)">'+shops.map((s,i)=>'<div data-client>'+swRow(row('Store',esc(s),esc(addr[i]),'CRM.open('+i+')'),swMain('План','CRM.plan('+i+')','Clock'),swAction('Контакты','CRM.contacts('+i+')','UserRound','sw-change'),true)+'</div>').join(''))
}
function filterStores(el){for(const node of el.parentNode.querySelectorAll('[data-client]'))node.hidden=!node.textContent.toLowerCase().includes(el.value.toLowerCase())}
function promiseRow(i){
 const go="CRM.plan("+i+",0,false,'promise')"
 return swRow(row('Clock','Обещанный платёж','Сумма и дата',go),swMain('Обещание',go,'Clock'),swAction('Оплата','Fin.pay('+i+')','Coins','sw-change'),true)
}
function shortcut(){
 if(d.r===4)return ''
 let n=state().requests.filter(x=>can(x.i)&&(!x.status&&(d.r===5||d.r===3&&!x.type)||x.status===1&&rep(x.i))).length
 for(let i=0;i<shops.length;i++)n+=profile(i).cases.filter(x=>handler(i,x)).length+(can(i)?profile(i).items.filter(x=>todo(x)&&x.due<=today()).length:0)
 return row('ClipboardList',[1,2].includes(d.r)?'Возвраты и обмены':'Продажи и сервис',n?'Требуют внимания · '+n:'Журнал обращений','CRM.hub()')
}

async function permit(id){
 const o=byId(id)
 if(d.r!==5||!o?.credit||!pending(o)||!await Studio.confirm('Разрешить отгрузку № '+id+' на '+rub(total(o))+' при превышении лимита или просрочке?'))return
 o.exception=total(o);log('Разрешение владельца · '+rub(o.exception),o);audit(o.i,'Разовая отгрузка № '+id);hub()
}
return {permit,period:i=>open(i,get('from'),get('to')),seed,remind,visited,link,schedule,allowedDraft,checkout,gate,hub,shortcut,contacts,network,review,request,rules,tariff,historyLog,exportList,plan,assign,printAct,funnel,directory,filterStores,upcoming,profile,cost,check,card,open,edit,prices,override,finish,repeat,orderLink,newCase,caseView,resolve}
})()
