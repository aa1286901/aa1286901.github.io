/* WorkLine demo. Stock is per site. Reservations derive from the order lifecycle. */
const Stock=(()=>{
let site,docs,ledger,recipes,minimum,pack,seq
const money=()=>[4,5].includes(d.r),manage=()=>[1,5].includes(d.r)
const qty=i=>site.on[i],reserved=i=>sum(d.orders.filter(o=>[0,1,6,7,8,9,10].includes(o.s)).map(o=>o.q[i]||0)),free=i=>qty(i)-reserved(i)
const incoming=i=>sum(docs.filter(b=>b.sent&&!b.done).flatMap(b=>b.lines.filter(l=>l.i===i).map(l=>l.n)))
const name=i=>esc(products[i].name),num=n=>Number(n.toFixed(3)).toLocaleString('ru-RU'),cash=n=>rub(Math.round(n*100)/100)
const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=100000000
const value=id=>$('#'+id).value.trim(),read=id=>value(id)===''?NaN:Number(value(id).replace(',','.'))
const field=(id,label,v='',kind='decimal',attrs='')=>'<label>'+label+'<input id="'+id+'" inputmode="'+kind+'" maxlength="70" value="'+esc(v)+'" '+attrs+'></label>'
const pair=(a,b)=>'<div class="inv-pair">'+a+b+'</div>'
const line=(a,b)=>'<div class="inv-line"><span>'+a+'</span><b>'+b+'</b></div>'
const action=(t,a)=>button(t,'Stock.'+a),alt=(t,a)=>secondary(t,'Stock.'+a)
const sheet=(title,body)=>infoSheet(title,'<div class="inventory">'+body+'</div>')
const done=t=>{closePanel();render();notifyWL(t)}
function move(i,n,reason,res=0){
 site.on[i]+=n
 ledger.unshift({i,n,res,reason,at:nowStr(),who:names[d.r],after:qty(i)})
}
function extend(p,min=10){
 products.push(p);d.rates.push(0);minimum.push(min);site.on.push(0);site.bad.push(0)
 for(const o of d.orders){o.q.push(0);if(o.actual)o.actual.push(0);if(o.original)o.original.push(0)}
}
function init(){
 site={id:1,title:'Основной склад · Махачкала',on:products.map(()=>0),bad:products.map(()=>0)}
 minimum=[30,25,20,20,15,12,25,30];ledger=[];docs=[];seq=100
 ;[['WL-21T Шуруповёрт без АКБ',2200],['АКБ-21 Аккумулятор 2 А·ч',900],['ЗУ-21 Зарядное устройство',400],['КС-21 Кейс',350],['FB-8206 Цепная пила',5600],['FB-200 Триммер',7800],['FB-918 Триммер',8100],['FB-8355 Пила 16″',8900],['FB-8305 Пила 12″',6400],['FB-125 Диск 125 мм',85],['FB-230 Диск 230 мм',160],['Ц-8206 Цепь',380]].forEach(([name,amount],j)=>extend({id:900+j,name,price:amount+' ₽',cat:j<4?'parts':'garden',desc:j<4?'Система 21 В':'FengBao',local:true}))
 recipes={0:[[8,1],[9,2],[10,1],[11,1]]}
 products[0].desc='21V | 2 × 2.0Ah | ЗУ | Кейс'
 d.orders.filter(o=>o.s===0).slice(0,12).forEach(o=>{o.s=11;o.events.unshift('Ожидает подтверждения склада')})
 products.forEach((p,i)=>{
 p.barcode=String(290000000000+i)
 const start=[48,12,65,56,28,40,47,18,14,32,8,17,0,45,24,16,30,750,500,35][i]+reserved(i)
 move(i,start,'Начальный остаток');ledger[0].who='Демо'
 })
 pack=products.map((p,i)=>({i,n:20,c:10,w:20,x:50,y:40,z:30,yuan:Math.max(3,Math.round(price(i)/20))}))
 Object.assign(pack[7],{n:200,c:10,w:31.55,x:48,y:35,z:53,yuan:180})
 Object.assign(pack[12],{n:204,c:6,w:26.8,x:53,y:53.5,z:38.5,yuan:230})
 Object.assign(pack[13],{n:152,c:4,w:29.9,x:45.5,y:26,z:180,yuan:350})
 docs=[{id:++seq,supplier:'FengBao',rate:12,freight:185000,extra:14000,method:0,sent:true,lines:[7,12,13].map(i=>({...pack[i]})),date:dateLabel(stamp())}]
}
function events(i){
 return ledger.filter(e=>i==null||e.i===i).map(e=>wrap('<small>'+e.at+' · '+esc(e.who)+'</small><b>'+name(e.i)+'</b>'+line(esc(e.reason),e.res?'Резерв '+(e.res>0?'+':'')+e.res:(e.n>0?'+':'')+e.n+' шт.')+'<small>Остаток после операции · '+e.after+'</small>')).join('')||'<p>Операций пока нет</p>'
}
function history(){return pageTitle('Движение',site.title)+events()}
function home(){
 const wait=d.orders.filter(o=>o.s===11),deficit=products.filter((p,i)=>sum(wait.map(o=>o.q[i]))>free(i)).length
 return (wait.length?row('ClipboardList','Подтвердить заказы · '+wait.length,deficit?'Спрос выше остатка · '+deficit+' поз.':'Резерв после подтверждения','ordersAt(11)'):'')+
 row('Truck','Приёмка поставок','В пути · '+docs.filter(b=>b.sent&&!b.done).length,'go(8)')+row('Boxes','Остатки и инвентаризация','Ниже минимума · '+products.filter((_,i)=>free(i)<minimum[i]).length,'go(7)')
}
function list(){
 const low=products.filter((_,i)=>free(i)<minimum[i]).length
 return '<div class="inventory">'+pageTitle('Товары',site.title)+pair(wrap('<small>В резерве</small><strong>'+num(sum(products.map((_,i)=>reserved(i))))+' шт.</strong>'),wrap('<small>Ниже минимума</small><strong>'+low+' поз.</strong>'))+
 (money()?alt('Новый товар','newItem()'):'')+(d.r===1?secondary('История движения','go(9)'):'')+
 '<input type="search" placeholder="Товар, артикул или штрихкод" aria-label="Поиск товара" oninput="Stock.find(this)"><label class="inv-check"><input type="checkbox" onchange="Stock.find(this)">Только дефицит</label>'+
 products.map((p,i)=>'<div data-item="'+i+'">'+row('Package',name(i),'На складе '+qty(i)+' · Резерв '+reserved(i)+(incoming(i)?' · В пути '+incoming(i):''),'Stock.item('+i+')','<span class="'+(free(i)<minimum[i]?'accent':'')+'">'+free(i)+' шт.<small>доступно</small></span>')+'</div>').join('')+'</div>'
}
function find(el){
 const root=el.closest('.inventory'),q=normaliseProduct(root.querySelector('input[type=search]').value)
 root.querySelectorAll('[data-item]').forEach(x=>{const i=+x.dataset.item;x.hidden=!normaliseProduct(products[i].name+' '+(products[i].barcode||'')).includes(q)||root.querySelector('[type=checkbox]').checked&&free(i)>=minimum[i]})
}
function newItem(){
 if(!money())return
 sheet('Новый товар',field('code','Артикул','','text')+field('titleSku','Наименование','','text')+field('barcode','Штрихкод','','numeric')+field('spec','Характеристики и бренд','','text')+pair(field('sale','Оптовая цена, ₽','','numeric'),field('minQty','Минимум, шт.',10,'numeric'))+selectBox('groupSku','Категория',catalogueGroups.map(([t,c])=>[c[0],t]),'parts')+action('Добавить в каталог','addItem()'))
}
function addItem(){
 if(!money())return
 const code=value('code'),title=value('titleSku'),barcode=value('barcode'),sale=read('sale'),min=read('minQty')
 if(!/^[а-яёa-z0-9._-]+$/i.test(code)||!title||/[<>&"']/.test(title)||!valid(sale)||!sale||!valid(min)||!/^\d*$/.test(barcode))return alert('Проверьте артикул, название, цену и минимум')
 if(products.some(p=>p.name.toLowerCase().startsWith(code.toLowerCase()+' ')||barcode&&barcode===p.barcode))return alert('Артикул или штрихкод уже есть')
 extend({id:10000+products.length,local:true,name:code+' '+title,barcode,desc:value('spec').replace(/[<>&]/g,''),price:sale+' ₽',cat:value('groupSku')},min)
 done('Товар добавлен')
}
function item(i){
 const p=products[i],r=recipes[i],hist=docs.filter(b=>b.sent).flatMap(b=>b.lines.filter(l=>l.i===i).map(l=>[b,l]))
 sheet(name(i),'<p>'+esc(p.desc)+(p.barcode?' · '+esc(p.barcode):'')+'</p>'+wrap(line('Доступно',free(i)+' шт.')+line('На складе',qty(i))+line('Резерв',reserved(i))+line('Ожидается',incoming(i))+line('Брак отдельно',site.bad[i])+line('Минимум',minimum[i])+line('Опт',rub(price(i))))+
 (money()?field('minimum','Минимальный остаток',minimum[i],'numeric')+alt('Сохранить минимум','min('+i+')')+disclosure('История закупочных цен',hist.map(([b,l])=>line('№ '+b.id+' · '+esc(b.supplier),l.yuan+' ¥')).join('')||'Пока нет поставок'):'')+
 (manage()?action('Пересчёт и списание','count('+i+')'):'')+
 (r?wrap('<b>Состав набора</b>'+r.map(([k,n])=>line(name(k),n+' шт.')).join('')+(manage()?field('sets','Количество наборов',1,'numeric')+action('Разукомплектовать','kit('+i+',1)')+alt('Собрать из частей','kit('+i+',-1)'):'')):'')+(manage()?alt(r?'Изменить состав набора':'Задать состав набора','recipe('+i+')'):'')+disclosure('Движение товара',events(i)))
}
function min(i){if(!money())return;const n=read('minimum');if(!money()||!valid(n))return alert('Нужно целое число');minimum[i]=n;done('Минимум изменён')}
function count(i){
 if(!manage())return
 sheet('Пересчёт',wrap(name(i)+line('Учётный остаток',qty(i))+line('В резерве',reserved(i)))+selectBox('op','Операция',[[0,'Инвентаризация'],[1,'Списание'],[2,'Оприходование']],0,'Stock.hint()')+'<div id="countInput">'+field('actualQty','Фактически на складе',qty(i),'numeric')+'</div>'+field('reason','Основание','','text')+action('Сверить и провести','post('+i+')'))
}
function hint(){$('#countInput').innerHTML=field('actualQty',read('op')?'Количество, шт.':'Фактически на складе','','numeric')}
function post(i){
 if(!manage())return
 const op=read('op'),n=read('actualQty'),reason=value('reason'),delta=op===0?n-qty(i):op===1?-n:n
 if(!valid(n)||!reason||delta< -free(i)||!valid(qty(i)+delta)||op&&!n)return alert('Укажите количество и основание. Резерв списать нельзя')
 if(!confirm(products[i].name+' · '+qty(i)+' → '+(qty(i)+delta)+' шт. Провести?'))return
 move(i,delta,['Инвентаризация','Списание','Оприходование'][op]+' · '+reason);done('Остатки сверены')
}
function recipe(i){
 if(!manage())return
 if(Object.values(recipes).some(parts=>parts.some(([k])=>k===i)))return alert('Этот товар уже входит в другой набор')
 sheet('Состав набора','<b>'+name(i)+'</b><p>Количество на один набор. Оставьте лишние поля пустыми.</p>'+products.map((p,k)=>i===k||recipes[k]?'':field('part'+k,name(k),recipes[i]?.find(([id])=>id===k)?.[1]||'','numeric')).join('')+action('Сохранить состав','saveRecipe('+i+')'))
}
function saveRecipe(i){
 if(!manage())return
 const parts=[]
 for(let k=0;k<products.length;k++){
 if(k===i||recipes[k]||!value('part'+k))continue
 const n=read('part'+k)
 if(!valid(n))return alert('Нужно целое количество')
 if(n)parts.push([k,n])
 }
 if(!parts.length)return alert('Укажите хотя бы один компонент')
 recipes[i]=parts;item(i)
}
function kit(i,dir){
 if(!manage())return
 const n=read('sets'),parts=recipes[i]
 if(![1,-1].includes(dir)||!parts||parts.some(([k,m])=>!valid(qty(k)+dir*m*n))||!valid(qty(i)-dir*n)||!valid(n)||!n||dir===1&&free(i)<n||dir===-1&&parts.some(([k,m])=>free(k)<m*n))return alert('Проверьте доступные остатки наборов и компонентов')
 const reason=(dir===1?'Разборка':'Сборка')+' · '+n+' компл. · '+products[i].name
 if(!confirm(reason+'?'))return
 move(i,-dir*n,reason);parts.forEach(([k,m])=>move(k,dir*m*n,reason));done('Состав остатков обновлён')
}
const doc=id=>docs.find(b=>b.id===id)
const editable=b=>money()&&b&&!b.sent
function purchases(){
 return '<div class="inventory">'+pageTitle(money()?'Закупки':'Приёмка',site.title)+(money()?action('Новая закупка','create()')+disclosure('Поставщики',[...new Set(docs.map(b=>b.supplier))].map(s=>line(esc(s),docs.filter(b=>b.supplier===s).length+' поставок')).join('')):'')+
 docs.filter(b=>money()||b.sent).map(b=>wrap(row('Truck','№ '+b.id+' · '+esc(b.supplier),b.date+' · '+b.lines.length+' поз. · '+(b.done?'Принята':b.sent?'В пути':'Черновик'),'Stock.open('+b.id+')'))).join('')+'</div>'
}
function create(){
 if(!money())return
 const last=docs.find(x=>x.sent)
 const b={id:++seq,supplier:last.supplier,rate:last.rate,freight:0,extra:0,method:0,lines:[],date:dateLabel(stamp())}
 docs.unshift(b);render();open(b.id)
}
function calc(b){
 const a=b.lines.map(l=>({l,boxes:l.parent?0:Math.ceil(l.n/l.c),base:l.n*l.yuan*b.rate}))
 for(const t of a){
 const root=t.l.parent?a.find(x=>x.l.key===t.l.parent):t
 const group=a.filter(x=>x===root||x.l.parent&&x.l.parent===root.l.key)
 const part=t.l.n/sum(group.map(x=>x.l.n)),l=root.l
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
 sheet('Поставка № '+id,wrap('<b>'+esc(b.supplier)+'</b> · '+(b.done?'Принята':b.sent?'В пути':'Черновик')+line('Коробок',c.boxes)+line('Вес',num(c.weight)+' кг')+line('Объём',num(c.volume)+' м³')+(c.volume?line('Плотность',num(c.weight/c.volume)+' кг/м³'):'')+
 (money()?line('Курс юаня',b.rate+' ₽')+line('Карго и расходы',cash(b.freight+b.extra))+line('Всего',cash(c.cost)):'') )+
 (edit?alt('Поставщик, курс и доставка','terms('+id+')')+action('Добавить позицию','edit('+id+',-1)'):'')+
 (d.r===1&&!b.done?action('Сверить с накладной','receive('+id+')'):'')+
 c.a.map(({l,boxes,cost},j)=>wrap('<b>'+name(l.i)+'</b>'+line('Заказано',l.n+' шт.')+'<small>'+(l.parent?'Вместе с позицией № '+(1+b.lines.findIndex(x=>x.key===l.parent)):boxes+' кор. × до '+l.c+' шт. · '+l.w+' кг/кор. · '+[l.x,l.y,l.z].join(' × ')+' см')+'</small>'+
 (money()?line('Закупка',l.yuan+' ¥')+line('С доставкой за шт.',cash(cost))+line('Разница с оптом',cash(price(l.i)-cost)):'')+
 (b.done?line('Годных / брак',l.good+' / '+l.bad)+line('Расхождение',l.good+l.bad-l.n):'')+
 (edit?alt('Изменить','edit('+id+','+j+')'):''))).join('')+
 (edit?(b.lines.length?action('Отправить на приёмку','send('+id+')'):'')+alt('Удалить черновик','drop('+id+')'):''))
}
function terms(id){
 const b=doc(id);if(!editable(b))return
 sheet('Условия закупки',field('supplier','Поставщик',b.supplier,'text')+field('rateY','Курс, ₽ за 1 ¥',b.rate)+pair(field('freight','Карго, ₽',b.freight),field('extra','Прочие расходы, ₽',b.extra))+selectBox('method','Распределить расходы',[[0,'По весу'],[1,'По объёму'],[2,'По стоимости'],[3,'По количеству']],b.method)+'<p>В смешанной коробке вес и объём делятся по количеству единиц.</p>'+action('Сохранить','termsSave('+id+')')+alt('Назад','open('+id+')'))
}
function termsSave(id){
 const b=doc(id);if(!editable(b))return
 const supplier=value('supplier'),rate=read('rateY'),freight=read('freight'),extra=read('extra'),method=read('method')
 if(!supplier||!rate||![rate,freight,extra].every(n=>n>=0&&n<1e10))return alert('Проверьте курс, поставщика и суммы')
 Object.assign(b,{supplier,rate,freight,extra,method});render();open(id)
}
function edit(id,j,i){
 const b=doc(id);if(!editable(b))return
 const old=b.lines[j];i=i??old?.i??0
 const prev=pack[i],l=old?.i===i?old:prev||{n:1,c:1}
 const roots=b.lines.filter((x,k)=>k!==j&&!x.parent&&x.key)
 sheet('Позиция закупки',selectBox('skuBuy','Товар',products.map((p,k)=>[k,p.name]),i,'Stock.edit('+id+','+j+',+this.value)')+
 pair(field('bn','Штук',l.n,'numeric'),field('byuan','Цена за шт., ¥',l.yuan,'decimal','oninput="Stock.delta('+i+')"'))+
 '<small id="delta">'+(prev?'Прошлая цена · '+prev.yuan+' ¥':'Первая закупка')+'</small>'+
 selectBox('parentPack','Упаковка',[[0,'Отдельные коробки'],...roots.map(x=>[x.key,'Вместе с '+products[x.i].name])],l.parent||0,'document.getElementById(&quot;dimensions&quot;).hidden=+this.value>0')+
 '<div id="dimensions" '+(l.parent?'hidden':'')+'>'+pair(field('bc','Шт. в коробке',l.c,'numeric'),field('bw','Вес коробки, кг',l.w))+pair(field('bx','Длина, см',l.x),field('by','Ширина, см',l.y))+field('bz','Высота, см',l.z)+'<small>Для смешанной упаковки укажите полный вес и размеры всех вложений у основной позиции.</small></div>'+
 action('Сохранить позицию','saveLine('+id+','+j+')')+(old?alt('Удалить позицию','remove('+id+','+j+')'):'')+alt('Назад','open('+id+')'))
}
function delta(i){if(pack[i])$('#delta').textContent='Было '+pack[i].yuan+' ¥ · изменение '+num((read('byuan')/pack[i].yuan-1)*100)+' %'}
function linked(b,j){return b.lines[j]&&b.lines.some(l=>l.parent&&l.parent===b.lines[j].key)}
function saveLine(id,j){
 const b=doc(id);if(!editable(b))return
 const i=read('skuBuy'),n=read('bn'),yuan=read('byuan'),parent=read('parentPack'),key=b.lines[j]?.key||++seq
 const l={i,n,yuan,parent,key}
 if(!valid(n)||!n||!(yuan>0&&yuan<1e8))return alert('Проверьте количество и цену')
 if(parent&&linked(b,j))return alert('Сначала отделите вложенные позиции')
 if(!parent){
 Object.assign(l,{c:read('bc'),w:read('bw'),x:read('bx'),y:read('by'),z:read('bz')})
 if(!valid(l.c)||![l.c,l.w,l.x,l.y,l.z].every(v=>v>0&&v<1e6))return alert('Укажите вместимость, вес и размеры коробки')
 }
 if(j<0)b.lines.push(l);else b.lines[j]=l
 render();open(id)
}
function remove(id,j){const b=doc(id);if(!editable(b))return;if(linked(b,j))return alert('Сначала отделите вложенные позиции');b.lines.splice(j,1);render();open(id)}
function drop(id){if(editable(doc(id))&&confirm('Удалить черновик?')){docs=docs.filter(x=>x.id!==id);done('Черновик удалён')}}
function send(id){
 const b=doc(id);if(!editable(b)||!b.lines.length||!confirm('Проверили курс и логистику? После отправки состав фиксируется.'))return
 b.sent=true
 for(const l of b.lines)pack[l.i]=l.parent?{...pack[l.i],i:l.i,n:l.n,yuan:l.yuan}:{...l,key:0}
 done('Поставка в пути')
}
function receive(id){
 const b=doc(id);if(d.r!==1||!b.sent||b.done)return
 sheet('Сверка № '+id,'<p>Укажите всё полученное, включая брак. На продажу поступят только годные товары.</p>'+b.lines.map((l,j)=>wrap('<b>'+name(l.i)+'</b><small>По накладной · '+l.n+' шт.</small>'+pair(field('got'+j,'Получено',l.n,'numeric'),field('bad'+j,'Из них брак',0,'numeric')))).join('')+action('Проверить и оприходовать','accept('+id+')')+alt('Назад','open('+id+')'))
}
function accept(id){
 const b=doc(id);if(d.r!==1||!b.sent||b.done)return
 const rows=b.lines.map((l,j)=>({got:read('got'+j),bad:read('bad'+j),l}))
 if(rows.some(x=>!valid(x.got)||!valid(x.bad)||x.bad>x.got))return alert('Проверьте количество и брак')
 const diff=rows.filter(x=>x.got!==x.l.n||x.bad).map(({got,bad,l})=>products[l.i].name+' · отклонение '+(got-l.n)+' · брак '+bad)
 if(!confirm((diff.join('\n')||'Расхождений нет')+'\nОприходовать '+sum(rows.map(x=>x.got-x.bad))+' годных шт.?'))return
 for(const {got,bad,l} of rows){
 l.good=got-bad;l.bad=bad;site.bad[l.i]+=bad
 move(l.i,l.good,'Приёмка № '+id+' · брак '+bad+' · отклонение '+(got-l.n))
 }
 b.done=true;done('Поставка принята')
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
 if(!sum(q)||q.some((n,i)=>!valid(n)||n>free(i)+old[i]))return alert('Количество превышает доступный остаток или заказ пуст')
 const changes=[]
 q.forEach((n,i)=>{if(n!==o.q[i])changes.push(products[i].name+' '+o.q[i]+' → '+n);if(n!==old[i])move(i,0,'Заказ № '+id,n-old[i])})
 o.original??=o.q.slice();o.q=q;o.s=0;log('Подтвердил '+names[1]+' · резерв '+sum(q)+' шт. '+changes.join(', '),o);done('Товар зарезервирован')
}
function cancel(id){
 const o=byId(id);if(d.r!==1||![0,11].includes(o.s)||!confirm('Отменить заказ № '+id+'?'))return
 if(!o.s)o.q.forEach((n,i)=>{if(n)move(i,0,'Отмена № '+id,-n)})
 o.s=12;log('Заказ отменён · '+names[1],o);done('Заказ отменён')
}
function ship(o,sign){o.q.forEach((n,i)=>{if(n)move(i,sign*n,(sign<0?'Отгрузка':'Возврат с рейса')+' · № '+o.id)})}
return {recipe,saveRecipe,init,home,list,history,purchases,open,item,events,find,min,count,hint,post,kit,create,terms,termsSave,edit,delta,saveLine,remove,drop,send,receive,accept,approve,reserve,cancel,ship,free,newItem,addItem}
})()
