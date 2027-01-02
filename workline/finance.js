// Demo ledger. All RUB amounts are integer kopecks, foreign amounts are fen.
const Fin=(()=>{
let accounts,book,bills,pays,terms,days,bags,staff,seq,period,dues,slips,expenses,proofs
const office=()=>[5,6].includes(d.r),owner=()=>d.r===5,who=()=>names[d.r],key=()=>d.r===0?100+d.rep:200+d.driver
const c=n=>Math.round(n*100),fmt=n=>rub(n/100),today=()=>new Date().setHours(0,0,0,0),ago=n=>today()-86400000*n
const whenFin=()=>dateLabel(stamp())+' '+clock(stamp())
const val=id=>$('#'+id)?.value?.trim()||'',amount=id=>{const s=val(id).replace(/\s/g,'').replace(',','.');return /^\d{1,10}(\.\d{1,2})?$/.test(s)?c(+s):NaN}
const field=(id,label,v='',mode='decimal')=>'<label>'+label+'<input maxlength="100" inputmode="'+mode+'" id="'+id+'" value="'+esc(v)+'"></label>'
const act=(t,f,alt=false)=>button(t,'Fin.'+f,alt?'btn alt':'btn'),link=(k,t,s,f,end)=>row(k,t,s,'Fin.'+f,end)
const box=(t,v)=>'<div class="inv-line"><span>'+t+'</span><b>'+v+'</b></div>'
const ui=text=>'<div class="inventory fin">'+text+'</div>',sheet=(t,body)=>infoSheet(t,ui(body)),done=t=>{closePanel();render();notifyWL(t)}
const swipe=(face,a,b)=>swRow(face,swMain(a[0],'Fin.'+a[1],a[2]||'Coins'),swAction(b[0],'Fin.'+b[1],b[2]||'Clock','sw-history'),true)
const search=t=>'<input type="search" aria-label="'+t+'" placeholder="'+t+'" oninput="Fin.filter(this)">'
function filter(el){const r=el.closest('.fin'),s=normaliseProduct(r.querySelector('input[type=search]').value),k=r.querySelector('select')?.value
 let count=0;for(const x of r.querySelectorAll('[data-fin]')){x.hidden=!!(k&&!x.dataset.fin.split(',').includes(k))||!normaliseProduct(x.textContent).includes(s);if(!x.hidden)count++}
 const z=r.querySelector('.fin-none');if(z)z.hidden=count>0}
const empty='<p class="fin-none" hidden>Ничего не найдено</p>'
const account=i=>accounts.find(a=>a.id===i),label=i=>i===900?'Расхождения':esc(account(i)?.title||staff.find(x=>x.id===i)?.name||'Внешний платёж')
const balance=id=>(account(id)?.start||0)+sum(book.map(e=>(e.to===id?e.n:0)-(e.from===id?e.n:0)))
const select=(id='acc',kind='',v=0)=>selectBox(id,'Счёт',accounts.filter(x=>!kind||x.kind===kind).map(x=>[x.id,x.title+' · '+fmt(balance(x.id))]),v)
const add=(title,n,from,to,extra={})=>{if(!Number.isSafeInteger(n)||n<0||from===to)throw Error('invalid entry')
 const e={id:++seq,title,n,from,to,at:stamp(),author:who(),...extra};book.unshift(e);return e}
const billName=b=>b.o?'Отгрузка по заказу № '+b.o.id:'Входящий долг'
const due=b=>new Date(b.at).setHours(0,0,0,0)+(b.o?.creditDays??b.term??14)*864e5
const outstanding=i=>bills.filter(b=>b.i===i&&b.left>0)
const late=i=>sum(outstanding(i).filter(b=>due(b)<today()).map(b=>b.left))
const payments=i=>pays.filter(p=>p.i===i&&p.status==='ok')
const credit=i=>sum(payments(i).map(p=>p.rest))
function settle(i){
 const list=bills.filter(b=>b.i===i).sort((a,b)=>a.at-b.at||a.id-b.id),a=payments(i).reverse()
 for(const b of list)b.left=b.n
 for(const p of a){p.rest=p.n-(p.refunded||0);p.parts={}}
 function use(p,b,n){const k=Math.min(b.left,p.rest,n);if(k){b.left-=k;p.rest-=k;p.parts[b.id]=(p.parts[b.id]||0)+k}}
 for(const p of a)if(p.manual)for(const b of list)use(p,b,p.manual[b.id]||0)
 for(const p of a)for(const b of list)use(p,b,p.rest)
 for(const b of list)if(b.o)b.o.paid=!b.left
 d.debt[i]=sum(list.map(b=>b.left))/100
}
function sync(o){
 const old=bills.find(b=>b.o===o)
 if(shipped(o)&&old)old.n=c(saleValue(o))
 if(shipped(o)&&!old)bills.push({id:++seq,i:o.i,o,n:c(saleValue(o)),at:o.shipDate||stamp()})
 if(!shipped(o)&&old){bills.splice(bills.indexOf(old),1);o.paid=false}
 settle(o.i)
}
function init(){
 if(proofs)for(const url of proofs.values())URL.revokeObjectURL(url)
 seq=1000;period=30;days=14;terms={};book=[];bills=[];pays=[];bags=[];dues=[];slips=[];expenses=[];proofs=new Map()
 accounts=['Основная касса','Карта владельца','Расчётный счёт'].map((title,id)=>({title,id,kind:['Наличные','Карта','Банк'][id],start:c([350000,180000,2100000][id])}))
 staff=[...d.reps.map((p,i)=>({name:p.name,id:100+i})),...d.drivers.map((p,i)=>({name:p.name,id:200+i})),...d.team.map((p,i)=>({name:p.name,id:300+i})),...[1,3,4,6].map(i=>({name:names[i],id:400+i}))]
 d.debt.forEach((v,i)=>{if(v)bills.push({id:++seq,i,n:c(v),at:ago(31+i%20)})})
 for(const o of d.orders.filter(shipped).sort((a,b)=>a.shipDate-b.shipDate)){
 const b={id:++seq,i:o.i,o,n:c(saleValue(o)),at:o.shipDate||o.created};bills.push(b)
 if(o.paid&&b.n){const id=++seq,to=o.id%3;pays.unshift({i:o.i,n:b.n,id,to,at:b.at,author:'Демо',status:'ok',manual:{[b.id]:b.n}})
 add('Оплата № '+o.id,b.n,null,to,{at:b.at,author:'Демо',payment:id,i:o.i})}
 }
 // The sample queue uses separate employees and a pending transfer.
 const store=d.owners.indexOf(2)
 if(store>=0){
 const emp=102,at=stamp()-3600000,author=d.reps[2].name
 const p={id:++seq,i:store,n:c(8000),worker:emp,to:emp,at,author,status:'ok'}
 const bag={id:++seq,n:p.n,emp,at,state:'wait'};bags.unshift(bag);p.bag=bag.id;pays.unshift(p)
 add('Платёж № '+p.id,p.n,null,emp,{at,author,payment:p.id,i:store})
 pays.unshift({id:++seq,i:store,n:c(5200),worker:emp,to:1,at:stamp()-1200000,author,status:'wait',note:'Демо · сверить с выпиской'})
 }
 shops.forEach((_,i)=>settle(i))
 seedExpenses()
 book.sort((a,b)=>b.at-a.at||b.id-a.id)
}
function summary(i){
 const a=outstanding(i),l=late(i),next=a.filter(b=>due(b)>=today()).sort((a,b)=>due(a)-due(b))[0]
 return wrap(box('Долг',rub(d.debt[i]))+box('Аванс',fmt(credit(i)))+(l?box('Просрочено · '+Math.round((today()-Math.min(...a.map(due)))/864e5)+' дн.',fmt(l)):'')+(next?box('Ближайший платёж · '+dateLabel(due(next)),fmt(sum(a.filter(b=>due(b)===due(next)).map(b=>b.left)))):'')+box('Отсрочка',(CRM.profile(i).days)+' дн.'))
}
function shopInfo(i){
 return link('Coins','Взаиморасчёты',credit(i)?'Аванс '+fmt(credit(i)):late(i)?'Просрочено '+fmt(late(i)):'Накладные и платежи','client('+i+')')+(d.r===0?act('Принять оплату','pay('+i+')',true):'')
}
// These cards read accounting links; they never allocate or change a payment.
function shipmentPayments(o){
 const allowed=office()||d.r===3||d.r===0&&ownerOf(o.i)===d.rep||d.r===2&&trip(o.run)?.driver===d.driver
 if(!allowed)return ''
 const b=bills.find(x=>x.o===o)
 const linked=b?payments(o.i).filter(p=>(p.parts?.[b.id]||0)>0):[]
 const pending=pays.filter(p=>p.i===o.i&&p.order===o.id&&p.status==='wait')
 const item=(p,t,n)=>link('Coins','Входящий платёж № '+p.id,t,'detail('+p.id+')',fmt(n))
 return wrap((b?box('Сумма отгрузки',fmt(b.n))+box('Статус оплаты',!b.n?'Нет суммы к оплате':!b.left?'Полностью оплачено':b.left===b.n?'Не оплачено':'Оплачено частично')+(b.left?box('Долг по этой отгрузке',fmt(b.left)):''):'<p>Расчёты появятся после проведения отгрузки.</p>')+
  (linked.length?h('Зачтено в эту отгрузку')+linked.map(p=>item(p,'Зачтённая сумма',p.parts[b.id])).join(''):'<p>Зачтённых платежей нет.</p>')+
  (pending.length?h('Платежи на проверке')+pending.map(p=>item(p,'Не уменьшает долг',p.n)).join(''):''))
}
function supplierPayments(id){
 if(!office())return ''
 const rows=book.filter(e=>e.vendor===id)
 return rows.length?entries(rows):'<p>Связанных исходящих платежей нет.</p>'
}
function client(i){
 const list=bills.filter(b=>b.i===i).sort((a,b)=>b.at-a.at)
 sheet(esc(shops[i]),summary(i)+(office()||d.r===0?act('Принять оплату','pay('+i+')'):'')+
 CRM.card(i)+(office()?act('Условия оплаты','setTerm('+i+')',true)+act('Акт сверки','statement('+i+')',true):'')+
 h('Отгрузки и входящий долг')+(list.map(b=>wrap(box(billName(b)+' · '+dateLabel(b.at),fmt(b.n))+box(b.left?'До '+dateLabel(due(b)):'Оплачено',fmt(b.left)))).join('')||'<p>Пока нет накладных</p>')+
 h('Входящие платежи')+pays.filter(p=>p.i===i).map(p=>payRow(p)).join(''))
}
function statement(i){
 if(!office())return
 let net=0
 const a=[...bills.filter(b=>b.i===i).map(b=>({at:b.at,n:b.n,t:billName(b)})),...payments(i).map(p=>({at:p.at,n:-p.n,t:'Платёж № '+p.id})),...book.filter(e=>e.i===i&&e.customerRefund).map(e=>({at:e.at,n:e.n,t:e.title}))].sort((a,b)=>a.at-b.at)
 sheet('Акт сверки','<div class="fin-statement">'+esc(shops[i])+a.map(x=>{net+=x.n;return wrap(box(x.t+' · '+dateLabel(x.at),fmt(x.n))+box('Сальдо',fmt(net)))}).join('')+box('Итого',fmt(net))+'</div>'+act('Печать или PDF','printAct()')+act('Назад','client('+i+')',true))
}
async function refundCustomer(i,id,save=false){
 if(!office())return
 const x=CRM.profile(i).cases.find(x=>x.id===id&&x.kind==='return'&&x.state==='done')
 const o=x&&byId(x.order)
 if(!o||o.i!==i)return
 const max=Math.min(c(x.qty*orderPrice(o,x.sku))-(x.refunded||0),credit(i))
 if(max<=0)return Studio.warn('У клиента нет доступного аванса для возврата по этой накладной')
 if(!save)return sheet('Возврат денег · № '+o.id,box('Доступно к возврату',fmt(max))+select()+field('refAmt','Сумма, ₽',max/100)+act('Оформить расход','refundCustomer('+i+','+id+',true)'))
 const n=amount('refAmt'),from=+val('acc')
 if(!(n>0&&n<=max)||!account(from)||balance(from)<n)return Studio.warn('Проверьте сумму аванса и остаток счёта')
 if(!await Studio.confirm('Списать '+fmt(n)+' со счёта «'+label(from)+'»?'))return
 let left=n
 for(const p of payments(i)){const part=Math.min(p.rest,left);p.refunded=(p.refunded||0)+part;left-=part;if(!left)break}
 add('Возврат покупателю · № '+o.id,n,from,null,{i,customerRefund:id})
 x.refunded=(x.refunded||0)+n
 settle(i)
 log('Возврат денег · '+fmt(n),o)
 return CRM.caseView(i,id)
}
function setTerm(i,save=false){
 if(i>=0)return CRM.edit(i)
 if(!office())return
 if(!save)return sheet('Отсрочка',field('term',i<0?'Общий срок, дней':'Дней · пусто для общего срока',i<0?days:terms[i]??'','numeric')+'<p>Для новых клиентов. Срок действующих накладных сохраняется.</p>'+act('Сохранить','setTerm('+i+',true)'))
 if(i>=0&&!val('term'))delete terms[i]
 else{if(!/^\d{1,3}$/.test(val('term')))return Studio.warn('От 0 до 999 дней');if(i<0){const prev=days;days=+val('term');for(const p of Object.values(d.crm||{}))if(!p.customTerm&&p.days===prev)p.days=days}else terms[i]=+val('term')}
 done('Срок обновлён')
}
function clients(){
 return ui(pageTitle('Расчёты','Долг магазинов · '+rub(sum(d.debt)))+link('Clock','Срок по умолчанию',days+' дней','setTerm(-1)')+search('Магазин или город')+selectBox('group','Показать',[['','Все'],['owed','Должники'],['late','Просрочено'],['credit','С авансом']],'','Fin.filter(this)')+
 shops.map((s,i)=>({s,i,l:late(i),a:credit(i)})).sort((a,b)=>b.l-a.l||d.debt[b.i]-d.debt[a.i]).map(({s,i,l,a})=>'<div data-fin="'+[l?'late':'',a?'credit':'',d.debt[i]?'owed':''].join(',')+'">'+swipe(link('Store',esc(s),l?'Просрочено '+fmt(l):a?'Аванс '+fmt(a):esc(addr[i]),'client('+i+')',rub(d.debt[i])),['Оплата','pay('+i+')'],['Сверка','statement('+i+')'])+'</div>').join('')+empty)
}
function pay(i,order=0){
 if(!office()&&d.r!==0&&d.r!==2)return
 const choices=accounts.filter(a=>office()||a.kind!=='Наличные').map(a=>[a.id,a.title])
 if(!office())choices.unshift([key(),'Наличные на руки'])
 sheet('Оплата магазина',esc(shops[i])+summary(i)+field('payAmt','Сумма, ₽')+selectBox('toAcc','Куда поступили',choices,choices[0][0])+field('memo','Комментарий','','text')+'<label>Чек · необязательно<input type="file" id="receiptImg" accept="image/*"></label><p>Наличные уменьшают долг сразу. Переводы ждут подтверждения. Переплата останется авансом.</p>'+act('Записать платёж','collect('+i+','+order+')'))
}
async function collect(i,order=0){
 const n=amount('payAmt'),to=+val('toAcc'),emp=to>=100,o=byId(order)
 if(!office()&&!(d.r===0&&ownerOf(i)===d.rep||d.r===2&&o?.i===i&&running()?.ids.includes(order)))return
 if(!n||!(emp?!office()&&to===key():account(to)&&(office()||account(to).kind!=='Наличные')))return Studio.warn('Проверьте сумму и счёт')
 const file=$('#receiptImg')?.files?.[0]
 if(file&&(!file.type.startsWith('image/')||file.size>10000000))return Studio.warn('Выберите фото до 10 МБ')
 if(!await Studio.confirm(shops[i]+' · '+fmt(n)+' · '+label(to)+'?'))return
 if(pays.some(p=>p.i===i&&p.n===n&&p.to===to&&stamp()-p.at<60000&&['ok','wait'].includes(p.status))&&!await Studio.confirm('Похожий платёж уже записан менее минуты назад. Это ещё один платёж?'))return
 const p={id:++seq,n,i,to,at:stamp(),author:who(),status:'wait',note:val('memo'),order,run:o?.run,worker:office()?null:key()}
 if(file)proofs.set(p.id,URL.createObjectURL(file))
 pays.unshift(p)
 if(emp||account(to).kind==='Наличные')post(p)
 done(p.status==='ok'?'Оплата учтена':'На проверке у бухгалтера')
}
function post(p){
 if(p.status!=='wait')return
 const bill=bills.find(b=>b.o?.id===p.order&&b.i===p.i);if(bill)p.manual={[bill.id]:p.n}
 p.status='ok';p.checked=who();p.entry=add('Платёж № '+p.id,p.n,null,p.to,{payment:p.id,i:p.i}).id
 if(p.order&&p.to>=200)d.cash.unshift({at:p.at,shop:p.i,order:p.order,run:p.run,n:p.n/100,reason:'Наличные',note:p.note,pid:p.id})
 settle(p.i);log('Платёж № '+p.id+' · '+shops[p.i]+' · '+fmt(p.n))
}
const status=p=>({ok:'Учтено',wait:'На проверке',no:'Отклонено',void:'Сторно'})[p.status]
function payRow(p){
 const f=link('Coins','№ '+p.id+' · '+esc(shops[p.i]),status(p)+' · '+dateLabel(p.at)+' · '+label(p.to),'detail('+p.id+')',fmt(p.n))
 return office()&&p.status==='wait'?swipe(f,['Проверить','detail('+p.id+')','Check'],['Отклонить','decide('+p.id+',false)','X']):f
}
function detail(id){
 const p=pays.find(x=>x.id===id)
 if(!p||!office()&&![0,2,3].includes(d.r))return
 sheet('Входящий платёж № '+id,wrap(esc(shops[p.i])+box(status(p),fmt(p.n))+box(label(p.to),dateLabel(p.at)+' '+clock(p.at))+box('Записал',esc(p.author))+(p.checked?box('Проверил',esc(p.checked)):'')+esc(p.note||'')+(p.reason?box('Причина',esc(p.reason)):''))+
 (p.audit?disclosure('История изменений',p.audit.map(t=>wrap(esc(t))).join('')):'')+(proofs.has(id)?'<img alt="Чек" style="width:100%" src="'+proofs.get(id)+'">':'')+
 (p.status==='ok'?Object.entries(p.parts).map(([k,v])=>box(billName(bills.find(b=>b.id===+k)),fmt(v))).join('')+box('Аванс',fmt(p.rest)):'')+
 (office()?p.status==='wait'?act('Подтвердить поступление','decide('+id+',true)')+act('Отклонить','decide('+id+',false)',true):p.status==='ok'?act('Распределить вручную','allocate('+id+')')+act('Исправить сторно','reverse('+id+')',true):'':'')+
 (d.r!==2?act('Карточка магазина','client('+p.i+')',true):''))
}
async function decide(id,yes){
 const p=pays.find(x=>x.id===id);if(!office()||p?.status!=='wait')return
 if(!yes){const reason=await Studio.prompt('Причина отказа');if(!reason?.trim())return;p.reason=reason;p.checked=who();p.status='no'}
 else{if(!await Studio.confirm('Поступило '+fmt(p.n)+' на '+label(p.to)+'?'))return;post(p)}
 done(status(p))
}
function allocate(id,save=false){
 const p=pays.find(x=>x.id===id);if(!office()||p?.status!=='ok')return
 const a=bills.filter(b=>b.i===p.i)
 if(!save)return sheet('Распределение',box('Платёж',fmt(p.n))+'<p>Укажите приоритетные суммы. Остаток закроет старые долги. Очистите поля для автоматического зачёта.</p>'+a.map(b=>field('b'+b.id,billName(b)+' · '+fmt(b.n),p.parts[b.id]/100||'')).join('')+act('Применить','allocate('+id+',true)'))
 const manual={}
 for(const b of a){const n=val('b'+b.id)?amount('b'+b.id):0
 const locked=sum(payments(p.i).filter(x=>x!==p).map(x=>x.manual?.[b.id]||0))
 if(!(n>=0&&n<=b.n-locked))return Studio.warn('Проверьте сумму по '+billName(b)+'. Другие ручные зачёты сохраняются')
 manual[b.id]=n}
 if(sum(Object.values(manual))>p.n-(p.refunded||0))return Studio.warn('Сумма превышает платёж')
 p.audit??=[];p.audit.unshift(whenFin()+' · '+who()+' · было '+Object.entries(p.parts).map(([k,n])=>'№ '+(bills.find(b=>b.id===+k)?.o?.id||'нач.')+' '+fmt(n)).join(', '));p.manual=manual;settle(p.i);log('Перераспределён платёж № '+id+' · '+who());render();detail(id)
}
async function reverse(id){
 const p=pays.find(x=>x.id===id)
 if(!office()||p?.status!=='ok')return
 if(p.refunded||p.bag||balance(p.to)<p.n)return Studio.warn('Сумма уже передана или недостаточно средств. Сверьте сдачу с владельцем.')
 const reason=await Studio.prompt('Сторнировать '+fmt(p.n)+'? Укажите основание');if(!reason?.trim())return
 add('Сторно № '+id+' · '+reason,p.n,p.to,null,{i:p.i});p.status='void';p.reason=reason;d.cash=d.cash.filter(x=>x.pid!==id);settle(p.i);done('Платёж сторнирован')
}
function wallet(){
 const id=key(),all=pays.filter(p=>p.worker===id),pending=bags.find(b=>b.emp===id&&b.state==='wait')
 return ui(wrap(box('На руках',fmt(balance(id)))+(pending?'<p>Сдача № '+pending.id+' · '+fmt(pending.n)+' на проверке</p>':balance(id)?act('Сдать всё · '+fmt(balance(id)),'submit()'):'')+disclosure('Мои платежи · '+all.length,all.map(payRow).join(''))))
}
async function submit(){
 if(![0,2].includes(d.r))return
 const emp=key(),n=balance(emp)
 if(!n||bags.some(b=>b.emp===emp&&b.state==='wait')||!await Studio.confirm('Передать всю сумму '+fmt(n)+'?'))return
 const b={emp,n,id:++seq,at:stamp(),state:'wait'}
 bags.unshift(b);pays.filter(p=>p.to===emp&&p.status==='ok'&&!p.bag).forEach(p=>p.bag=b.id)
 d.cash.filter(x=>pays.some(p=>p.id===x.pid&&p.bag===b.id)).forEach(x=>x.sent=stamp())
 done('Ожидает подтверждения')
}
async function hand(id,save=false){
 const b=bags.find(x=>x.id===id);if(!office()||b?.state!=='wait')return
 const list=pays.filter(p=>p.bag===id)
 if(!save)return sheet('Сдача № '+id,box(label(b.emp),fmt(b.n))+disclosure('Платежи · '+list.length,list.map(payRow).join(''))+select('acc','Наличные')+field('fact','Фактически принято, ₽',b.n/100)+field('comment','Комментарий','','text')+act('Сверить и принять','hand('+id+',true)'))
 const n=amount('fact'),to=+val('acc')
 if(!Number.isFinite(n)||account(to)?.kind!=='Наличные'||!await Studio.confirm('Получено '+fmt(n)+' · расхождение '+fmt(n-b.n)+'?'))return
 b.fact=n;b.diff=n-b.n;b.state=b.diff?'review':'done';b.note=val('comment');b.checked=who();b.to=to
 add('Сдача № '+id,Math.min(n,b.n),b.emp,to,{internal:true})
 if(b.diff)add('Расхождение № '+id,Math.abs(b.diff),b.diff<0?b.emp:900,b.diff<0?900:to,{category:'Расхождения'})
 d.cash.filter(x=>list.some(p=>p.id===x.pid)).forEach(x=>x.received=stamp())
 done(b.diff?'Передано владельцу':'Деньги приняты')
}
async function resolve(id,mode=''){
 const b=bags.find(x=>x.id===id)
 if(!owner()||!['review','debt'].includes(b?.state))return
 const short=b.diff<0,n=Math.abs(b.diff),list=pays.filter(x=>x.bag===id)
 if(!mode)return sheet('Расхождение № '+id,box(label(b.emp),fmt(b.diff))+box('Ожидалось / принято',fmt(b.n)+' / '+fmt(b.fact))+esc(b.note||'')+list.map(payRow).join('')+
 (b.state==='debt'?act('Получить недостачу в кассу','resolve('+id+',1)'):((short?act('Закрепить долг за сотрудником','resolve('+id+',2)'):'')+selectBox('correct','Платёж с ошибкой',list.map(p=>[p.id,shops[p.i]+' · '+fmt(p.n)]),list[0].id)+act('Исправить сумму платежа','resolve('+id+',3)',true)+act(short?'Списать недостачу':'Учесть прочий доход','resolve('+id+',4)',true))))
 if((mode===1)!==(b.state==='debt')||mode===2&&!short)return
 const p=list.find(x=>x.id===+val('correct'))
 if(mode===3&&(!p||p.n+b.diff<0))return Studio.warn('Проверьте выбранный платёж')
 const reason=await Studio.prompt('Основание решения по сдаче № '+id);if(!reason?.trim())return
 if(mode===1)add('Погашение недостачи № '+id,n,900,b.to,{category:'Погашение недостачи'})
 if(mode===3){
 add('Поправка № '+p.id,n,short?900:null,short?null:900,{i:p.i,adjust:true})
 p.reason=reason+' · было '+fmt(p.n);p.n+=b.diff;delete p.manual;settle(p.i)
 const x=d.cash.find(x=>x.pid===p.id);if(x)x.n=p.n/100
 }
 if(mode===4){add('Решение № '+id,n,short?900:null,short?null:900,{adjust:true});expenses.unshift({title:short?'Недостача':'Излишек',n:-b.diff,at:stamp(),note:reason})}
 b.state=mode===2?'debt':'done';b.decision=[b.decision,['','Долг погашен','Долг сотрудника','Исправление платежа','Списание или излишек'][mode]+' · '+reason].filter(Boolean).join(' → ');log('Сдача № '+id+' · '+reason);done('Решение сохранено')
}
function createAcc(save=false){
 if(!office())return
 if(!save)return sheet('Новый счёт',field('titleAcc','Название','','text')+selectBox('kindAcc','Тип',['Наличные','Карта','Банк'].map(x=>[x,x]),'Наличные')+field('opening','Входящий остаток, ₽',0)+act('Создать','createAcc(true)'))
 const title=val('titleAcc'),start=amount('opening')
 if(!title||!Number.isFinite(start)||accounts.length>=100||accounts.some(x=>x.title===title))return Studio.warn('Проверьте название и остаток')
 accounts.push({id:accounts.length,title,start,kind:val('kindAcc')});done('Счёт создан')
}
async function transfer(id,save=false){
 if(!office())return
 if(!save)return sheet('Перемещение',box(label(id),fmt(balance(id)))+selectBox('destAcc','Куда',accounts.filter(x=>x.id!==id).map(x=>[x.id,x.title]),-1)+field('moveAmt','Сумма, ₽')+act('Перевести','transfer('+id+',true)'))
 const n=amount('moveAmt'),to=+val('destAcc')
 if(!n||n>balance(id)||id===to||!account(to))return Studio.warn('Проверьте сумму и счета')
 if(!await Studio.confirm(label(id)+' → '+label(to)+' · '+fmt(n)+'?'))return
 add('Перемещение',n,id,to,{internal:true});done('Перевод проведён')
}
function entry(id){
 const e=book.find(x=>x.id===id);if(!office()||!e)return
 sheet((e.internal?'Перемещение':e.adjust?'Корректировка':e.from===null?'Входящий платёж':e.to===null?'Исходящий платёж':'Операция')+' № '+id,wrap(box(esc(e.title),fmt(e.n))+box('Откуда',label(e.from))+box('Куда',label(e.to))+box(esc(e.author),dateLabel(e.at)+' '+clock(e.at))+(e.i!=null?esc(shops[e.i]):''))+(e.payment?act('Платёж','detail('+e.payment+')'):'')+(e.vendor?act('Заказ поставщику','vendor('+e.vendor+')'):'')+(expenses.some(x=>x.entry===id&&!x.void&&categories.includes(x.title))?act('Сторнировать расход','undoExpense('+id+')',true):''))
}
const entries=a=>a.map(e=>'<div data-fin="'+(e.adjust?'adj':e.internal?'move':e.from==null||e.from===900?'in':'out')+'">'+link(e.internal?'ArrowRight':e.adjust?'RotateCcw':e.from==null||e.from===900?'HandCoins':'Wallet',esc(e.title),dateLabel(e.at)+' · '+(e.from==null?label(e.to):e.to==null?label(e.from):label(e.from)+' → '+label(e.to))+(e.i!=null?'<br>'+esc(shops[e.i]):''),'entry('+e.id+')',(e.internal||e.adjust?'':e.from==null||e.from===900?'+':'−')+fmt(e.n))+'</div>').join('')
function accountView(id){
 if(!office())return
 sheet(label(id),box('Сейчас',fmt(balance(id)))+box('Начальный остаток',fmt(account(id).start))+act('Перевести','transfer('+id+')')+entries(book.filter(x=>x.from===id||x.to===id)))
}
function money(){
 return ui(pageTitle('Деньги','На счетах · '+fmt(sum(accounts.map(a=>balance(a.id)))))+(d.r===6?'<div class="role-actions">'+act('Принять оплату','pickClient()')+act('Расход','expense()',true)+'</div>'+h('Счета и кассы'):'')+accounts.map(a=>swipe(link(({'Наличные':'Banknote','Карта':'CreditCard','Банк':'Landmark'})[a.kind]||'Coins',esc(a.title),a.kind,'accountView('+a.id+')',fmt(balance(a.id))),['Перевести','transfer('+a.id+')','ArrowRight'],['История','accountView('+a.id+')'])).join('')+act('Добавить счёт','createAcc()',true)+h('Операции')+search('Операция, магазин или счёт')+selectBox('kind','Тип',[['','Все'],['in','Приход'],['out','Расход'],['move','Перемещения'],['adj','Корректировки']],'','Fin.filter(this)')+entries(book)+empty)
}
function queue(){
 const list=pays.filter(p=>p.status==='wait'),waiting=bags.filter(b=>b.state==='wait'),cases=bags.filter(b=>b.state!=='done'&&b.state!=='wait')
 return h('На проверке · '+(list.length+waiting.length+(owner()?cases.length:0)))+
 (list.map(payRow).join('')+waiting.map(b=>swipe(link('Coins','Сдача · '+label(b.emp),dateLabel(b.at),'hand('+b.id+')',fmt(b.n)),['Сверить','hand('+b.id+')','Check'],['Платежи','hand('+b.id+')'])).join('')+
 (owner()?cases.map(b=>link('UserRound',label(b.emp),b.state==='debt'?'Долг сотрудника':'Расхождение','resolve('+b.id+')',fmt(b.diff))).join(''):'')||'<p class="box">Нет платежей и сдач на проверке</p>')+
 disclosure('У сотрудников · '+fmt(heldTotal()),staff.filter(s=>balance(s.id)).map(s=>box(esc(s.name),fmt(balance(s.id)))).join('')||'Все деньги сданы')+
 disclosure('Сдачи и решения',bags.map(b=>wrap(box(label(b.emp)+' · № '+b.id,fmt(b.n))+box(dateLabel(b.at),b.state==='wait'?'На проверке':fmt(b.fact))+(b.diff?box('Разница',fmt(b.diff)):'')+esc(b.decision||b.note||''))).join('')||'Нет сдач')
}
const heldTotal=()=>sum(staff.map(s=>balance(s.id)))
const categories=['Топливо','Ремонт автомобиля','Доставка по магазинам','Аренда','Связь','Коммунальные услуги','Налоги','Банковская комиссия','Прочее']
function seedExpenses(){
 for(const b of Stock.supplierBills().filter(b=>b.done))dues.push({id:b.id,paid:b.cn,shipping:b.shipping,opening:true})
 for(const [k,n,age] of [[3,85000,9],[0,7200,3],[2,14800,2],[5,5400,5],[1,28000,7],[0,3500,1],[4,2200,4],[7,1350,2]]){
 const at=ago(age)+36000000,e=add(categories[k],c(n),k%3,null,{at,author:'Демо',category:categories[k]})
 expenses.push({n:c(n),at,title:e.title,note:'Демо',entry:e.id})
 }
 const s={worker:100,month:dayKey(stamp()).slice(0,7),salary:3500000,premium:500000,kpi:bonus(100),paid:1500000,at:today(),id:++seq}
 slips.push(s);add('Аванс · '+staff[0].name,s.paid,0,null,{author:'Демо',category:'Зарплата',slip:s.id})
}
function purchases(){
 return Stock.supplierBills().map(b=>{const a=dues.find(x=>x.id===b.id)||{paid:0,shipping:0};return {...b,paid:a.paid,paidShip:a.shipping,cnLeft:b.cn-a.paid,shipLeft:b.shipping-a.shipping,opening:a.opening}})
}
function hasPayment(id){return dues.some(x=>x.id===id&&(x.paid||x.shipping))}
function providers(){
 if(!office())return
 sheet('Поставщики',(owner()?Studio.partners(true):'')+search('Поставщик или номер')+purchases().map(b=>'<div data-fin="">'+swRow(link('Truck','№ '+b.id+' · '+esc(b.title),b.date+' · логистика '+fmt(b.shipLeft),'vendor('+b.id+')',b.cnLeft?(b.cnLeft/100).toLocaleString('ru')+' ¥':'Оплачено'),b.cnLeft?swMain('Поставщик',"Fin.vendor("+b.id+",'cn')",'Coins'):'',b.shipLeft?swAction('Доставка',"Fin.vendor("+b.id+",'ship')",'Truck','sw-change'):'')+'</div>').join('')+empty)
}
function vendor(id,kind=''){
 if(!office())return
 const b=purchases().find(x=>x.id===id);if(!b)return
 const cn=kind==='cn',max=cn?b.cnLeft:b.shipLeft
 sheet('Расчёты · заказ поставщику № '+id,wrap(esc(b.title)+box('Поставщику осталось',(b.cnLeft/100).toLocaleString('ru')+' ¥')+box('Карго и прочие расходы',fmt(b.shipLeft))+(b.opening?'<small>Закрыто до начала учёта</small>':''))+
 (!kind?((b.cnLeft?act('Оплатить поставщику',"vendor("+id+",'cn')"):'')+(b.shipLeft?act('Оплатить доставку',"vendor("+id+",'ship')",true):'')):
 select() +field('supplierAmt',cn?'Оплата, ¥':'Оплата, ₽',max/100)+(cn?field('fx','Фактический курс, ₽ за 1 ¥',b.rate):'')+act('Сверить и списать',"payVendor("+id+",'"+kind+"')"))+
 h('Связанные документы')+supplierPayments(id)+(owner()?act('Открыть заказ поставщику','buyDoc('+id+')',true):''))
}
function buyDoc(id){if(owner())Stock.open(id)}
async function payVendor(id,kind){
 if(!office())return
 const b=purchases().find(x=>x.id===id),from=+val('acc'),n=amount('supplierAmt'),cn=kind==='cn',rate=cn?Number(val('fx').replace(',','.')):1,rubAmt=Math.round(n*rate)
 if(!b||!n||n>(cn?b.cnLeft:b.shipLeft)||!account(from)||!(rate>0&&rate<10000)||!rubAmt||rubAmt>balance(from))return Studio.warn('Проверьте долг, курс и остаток счёта')
 if(!await Studio.confirm('Списать '+fmt(rubAmt)+' за поставку № '+id+'?'))return
 let a=dues.find(x=>x.id===id)
 if(!a){a={id,paid:0,shipping:0};dues.push(a)}
 a[cn?'paid':'shipping']+=n
 const category=cn?'Закупка товара':'Карго'
 const e=add(category+' № '+id+' · '+b.title+(cn?' · '+n/100+' ¥ × '+rate:''),rubAmt,from,null,{vendor:id,category})
 const diff=rubAmt-Math.round(n*b.rate)
 if(cn&&diff)expenses.unshift({title:'Курсовая разница',at:e.at,n:diff,note:'Поставка № '+id,entry:e.id})
 done('Платёж проведён')
}
async function expense(save=false){
 if(!office())return
 if(!save)return sheet('Расход',selectBox('category','Статья',categories.map(x=>[x,x]),categories[0])+field('expenseAmt','Сумма, ₽')+select()+field('costDate','Дата начисления',dayKey(stamp()),'text').replace('<input','<input type="date" max="'+dayKey(stamp())+'"')+field('comment','Назначение или автомобиль','','text')+'<p>Карго по закупке проводите в разделе поставщиков.</p>'+act('Провести расход','expense(true)'))
 const n=amount('expenseAmt'),from=+val('acc'),title=val('category'),note=val('comment'),at=Date.parse(val('costDate')+'T00:00:00')
 if(!n||!account(from)||balance(from)<n||!categories.includes(title)||!(at<=stamp()))return Studio.warn('Проверьте сумму, счёт и дату')
 if(!await Studio.confirm(title+' · '+fmt(n)+'?'))return
 const e=add(title+(note?' · '+note:''),n,from,null,{category:title})
 expenses.unshift({title,n,at,note,entry:e.id});done('Расход проведён')
}
async function undoExpense(id){
 if(!office())return
 const x=expenses.find(x=>x.entry===id),e=book.find(x=>x.id===id)
 if(!x||!e||x.void||!categories.includes(x.title))return
 const why=await Studio.prompt('Вернуть '+fmt(x.n)+' на счёт? Укажите причину');if(!why?.trim())return
 const r=add('Сторно № '+id+' · '+why,x.n,null,e.from,{category:x.title})
 x.void=r.id;expenses.unshift({title:x.title,n:-x.n,at:x.at,note:why,entry:r.id,void:id});done('Сторно проведено')
}
const month=()=>dayKey(stamp()).slice(0,7),earned=s=>s.salary+s.premium+s.kpi
const bonus=id=>id>=100&&id<200?sum(d.orders.filter(o=>o.rep===id-100&&confirmed(o)&&dayKey(o.shipDate||o.created).slice(0,7)===month()).map(o=>c(orderBonus(o)))):0
function payroll(){
 if(!office())return
 sheet('Зарплата · '+month(),'<p>Сначала начислите оклад и премии. Аванс уменьшает остаток к выдаче.</p>'+search('Сотрудник')+staff.map(x=>{
 const s=slips.find(s=>s.worker===x.id&&s.month===month())
 return '<div data-fin="">'+swRow(link('UserRound',esc(x.name),s?'Выдано '+fmt(s.paid):'Начислить за месяц','salary('+x.id+')',s?fmt(earned(s)-s.paid):icon('ChevronRight')),s?swMain('Изменить',"Fin.salary("+x.id+",'edit')",'Pencil'):'',s&&earned(s)>s.paid?swAction('К выдаче','Fin.salary('+x.id+')','Coins','sw-change'):'')+'</div>'
 }).join('')+empty)
}
async function salary(id,mode=''){
 if(!office()||!staff.some(x=>x.id===id))return
 let s=slips.find(x=>x.worker===id&&x.month===month())
 if(mode==='save'){
 const salary=amount('salary'),premium=amount('premium'),kpi=amount('kpi'),total=salary+premium+kpi
 if(!total||total<(s?.paid||0))return Studio.warn('Проверьте начисление и сумму выплат')
 if(!await Studio.confirm('Начисление за '+month()+' составит '+fmt(total)+'?'))return
 if(!s){s={id:++seq,worker:id,month:month(),paid:0,at:today()};slips.push(s)}
 Object.assign(s,{salary,premium,kpi});log('Начисление · '+label(id)+' · '+fmt(total)+' · '+who());render();return salaryView(id)
 }
 if(mode==='pay'&&s){
 const from=+val('acc'),n=amount('wage')
 if(!n||!account(from)||n>balance(from)||n>earned(s)-s.paid)return Studio.warn('Проверьте сумму к выплате и остаток')
 if(!await Studio.confirm('Выдать '+label(id)+' '+fmt(n)+'?'))return
 add((n===earned(s)-s.paid?'Зарплата':'Аванс')+' · '+label(id),n,from,null,{category:'Зарплата',slip:s.id});s.paid+=n;done('Выплата учтена');return
 }
 if(!s||mode==='edit')return sheet(label(id),field('salary','Оклад, ₽',(s?.salary||0)/100)+field('premium','Премия, ₽',(s?.premium||0)/100)+field('kpi','KPI, ₽',bonus(id)/100)+'<p>KPI рассчитан по оплаченным доставкам за текущий месяц. Проверьте сумму перед сохранением.</p>'+act('Сохранить начисление',"salary("+id+",'save')"))
 salaryView(id)
}
function salaryView(id){
 const s=slips.find(x=>x.worker===id&&x.month===month()),left=earned(s)-s.paid
 sheet(label(id),wrap(box('Оклад',fmt(s.salary))+box('Премия',fmt(s.premium))+box('KPI',fmt(s.kpi))+box('Выплачено',fmt(s.paid))+box('К выдаче',fmt(left)))+(left?select()+field('wage','Аванс или выплата, ₽',left/100)+act('Выплатить',"salary("+id+",'pay')"):'')+act('Пересчитать начисление',"salary("+id+",'edit')",true)+entries(book.filter(x=>x.slip===s.id)))
}
const liabilities=()=>sum(purchases().map(b=>Math.round(b.cnLeft*b.rate)+b.shipLeft))
const wages=()=>sum(slips.map(s=>earned(s)-s.paid))
function costs(){
 return ui(pageTitle('Расходы','Обязательства · '+fmt(liabilities()+wages()))+act('Новый расход','expense()')+link('Truck','Поставщики и карго','Осталось по курсу закупки','providers()',fmt(liabilities()))+link('UserRound','Зарплата и KPI','Начислить или выдать','payroll()',fmt(wages()))+h('Начисленные расходы')+
 expenses.map(x=>{const f=link('ClipboardList',esc(x.title),dateLabel(x.at)+' · '+esc(x.note||'')+(x.void?' · сторно':''),x.entry?'entry('+x.entry+')':'homeSheet()',fmt(x.n));return x.entry&&!x.void&&categories.includes(x.title)?swipe(f,['Детали','entry('+x.entry+')','ClipboardList'],['Сторно','undoExpense('+x.entry+')','X']):f}).join(''))
}
function homeSheet(){sheet('Сдачи',queue())}
function shortcuts(){return owner()?link('Package','Закупки и склад','Поставки, товары и документы','stock()')+link('Coins','Расходы и обязательства','Зарплата, карго и оплата поставщикам','openCosts()'):link('Coins','Начисления','Зарплата и авансы','payroll()')}
function stock(){if(owner())sheet('Склад и закупки',row('House','Обзор закупок','Потребность и аналитика','go(8)')+row('Truck','Закупки','Создание и поставки','go(0)')+row('Boxes','Товары','Остатки и комплекты','go(1)')+row('ClipboardList','Документы','Движение товара','go(2)'))}
function openCosts(){if(office())go(owner()?9:7)}
function home(){
 return ui(pageTitle(owner()?'Владелец':'Бухгалтер',dateLabel(stamp()))+wrap('<small class="wl-kicker">'+icon('Wallet')+'На счетах и в кассах</small><strong>'+fmt(sum(accounts.map(a=>balance(a.id))))+'</strong>'+box('У сотрудников',fmt(heldTotal()))+box('Просрочено',fmt(sum(shops.map((_,i)=>late(i)))))+act('Принять оплату','pickClient()'))+(owner()?disclosure('Сдачи и платежи на проверке',queue()):queue())+h('Быстрые действия')+link('Coins','Расходы и обязательства','Поставщики, зарплата и прочее','openCosts()')+(owner()?link('Boxes','Склад и закупки','Товары и поставки','stock()'):'')+disclosure('Последние операции',entries(book.slice(0,4))))
}
function pickClient(){if(office())sheet('Выберите магазин',search('Магазин или город')+shops.map((s,i)=>'<div data-fin="">'+link('Store',esc(s),esc(addr[i]),'pay('+i+')',rub(d.debt[i]))+'</div>').join('')+empty)}
function model(){
 const start=ago(period-1),sales=[],lines=[]
 for(const o of d.orders.filter(x=>shipped(x)&&(x.shipDate||x.created)>=start)){
 let cost=0,estimate=false
 o.q.forEach((n,i)=>{
 if(!n)return
 const units=netQuantity(o,i),fifo=Stock.fifo(o,i),base=c((n-(o.restocked?.[i]||0))*(fifo??price(i)*.57)),revenue=c(units*orderPrice(o,i))
 if(fifo==null)estimate=true
 cost+=base;lines.push({o,i,units,cost:base,revenue})
 })
 sales.push({o,cost,revenue:c(saleValue(o)),estimate})
 }
 const charges=[...expenses.filter(x=>x.at>=start),...slips.filter(s=>s.at>=start).map(s=>({title:'Зарплата и KPI',at:s.at,n:earned(s),note:label(s.worker)})),...Stock.writeoffs(start).map(v=>({...v,title:'Коррекции запасов',note:'Документ № '+v.id}))]
 const revenue=sum(sales.map(x=>x.revenue)),cost=sum(sales.map(x=>x.cost)),gross=revenue-cost,spent=sum(charges.map(x=>x.n)),profit=gross-spent
 const physical=id=>id!==null&&id!==900
 const external=e=>physical(e.from)!==physical(e.to)
 const flow=book.filter(e=>e.at>=start&&external(e)),income=sum(flow.filter(e=>physical(e.to)).map(e=>e.n)),out=sum(flow.filter(e=>physical(e.from)).map(e=>e.n))
 const cash=sum(accounts.map(a=>balance(a.id)))+heldTotal()
 const gaps=balance(900),closing=cash,opening=sum(accounts.map(a=>a.start))+sum(book.filter(e=>e.at<start&&external(e)).map(e=>physical(e.to)?e.n:-e.n))
 return {sales,lines,revenue,cost,gross,charges,spent,profit,flow,income,out,cash,gaps,closing,opening}
}
const margin=(n,v)=>v?(n/v*100).toLocaleString('ru',{maximumFractionDigits:1})+' %':'—'
function report(){
 if(!owner())return ''
 const m=model(),stock=Stock.inventoryValue(),owing=c(sum(d.debt)),adv=sum(shops.map((_,i)=>credit(i))),net=m.closing+m.gaps+stock+owing-adv-liabilities()-wages()
 return ui(pageTitle('Отчёты','Управленческий учёт')+selectBox('period','Период',[1,7,30,90,180].map(n=>[n,n===1?'Сегодня':'Последние '+n+' дней']),period,'Fin.changePeriod(+this.value)')+
 wrap('<small class="wl-kicker">'+icon('Percent')+'Чистая прибыль по внесённым данным</small><strong>'+fmt(m.profit)+'</strong>'+box('Рентабельность продаж',margin(m.profit,m.revenue))+box('Выручка',fmt(m.revenue))+box('Себестоимость',fmt(m.cost))+box('Валовая прибыль',fmt(m.gross))+link('ClipboardList','Расходы','По статьям','breakdown()',fmt(m.spent))+
 '<small>По отгрузке, за вычетом возвратов. Для '+m.sales.filter(x=>x.estimate).length+' архивных отгрузок без партии взято 57% от опта. Налоги учитываются только при внесении.</small>')+
 Studio.trend(m.sales,period,ago(period-1))+h('Валовая прибыль')+[['sku','Товары','Package'],['store','Магазины','Store'],['rep','Торговые','UserRound']].map(([k,t,g])=>link(g,t,'Выручка, прибыль и маржа',"rank('"+k+"')")).join('')+
 h('Движение денег')+wrap(box('Деньги на начало',fmt(m.opening))+box('Поступления',fmt(m.income))+box('Выплаты',fmt(m.out))+box('Чистый поток',fmt(m.income-m.out))+box('Деньги на конец',fmt(m.closing))+act('По статьям и счетам','cashflow()',true))+
 h('На сегодня')+wrap(box('Кассы, счета и сотрудники',fmt(m.cash))+box('Расхождения и долги сотрудников',fmt(m.gaps))+box('Товар на складе',fmt(stock))+box('Долги покупателей',fmt(owing))+box('В том числе просрочка',fmt(sum(shops.map((_,i)=>late(i)))))+box('Авансы покупателей',fmt(adv))+box('Поставщики и доставка',fmt(liabilities()))+box('Зарплата к выдаче',fmt(wages()))+box('Оборотный капитал · оценка',fmt(net))+'<small>Остатки и долги на сегодня. Закупки в пути учитываются в обязательствах по плановому курсу. Архив продаж из складского прогноза без накладных в прибыль не включён.</small>'))
}
function changePeriod(n){period=n;render()}
function breakdown(){
 if(!owner())return
 const a=model().charges
 sheet('Расходы по статьям',[...new Set(a.map(x=>x.title))].map(t=>{
 const b=a.filter(x=>x.title===t)
 return disclosure(esc(t)+' · '+fmt(sum(b.map(x=>x.n))),b.map(x=>box(dateLabel(x.at)+' · '+esc(x.note||t),fmt(x.n))).join(''))
 }).join('')||'Расходов нет')
}
function cashflow(){
 if(!owner())return
 const m=model(),a=m.flow,k=e=>e.category||(e.from===900||e.to===900?'Расхождения':e.from===null?'Поступления магазинов':'Сторно платежей')
 sheet('Движение денег',wrap(box('Сальдо потока',fmt(m.income-m.out))+'<small>Перемещения и сдача исключены. Ниже показано фактическое движение по каждому счёту, включая переводы.</small>')+
 accounts.map(x=>{const b=book.filter(e=>e.at>=ago(period-1)&&(e.from===x.id||e.to===x.id)),plus=sum(b.filter(e=>e.to===x.id).map(e=>e.n)),minus=sum(b.filter(e=>e.from===x.id).map(e=>e.n));return disclosure(esc(x.title)+' · '+fmt(balance(x.id)),box('На начало',fmt(balance(x.id)-plus+minus))+box('Приход',fmt(plus))+box('Расход',fmt(minus))+entries(b))}).join('')+
 h('Внешние операции')+[...new Set(a.map(k))].map(t=>{const b=a.filter(e=>k(e)===t);return disclosure(esc(t)+' · '+fmt(sum(b.map(e=>e.n*(e.from===null||e.from===900?1:-1)))),entries(b))}).join(''))
}
function rank(type,pick=-1){
 if(!owner())return
 const m=model(),map=new Map()
 for(const x of m.lines){
 const id=type==='sku'?x.i:type==='rep'?x.o.rep:x.o.i
 if(!map.has(id))map.set(id,{id,name:type==='sku'?products[id].name:type==='rep'?d.reps[id].name:shops[id],rev:0,cost:0,orders:new Map()})
 const a=map.get(id);a.rev+=x.revenue;a.cost+=x.cost;a.orders.set(x.o.id,(a.orders.get(x.o.id)||0)+x.revenue-x.cost)
 }
 const rows=[...map.values()].sort((a,b)=>(b.rev-b.cost)-(a.rev-a.cost))
 if(pick>=0){const x=map.get(pick);return sheet(esc(x.name),wrap(box('Выручка',fmt(x.rev))+box('Себестоимость',fmt(x.cost))+box('Валовая прибыль',fmt(x.rev-x.cost))+box('Маржа',margin(x.rev-x.cost,x.rev)))+h('Прибыль по накладным')+[...x.orders].map(([id,n])=>box('№ '+id,fmt(n))).join('')+act('К списку',"rank('"+type+"')",true))}
 sheet('По валовой прибыли',search('Поиск')+rows.map(x=>'<div data-fin="">'+link('Percent',esc(x.name),fmt(x.rev)+' · '+margin(x.rev-x.cost,x.rev),"rank('"+type+"',"+x.id+")",fmt(x.rev-x.cost))+'</div>').join('')+empty)
}
function printAct(){
 const src=document.querySelector('dialog[open] .fin-statement')
 if(!office()||!src)return
 document.getElementById('invoices')?.remove()
 const paper=document.createElement('div')
 paper.id='invoices';paper.className='inventory'
 paper.innerHTML='<h2>WorkLine · Акт сверки · '+dateLabel(stamp())+'</h2>'+src.innerHTML
 document.body.append(paper)
 window.addEventListener('afterprint',()=>paper.remove(),{once:true})
 window.print()
}
function age(i){
 const a=[0,0,0,0,0],paid=[],events=[]
 for(const b of bills.filter(b=>b.i===i)){
 const n=Math.round((today()-due(b))/864e5)
 if(b.left){a[n<=0?0:n<=7?1:n<=30?2:3]+=b.left/100;if(n>0)a[4]++}
 if(!b.left&&b.n){const dates=payments(i).filter(p=>p.parts?.[b.id]).map(p=>p.at);if(dates.length)paid.push(Math.max(0,Math.round((Math.max(...dates)-b.at)/864e5)))}
 events.push([b.at,b.n])
 }
 for(const p of payments(i))events.push([p.at,-p.n+(p.refunded||0)])
 let net=0,peak=0
 for(const [at,n] of events.sort((a,b)=>a[0]-b[0])){if(at>=ago(29))peak=Math.max(net,peak);net+=n}
 return [...a,paid.length?Math.round(sum(paid)/paid.length)+' дн.':'—',Math.max(peak,net)/100]
}
const roadPaid=id=>expenses.find(x=>x.runId===id&&!x.void)
async function roadPost(id,value,save){
 if(!office()||roadPaid(id)||!trip(id)?.end||value!==Road.calc(trip(id)).cost)return
 const n=c(value),title='Доставка по магазинам',note='Рейс № '+id
 if(!save)return sheet(note,wrap('<b>'+fmt(n)+'</b><p>Топливо и прочие расходы вместе. Проверьте, что их не учли отдельно.</p>')+select()+button('Провести','Road.post('+id+',true)'))
 const from=+val('acc')
 if(!n||!account(from)||balance(from)<n)return Studio.warn('Недостаточно средств')
 if(!await Studio.confirm(note+' · списать '+fmt(n)+'?'))return
 const e=add(title+' · '+note,n,from,null,{category:title})
 expenses.unshift({title,n,at:stamp(),note,entry:e.id,runId:id});done('Расход проведён')
}
return {onHand:()=>[0,2].includes(d.r)?fmt(balance(key())):'',reviewCount:()=>office()?pays.filter(p=>p.status==='wait').length+bags.filter(b=>b.state==='wait').length:0,snapshot:()=>[fmt(sum(accounts.map(a=>balance(a.id)))),fmt(sum(shops.map((_,i)=>late(i)))),fmt(heldTotal())],addWorker:x=>staff.push(x),roadPaid,roadPost,shipmentPayments,supplierPayments,age,term:()=>days,advanceBalance:i=>credit(i)/100,init,sync,refundCustomer,overdue:i=>late(i)/100,filter,printAct,changePeriod,rank,breakdown,cashflow,homeSheet,pickClient,stock,openCosts,hasPayment,providers,vendor,buyDoc,payVendor,expense,undoExpense,payroll,salary,shopInfo,client,statement,pay,collect,detail,decide,reverse,allocate,wallet,submit,hand,resolve,createAcc,accountView,transfer,entry,setTerm,clients,money,home,shortcuts,report,costs}
})()
