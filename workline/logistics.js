const Road=(()=>{
const centers={'Избербаш':[42.57,47.87],'Каякент':[42.39,47.91],'Новокаякент':[42.39,47.98],'Дербент':[42.06,48.29],'Махачкала':[42.98,47.5],'Семёндер':[43,47.4],'Шамхал':[43.06,47.34],'Каспийск':[42.88,47.64],'Манас':[42.7,47.68],'Карабудахкент':[42.71,47.56],'Дагестанские Огни':[42.11,48.19],'Мамедкала':[42.17,48.12],'Магарамкент':[41.62,48.35],'Касумкент':[41.68,48.15],'Ахты':[41.46,47.74],'Хасавюрт':[43.25,46.59],'Кизилюрт':[43.2,46.87],'Бабаюрт':[43.6,46.78],'Кизляр':[43.85,46.71],'Тарумовка':[44.08,46.54],'Кочубей':[44.39,46.55]}
const depot=centers.Махачкала
const pt=i=>stops[i][1]?stops[i][1].split(',').map(Number):centers[zone({i})]
const dist=(a,b)=>Math.hypot((a[0]-b[0])*111,(a[1]-b[1])*81)
const km=(a,start=depot)=>a.reduce((s,i,k)=>s+dist(k?pt(a[k-1]):start,pt(i)),0)
function best(a,start=depot){
 let b=a.slice(),len=km(a,start)
 for(let pass=0;pass<15;pass++){
 let improved=false
 for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++){
 const old=dist(i?pt(b[i-1]):start,pt(b[i]))+(j+1<b.length?dist(pt(b[j]),pt(b[j+1])):0)
 const next=dist(i?pt(b[i-1]):start,pt(b[j]))+(j+1<b.length?dist(pt(b[i]),pt(b[j+1])):0)
 if(next<old-.001){b.splice(i,j-i+1,...b.slice(i,j+1).reverse());improved=true}
 }
 if(!improved)break
 }
 return km(b,start)<len?b:a.slice()
}
const driver=t=>!!t&&d.r===2&&t.driver===d.driver
const access=t=>t&&([1,3,5,6].includes(d.r)||driver(t))
const office=()=>[5,6].includes(d.r)
const btn=(s,f)=>secondary(s,'Road.'+f)
const line=(a,b)=>'<div class="wl-pair"><span>'+esc(a)+'</span><b>'+esc(b)+'</b></div>'
const num=(k,s,v)=>'<label>'+s+'<input id="road-'+k+'" inputmode="decimal" value="'+v+'"></label>'
const read=k=>{const s=$('#road-'+k).value.trim().replace(',','.');return /^\d{1,6}(\.\d{1,3})?$/.test(s)?+s:NaN}
const route=t=>t.route?.length?t.route:unique(cargo(t))
const known=a=>a.every(i=>pt(i)?.length===2&&pt(i).every(Number.isFinite))
function data(t){
 
 return t.road??={cap:[1500,1300,1500][t.car]||1500,vol:[12,10,14][t.car]||12,count:100,rate:16,price:64,extra:0,actual:0,litres:0,track:[]}
}
function load(t){
 const a=cargo(t),x=data(t),n=boxes(a)
 let kg=n*.45,v=0
 for(const o of a)o.q.forEach((q,j)=>{if(q){kg+=q*products[j].kg;v+=q*products[j].liters}})
 kg=Math.ceil(kg*10)/10;v=Math.ceil(Math.max(v,n*45))/1000
 return {kg,v,n,full:kg>x.cap||v>x.vol||n>x.count}
}
function calc(t){
 const x=data(t),a=route(t),length=x.actual||(known(a)&&a.length?Math.ceil(km(a)+dist(pt(a.at(-1)),depot)):0),litres=x.litres||Math.round(length*x.rate)/100
 return {length,litres,cost:Math.round((litres*x.price+x.extra)*100)/100}
}
function edit(id,save=false){
 const t=trip(id);if(!access(t))return
 const x=data(t),spec=d.r===1&&!t.end&&t.phase!=='sent',cash=(office()||driver(t))&&!Fin.roadPaid(id)
 const fields=[...(spec?[['cap','Грузоподъёмность, кг'],['vol','Кузов, м³'],['count','Максимум ящиков']]:[]),...(cash?[['actual','Пробег, км · 0 для оценки'],['rate','Расход на 100 км, л'],['litres','Фактически, л · 0 для расчёта'],['price','Цена литра, ₽'],['extra','Прочие расходы, ₽']]:[])]
 if(!fields.length)return
 if(!save)return infoSheet('Рейс № '+id,fields.map(([k,s])=>num(k,s,x[k])).join('')+button('Сохранить','Road.edit('+id+',true)'))
 const values=Object.fromEntries(fields.map(([k])=>[k,read(k)]))
 if(Object.entries(values).some(([k,v])=>!Number.isFinite(v)||(!v&&!['actual','litres','extra'].includes(k))||k==='count'&&!Number.isInteger(v)))return Studio.warn('Проверьте значения')
 Object.assign(x,values,{sample:false});render();report(id)
}
function bar(s,n,max){return line(s,n+' / '+max)+'<progress style="width:100%;accent-color:var(--red)" value="'+n+'" max="'+max+'"></progress>'}
function tile(t){
 if(!access(t))return ''
 const x=data(t),l=load(t)
 return row('Truck','Логистика рейса',(l.full?'Перегруз · ':'')+l.kg+' кг · '+l.v+' м³ · '+l.n+' ящ.','Road.report('+t.id+')',l.full?'⚠':icon('ChevronRight'))
}
function report(id){
 const t=trip(id);if(!access(t))return
 const x=data(t),a=cargo(t),l=load(t),c=calc(t),failed=a.filter(o=>o.s===5),paid=Fin.roadPaid(id),p=x.track.at(-1)
 infoSheet('Логистика · № '+id,wrap('<b>'+esc(t.truck)+'</b><p>Параметры рейса · демо</p>'+bar('Вес, кг',l.kg,x.cap)+bar('Объём, м³',l.v,x.vol)+bar('Ящики',l.n,x.count)+disclosure('Состав груза',products.map((p,j)=>{const n=sum(a.map(o=>o.q[j]||0));return n?line(p.name+' × '+n,(n*p.kg).toFixed(1)+' кг · '+(n*p.liters)+' л'):''}).join('')+'<p>Оценка по демоданным. Учтена тара 450 г на ящик и минимум 45 л на ящик.</p>')+(l.full?'<p>Превышена вместимость. Выдача заблокирована.</p>':'')+(d.r===1&&!t.end&&t.phase!=='sent'?btn('Параметры машины','edit('+id+')'):''))+
 (office()||driver(t)?wrap(line(x.sample?'Пробег · пример':x.actual?'Пробег':'Оценка по прямой с возвратом',c.length+' км')+line('Топливо',c.litres+' л × '+x.price+' ₽')+line('Прочие расходы',rub(x.extra))+line('Стоимость рейса',rub(c.cost))+line('На точку',rub(Math.round(c.cost/Math.max(1,unique(a).length))))+(paid?'<p>Проведено · № '+paid.entry+'</p>':btn('Указать фактические расходы','edit('+id+')')+(office()&&t.end&&x.actual&&x.litres?btn('Провести расход','post('+id+')'):'<p>Для проведения нужны завершённый рейс, фактический пробег и литры.</p>'))):'')+
 wrap('<b>Геопозиция</b><p>Только в открытом демо на этом устройстве. После завершения запись прекращается.</p>'+(driver(t)&&running()===t?btn(watch!=null?'Остановить GPS':'Включить GPS','gps('+id+')'):'')+(p?disclosure('История GPS',x.track.slice(-20).reverse().map(v=>'<p><a target="_blank" rel="noopener" href="https://yandex.ru/maps/?pt='+v[1]+','+v[0]+'&z=16">'+clock(v[2])+' · ±'+v[3]+' м</a></p>').join('')):'')+(p?'<a class="btn alt" target="_blank" rel="noopener" href="https://yandex.ru/maps/?pt='+p[1]+','+p[0]+'&z=16">На карте · '+clock(p[2])+' ±'+p[3]+' м</a>':'<p>Нет отметок</p>')+'<small id="road-signal">Отметок · '+x.track.length+'</small>')+
 h('Доставка')+line('Выдано клиентам',boxes(a.filter(o=>o.s===4))+' ящ.')+line('К возврату',boxes(failed.filter(o=>!t.returned?.includes(o.id)))+' ящ.')+a.map(o=>wrap('<b>№ '+o.id+' · '+esc(shops[o.i])+'</b><p>'+esc(o.s===5?(o.failure||'Недоставка')+(t.returned?.includes(o.id)?' · на складе':''):stage(o))+' · '+o.boxes+' ящ.</p>'+evidence(o)+(o.s===5&&t.end&&d.r===1&&!t.returned?.includes(o.id)?btn('Подтвердить возврат','back('+o.id+')'):''))).join(''))
}
function back(id){closePanel();receiveBack(id)}
function post(id,save=false){const t=trip(id);if(!office()||!t?.end||!data(t).actual||!data(t).litres||Fin.roadPaid(id))return;Fin.roadPost(id,calc(t).cost,save)}
function journal(){
 if(![1,2,3,5,6].includes(d.r))return
 infoSheet('Логистика',d.trips.filter(access).slice().sort((a,b)=>b.date-a.date).map(t=>{const id=t.id,open='Road.report('+id+')'
 return swRow(row('Truck','№ '+id+' · '+esc(t.name),dateLabel(t.date)+' · '+esc(t.who)+' · '+phase(t),open,office()?rub(calc(t).cost):icon('ChevronRight')),swMain('Отчёт',open,'ClipboardList'),driver(t)||d.r===1?swAction('Рейс','closePanel();showTrip('+id+')','Truck','sw-change'):'',true)}).join(''))
}
async function optimize(id){
 const t=trip(id);if(!access(t)||routeEdit!==id||!known(draft))return Studio.warn('Уточните координаты точек')
 const start=driver(t)&&data(t).track.at(-1)||depot,b=best(draft,start)
 if(!await Studio.confirm('По прямой от '+(start===depot?'склада':'последней GPS-отметки')+': '+km(draft,start).toFixed(1)+' → '+km(b,start).toFixed(1)+' км. Для адресов без координат взят центр населённого пункта. Проверить порядок?'))return
 draft=b;render()
}
let watch=null
function stop(){if(watch!=null)navigator.geolocation?.clearWatch(watch);watch=null}
async function gps(id){
 const t=trip(id);if(!driver(t)||running()!==t)return
 if(watch!=null){stop();report(id);return}
 if(!navigator.geolocation)return Studio.warn('GPS недоступен')
 if(!await Studio.confirm('Сохранять точки GPS до выхода или конца рейса? Их увидят другие роли этого демо в этой вкладке.'))return
 watch=navigator.geolocation.watchPosition(r=>{if(!driver(t)||running()!==t)return stop()
 const x=data(t);x.track.push([r.coords.latitude,r.coords.longitude,stamp(),Math.round(r.coords.accuracy)]);if(x.track.length>500)x.track.shift()
 const el=$('#road-signal');if(el)el.textContent='GPS · '+clock(stamp())+' · отметок '+x.track.length+' · откройте отчёт заново для карты'
 },()=>{stop();Studio.warn('Нет доступа к геопозиции. Проверьте разрешение браузера.')},{enableHighAccuracy:true,maximumAge:15000})
 report(id)
}
function evidence(o){return o.proof?'<p>'+esc(o.proof.name)+' · '+clock(o.proof.at)+'</p><img alt="Подтверждение доставки" style="max-width:100%;background:white;border-radius:12px" src="'+o.proof.url+'">':''}
function proof(){
 const o=current();if(!running()?.ids.includes(o.id))return
 infoSheet('Получение · № '+o.id,'<label>Получатель<input id="road-name" maxlength="80"></label><label>Фото или подпись ниже<input id="road-file" type="file" accept="image/*" capture="environment"></label><canvas id="road-sign" width="640" height="240" style="width:100%;background:white;border-radius:12px;touch-action:none"></canvas>'+btn('Очистить подпись','clear()')+button('Подтвердить доставку','Road.submit('+o.id+')'))
 const c=$('#road-sign'),ctx=c.getContext('2d')
 ctx.lineWidth=4;ctx.lineCap='round'
 const draw=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*640/r.width,(e.clientY-r.top)*240/r.height]}
 c.onpointerdown=e=>{e.stopPropagation();c.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(...draw(e))}
 c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId)){ctx.lineTo(...draw(e));ctx.stroke();c.dataset.ink='1'}}
}
function clear(){const c=$('#road-sign');c.getContext('2d').clearRect(0,0,640,240);delete c.dataset.ink}
function submit(id){
 const o=current(),c=$('#road-sign'),file=$('#road-file').files[0],name=$('#road-name').value.trim()
 if(o.id!==id||!driver(running()||{})||!name||(!c.dataset.ink&&!file))return Studio.warn('Укажите получателя и добавьте фото или подпись')
 if(file&&(!/^image\/(png|jpeg|webp|heic)$/.test(file.type)||file.size>10000000))return Studio.warn('Нужно фото до 10 МБ')
 o.proof={name,at:stamp(),url:file?URL.createObjectURL(file):c.toDataURL()};closePanel();advance(4)
}
function init(){
 stop()
 products.forEach((p,i)=>{const heavy=/перфоратор|пила|компрессор/i.test(p.name);p.kg=heavy?6:1.5+i%5*.5;p.liters=heavy?32:8+i%6*2})
 d.trips.filter(t=>t.end).slice(0,5).forEach((t,j)=>Object.assign(data(t),{actual:92+j*28,litres:15+j*4,extra:j*100,sample:true}))
}
return {init,load,calc,data,best,km,report,post,back,journal,edit,tile,optimize,stop,gps,proof,evidence,clear,submit}
})()
