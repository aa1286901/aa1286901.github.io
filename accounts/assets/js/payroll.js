/* Live payroll UI, backed by authoritative API operations, not a local ledger. */
const Payroll=(()=>{
const office=()=>[5,6].includes(myRole),termsMap=()=>d.payrollTerms||{},fin=()=>Fin.snapshot(),
 nowMonth=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'}).slice(0,7),
 monthOf=t=>new Date(t).toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'}).slice(0,7),
 cash=n=>rub((n||0)/100),earn=s=>(s.salary||0)+(s.premium||0)+(s.kpi||0),
 left=s=>earn(s)-(s.paid||0),line=(a,b)=>'<div class="inv-line"><span>'+esc(a)+'</span><b>'+esc(b)+'</b></div>',
 panel=(t,body)=>infoSheet(t,'<div class="inventory fin">'+body+'</div>'),
 btn=(label,fn,alt=false)=>button(label,'Payroll.'+fn,alt?'btn alt':'btn'),
 field=(id,label,v=0,type='number')=>'<label>'+esc(label)+'<input type="'+type+'" '+(type==='number'?'inputmode="decimal" step="0.01" min="0" ':'')+'id="pr-'+id+'" value="'+esc(v)+'"></label>',
 value=k=>document.getElementById('pr-'+k)?.value||'',
 num=k=>{const s=value(k).trim().replace(',','.');return /^\d{1,10}(\.\d{1,2})?$/.test(s)?Math.round(Number(s)*100):NaN},
 worker=id=>fin().staff.find(s=>s.id===id),
 role=id=>id>100&&id<200&&d.reps[id-100]?0:id>=200&&id<300&&d.drivers[id-200]?2:d.workers?.[id]?.role??(id>=300&&id<400?4:-1),
 defaults=id=>({salary:0,salesBp:0,productBonus:role(id)===0,piece:0,metric:'none'}),
 terms=id=>termsMap()[id]||defaults(id),
 periods=()=>[...new Set([nowMonth(),...fin().slips.map(s=>s.month)])].sort().reverse(),
 slips=id=>fin().slips.filter(s=>s.worker===id).sort((a,b)=>b.month.localeCompare(a.month)),
 labels={none:'Без сдельной оплаты',paidOrders:'Оплаченный заказ',packed:'Собранный заказ',trips:'Завершённый рейс',deliveries:'Доставленный заказ'},
 choices=id=>({0:['none','paidOrders'],1:['none','packed'],2:['none','trips','deliveries']}[role(id)]||['none']),
 name=id=>worker(id)?.name||'Сотрудник',
 date=t=>new Date(t).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'}),
 q=s=>JSON.stringify(s).replaceAll('"','&quot;')
let selected=nowMonth()
function metric(id,period,t){
 let revenue=0,product=0,orders=0,trips=0,packed=0,deliveries=0
 const r=role(id),driverTrips=new Set()
 if(r===2)for(const trip of d.trips)if(trip.driver===id-200){driverTrips.add(trip.id);if(trip.end&&monthOf(trip.end)===period)trips++}
 for(const o of d.orders){
  const rep=r===0&&o.rep===id-100,pack=r===1&&o.packedByUid===id,drive=r===2&&driverTrips.has(o.run)
  if(pack&&o.packedAt&&monthOf(o.packedAt)===period&&![5,12].includes(o.s))packed++
  if(o.s!==4||!o.shipDate||monthOf(o.shipDate)!==period)continue
  if(drive)deliveries++
  if(!(rep||pack||drive)||!o.paid)continue
  if(rep)orders++
  for(let i=0;i<o.q.length;i++){
   const line=Math.max(0,o.q[i]-(o.returned?.[i]||0))*Math.round((o.prices?.[i]||0)*100)
   revenue+=line;if(rep&&t.productBonus)product+=Math.round(line*(o.rates?.[i]||0)/100)
  }
 }
 const units=({paidOrders:orders,packed,trips,deliveries}[t.metric]||0),commission=Math.round(revenue*(t.salesBp||0)/10000),piece=(t.piece||0)*units
 return {revenue,product,commission,piece,units,total:product+commission+piece}
}
function select(m){if(/^20\d\d-(0[1-9]|1[0-2])$/.test(m)&&m<=nowMonth()){selected=m;closePanel();go(17)}}
function list(){
 if(!office())return
 if(selected>nowMonth())selected=nowMonth()
 const all=fin().staff.filter(w=>role(w.id)>=0||slips(w.id).length),rows=all.map(w=>{
  const s=slips(w.id).find(s=>s.month===selected),sub=s?'Выдано '+cash(s.paid):'Начисление не создано'
  const a='Payroll.person('+w.id+')'
  return '<div data-fin="">'+swRow(row('UserRound',esc(w.name),esc(sub),a,s?cash(left(s)):'—'),myRole===5?swMain('Условия','Payroll.editTerms('+w.id+')','Pencil'):'',swAction('История',a,'Clock'))+'</div>'
 }).join('')
 panel('Зарплата','<p>Начисления и выплаты — разные документы. Фактическая выдача уменьшает остаток к оплате.</p>'+
 '<label>Расчётный месяц<input id="pr-select" type="month" max="'+nowMonth()+'" value="'+selected+'" onchange="Payroll.select(this.value)"></label>'+
 wrap(line('К выдаче за месяц',cash(fin().slips.filter(s=>s.month===selected).reduce((n,s)=>n+left(s),0)))+
 line('Задолженность за все месяцы',cash(fin().slips.reduce((n,s)=>n+left(s),0))))+
 '<input type="search" aria-label="Сотрудник" placeholder="Поиск сотрудника" oninput="Fin.filter(this)">'+rows+'<p class="fin-none" hidden>Ничего не найдено</p>')
}
function termsBody(t){
 return wrap(line('Оклад в месяц',cash(t.salary))+line('Процент с оплаченных доставок',((t.salesBp||0)/100)+' %')+
 (t.productBonus?line('Бонусы по товарам','Да'):'')+line(labels[t.metric]||'Сдельная оплата',t.metric==='none'?'—':cash(t.piece)))
}
function person(id){
 if(!office()||!worker(id))return
 const all=slips(id),s=all.find(s=>s.month===selected)
 panel(name(id),termsBody(terms(id))+(myRole===5?btn('Изменить условия оплаты','editTerms('+id+')',true):'')+
 wrap(line('Начислено за все месяцы',cash(all.reduce((a,s)=>a+earn(s),0)))+line('Выплачено',cash(all.reduce((a,s)=>a+s.paid,0)))+line('К выдаче',cash(all.reduce((a,s)=>a+left(s),0))))+
 btn(s?'Начисление за '+selected:'Начислить за '+selected,s?'docView('+id+','+q(selected)+')':'accrue('+id+','+q(selected)+')')+
 h('История начислений')+(all.map(s=>row('ClipboardList','Начисление № '+s.id,s.month+' · К выдаче '+cash(left(s)),'Payroll.docView('+id+','+q(s.month)+')',cash(earn(s)))).join('')||'<p>Начислений ещё нет.</p>')+
 btn('К списку','back()',true))
}
function back(){closePanel();go(17)}
function editTerms(id){
 if(!office()||myRole!==5||!worker(id))return
 const t=terms(id),r=role(id),supported=[0,1,2].includes(r)
 panel('Условия · '+name(id),field('salary','Оклад, ₽',t.salary/100)+
 (supported?field('rate','Процент от оплаченных доставок, %',t.salesBp/100):'<p>Для этой должности доступны оклад и ручные премии. Автоматический показатель не определён.</p>')+
 (r===0?'<label><input id="pr-product" type="checkbox" '+(t.productBonus?'checked':'')+'> Дополнительно учитывать бонусы по товарам</label>':'')+
 '<label>Сдельная оплата<select id="pr-metric">'+choices(id).map(v=>'<option value="'+v+'" '+(t.metric===v?'selected':'')+'>'+labels[v]+'</option>').join('')+'</select></label>'+
 field('piece','Оплата за единицу, ₽',t.piece/100)+
 '<p>Новые условия применяются к новым начислениям. Сохранённые документы не пересчитываются сами.</p>'+
 (r===1?'<p>Сборка учитывается только при наличии записи о том, кто подтвердил сборку; исторические действия без сотрудника не начисляются автоматически.</p>':'')+
 btn('Сохранить условия','saveTerms('+id+')')+btn('Назад','person('+id+')',true))
}
function saveTerms(id){
 if(myRole!==5)return
 const salary=num('salary'),salesBp=[0,1,2].includes(role(id))?num('rate'):0,piece=num('piece')
 if(![salary,salesBp,piece].every(Number.isSafeInteger)||salesBp>10000)return alert('Проверьте суммы и процент от 0 до 100.')
 return Office.send('payrollTerms',{worker:id,salary,salesBp,piece,metric:value('metric'),productBonus:document.getElementById('pr-product')?.checked===true},'payroll:'+id+':'+selected)
}
function accrue(id,m,recalc=false){
 if(!office()||!worker(id))return
 const s=slips(id).find(s=>s.month===m),t=s?.terms||terms(id),v=metric(id,m,t),old=s&&!recalc,kpi=old?s.kpi:v.total
 panel('Начисление · '+name(id),'<p>Расчётный месяц: '+esc(m)+'</p>'+field('salary','Оклад, ₽',(s?.salary??t.salary)/100)+field('premium','Ручная премия, ₽',(s?.premium||0)/100)+
 wrap(line('KPI',cash(kpi))+(old?'<small>Сохранённое значение KPI. Для пересчёта используйте отдельное действие.</small>':line('Оплаченные доставки',cash(v.revenue))+line('Процент',cash(v.commission))+line('Бонусы за товары',cash(v.product))+line('Сдельно · '+v.units+' ед.',cash(v.piece))))+
 (s?line('Уже выдано',cash(s.paid)):'')+
 '<p>Расчёт учитывает подтверждённые отгрузки за выбранный месяц. После сохранения начисление не меняется автоматически.</p>'+
 btn(s?'Сохранить корректировку':'Провести начисление','postAccrue('+id+','+q(m)+','+recalc+')')+
 (old?btn('Пересчитать KPI по сохранённым условиям','accrue('+id+','+q(m)+',true)',true):'')+btn('Назад','person('+id+')',true))
}
function postAccrue(id,m,recalc){
 if(!office())return
 const salary=num('salary'),premium=num('premium')
 if(!Number.isSafeInteger(salary)||!Number.isSafeInteger(premium))return alert('Проверьте суммы.')
 if(!confirm('Сохранить начисление за '+m+'? Деньги из кассы не списываются.'))return
 return Office.send('payrollAccrue',{worker:id,month:m,salary,premium,recalc},'payroll:'+id+':'+m)
}
function documents(s,pays){
 return wrap(line('Месяц',s.month)+line('Документ №',String(s.id))+line('Оклад',cash(s.salary))+line('Премия',cash(s.premium))+line('KPI',cash(s.kpi))+
 (s.metrics?line('Процент',cash(s.metrics.commission))+line('Бонусы товаров',cash(s.metrics.product))+line('Сдельная оплата',cash(s.metrics.piece)):'')+
 line('Начислено',cash(earn(s)))+line('Выдано',cash(s.paid))+line('Остаток к выдаче',cash(left(s))))+
 h('Документы выплат')+(pays.map(p=>wrap(line('Выплата № '+p.id,cash(p.n))+line('Дата',date(p.at))+(office()&&p.from!=null?line('Счёт',fin().accounts.find(a=>a.id===p.from)?.title||'—'):'')
 )).join('')||'<p>Выплат ещё нет.</p>')+
 ((pays.reduce((n,p)=>n+p.n,0)!==s.paid)?'<small>В старых данных сумма выданного может отличаться от сохранившихся документов выплат.</small>':'')+
 ((s.revisions||[]).length?disclosure('История корректировок',s.revisions.map(r=>wrap(line(date(r.at),cash(r.salary+r.premium+r.kpi)))).join('')):'')
}
function docView(id,m){
 if(!office()||!worker(id))return
 const s=slips(id).find(s=>s.month===m)
 if(!s)return person(id)
 const pays=fin().book.filter(p=>p.slip===s.id)
 panel('Начисление № '+s.id,documents(s,pays)+(left(s)>0?btn('Выдать аванс или зарплату','pay('+id+','+q(m)+')'):'')+
 btn('Корректировать начисление','accrue('+id+','+q(m)+')',true)+btn('Назад','person('+id+')',true))
}
function pay(id,m){
 if(!office())return
 const s=slips(id).find(s=>s.month===m);if(!s||left(s)<=0)return
 panel('Выплата · '+name(id),line('Начисление №',String(s.id))+line('Остаток',cash(left(s)))+
 '<label>Откуда выплатить<select id="pr-from">'+fin().accounts.map(a=>'<option value="'+a.id+'">'+esc(a.title)+'</option>').join('')+'</select></label>'+
 field('amount','Сумма выплаты, ₽',left(s)/100)+btn('Подтвердить выплату','postPay('+id+','+q(m)+')')+
 btn('Назад','docView('+id+','+q(m)+')',true))
}
function postPay(id,m){
 if(!office())return
 const s=slips(id).find(s=>s.month===m),n=num('amount'),from=Number(value('from'))
 if(!s||!(n>0&&n<=left(s))||!Number.isSafeInteger(from))return alert('Проверьте сумму выплаты.')
 if(!confirm('Выдать '+name(id)+' '+cash(n)+'? Деньги будут списаны со счёта.'))return
 const key=globalThis.crypto?.randomUUID?.()||'pay-'+Date.now()+'-'+Math.random().toString(36).slice(2)
 return Office.send('payrollPay',{worker:id,month:m,slip:s.id,n,from,key},'payroll:'+id+':'+m)
}
function self(){
 if(office())return go(17)
 const a=d.payrollSelf
 panel('Моя зарплата',a?termsBody(a.terms)+wrap(line('Начислено',cash(a.slips.reduce((n,s)=>n+earn(s),0)))+line('Выплачено',cash(a.slips.reduce((n,s)=>n+s.paid,0)))+line('К выдаче',cash(a.slips.reduce((n,s)=>n+left(s),0))))+
 h('История начислений')+(a.slips.slice().sort((a,b)=>b.month.localeCompare(a.month)).map(s=>row('ClipboardList','Начисление № '+s.id,s.month+' · К выдаче '+cash(left(s)),'Payroll.selfDoc('+s.id+')',cash(earn(s)))).join('')||'<p>Начислений ещё нет.</p>'):'<p>Нет доступных начислений.</p>')
}
function selfDoc(id){
 if(office())return
 const a=d.payrollSelf,s=a?.slips.find(s=>s.id===id)
 if(!s)return self()
 panel('Начисление № '+s.id,documents(s,a.payments.filter(e=>e.slip===s.id))+btn('Назад','self()',true))
}
function resume(id,m){if(m&&/^20\d\d-(0[1-9]|1[0-2])$/.test(m)&&m<=nowMonth())selected=m;go(17);person(id)}
function openStaff(uid){
 if(!office())return
 let id=uid<10000?100+uid:d.workers?.[uid]?.role===2?200+d.workers[uid].index:uid
 if(worker(id))person(id)
}
return {list,select,back,person,editTerms,saveTerms,accrue,postAccrue,docView,pay,postPay,self,selfDoc,openStaff,resume,metric}
})()
