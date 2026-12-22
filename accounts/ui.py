def swap(a,b,new):
    global s
    start=s.index(a)
    s=s[:start]+new+'\n'+s[s.index(b,start+1):]
swap('function teamDesk()', '// Section renderers', 'function teamDesk(){return Office.home()}')
swap('function toggleVisit()', 'function mark(', 'function toggleVisit(){Office.visit(idx)}')
swap('function noOrder()', 'function startOrder(', "function noOrder(){Office.reason(idx)}")
swap('function createOrder()', 'const catalogueGroups', "function createOrder(){Office.place(idx,cart)}")
s=s.replace("const shipped=o=>o.s===4||o.s===2||o.s===3","const shipped=o=>o.s===4")
s=s.replace("return '<section class=\"repdesk\"><small>Кабинет торгового","return '<section class=\"repdesk\"><small>Кабинет торгового")
s=s.replace(' deskGrid(tiles)+',' Office.repTools()+deskGrid(tiles)+')
s=s.replace("return '<h1>'+shops[i]+'</h1>'+(d.r===0?shopShortcut", "return '<h1>'+shops[i]+'</h1>'+Office.contact(i)+(d.r===0?shopShortcut")
s=s.replace("function order(){","function order(){if(d.r===0)return Office.orderBody(current());")
s=s.replace("+name+'</h2>'","+esc(name)+'</h2>'").replace("+name+'\">'","+esc(name)+'\">'")
s=s.replace("function skuLabel(p){","function skuLabel(p){if(p.msId)return [p.name,p.sku];")
s=s.replace("function productPhoto(p){","function productPhoto(p){if(p.image)return '<span class=\"photo\"><img src=\"'+esc(p.image)+'\" alt=\"\"></span>';")
s=s.replace("+' · '+Stock.free(i)+' шт.</small>'","+' · '+Stock.free(i)+' шт.</small>'")
s=s.replace("+' · '+Stock.free(i)+' шт.</small><span", "+' · '+Office.balance(i)+'</small><span")
s=s.replace('const productBrand = product => product.local?', 'const productBrand = product => product.brand?product.brand:product.local?')
s=s.replace('r===5?Fin.report:Fin.costs','Fin.report')
s=s.replace("r===5?'Отчёты':'Расходы'","'Отчёты'")
s=s.replace("function repFunds(){","function repFunds(){return Office.walletBody();")
s=s.replace("function shop(){","function shop(){")
s=s.replace("CRM.checkout(idx)+","")
s=s.replace("button('Отправить на склад','createOrder()')","button('Оформить заказ','createOrder()')")
s=s.replace("function openPanel(kind){","function openPanel(kind){if(kind===9)return Office.reason(idx);")
s=s.replace("const price=i=>","const price=i=>")
p=out/'inventory.js'
iv=p.read_text()
a=iv.index('reserved=i=>')
iv=iv[:a]+'reserved=i=>d.reserved?.[i]??0'+iv[iv.index(',free=i=>',a):]
p.write_text(iv)
p=out/'finance.js'
f=p.read_text().replace('function pay(i,order=0){','function pay(i,order=0){if(!office())return Office.cash(i);')
f=f.replace('function collect(i,order=0){','function collect(i,order=0){if(!office())return Office.cash(i);')
f=f.replace('if(!owner())return','if(!office())return').replace('go(owner()?9:7)','go(9)')
f=f.replace('fifo=Stock.fifo(o,i),base=c((n-(o.restocked?.[i]||0))','fifo=o.costs?.[i]??Stock.fifo(o,i),base=c(units')
f=f.replace('function homeSheet(){sheet(\'Сдачи\',queue())}', 'function homeSheet(){Office.wallet()}')
# Presentation-only: show the exact same delivered-order revenue in the overview.
needle = "+(owner()?disclosure('Сдачи и платежи на проверке',queue()):queue())"
assert needle in f
f=f.replace(needle, "+(owner()?Office.revenueTrend():'')"+needle,1)
p.write_text(f)
for part in ['breakdown','cashflow','rank']:
    s=s.replace("Fin,'"+part+"',[5]","Fin,'"+part+"',[5,6]")
s=s.replace("const visit=i=>d.visits.find(v=>!v.date&&","const visit=i=>d.visits.find(v=>!v.date&&v.at&&Office.todayKey(v.at)===Office.todayKey(Date.now())&&")
s=s.replace("v.date)?.t||'Визитов пока нет'","v.at)?.at?new Date(d.visits.find(v=>v.i===i&&v.at).at).toLocaleDateString('ru'):'Визитов пока нет'")
s=s.replace('const stage=o=>states[o.s]',"const stage=o=>o.request?'Ждёт согласования':o.s===4&&o.returned?.some(Boolean)?'Принято частично':states[o.s]")
p=out/'crm.js'
crm=p.read_text().replace("nav('Контакты и адрес','contacts('+i+')')","(d.r===0?Office.contact(i):nav('Контакты и адрес','contacts('+i+')'))").replace('function contacts(i,save=false){','function contacts(i,save=false){if(![3,5].includes(d.r))return;')
p.write_text(crm)

s=s.replace('if(swOpen&&!swOpen.parentElement.contains(target))','if(swOpen&&!swOpen.isConnected)swOpen=null\n if(swOpen&&!swOpen.parentElement.contains(target))')

# Presentation-only category navigation for the live trading order composer.
# Reuses the current category membership and normalized query, productCard and cart operations.
swap('function catalogue(rates){','function shiftShelf(', '''let wlCatalogueCategory=-1
function wlChooseCatalogue(n){wlCatalogueCategory=n;render(true)}
function catalogue(rates){
 const q=normaliseProduct(productQuery)
 const grouped=catalogueGroups.map(([name,cats],index)=>({name,index,items:products.map((p,i)=>({p,i})).filter(({p})=>cats.includes(p.cat))}))
 const available=grouped.filter(x=>x.items.length)
 const categories=[{name:'Все',index:-1},...available]
 const active=available.some(x=>x.index===wlCatalogueCategory)?wlCatalogueCategory:-1
 const pills='<div class="wl-list-chips" role="group" aria-label="Категории товаров">'+categories.map(({name,index})=>'<button type="button" class="wl-list-chip" aria-pressed="'+(index===active)+'" onclick="wlChooseCatalogue('+index+')">'+esc(name)+'</button>').join('')+'</div>'
 const lists=available.filter(x=>active===-1||x.index===active).map(({name,items})=>({name,items:items.filter(({p})=>!q||normaliseProduct([p.name,p.desc,productBrand(p),name].join(' ')).includes(q))})).filter(x=>x.items.length).map(({name,items})=>'<section class="shelf wl-catalog-section"><div class="flex"><h2 class="grow">'+esc(name)+'</h2><small class="wl-catalog-count">'+items.length+' поз.</small></div><div class="rail wl-catalog-rows" aria-label="'+esc(name)+'">'+items.map(({i})=>productCard(i,rates)).join('')+'</div></section>').join('')
 return pills+(lists||'<p class="empty-note">Товары не найдены</p>')
}''')
s=s.replace("creditOrder=false;productQuery='';cart=products.map", "creditOrder=false;productQuery='';wlCatalogueCategory=-1;cart=products.map",1)
