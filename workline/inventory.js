/* WorkLine demo. Stock is per site. Reservations derive from the order lifecycle. */
const Stock=(()=>{
let site,docs,ledger,recipes,minimum,pack,seq
const money=()=>[4,5].includes(d.r),manage=()=>[1,5].includes(d.r)
const qty=i=>site.on[i],reserved=i=>sum(d.orders.filter(o=>[0,1,6,7,8,9,10].includes(o.s)).map(o=>o.q[i]||0)),free=i=>qty(i)-reserved(i)
const incoming=i=>sum(docs.filter(waiting).flatMap(b=>b.lines.filter(l=>l.i===i).map(left)))
const name=i=>esc(products[i].name),num=n=>Number(n.toFixed(3)).toLocaleString('ru-RU'),cash=n=>rub(Math.round(n*100)/100)
const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=100000000
const value=id=>$('#'+id).value.trim(),read=id=>value(id)===''?NaN:Number(value(id).replace(',','.'))
const field=(id,label,v='',kind='decimal',attrs='')=>'<label>'+label+'<input id="'+id+'" inputmode="'+kind+'" maxlength="70" value="'+esc(v)+'" '+attrs+'></label>'
const pair=(a,b)=>'<div class="inv-pair">'+a+b+'</div>'
const line=(a,b)=>'<div class="inv-line"><span>'+a+'</span><b>'+b+'</b></div>'
const action=(t,a)=>button(t,'Stock.'+a),alt=(t,a)=>secondary(t,'Stock.'+a)
const sheet=(title,body)=>infoSheet(title,'<div class="inventory">'+body+'</div>')
const done=t=>{closePanel();render();notifyWL(t)}
function extend(p,min=10){
 if(pack)pack.push({i:products.length,n:1,c:1,w:1,x:10,y:10,z:10,yuan:Math.max(1,Math.round(parseInt(p.price)/20))});products.push(p);d.rates.push(0);minimum.push(min);site.on.push(0);site.bad.push(0)
 for(const o of d.orders){o.q.push(0);if(o.actual)o.actual.push(0);if(o.original)o.original.push(0)}
}
function init(){
 site={id:1,title:'Основной склад · Махачкала',on:products.map(()=>0),bad:products.map(()=>0)}
 buyFilter='';lots=[];journal=[];serial=500;stocktake=receipt=null;pack=null;minimum=[30,25,20,20,15,12,25,30];ledger=[];docs=[];seq=100
 ;[['WL-21T Шуруповёрт без АКБ',2200],['АКБ-21 Аккумулятор 2 А·ч',900],['ЗУ-21 Зарядное устройство',400],['КС-21 Кейс',350],['FB-8206 Цепная пила',5600],['FB-200 Триммер',7800],['FB-918 Триммер',8100],['FB-8355 Пила 16″',8900],['FB-8305 Пила 12″',6400],['FB-125 Диск 125 мм',85],['FB-230 Диск 230 мм',160],['Ц-8206 Цепь',380]].forEach(([name,amount],j)=>extend({id:900+j,name,price:amount+' ₽',cat:j<4?'parts':'garden',desc:j<4?'Система 21 В':'FengBao',local:true}))
 recipes={0:[[8,1],[9,2],[10,1],[11,1]]}
 products[0].desc='21V | 2 × 2.0Ah | ЗУ | Кейс'
 d.orders.filter(o=>o.s===0).slice(0,12).forEach(o=>{o.s=11;o.events.unshift('Ожидает подтверждения склада')})

 ;[17,1,1,1,29,32,32,26,28,35,35,40].forEach((photo,j)=>products[8+j].photo=photo)
 ;[[1,"sets","Набор 4 в 1 | 21V | 6.0Ah","5230 | 21-13 | 280 | 05-24",15500,1],[2,"sets","Набор 4 в 1 | 21V | 6.0Ah","5230 | 650 | 21-13 | 05-24",15500,1],[3,"sets","Набор 4 в 1 | 21V | 8.0Ah","20-125 | 20-13 | 688 | 05-24",21500,1],[4,"sets","Набор 3 в 1 | 21V | 6.0Ah","5230 | 688 | 05-24",13000,1],[5,"sets","Набор 3 в 1 | 21V | 6.0Ah","5230 | 1321 | 1280",10800,1],[6,"sets","Набор 3 в 1 | 21V | 6.0Ah","150 | 20-13A | 8205",11500,1],[7,"sets","Набор 3 в 1 | 21V | 9.0Ah","5230 | 8026 | 1280",16000,1],[8,"sets","Набор 2 в 1 | 21V | 6.0Ah","5230 | 21-13",6500,1],[9,"sets","Набор 2 в 1 | 21V | 9.0Ah","5230 | 1280",11000,1],[10,"sets","Набор 2 в 1 | 21V | 8.0Ah","20-125 | 688",11500,1],[11,"impact","FB-2280 Гайковерт","21V | 9.0Ah",15300,1],[13,"impact","FBH-688 Гайковерт","800Hm | 21V | 4.0Ah",6000,1],[15,"drill","FBH-20-13A Шуруповерт","Ударный | 21V | 4.0Ah",5800,1],[16,"drill","FB-13-21 Шуруповерт","Ударный | 21V | 4.0Ah",4200,1],[18,"drill","FB-16-10A Шуруповерт","16V | 2.5Ah",3400,1],[19,"drill","FB-16-10 Шуруповерт","16V | 2.5Ah",2800,1],[22,"grinder","FB-5230 УШМ","21V | 6.0Ah",5200,1],[24,"laser","FB-DC16 Лазерный уровень","Со штативом | 42V | 4.5Ah",4000,1],[25,"grinder","FBH-20-150 Циркулярная пила","21V | 6.0Ah",7000,1],[27,"grinder","FBH-40-16 Цепная пила","40V | 4.0Ah",8800,1],[29,"grinder","FB-8205 Цепная пила","21V | 6.0Ah",4300,1],[31,"grinder","FBH-02-28 Сабельная пила","21V | 4.0Ah",5900,1],[32,"other","FB-8621 Воздуходувка","21V | 4.0Ah",4600,1],[33,"other","FB-808 Заклепочник","21V | 4.0Ah",5800,1],[34,"other","FBH-01S Отвертка","10Hm | 4V | 2.0Ач",1900,1],[35,"accessory","FengBao Диск отрезной","125 мм",40,1],[36,"laser","Лазерный дальномер","50 м",1600,1],[37,"laser","Лазерный Дальномер","100 м",1900,1],[38,"accessory","Цепь на FB 8305","12 узкая шина",270,1],[39,"accessory","Цепь на FB 8305","12` широкая шина",270,1],[40,"accessory","Цепь на FB 8205","8` шина",200,1],[41,"accessory","Цепь на FB 8355","16` шина",300,1],[42,"accessory","Цепь на FBH-40-16","16` шина",350,1],[1,"sets","Набор 4 в 1 | 21V | 6.0Ah","5230 | 21-13 | 280 | 05-24",31000,2],[2,"sets","Набор 4 в 1 | 21V | 6.0Ah","5230 | 650 | 21-13 | 05-24",31000,2],[3,"sets","Набор 4 в 1 | 21V | 8.0Ah","20-125 | 20-13 | 688 | 05-24",43000,2],[4,"sets","Набор 3 в 1 | 21V | 6.0Ah","5230 | 688 | 05-24",26000,2],[5,"sets","Набор 3 в 1 | 21V | 6.0Ah","5230 | 1321 | 1280",21600,2],[6,"sets","Набор 3 в 1 | 21V | 6.0Ah","150 | 20-13A | 8205",23000,2],[7,"sets","Набор 3 в 1 | 21V | 9.0Ah","5230 | 8026 | 1280",32000,2],[8,"sets","Набор 2 в 1 | 21V | 6.0Ah","5230 | 21-13",13000,2],[9,"sets","Набор 2 в 1 | 21V | 9.0Ah","5230 | 1280",22000,2],[10,"sets","Набор 2 в 1 | 21V | 8.0Ah","20-125 | 688",23000,2],[11,"impact","FB-2280 Гайковерт","21V | 9.0Ah",30600,2],[13,"impact","FBH-688 Гайковерт","800Hm | 21V | 4.0Ah",12000,2],[15,"drill","FBH-20-13A Шуруповерт","Ударный | 21V | 4.0Ah",11600,2],[16,"drill","FB-13-21 Шуруповерт","Ударный | 21V | 4.0Ah",8400,2],[18,"drill","FB-16-10A Шуруповерт","16V | 2.5Ah",6800,2],[19,"drill","FB-16-10 Шуруповерт","16V | 2.5Ah",5600,2],[22,"grinder","FB-5230 УШМ","21V | 6.0Ah",10400,2],[24,"laser","FB-DC16 Лазерный уровень","Со штативом | 42V | 4.5Ah",8000,2],[25,"grinder","FBH-20-150 Циркулярная пила","21V | 6.0Ah",14000,2],[27,"grinder","FBH-40-16 Цепная пила","40V | 4.0Ah",17600,2],[29,"grinder","FB-8205 Цепная пила","21V | 6.0Ah",8600,2],[31,"grinder","FBH-02-28 Сабельная пила","21V | 4.0Ah",11800,2],[32,"other","FB-8621 Воздуходувка","21V | 4.0Ah",9200,2],[33,"other","FB-808 Заклепочник","21V | 4.0Ah",11600,2],[34,"other","FBH-01S Отвертка","10Hm | 4V | 2.0Ач",3800,2],[35,"accessory","FengBao Диск отрезной","125 мм",80,2],[36,"laser","Лазерный дальномер","50 м",3200,2],[37,"laser","Лазерный Дальномер","100 м",3800,2],[38,"accessory","Цепь на FB 8305","12 узкая шина",540,2],[39,"accessory","Цепь на FB 8305","12` широкая шина",540,2],[40,"accessory","Цепь на FB 8205","8` шина",400,2],[41,"accessory","Цепь на FB 8355","16` шина",600,2],[42,"accessory","Цепь на FBH-40-16","16` шина",700,2],[1,"sets","Набор 4 в 1 | 21V | 6.0Ah","5230 | 21-13 | 280 | 05-24",46500,3],[2,"sets","Набор 4 в 1 | 21V | 6.0Ah","5230 | 650 | 21-13 | 05-24",46500,3],[3,"sets","Набор 4 в 1 | 21V | 8.0Ah","20-125 | 20-13 | 688 | 05-24",64500,3],[4,"sets","Набор 3 в 1 | 21V | 6.0Ah","5230 | 688 | 05-24",39000,3],[5,"sets","Набор 3 в 1 | 21V | 6.0Ah","5230 | 1321 | 1280",32400,3],[6,"sets","Набор 3 в 1 | 21V | 6.0Ah","150 | 20-13A | 8205",34500,3],[7,"sets","Набор 3 в 1 | 21V | 9.0Ah","5230 | 8026 | 1280",48000,3],[8,"sets","Набор 2 в 1 | 21V | 6.0Ah","5230 | 21-13",19500,3],[9,"sets","Набор 2 в 1 | 21V | 9.0Ah","5230 | 1280",33000,3],[10,"sets","Набор 2 в 1 | 21V | 8.0Ah","20-125 | 688",34500,3],[11,"impact","FB-2280 Гайковерт","21V | 9.0Ah",45900,3],[13,"impact","FBH-688 Гайковерт","800Hm | 21V | 4.0Ah",18000,3],[15,"drill","FBH-20-13A Шуруповерт","Ударный | 21V | 4.0Ah",17400,3],[16,"drill","FB-13-21 Шуруповерт","Ударный | 21V | 4.0Ah",12600,3]].forEach(([photo,cat,title,desc,cost,k],j)=>extend({id:2000+j,photo,cat,desc,name:'WL-'+(101+j)+' '+title+(k>1?' · '+k+' шт.':''),price:cost+' ₽'}))
  pack=products.map((p,i)=>({i,n:20,c:10,w:20,x:50,y:40,z:30,yuan:Math.max(3,Math.round(price(i)/20))}))
 Object.assign(pack[7],{n:200,c:10,w:31.55,x:48,y:35,z:53,yuan:180})
 Object.assign(pack[12],{n:204,c:6,w:26.8,x:53,y:53.5,z:38.5,yuan:230})
 Object.assign(pack[13],{n:152,c:4,w:29.9,x:45.5,y:26,z:180,yuan:350})
 d.orders.filter(o=>o.s===4&&!o.original).slice(0,8).forEach((o,j)=>{o.original=o.q.slice();const k=o.q.findIndex(Boolean);if(k>=0){o.original[k]+=1+j%3;o.events.unshift('Склад сократил заявку · '+products[k].name+' · '+o.original[k]+' → '+o.q[k])}})
 seed();docs.unshift({id:++seq,supplier:'FengBao',rate:12,freight:185000,extra:14000,method:0,sent:true,lines:[7,12,13].map(i=>({...pack[i],key:1000+i})),date:dateLabel(stamp())})
}
function events(i){
 return ledger.filter(e=>i==null||e.i===i).map(e=>wrap('<small>'+e.at+' · '+esc(e.who)+'</small><b>'+name(e.i)+'</b>'+line(esc(e.reason),e.res?'Резерв '+(e.res>0?'+':'')+e.res:(e.n>0?'+':'')+e.n+' шт.')+'<small>Остаток после операции · '+e.after+'</small>'+alt('Документ № '+e.doc,'trace('+e.doc+')'))).join('')||'<p>Операций пока нет</p>'
}
function history(){return '<div class="inventory">'+pageTitle('Документы',site.title)+search('Номер, операция или товар')+(d.r===5?Studio.archiveLink():'')+journal.filter(v=>d.r!==5||!Studio.hidden.has(v.id)).map(v=>'<div data-match="0" data-key="'+esc([v.id,v.title,v.ref,v.who,...v.lines.map(l=>products[l.i].name)].join(' '))+'">'+swRow(row('ClipboardList','№ '+v.id+' · '+esc(v.title),v.at+' · '+esc(v.who)+' · '+v.lines.length+' поз.','Stock.trace('+v.id+')'),v.lines.length===1?swMain('Движение','Stock.timeline('+v.lines[0].i+')','Clock'):'',manage()&&v.adjust&&!v.corrected?swAction('Исправить','Stock.fix('+v.id+')','Pencil','sw-change'):'',true)+'</div>').join('')+none+'</div>'}
function home(hideReceipt=false){
 const wait=d.orders.filter(o=>o.s===11),deficit=products.filter((p,i)=>sum(wait.map(o=>o.q[i]))>free(i)).length
 return (deficit?row('ListFilter','Распределить дефицит','Не хватает позиций · '+deficit,'Stock.allocate()'):'')+row('ScanLine',stocktake?'Продолжить пересчёт':'Инвентаризация','Весь склад или категория','Stock.take()')+(wait.length?row('ClipboardList','Заказы покупателей · '+wait.length,deficit?'Спрос выше остатка · '+deficit+' поз.':'Резерв после подтверждения','ordersAt(11)'):'')+
 (hideReceipt?'':row('Truck','Приёмка поставок','В пути · '+docs.filter(b=>b.sent&&!b.done).length,'go(8)'))+row('Boxes','Остатки и инвентаризация','Ниже минимума · '+products.filter((_,i)=>free(i)<minimum[i]).length,'go(7)')
}
function list(){
 const low=products.filter((_,i)=>free(i)<minimum[i]).length
 return '<div class="inventory stock-page">'+pageTitle('Товары',site.title)+
 '<div class="stock-stats">'+wrap('<small>В резерве</small><strong>'+num(sum(products.map((_,i)=>reserved(i))))+' шт.</strong>')+wrap('<small>Ниже минимума</small><strong>'+low+' поз.</strong>')+'</div>'+
 '<div class="stock-tools">'+search('Название, артикул, штрихкод')+(money()?'<button aria-label="Новый товар" onclick="Stock.newItem()">'+icon('Plus')+'</button>':'')+'</div>'+
 '<div class="stock-filters"><select aria-label="Категория" class="cat-pick" onchange="Stock.filterRows(this)"><option value="">Все категории</option>'+catalogueGroups.map(([title],j)=>'<option value="'+j+'">'+esc(title)+'</option>').join('')+'</select>'+
 '<select aria-label="Сортировка" class="order-pick" onchange="Stock.filterRows(this)"><option value="">Порядок</option><option value="name">А → Я</option><option value="stock">Остаток ↑</option><option value="price">Цена ↑</option><option value="high">Цена ↓</option></select>'+
 '<label><input id="lowOnly" type="checkbox" onchange="Stock.filterRows(this)"><span>Дефицит</span></label></div>'+
 (d.r===1?secondary('История движения','go(9)'):'')+'<div class="stock-results">'+products.map((_,i)=>stockRow(i)).join('')+'</div>'+none+'</div>'
}
function newItem(){
 if(!money())return
 sheet('Новый товар','<div class="sku-create"><div class="sku-top"><div class="sku-camera">'+Studio.photo()+'</div><div>'+field('code','Артикул','','text','placeholder="FB-1280"')+field('titleSku','Название','','text','placeholder="Гайковёрт"')+'</div></div>'+
 selectBox('groupSku','Категория',catalogueGroups.map(([t,c])=>[c[0],t]),'parts')+
 pair(field('sale','Оптовая цена, ₽','','numeric','placeholder="0"'),field('minQty','Минимум, шт.',10,'numeric'))+
 pair(field('skuBrand','Бренд','','text','placeholder="FengBao"'),field('barcode','Штрихкод','','numeric','placeholder="Необязательно"'))+
 field('spec','Характеристики','','text','placeholder="Например, 21 В, 2 А·ч"')+
 action('Добавить в каталог','addItem()')+'</div>')
}
function addItem(){
 if(!money())return
 const code=value('code'),title=value('titleSku'),barcode=value('barcode'),sale=read('sale'),min=read('minQty')
 if(!/^[а-яёa-z0-9._-]+$/i.test(code)||!title||/[<>&"']/.test(title)||!valid(sale)||!sale||!valid(min)||!/^\d*$/.test(barcode))return Studio.warn('Проверьте артикул, название, цену и минимум')
 if(products.some(p=>p.name.toLowerCase().startsWith(code.toLowerCase()+' ')||barcode&&barcode===p.barcode))return Studio.warn('Артикул или штрихкод уже есть')
 extend({id:10000+products.length,local:true,preview:Studio.image(),name:code+' '+title,barcode,desc:[value('skuBrand'),value('spec')].filter(Boolean).join(' · ').replace(/[<>&]/g,''),price:sale+' ₽',cat:value('groupSku')},min)
 done('Товар добавлен')
}
function item(i){
 const p=products[i],r=recipes[i],hist=docs.filter(b=>b.sent).flatMap(b=>b.lines.filter(l=>l.i===i).map(l=>[b,l]))
 sheet(name(i),(d.r===5?secondary('Фото товара','Studio.replacePhoto('+i+')'):'')+'<div class="stock-image">'+productPhoto(p)+'</div>'+(p.photo?'<small>Иллюстрация · демо</small>':'')+'<p>'+esc(p.desc)+(p.barcode?' · '+esc(p.barcode):'')+'</p>'+wrap(line('Доступно',free(i)+' шт.')+line('На складе',qty(i))+line('Резерв',reserved(i))+line('Ожидается',incoming(i))+line('Брак отдельно',site.bad[i])+line('Минимум',minimum[i])+line('Опт',rub(price(i))))+
 (money()?forecast(i)+action('В закупку','quick('+i+')')+alt('Сравнить цены','prices('+i+')')+disclosure('Партии FIFO',(lots[i]||[]).map(l=>line('№ '+l.id+' · '+l.n+' шт.',cash(l.cost))).join(''))+field('minimum','Минимальный остаток',minimum[i],'numeric')+alt('Сохранить минимум','min('+i+')')+disclosure('История закупочных цен',hist.map(([b,l])=>line('№ '+b.id+' · '+esc(b.supplier),l.yuan+' ¥')).join('')||'Пока нет поставок'):'')+
 (manage()?action('Пересчёт и списание','count('+i+')'):'')+
 (r?wrap('<b>Состав набора</b>'+r.map(([k,n])=>line(name(k),n+' шт.')).join('')+(manage()?field('sets','Количество наборов',1,'numeric')+action('Разукомплектовать','kit('+i+',1)')+alt('Собрать из частей','kit('+i+',-1)'):'')):'')+(manage()?alt(r?'Изменить состав набора':'Задать состав набора','recipe('+i+')'):'')+disclosure('Движение товара',events(i)))
}
function min(i){if(!money())return;const n=read('minimum');if(!money()||!valid(n))return Studio.warn('Нужно целое число');minimum[i]=n;done('Минимум изменён')}
function count(i){
 if(!manage())return
 sheet('Пересчёт',wrap(name(i)+line('Учётный остаток',qty(i))+line('В резерве',reserved(i)))+selectBox('op','Операция',[[0,'Инвентаризация'],[1,'Списание'],[2,'Оприходование']],0,'Stock.hint()')+'<div id="countInput">'+field('actualQty','Фактически на складе',qty(i),'numeric')+'</div>'+field('reason','Основание','','text')+action('Сверить и провести','post('+i+')'))
}
function hint(){$('#countInput').innerHTML=field('actualQty',read('op')?'Количество, шт.':'Фактически на складе','','numeric')}
async function post(i){
 if(!manage())return
 const op=read('op'),n=read('actualQty'),reason=value('reason'),delta=op===0?n-qty(i):op===1?-n:n
 if(!valid(n)||!reason||delta< -free(i)||!valid(qty(i)+delta)||op&&!n)return Studio.warn('Укажите количество и основание. Резерв списать нельзя')
 if(!await Studio.confirm(products[i].name+' · '+qty(i)+' → '+(qty(i)+delta)+' шт. Провести?'))return
 const v=record(['Инвентаризация','Списание','Оприходование'][op],reason);v.adjust=true;move(i,delta,reason,0,v);done('Остатки сверены')
}
function recipe(i){
 if(!manage())return
 if(Object.values(recipes).some(parts=>parts.some(([k])=>k===i)))return Studio.warn('Этот товар уже входит в другой набор')
 sheet('Состав набора','<b>'+name(i)+'</b><p>Количество на один набор. Оставьте лишние поля пустыми.</p>'+products.map((p,k)=>i===k||recipes[k]?'':field('part'+k,name(k),recipes[i]?.find(([id])=>id===k)?.[1]||'','numeric')).join('')+action('Сохранить состав','saveRecipe('+i+')'))
}
function saveRecipe(i){
 if(!manage())return
 const parts=[]
 for(let k=0;k<products.length;k++){
 if(k===i||recipes[k]||!value('part'+k))continue
 const n=read('part'+k)
 if(!valid(n))return Studio.warn('Нужно целое количество')
 if(n)parts.push([k,n])
 }
 if(!parts.length)return Studio.warn('Укажите хотя бы один компонент')
 recipes[i]=parts;item(i)
}
async function kit(i,dir){
 if(!manage())return
 const n=read('sets'),parts=recipes[i]
 if(![1,-1].includes(dir)||!parts||parts.some(([k,m])=>!valid(qty(k)+dir*m*n))||!valid(qty(i)-dir*n)||!valid(n)||!n||dir===1&&free(i)<n||dir===-1&&parts.some(([k,m])=>free(k)<m*n))return Studio.warn('Проверьте доступные остатки наборов и компонентов')
 const reason=(dir===1?'Разборка':'Сборка')+' · '+n+' компл. · '+products[i].name
 if(!await Studio.confirm(reason+'?'))return
 const v=record(reason)
 if(dir===1){
 const total=move(i,-n,reason,0,v).cost*n,den=sum(parts.map(([k,m])=>price(k)*m))
 for(const [k,m] of parts)move(k,m*n,reason,0,v,total*price(k)/den/n).share=m*price(k)/den
 }else{
 const cost=sum(parts.map(([k,m])=>move(k,-m*n,reason,0,v).cost*m))
 move(i,n,reason,0,v,cost).share=1
 }
 done('Состав остатков обновлён')
}
const doc=id=>docs.find(b=>b.id===id)
const editable=b=>money()&&b&&!b.sent&&!b.cancel&&!b.stage
function create(){
 if(!money())return
 const last=docs.find(x=>x.sent)
 const b={id:++seq,supplier:last.supplier,rate:last.rate,freight:0,extra:0,method:0,lines:[],date:dateLabel(stamp())}
 docs.unshift(b);editLog(b,'Создана');render();open(b.id)
}
function calc(b){
 const a=b.lines.map(l=>({l,boxes:l.parent?0:Math.ceil(l.n/l.c),base:l.n*l.yuan*b.rate}))
 for(const t of a){
 const root=t.l.parent?a.find(x=>x.l.key===t.l.parent):t
 const group=a.filter(x=>x===root||x.l.parent&&x.l.parent===root.l.key)
 const share=x=>x.l.share||x.l.n*(pack[x.l.i]?.w||1)/(pack[x.l.i]?.c||1)
 const part=share(t)/sum(group.map(share)),l=root.l
 t.first=1+sum(a.slice(0,a.indexOf(root)).map(x=>x.boxes));t.last=t.first+root.boxes-1
 t.weight=root.boxes*l.w*part;t.volume=root.boxes*l.x*l.y*l.z/1e6*part
 t.factor=[t.weight,t.volume,t.base,t.l.n][b.method]
 }
 const total=k=>sum(a.map(t=>t[k]))
 for(const t of a)t.cost=(t.base+(b.freight+b.extra)*t.factor/total('factor'))/t.l.n
 return {a,boxes:total('boxes'),weight:total('weight'),volume:total('volume'),cost:total('base')+b.freight+b.extra}
}
function open(id){
 const b=doc(id)
 if(!b||!money()&&!(d.r===1&&b.sent))return
 const c=calc(b),edit=editable(b)
 sheet('Заказ поставщику № '+id,wrap('<b>'+esc(b.supplier)+'</b> · '+state(b)+line('Коробок',c.boxes)+line('Вес',num(c.weight)+' кг')+line('Объём',num(c.volume)+' м³')+(c.volume?line('Плотность',num(c.weight/c.volume)+' кг/м³'):'')+
 (money()?line('Курс юаня',b.rate+' ₽')+line('Карго и расходы',cash(b.freight+b.extra))+line('Всего',cash(c.cost)):'') )+
 accounting(b,c)+(money()?alt('Повторить закупку','copyBuy('+id+')'):'')+
 (money()&&!b.done&&!b.cancel&&!b.partial?((!b.sent&&b.lines.length?(!b.stage?alt('Заказано','stage('+id+',1)'):((b.stage===1?alt('В производстве','stage('+id+',2)'):'')+action('В пути','send('+id+')'))):'')+alt('Отменить поставку','stage('+id+',-1)')):'')+
 (edit?action('Подобрать товары','batch('+id+')')+alt('Поставщик, курс и доставка','terms('+id+')')+action('Добавить позицию','edit('+id+',-1)'):'')+
 (d.r===1&&!b.done?action('Сверить с накладной','receive('+id+')'):'')+
 c.a.map(({l,boxes,cost},j)=>wrap('<b>'+name(l.i)+'</b>'+line('Заказано',l.n+' шт.')+line('Коробки №',c.a[j].first+'–'+c.a[j].last+' · '+num(c.a[j].weight)+' кг')+'<small>'+(l.parent?'Вместе с позицией № '+(1+b.lines.findIndex(x=>x.key===l.parent)):boxes+' кор. × до '+l.c+' шт. · '+l.w+' кг/кор. · '+[l.x,l.y,l.z].join(' × ')+' см')+'</small>'+
 (money()?line('Закупка',l.yuan+' ¥')+line('С доставкой за шт.',cash(cost))+line('Разница с оптом',cash(price(l.i)-cost)):'')+
 (b.done||b.partial?line('Годных / брак',l.good+' / '+l.bad)+line(b.done?'Отклонение':'Осталось',b.done?l.good+l.bad-l.n:left(l))+(money()&&b.done?line('Факт за годную',l.good?cash(actual(b,c,c.a[j])):'Нет годных'):''):'')+
 (edit?alt('Изменить','edit('+id+','+j+')')+(l.n>1?alt('Разделить по коробкам','splitLine('+id+','+j+')'):''):''))).join('')+
 (edit?(b.lines.length?action('Отправить на приёмку','send('+id+')'):'')+'':''))
}
function terms(id){
 const b=doc(id);if(!editable(b))return
 sheet('Условия закупки',field('supplier','Поставщик',b.supplier,'text','list="vendors"')+'<datalist id="vendors">'+[...new Set([...docs.map(x=>x.supplier),...Studio.vendors()])].map(x=>'<option value="'+esc(x)+'"></option>').join('')+'</datalist>'+field('eta','Ожидаемая дата',b.eta||'','text','type="date"')+field('rateY','Курс, ₽ за 1 ¥',b.rate)+pair(field('freight','Карго, ₽',b.freight),field('extra','Прочие расходы, ₽',b.extra))+selectBox('method','Распределить расходы',[[0,'По весу'],[1,'По объёму'],[2,'По стоимости'],[3,'По количеству']],b.method)+'<p>В смешанной коробке вес и объём делятся по долям веса. Если вес вложения не задан, используем вес единицы из карточки упаковки.</p>'+action('Сохранить','termsSave('+id+')')+alt('Назад','open('+id+')'))
}
function termsSave(id){
 const b=doc(id);if(!editable(b))return
 const supplier=value('supplier'),rate=read('rateY'),freight=read('freight'),extra=read('extra'),method=read('method')
 if(!supplier||!rate||![rate,freight,extra].every(n=>n>=0&&n<1e10))return Studio.warn('Проверьте курс, поставщика и суммы')
 Object.assign(b,{supplier,rate,freight,extra,method,eta:$('#eta')?.value||''});editLog(b,'Условия');render();open(id)
}
function edit(id,j,i){
 const b=doc(id);if(!editable(b))return
 const old=b.lines[j];i=i??old?.i??0
 const prev=pack[i],l=old?.i===i?old:prev||{n:1,c:1}
 const roots=b.lines.filter((x,k)=>k!==j&&!x.parent&&x.key)
 sheet('Позиция · № '+id,'<p>'+esc(b.supplier)+'</p>'+selectBox('skuBuy','Товар',products.map((p,k)=>[k,p.name]),i,'Stock.edit('+id+','+j+',+this.value)')+
 pair(field('bn','Штук',l.n,'numeric'),field('byuan','Цена за шт., ¥',l.yuan,'decimal','oninput="Stock.delta('+i+')"'))+
 '<small id="delta">'+(prev?'Прошлая цена · '+prev.yuan+' ¥':'Первая закупка')+'</small>'+
 field('share','Вес вложения, кг · пусто для расчёта',l.share||'')+selectBox('parentPack','Упаковка',[[0,'Отдельные коробки'],...roots.map(x=>[x.key,'Вместе с '+products[x.i].name])],l.parent||0,'document.getElementById(&quot;dimensions&quot;).hidden=+this.value>0')+
 '<div id="dimensions" '+(l.parent?'hidden':'')+'>'+pair(field('bc','Шт. в коробке',l.c,'numeric'),field('bw','Вес коробки, кг',l.w))+pair(field('bx','Длина, см',l.x),field('by','Ширина, см',l.y))+field('bz','Высота, см',l.z)+'<small>Для смешанной упаковки укажите полный вес и размеры всех вложений у основной позиции.</small></div>'+
 action('Сохранить позицию','saveLine('+id+','+j+')')+(old?alt('Удалить позицию','remove('+id+','+j+')'):'')+alt('Назад','open('+id+')'))
}
function delta(i){if(pack[i])$('#delta').textContent='Было '+pack[i].yuan+' ¥ · изменение '+num((read('byuan')/pack[i].yuan-1)*100)+' %'}
function splitLine(id,j,save=false){
 const b=doc(id);if(!editable(b))return
 const l=b.lines[j]
 if(!save)return sheet('Разделить позицию',name(l.i)+line('Всего',l.n)+field('splitN','Переложить в другую коробку',1,'numeric')+action('Разделить и выбрать упаковку','splitLine('+id+','+j+',true)'))
 const n=read('splitN')
 if(!valid(n)||!n||n>=l.n)return Studio.warn('Оставьте минимум одну единицу')
 const row={...pack[l.i],i:l.i,n,yuan:l.yuan,parent:0,key:++seq,share:(l.share||0)*n/l.n}
 l.n-=n;l.share=(l.share||0)-row.share
 b.lines.push(row);editLog(b,'Разделение упаковки');edit(id,b.lines.length-1)
}
function linked(b,j){return b.lines[j]&&b.lines.some(l=>l.parent&&l.parent===b.lines[j].key)}
function saveLine(id,j){
 const b=doc(id);if(!editable(b))return
 const i=read('skuBuy'),n=read('bn'),yuan=read('byuan'),parent=read('parentPack'),key=b.lines[j]?.key||++seq
 const share=Number(($('#share')?.value||'0').replace(',','.'))
 if(!(share>=0&&share<1e8))return Studio.warn('Проверьте вес')
 const l={i,n,yuan,parent,key,share}
 if(!valid(n)||!n||!(yuan>0&&yuan<1e8))return Studio.warn('Проверьте количество и цену')
 if(parent&&linked(b,j))return Studio.warn('Сначала отделите вложенные позиции')
 if(!parent){
 Object.assign(l,{c:read('bc'),w:read('bw'),x:read('bx'),y:read('by'),z:read('bz')})
 if(!valid(l.c)||![l.c,l.w,l.x,l.y,l.z].every(v=>v>0&&v<1e6))return Studio.warn('Укажите вместимость, вес и размеры коробки')
 }
 if(j<0)b.lines.push(l);else b.lines[j]=l
 editLog(b,"Позиция")
 render();open(id)
}
function remove(id,j){const b=doc(id);if(!editable(b))return;if(linked(b,j))return Studio.warn('Сначала отделите вложенные позиции');b.lines.splice(j,1);editLog(b,"Удаление позиции");render();open(id)}
async function send(id){
 const b=doc(id);if(!money()||b.cancel||b.sent||!b.lines.length||!await Studio.confirm('Проверили курс и логистику? После отправки состав фиксируется.'))return
 b.sent=true;editLog(b,"В пути")
 for(const l of b.lines)pack[l.i]=l.parent?{...pack[l.i],i:l.i,n:l.n,yuan:l.yuan}:{...l,key:0}
 done('Поставка в пути')
}
function approve(id){
 const o=byId(id);if(d.r!==1||![0,11].includes(o.s))return
 sheet('Заказ № '+id,'<p>'+esc(shops[o.i])+'</p>'+ (o.original||o.q).map((n,i)=>{
 if(!n)return ''
 const max=free(i)+(o.s===0?o.q[i]:0)
 return wrap('<b>'+name(i)+'</b><small>Запрошено '+n+' · доступно '+max+'</small>'+field('reserve'+i,'Выдать, шт.',o.q[i],'numeric'))
 }).join('')+action('Подтвердить и зарезервировать','reserve('+id+')')+alt('Отменить заказ','cancel('+id+')'))
}
function reserve(id){
 const o=byId(id);if(d.r!==1||![0,11].includes(o.s))return
 const old=o.s===0?o.q:o.q.map(()=>0),q=(o.original||o.q).map((n,i)=>n?read('reserve'+i):0)
 if(!sum(q)||q.some((n,i)=>!valid(n)||n>free(i)+old[i]))return Studio.warn('Количество превышает доступный остаток или заказ пуст')
 const changes=[],v=record('Резерв','Заказ № '+id)
 q.forEach((n,i)=>{if(n!==o.q[i])changes.push(products[i].name+' '+o.q[i]+' → '+n);if(n!==old[i])move(i,0,'Заказ № '+id,n-old[i],v)})
 o.original??=o.q.slice();o.q=q;o.s=0;log('Подтвердил '+names[1]+' · резерв '+sum(q)+' шт. '+changes.join(', '),o);done('Товар зарезервирован')
}
async function cancel(id){
 const o=byId(id);if(d.r!==1||![0,11].includes(o.s)||!await Studio.confirm('Отменить заказ № '+id+'?'))return
 const v=record('Отмена','Заказ № '+id);if(!o.s)o.q.forEach((n,i)=>{if(n)move(i,0,'Отмена № '+id,-n,v)})
 o.s=12;log('Заказ отменён · '+names[1],o);done('Заказ отменён')
}
function customerReturn(o,i,n){
 const v=record('Возврат покупателя','Заказ № '+o.id)
 v.source=journal.find(x=>x.id===o.outbound)
 move(i,n,'Возврат · № '+o.id,0,v,fifo(o,i)??(price(i)*.57))
}
function ship(o,sign){
 const v=record(sign<0?'Отгрузка':'Возврат с рейса','Заказ № '+o.id)
 if(sign>0)v.source=journal.find(x=>x.id===o.outbound)
 else o.outbound=v.id
 o.q.forEach((n,i)=>{if(n)move(i,sign*n,v.title+' · № '+o.id,0,v,v.source?.lines.find(l=>l.i===i)?.cost)})
}
let lots,journal,serial,stocktake,receipt,turnover,buyFilter
const left=l=>Math.max(0,l.n-(l.good||0)-(l.bad||0))
const state=b=>b.cancel?'Отменено':b.done?b.lines.some(l=>left(l)||l.bad||l.good>l.n)?'Закрыто с расхождениями':'Принято':b.partial?'Частично принято':b.sent?'В пути':['Черновик','Заказано','В производстве'][b.stage||0]
const waiting=b=>!b.cancel&&!b.done&&(b.sent||b.stage)
const when=()=>dateLabel(stamp())+' '+clock(stamp())
function record(title,ref='',at=when(),who=names[d.r]){
 const v={id:++serial,time:stamp(),title,ref,at,who,warehouse:site.id,lines:[]}
 journal.unshift(v);return v
}
function editLog(b,t){
 b.history??=[];b.by??=names[d.r]
 b.history.unshift({at:when(),who:names[d.r],t,lines:b.lines.map(l=>({...l})),supplier:b.supplier,rate:b.rate,extra:b.extra,freight:b.freight,method:b.method,eta:b.eta})
}
function move(i,n,reason,res=0,v=record(reason),cost){
 const q=lots[i]??=[],used=[],key=v.id+'-'+v.lines.length
 if(n<0){
 let need=-n;cost=0
 while(need){
 const a=q[0],k=Math.min(a.n,need)
 used.push({key:a.key,id:a.id,n:k,cost:a.cost});cost+=k*a.cost
 a.n-=k;need-=k;if(!a.n)q.shift()
 }
 cost/=-n
 }else if(n){
 cost??=q.at(-1)?.cost??price(i)*.6
 q.push({key,id:v.id,n,cost})
 }
 site.on[i]+=n
 const line={key,i,n,res,reason,at:v.at,who:v.who,after:qty(i),cost:cost||0,used,doc:v.id}
 v.lines.push(line);ledger.unshift(line);return line
}
function receiptLinks(v){
 const b=doc(v.buy)
 if(!b)return ''
 const receipts=journal.filter(x=>x.buy===b.id&&x.id!==v.id)
 const delta=b.lines.filter(l=>(l.good||0)+(l.bad||0)!==l.n||l.bad)
 return disclosure('Связанные документы',alt('Заказ поставщику № '+b.id,'open('+b.id+')')+
  '<p>Отдельная накладная поставщика не записана.</p>'+
  (receipts.length?h('Другие приёмки по заказу')+receipts.map(x=>alt('Приёмка № '+x.id,'trace('+x.id+')')).join(''):'')+
  (delta.length?disclosure('Расхождения по заказу',delta.map(l=>wrap(line(name(l.i),'Заказано '+l.n+' · годных '+(l.good||0)+' · брак '+(l.bad||0)))).join('')):'')+
  (d.r===5?h('Исходящие платежи по заказу')+Fin.supplierPayments(b.id):''))
}
function shipmentOrder(id){
 if(!manage())return
 const v=journal.find(x=>x.id===id&&x.title==='Отгрузка')
 const ref=v?.ref?.match(/^Заказ № (\d+)$/)
 const o=ref&&byId(+ref[1])
 if(!o)return
 closePanel();openItem(2,o.id)
}
function shipmentOrderLink(v){
 if(!manage()||v.title!=='Отгрузка')return ''
 const ref=v.ref?.match(/^Заказ № (\d+)$/)
 const o=ref&&byId(+ref[1])
 return o?disclosure('Связанные документы',alt('Заказ покупателя № '+o.id,'shipmentOrder('+v.id+')')+
 (o.outbound!==v.id?'<p>Это прежняя отгрузка. Карточка заказа показывает актуальное состояние.</p>':'')):''
}
function trace(id){
 const v=journal.find(x=>x.id===id);if(!v||!(manage()||money()))return
 sheet((v.buy?'Приёмка № ':v.title==='Отгрузка'?'Отгрузка № ':'Документ № ')+id,(d.r===5?Studio.archiveButton(id,v.title):'')+wrap('<b>'+esc(v.title)+'</b>'+line('Проведён',v.at)+line(site.title,esc(v.who))+(v.ref?line('Основание',esc(v.ref)):'')+(v.parent?alt('Исходный № '+v.parent,'trace('+v.parent+')'):'')
 +journal.filter(x=>x.parent===id).map(x=>alt('Коррекция № '+x.id,'trace('+x.id+')')).join(''))+
 v.lines.map(e=>wrap(line(name(e.i),e.res?'Резерв '+e.res:e.n+' шт.')+'<small>'+esc(e.reason)+' · остаток '+e.after+'</small>'+(money()&&e.n?line('Стоимость',cash(Math.abs(e.n)*e.cost)):'')+e.used.map(a=>alt('Партия № '+a.id+' · '+a.n+' шт.','trace('+a.id+')')).join(''))).join('')+
 (v.buy?receiptLinks(v):shipmentOrderLink(v))+(manage()&&v.adjust&&!v.corrected?alt('Исправить документ','fix('+id+')'):''))
}
async function fix(id,post=false){
 const v=journal.find(x=>x.id===id)
 if(!manage()||!v?.adjust||v.corrected)return
 if(!post)return sheet('Исправление № '+id,v.lines.map((l,j)=>field('rev'+j,name(l.i)+' · изменение со знаком',l.n,'text')).join('')+field('basis','Причина','','text')+action('Сверить и провести','fix('+id+',true)'))
 const a=v.lines.map((l,j)=>read('rev'+j)-l.n),why=value('basis')
 if(!why||!a.some(Boolean)||a.some((n,j)=>!valid(qty(v.lines[j].i)+n)||n< -free(v.lines[j].i)))return Studio.warn('Проверьте изменения, причину и резерв')
 if(!await Studio.confirm('Провести разницу по '+a.filter(Boolean).length+' поз.?'))return
 const u=record('Корректировка',why);u.adjust=true;u.parent=id;v.corrected=u.id
 a.forEach((n,j)=>{if(n){const l=v.lines[j];move(l.i,n,why,0,u,l.cost||undefined)}});done('Исправление № '+u.id)
}
function seed(){
 turnover=products.map(()=>[])
 const base=record('Ввод остатков','',dateLabel(stamp()-184*864e5),'Демо')
 products.forEach((p,i)=>{
 p.barcode=String(290000000000+i)
 const n=([48,12,65,56,28,40,47,18,14,32,8,17,0,45,24,16,30,750,500,35][i]??(i*17%83))+reserved(i)
 if(n)move(i,n,'На начало периода',0,base,price(i)*.57)
 })
 for(let t=0;t<36;t++){
 const age=180-t*5,date=dateLabel(stamp()-age*864e5),id=21+t
 const b={id,date,supplier:['FengBao','Ruiba','Talim','Yongkang Tools'][t%4],rate:11.7+t%6/10,freight:4200+t*150,extra:700,method:t%4,sent:true,done:true,by:'Демо',lines:[]}
 for(let k=0;k<12;k++){
 const i=(t*7+k)%100,n=10+5*((k+t)%7)
 b.lines.push({...pack[i],n,good:n,bad:0,key:10000+t*12+k,yuan:Math.max(1,Math.round(pack[i].yuan*(.92+(t+k)%9*.02)))})
 }
 docs.unshift(b)
 const u=record('Приёмка № '+id,'Закупка № '+id,date,'Демо');u.buy=id
 const out=record('Отгрузки за день','Архив',date,'Демо')
 for(const {l,cost} of calc(b).a){
 const {i,n}=l
 move(i,n,'Приёмка № '+id,0,u,cost)
 const sold=i<20?n:age>=[0,0,0,30,60,90,180][i%7]?n:0
 if(sold){move(i,-sold,'Архив продаж',0,out);turnover[i].push({age,n:sold})}
 }
 if(!out.lines.length)journal.shift()
 }
}
async function stage(id,n){
 const b=doc(id);if(!money()||!b||b.cancel||b.done||b.partial)return
 if(n===-1&&Fin.hasPayment(id))return Studio.warn('Есть оплата. Сначала сверьте расчёты с поставщиком')
 if(n===-1){
 if(!await Studio.confirm('Отменить поставку № '+id+'?'))return
 b.cancel=true;b.sent=false
 }else if(!b.sent&&b.lines.length)b.stage=n
 editLog(b,state(b));render();open(id)
}
function receive(id){
 const b=doc(id);if(d.r!==1||!b.sent||b.done)return
 receipt=id
 sheet('Сверка № '+id,alt('Обнулить для частичной приёмки','blankReceipt('+id+')')+'<p>Введите количество в этой машине. Брак входит в полученное. Остаток можно принять позже.</p>'+b.lines.map((l,j)=>wrap('<b>'+name(l.i)+'</b><small>Осталось '+left(l)+' из '+l.n+'</small>'+pair(field('got'+j,'Получено',left(l),'numeric'),field('bad'+j,'Из них брак',0,'numeric')))).join('')+field('truck','Накладная или машина','','text')+action('Принять эту партию','accept('+id+')')+alt('Принять и закрыть поставку','accept('+id+',true)')+alt('Назад','open('+id+')'))
}
function blankReceipt(id){doc(id).lines.forEach((_,j)=>{$('#got'+j).value=$('#bad'+j).value=0})}
async function accept(id,finish=false){
 const b=doc(id);if(d.r!==1||!b.sent||b.done||receipt!==id)return
 const rows=b.lines.map((l,j)=>({got:read('got'+j),bad:read('bad'+j),l}))
 if(rows.some(x=>!valid(x.got)||!valid(x.bad)||x.bad>x.got)||!finish&&!rows.some(x=>x.got))return Studio.warn('Проверьте количество и брак')
 const diff=rows.filter(x=>x.got!==left(x.l)||x.bad).map(({got,bad,l})=>products[l.i].name+' · отклонение '+(got-left(l))+' · брак '+bad)
 const end=finish||rows.every(x=>x.got>=left(x.l))
 if(!await Studio.confirm((diff.join('\n')||'Расхождений нет')+'\nГодных '+sum(rows.map(x=>x.got-x.bad))+' шт. '+(end?'Закрыть поставку?':'Оставить остаток к приёмке?')))return
 receipt=null
 const v=record('Приёмка № '+id,$('#truck')?.value||'Поставка № '+id);v.buy=id
 const c=calc(b)
 rows.forEach(({got,bad,l},j)=>{
 l.good=(l.good||0)+got-bad;l.bad=(l.bad||0)+bad;site.bad[l.i]+=bad
 if(got||end)move(l.i,got-bad,'Получено '+got+' · брак '+bad+' · остаток '+left(l),0,v,c.a[j].cost).index=j
 })
 b.done=end;if(end)revalue();b.partial=!end;editLog(b,state(b)+' · акт № '+v.id)
 done(state(b))
}
function shipmentDoc(o){
 if(!(manage()||money()))return ''
 const v=journal.find(x=>x.id===o.outbound)
 return v?alt('Складской документ № '+v.id,'trace('+v.id+')'):''
}
function relatedPurchase(b){
 const received=journal.filter(v=>v.buy===b.id)
 const delta=b.lines.filter(l=>(l.good||0)+(l.bad||0)!==l.n||l.bad)
 return disclosure('Связанные документы',wrap(line('Заказ поставщику','№ '+b.id)+
  '<small>Отдельный номер или файл накладной поставщика не записан.</small>')+
  (received.length?h('Приёмки по заказу')+received.map(x=>alt('Приёмка № '+x.id+' · '+x.at,'trace('+x.id+')')).join(''):'<p>Проведённых приёмок по заказу нет.</p>')+
  (received.length&&delta.length?disclosure('Расхождения',delta.map(l=>wrap(line(name(l.i),'Заказано '+l.n+' · годных '+(l.good||0)+' · брак '+(l.bad||0)))).join('')):'')+
  (d.r===5&&(b.sent||b.stage)&&!b.cancel?h('Исходящие платежи')+Fin.supplierPayments(b.id)+button('Расчёты с поставщиком','Fin.vendor('+b.id+')','btn alt'):''))
}
function accounting(b,c){
 const losses=sum(c.a.map(t=>(left(t.l)+t.l.bad)*t.cost))
 const good=sum(b.lines.map(l=>l.good||0))
 return (b.eta?line('Ожидается',esc(b.eta)):'')+line('Создал',esc(b.by||'Демо'))+line(site.title,b.date)+
 (money()&&b.done?wrap(line('Недостача и брак по плану',cash(losses))+line('Возмещение',cash(b.refund||0))+line('Фактические затраты',cash(c.cost-(b.refund||0)))+line('Годных',good+' шт.')+field('refund','Возмещение от поставщика, ₽',b.refund||0)+alt('Пересчитать себестоимость','refund('+b.id+')')):'')+
 relatedPurchase(b)+
 disclosure('Изменения',(b.history||[]).map(x=>wrap('<small>'+esc(x.who)+' · '+x.at+'</small>'+esc(x.t)+' · '+esc(x.supplier)+(money()&&x.refund!=null?line('Возмещение',cash(x.refund)):'')+(money()?line('Курс / расходы',x.rate+' / '+cash(x.extra+x.freight)):'')+x.lines.map(l=>line(name(l.i),l.n+' шт.'+(money()?' · '+l.yuan+' ¥':''))).join(''))).join('')||'Архивная поставка')
}
function refund(id){
 const b=doc(id),n=read('refund')
 if(!money()||!b.done||!(n>=0&&n<=calc(b).cost))return Studio.warn('Проверьте сумму')
 b.refund=n;revalue();editLog(b,'Изменено возмещение');b.history[0].refund=n;open(id)
}
function actual(b,c,t){
 const basis=sum(c.a.filter(x=>x.l.good).map(x=>x.l.n*x.cost))
 return t.l.good?(c.cost-(b.refund||0))*(t.l.n*t.cost/basis)/t.l.good:0
}
function revalue(){
 const costs=new Map()
 for(const v of [...journal].reverse()){
 const b=v.buy&&doc(v.buy),c=b?.done&&calc(b)
 let spent=0
 for(const e of v.lines)if(e.n<0){
 for(const a of e.used)a.cost=costs.get(a.key)??a.cost
 e.cost=sum(e.used.map(a=>a.n*a.cost))/-e.n;spent-=e.cost*e.n
 }
 for(const e of v.lines)if(e.n>0){
 if(v.source)e.cost=v.source.lines.find(x=>x.i===e.i)?.cost??e.cost
 if(c&&e.index!=null)e.cost=actual(b,c,c.a[e.index])
 if(e.share!=null)e.cost=spent*e.share/e.n
 costs.set(e.key,e.cost)
 }
 }
 lots.forEach((a,i)=>a.forEach(l=>l.cost=costs.get(l.key)??l.cost))
}
const pending=()=>d.orders.filter(o=>o.s===11)
function shortages(){
 const a=pending()
 return products.flatMap((p,i)=>sum(a.map(o=>o.q[i]))>free(i)?[i]:[])
}
async function allocate(save=false){
 if(d.r!==1)return
 const ids=shortages(),os=pending().filter(o=>ids.some(i=>o.q[i]))
 if(!save)return sheet('Распределение','<p>Ноль по всему заказу оставит его в очереди. Остальные позиции резервируются вместе.</p>'+ids.map(i=>wrap('<b>'+name(i)+'</b>'+line('Доступно / нужно',free(i)+' / '+sum(os.map(o=>o.q[i])))+os.filter(o=>o.q[i]).map(o=>field('a'+o.id+'x'+i,esc(shops[o.i])+' · № '+o.id+' · '+o.q[i]+' шт.',o.q[i],'numeric')).join(''))).join('')+action('Проверить и распределить','allocate(true)'))
 const rows=os.map(o=>({o,q:o.q.map((n,i)=>n&&ids.includes(i)?read('a'+o.id+'x'+i):n)}))
 if(rows.some(r=>r.q.some(n=>!valid(n))))return Studio.warn('Нужны целые количества')
 const bad=products.findIndex((_,i)=>sum(rows.map(r=>r.q[i]))>free(i))
 if(bad>=0)return Studio.warn(products[bad].name+' · доступно '+free(bad))
 const ok=rows.filter(r=>sum(r.q))
 if(!ok.length||!await Studio.confirm('Зарезервировать '+sum(ok.map(r=>sum(r.q)))+' шт. для '+ok.length+' заказов?'))return
 for(const {o,q} of ok){
 const v=record('Распределение','Заказ № '+o.id)
 q.forEach((n,i)=>{if(n)move(i,0,v.ref,n,v)})
 o.original=o.q.slice();o.q=q;o.s=0;log('Распределил '+names[1]+' · № '+v.id,o)
 }
 done('Резерв подтверждён')
}
const search=(hint='Товар, артикул или штрихкод')=>'<input type="search" placeholder="'+hint+'" aria-label="'+hint+'" oninput="Stock.filterRows(this)">'
function filterRows(el){
 const root=el.closest('.inventory'),q=normaliseProduct(root.querySelector('input[type=search]')?.value||'')
 const results=root.querySelector('.stock-results')
 const category=root.querySelector('.cat-pick')?.value
 if(results&&el.matches('.order-pick')){
  const sort=el.value
  const rows=Array.from(results.children)
  rows.sort((a,b)=>{
   const i=+a.dataset.match,j=+b.dataset.match
   return sort==='name'?products[i].name.localeCompare(products[j].name,'ru',{numeric:true}):sort==='stock'?free(i)-free(j):sort==='price'?price(i)-price(j):sort==='high'?price(j)-price(i):i-j
  })
  results.append(...rows)
 }
 let visible=0
 root.querySelectorAll('[data-match]').forEach(x=>{
 const i=+x.dataset.match
 const group=root.querySelector("#buyFilter")?.value
 x.hidden=!!(results&&category&&!catalogueGroups[+category][1].includes(products[i].cat))||group&&x.dataset.group!==group||!normaliseProduct(x.dataset.key??(products[i].name+' '+products[i].barcode+' '+products[i].desc)).includes(q)||root.querySelector('#lowOnly')?.checked&&free(i)>=minimum[i]||root.querySelector('#diffOnly')?.checked&&!(i in stocktake.counts&&stocktake.counts[i]!==stocktake.base[i])
 if(!x.hidden)visible++
 })
 const msg=root.querySelector('.none-found');if(msg)msg.hidden=visible>0
}
const none='<p hidden class="none-found">Ничего не найдено</p>'
const thumb=i=>'<span class="stock-thumb">'+productPhoto(products[i])+'</span>'
const sw=(face,a,b)=>swRow(face,swMain(...a),swAction(...b,'sw-history'),true)
function stockRow(i){
 const a=money()?['В закупку','Stock.quick('+i+')','Plus']:['Пересчёт','Stock.count('+i+')','ClipboardList']
 const b=money()?['Цены','Stock.prices('+i+')','Percent']:['Движение','Stock.timeline('+i+')','Clock']
 const p=products[i]
 const face=button(thumb(i)+'<span class="grow sku-data"><b>'+name(i)+'</b>'+(p.desc?'<small>'+esc(p.desc)+'</small>':'')+
 '<span class="sku-money">'+(money()?'<b>'+esc(p.price)+'</b>':'')+'<span class="'+(free(i)<minimum[i]?'accent':'')+'">Доступно '+free(i)+'</span></span>'+
 '<small>Склад '+qty(i)+' · резерв '+reserved(i)+(incoming(i)?' · ждём '+incoming(i):'')+'</small></span>','Stock.item('+i+')','row')
 return '<div data-match="'+i+'">'+swRow(face,swMain(...a)+(recipes[i]&&manage()?swAction('Разобрать','Stock.assemble('+i+',1)','Boxes','sw-history'):''),swAction(...b,'sw-history')+(recipes[i]&&manage()?swMain('Собрать','Stock.assemble('+i+',-1)','Boxes'):''),true)+'</div>'
}
function assemble(i,dir){
 if(manage())sheet(dir===1?'Разборка':'Сборка',name(i)+recipes[i].map(([k,n])=>line(name(k),n+' × · есть '+free(k))).join('')+field('sets','Наборов',1,'numeric')+action('Проверить','kit('+i+','+dir+')'))
}
function timeline(i){sheet('Движение',events(i))}
const priceRows=i=>docs.filter(b=>b.sent).flatMap(b=>b.lines.filter(l=>l.i===i).map(l=>({b,l})))
function prices(i){
 if(!money())return
 const a=priceRows(i)
 sheet('Цены поставщиков',name(i)+(a.length?a.map(({b,l},j)=>wrap(line(esc(b.supplier),l.yuan+' ¥')+line(b.date+' · № '+b.id,cash(l.yuan*b.rate))+(a[j+1]?line('К прошлой цене',num((l.yuan/a[j+1].l.yuan-1)*100)+' %'):'')+alt('Открыть поставку','open('+b.id+')'))).join(''):'<p>Нет закупок</p>'))
}
function take(mode='all'){
 if(!manage())return
 if(!stocktake&&mode==='all')return sheet('Инвентаризация',action('Весь склад','take(-1)')+catalogueGroups.map(([t],i)=>alt(t,'take('+i+')')).join(''))
 if(!stocktake){
 const ids=products.flatMap((p,i)=>mode===-1||catalogueGroups[mode][1].includes(p.cat)?[i]:[])
 if(!ids.length)return Studio.warn('В категории нет товаров')
 stocktake={ids,base:site.on.slice(),counts:{},title:mode===-1?'Весь склад':catalogueGroups[mode][0]}
 }
 const {ids,counts,base,title}=stocktake
 sheet(title,'<p>Черновик до перезагрузки · <span id="progressCount">'+Object.keys(counts).length+'</span> из '+ids.length+'</p>'+search()+('BarcodeDetector' in window?'<label>Считать штрихкод<input type="file" accept="image/*" capture="environment" onchange="Stock.scan(this)"></label>':'')+'<label class="inv-check"><input id="diffOnly" type="checkbox" onchange="Stock.filterRows(this)">Только расхождения</label>'+ids.map(i=>'<div data-match="'+i+'" class="stock-input"><span>'+name(i)+'<small>Учёт '+base[i]+' · резерв '+reserved(i)+'</small></span><input aria-label="Факт" placeholder="Факт" inputmode="numeric" value="'+(counts[i]??'')+'" oninput="Stock.tally('+i+',this)"></div>').join('')+none+action('Сверить и провести','finishCount()')+alt('Продолжить позже','pauseCount()')+alt('Удалить черновик','pauseCount(true)'))
}
async function scan(el){
 try{const img=await createImageBitmap(el.files[0]),[result]=await new BarcodeDetector().detect(img);img.close();const q=el.closest('.inventory').querySelector('[type=search]');q.value=result.rawValue;filterRows(el)}catch{Studio.warn('Введите код вручную')}
}
function tally(i,el){
 const a=stocktake.counts
 if(/^\d+$/.test(el.value)&&valid(+el.value))a[i]=+el.value;else delete a[i]
 $('#progressCount').textContent=Object.keys(a).length
}
async function pauseCount(drop=false){
 if(drop){if(!await Studio.confirm('Сбросить пересчёт?'))return;stocktake=null}
 done(drop?'Черновик удалён':'Сохранено в текущем сеансе')
}
async function finishCount(){
 if(!manage()||!stocktake)return
 const {ids,counts,base,title}=stocktake
 if(ids.some(i=>!(i in counts)))return Studio.warn('Заполните все позиции, включая нулевые')
 if(ids.some(i=>counts[i]<reserved(i)))return Studio.warn('Факт меньше резерва. Пересмотрите заказы')
 const changed=ids.filter(i=>base[i]!==qty(i))
 if(changed.length){for(const i of changed){base[i]=qty(i);delete counts[i]}Studio.warn('Остатки изменились. Пересчитайте изменённые позиции');return take()}
 const diff=ids.filter(i=>counts[i]!==base[i])
 if(!await Studio.confirm('Проверено '+ids.length+' · расхождений '+diff.length+'\n'+diff.map(i=>products[i].name+' '+base[i]+' → '+counts[i]).join('\n')))return
 const v=record('Инвентаризация',title);v.adjust=true
 for(const i of ids)move(i,counts[i]-base[i],title,0,v)
 stocktake=null;done('Проведено · № '+v.id)
}
function showBuys(filter=''){buyFilter=filter;go(0)}
function purchases(){
 const a=docs.filter(b=>money()||b.sent)
 const filters={'':'Все',wait:'Ожидаются',draft:'Черновики',diff:'С расхождениями'}
 const current=money()?buyFilter:''
 buyFilter=''
 
 return '<div class="inventory">'+pageTitle(money()?'Заказы поставщикам':'Приёмка',site.title)+(money()?action('Заказ поставщику','create()'):'')+(money()?selectBox('buyFilter','Показать',Object.entries(filters),current,'Stock.filterRows(this)'):'')+search('Номер, статус, товар или поставщик')+a.map(b=>{
 const id=b.id,face=row('Truck',esc(b.supplier),'№ '+id+' · '+b.date+'<br>'+b.lines.length+' поз.','Stock.open('+id+')','<span class="status '+(b.cancel?'':b.done?state(b)==='Принято'?'success':'danger':b.sent?'moving':'')+'">'+state(b)+'</span>','wl-trip')
 const right=money()?['Повторить','Stock.copyBuy('+id+')','Plus']:['Принять','Stock.receive('+id+')','Check']
 const more=editable(b)?['Условия','Stock.terms('+id+')','Percent']:['Подробнее','Stock.open('+id+')','ClipboardList']
 const group=waiting(b)?'wait':editable(b)?'draft':state(b)==='Закрыто с расхождениями'?'diff':'other'
 return '<div data-match="0" data-group="'+group+'" '+(current&&current!==group?'hidden':'')+' data-key="'+esc([id,b.supplier,state(b),...b.lines.map(l=>products[l.i].name)].join(' '))+'">'+(money()||!b.done?sw(face,right,more):face)+'</div>'
 }).join('')+none+'</div>'
}
function copyBuy(id){
 if(!money())return
 const b=doc(id),u={id:++seq,supplier:b.supplier,rate:b.rate,method:b.method,freight:b.freight,extra:b.extra,date:dateLabel(stamp()),lines:b.lines.map(({good,bad,...l})=>({...l}))}
 docs.unshift(u);editLog(u,'Повтор № '+id);render();open(u.id)
}
function quick(i){
 if(!money())return
 let b=docs.find(editable)
 if(!b){create();b=docs[0]}
 edit(b.id,-1,i)
}
function batch(id){
 const b=doc(id);if(!editable(b))return
 sheet('Подбор товара','<p>Количество в штуках. Цены и упаковку можно уточнить в закупке.</p>'+search()+products.map((p,i)=>'<div data-match="'+i+'" class="stock-input">'+thumb(i)+'<span class="grow">'+name(i)+'<small>'+pack[i].yuan+' ¥ · свободно '+free(i)+'</small></span><div class="stock-step">'+button('−','Stock.step('+i+',-1)','stepper')+'<input id="pick'+i+'" aria-label="Количество" inputmode="numeric" placeholder="0">'+button('+','Stock.step('+i+',1)','stepper')+'</div></div>').join('')+none+'<div class="stock-foot">'+action('Добавить выбранные','addBatch('+id+')')+'</div>')
}
function step(i,n){const el=$('#pick'+i);el.value=Math.max(0,(+el.value||0)+n)}
function addBatch(id){
 const b=doc(id);if(!editable(b))return
 const q=products.map((p,i)=>value('pick'+i)?read('pick'+i):0)
 if(q.some(n=>!valid(n))||!sum(q))return Studio.warn('Укажите целое количество')
 q.forEach((n,i)=>{if(n)b.lines.push({...pack[i],n,key:++seq,parent:0})})
 editLog(b,'Добавлено '+sum(q)+' шт.');render();open(id)
}
function metrics(i){
 const a=(turnover[i]||[]).filter(x=>i>=8||x.age>=30)
 const sold=d.orders.filter(o=>shipped(o)&&o.q[i]).map(o=>({age:Math.max(0,Math.floor((stamp()-(o.shipDate||o.created))/864e5)),n:netQuantity(o,i)}))
 const all=a.concat(sold),daily=sum(all.filter(x=>x.age<30).map(x=>x.n))/30
 const age=Math.min(180,...all.map(x=>x.age)),days=daily?Math.floor(free(i)/daily):null
 const need=Math.max(0,Math.ceil(Math.max(minimum[i],daily*60))-free(i)-incoming(i))
 const lost=sum(d.orders.filter(o=>o.original&&o.s!==12).map(o=>Math.max(0,o.original[i]-o.q[i])))
 return {i,age,daily,days,need,lost}
}
function forecast(i){
 const m=metrics(i)
 return line('Продажи за 30 дней',Math.round(m.daily*30)+' шт.')+line('Хватит на',m.days==null?'Нет спроса':m.days+' дн.')+line('Рекомендуем заказать',m.need+' шт.')+line('Сокращено в заказах',m.lost+' шт.')
}
function reports(mode='buy',age=30){
 if(!money()&&d.r!==3)return
 const a=products.map((p,i)=>metrics(i)).filter(x=>mode==='buy'?x.need:mode==='lost'?x.lost:x.age>=age&&free(x.i)>0).sort((a,b)=>b[mode==='buy'?'need':mode==='lost'?'lost':'age']-a[mode==='buy'?'need':mode==='lost'?'lost':'age'])
 sheet(mode==='buy'?'К закупке':mode==='lost'?'Сокращения':'Без продаж',
 mode==='buy'?'<p>Спрос за 30 дней × 2 (45 дней доставки и 15 запаса), минимум по карточке. Вычитаем доступное и ожидаемое.</p>'+a.map(x=>sw(row('Plus',name(x.i),'Свободно '+free(x.i)+' · хватит на '+(x.days??'—')+' дн. · ждём '+incoming(x.i),'Stock.suggest('+x.i+')','+'+x.need),['Карточка','Stock.item('+x.i+')','Package'],['Цены','Stock.prices('+x.i+')','Percent'])).join(''):(mode==='lost'?wrap(line('Потенциальная сумма',rub(sum(a.map(x=>price(x.i)*x.lost))))+'<small>Разница между заявкой и подтверждением. Включает ручные сокращения.</small>'):selectBox('age','Без продаж от', [30,60,90,180].map(k=>[k,k+' дней']),age,"Stock.reports('slow',+this.value)"))+
 a.map(x=>{const face=row('Package',name(x.i),mode==='lost'?x.lost+' шт. · '+rub(x.lost*price(x.i)):x.age+' дн. · свободно '+free(x.i),d.r===3?'Stock.boost('+x.i+')':'Stock.item('+x.i+')',d.r===3?'KPI '+d.rates[x.i]+'%':icon('ChevronRight'));return d.r===3?face:sw(face,['В закупку','Stock.quick('+x.i+')','Plus'],['Движение','Stock.timeline('+x.i+')','Clock'])}).join('')+(a.length?'':'<p>Нет позиций</p>'))
}
function boost(i,save=false){
 if(d.r!==3)return
 if(!save)return sheet('Бонус за продажи',name(i)+forecast(i)+field('raise','Бонус, %',d.rates[i])+'<p>Для новых заказов. Акция бренда имеет приоритет.</p>'+action('Назначить','boost('+i+',true)'))
 const n=read('raise');if(!(n>=0&&n<=100))return Studio.warn('От 0 до 100 %')
 d.rates[i]=n;done('Ставка сохранена')
}
function suggest(i){quick(i);$('#bn').value=metrics(i).need}
function rop(){return row('Boxes','Без продаж','30–180 дней · назначить KPI',"Stock.reports('slow')")+row('ClipboardList','Сокращения заказов','Недополученные продажи',"Stock.reports('lost')")}
function overview(){
 const a=products.map((_,i)=>metrics(i)),open=docs.filter(waiting)
 return '<div class="inventory">'+pageTitle('Обзор',site.title)+wrap('<small class="wl-kicker">'+icon('ShoppingCart')+'Рекомендуем заказать</small><strong>'+a.filter(x=>x.need).length+' поз.</strong>'+action('Посмотреть потребность',"reports('buy')"))+alt('Новая закупка','create()')+h('Требуют внимания')+row('Truck','Ожидается · '+open.length,'Частично принято · '+open.filter(b=>b.partial).length+' · просрочено '+open.filter(b=>b.eta&&b.eta<dayKey(stamp())).length,"Stock.showBuys('wait')")+row('ClipboardList','Черновики · '+docs.filter(editable).length,'Продолжить оформление',"Stock.showBuys('draft')")+row('ListFilter','Расхождения · '+docs.filter(b=>b.done&&state(b)!=='Принято').length,'Недостача или брак',"Stock.showBuys('diff')")+disclosure('Ещё: аналитика и документы',rop().replace('назначить KPI','остатки')+row('Clock','Журнал документов','Приёмка, отгрузка и пересчёты','go(2)'))+'</div>'
}
function supplierBills(){
 return docs.filter(b=>!b.cancel&&(b.sent||b.stage)).map(b=>({id:b.id,title:b.supplier,date:b.date,rate:b.rate,cn:Math.round(sum(b.lines.map(l=>l.yuan*l.n))*100),shipping:Math.round((b.freight+b.extra)*100),done:b.done}))
}
function inventoryValue(){return Math.round(sum(lots.flat().map(x=>x.cost*x.n))*100)}
function fifo(o,i){return journal.find(v=>v.id===o.outbound)?.lines.find(l=>l.i===i)?.cost??null}
function writeoffs(start){return journal.filter(v=>v.time>=start&&v.adjust).map(v=>({id:v.id,at:v.time,n:Math.round(-sum(v.lines.map(e=>e.n*e.cost))*100)}))}
function summary(){
 if(d.r!==4)return
 const rows=products.map((_,i)=>metrics(i))
 return {need:rows.filter(m=>m.need).length,wait:docs.filter(waiting).length,slow:rows.filter((m,i)=>m.age>=30&&free(i)>0).length}
}
return {summary,shipmentDoc,shipmentOrder,customerReturn,supplierBills,inventoryValue,fifo,writeoffs,showBuys,blankReceipt,splitLine,rop,overview,boost,reports,suggest,prices,quick,copyBuy,assemble,timeline,stage,trace,fix,refund,allocate,take,tally,scan,pauseCount,finishCount,filterRows,batch,step,addBatch,recipe,saveRecipe,init,home,list,history,purchases,open,item,events,min,count,hint,post,kit,create,terms,termsSave,edit,delta,saveLine,remove,send,receive,accept,approve,reserve,cancel,ship,free,newItem,addItem}
})()
