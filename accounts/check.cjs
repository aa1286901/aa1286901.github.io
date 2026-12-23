const assert=require('node:assert/strict');const mockPanel={addEventListener(){},showModal(){this.open=true},close(){this.open=false},querySelector(){return this}};const page={},fields={},document={addEventListener(){},querySelector:q=>q==='main'?page:q==='#workline-panel'?mockPanel:fields[q],documentElement:{dataset:{}},body:{classList:{add(){},remove(){}}}},window={matchMedia:()=>({matches:false}),addEventListener(){}},location={hash:'#roles'},localStorage={getItem(){},setItem(k,v){saved=v}},scrollTo=()=>{},alert=m=>{throw Error(m)},confirm=()=>true;let saved;
const vm=require('node:vm'),fs=require('node:fs')
document.getElementById=()=>({});fields['[name=csrf]']={content:'test'}
let state={version:0,rep:0,floor:0}
const fetch=async(url,{body})=>({ok:true,json:async()=>url.endsWith('load')?state:(state={version:state.version+1,body:JSON.parse(body).body})})
const setInterval=()=>{},queueMicrotask=()=>{}
let source=['wl-icons','inventory','finance','crm','logistics','work','api','runtime','office','payroll','ms-documents'].map(x=>fs.readFileSync('build/assets/js/'+x+'.js','utf8')).join('\n;\n')
eval(source+`
;(async()=>{
 await startLive()
 assert(signedIn, page.textContent);assert.equal(d.r,5)
 assert(!products.length&&!shops.length&&!d.orders.length)
 function test(){
 for(let r=0;r<7;r++){
 if(r===4)continue;myRole=r;myUid=r===5?0:1;myName=roles[r];isOwner=r===5
 selectTeamUser(r)
 const acts=Array.from(page.innerHTML.split('<nav')[0].matchAll(/onclick="([^"]+)"/g),x=>x[1]).filter(x=>!x.match(/leave|selectSource|openPanel|accessList|newShop|Office.jump|Office.shift|Office.map|Office.tripForm/))
 for(let a of acts){
  try{eval(a);assert(!/NaN|undefined|Infinity/.test(page.innerHTML),page.innerHTML.match(/.{0,50}(NaN|undefined|Infinity).{0,50}/)?.[0]);go(homeTab(r))}
  catch(e){console.error(r,a,e.message);process.exitCode=1}
 }
 }
 }
 test()
 myRole=5;isOwner=true;myUid=0;selectTeamUser(5)
 assert(!page.innerHTML.includes('МойСклад'))
 assert(page.innerHTML.includes('Сотрудники'))
 assert(page.innerHTML.includes('wl-summary'))
 assert(page.innerHTML.includes('Выручка сегодня'))
 assert(Office.revenueTrend().includes('wl-trend-total'))
 assert(Office.revenueTrend().includes(rub(0)))
 const archiveHTML=MSDocs.showDoc({kind:'customerorder',id:'11111111-2222-3333-4444-555555555555',name:'TEST',moment:'2026-10-01',sum:960000,lines:[{name:'Tool',quantity:3,price:320000}],links:[]});assert(archiveHTML.includes('Историческая копия')&&archiveHTML.includes('Tool')&&archiveHTML.includes('Заказы покупателей'))
 assert(MSDocs.showList({total:0,rows:[],next:0}).includes('Документов нет'))

 d.reps.push({name:'Agent',active:null,target:0,monthPlan:0,routes:[[],[]]})
 Fin.snapshot().staff.push({name:'Agent',id:101})
 const wageMonth=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'}).slice(0,7)
 Payroll.person(101);assert(sheetContent.includes('Изменить условия оплаты')&&sheetContent.includes('История начислений'));closePanel()
 Payroll.editTerms(101);assert(sheetContent.includes('Процент от оплаченных доставок')&&sheetContent.includes('Оплата за единицу'));closePanel()
 Payroll.accrue(101,wageMonth);assert(sheetContent.includes('Провести начисление')&&sheetContent.includes('Ручная премия'));closePanel()
 Fin.payroll();assert(page.innerHTML.includes('Расчётный месяц')&&page.innerHTML.includes('Agent'));go(homeTab(5))

 for(let i=0;i<2;i++){
  shops.push(i?'Assigned':'Private');addr.push('address');stops.push(['address','']);d.owners.push(i);d.debt.push(0);d.tasks.push('')
  Object.assign(CRM.profile(i),{tiers:{},brand:{},contact:{status:2}})
 }
 Stock.extend({name:'Test',price:'100 ₽',local:true,id:10000,cat:'other'},0)
 Office.tile('shopsList');assert(page.innerHTML.includes('office-record')&&page.innerHTML.includes('sw-face')&&page.innerHTML.includes('Private'))
 assert(page.innerHTML.includes('wl-record-shop')&&page.innerHTML.includes('data-chip-dimension="balance"')&&page.innerHTML.includes('Все торговые'))
 Office.tile('shopCard',0);assert(page.innerHTML.includes('Задолженность')&&page.innerHTML.includes('Не назначен'))
 Office.tile('goods');assert(page.innerHTML.includes('office-thumb')&&page.innerHTML.includes('Test'))
 assert(page.innerHTML.includes('wl-record-product')&&page.innerHTML.includes('data-chip-dimension="group"')&&page.innerHTML.includes('Категории товаров'))
 Office.tile('productCard',0);assert(page.innerHTML.includes('Оптовая цена')&&page.innerHTML.includes('Себестоимость'))
 assert(page.innerHTML.includes('wl-product-title')&&page.innerHTML.includes('wl-product-metrics')&&page.innerHTML.includes('Розничная цена'))
 // Verify the refactored forms still use exactly the original operation inputs and handlers.
 Office.product();assert.equal(sheetTitle,'Новый товар')
 for(const field of ['title','sku','brand','category','desc','barcode','price','retail','photo'])assert(sheetContent.includes('id="op-'+field+'"'))
 assert(sheetContent.includes('Office.saveProduct(-1)'));closePanel()
 Office.shop();assert.equal(sheetTitle,'Новый магазин')
 for(const field of ['title','to','district','town','address','name','phone','whatsapp','coords','comment','photo','opening'])assert(sheetContent.includes('id="op-'+field+'"'))
 assert(sheetContent.includes('Office.saveShop(-1)'));closePanel()
 // First live supplier order must work even when no historical supplier exists.
 Stock.create();assert.equal(Stock.snapshot().docs.length,1);assert.equal(Stock.snapshot().docs[0].supplier,'')
 closePanel();Stock.snapshot().docs.length=0
 d.purchaseQueue=[{id:100,supplier:'Test supplier',eta:'',lines:[{i:0,n:3,left:3}]}]
 Office.receive();assert(sheetContent.includes('Заказ поставщику № 100'))
 Office.purchaseReceipt(100);assert(sheetTitle.includes('100')&&sheetContent.includes('id="op-pr0"'));closePanel()
 delete d.purchaseQueue
 // Counterparty rows preserve original shop index; both-role records match both chip groups.
 d.counterparties=[{id:1,shop:0,buyer:true,supplier:true,title:'Private',contact:{}},{id:2,shop:1,buyer:false,supplier:true,title:'Assigned',contact:{}},{id:3,shop:null,buyer:false,supplier:true,title:'China source',contact:{phone:'123'}}]
 Office.tile('counterparties')
 assert(page.innerHTML.includes('Контрагенты')&&page.innerHTML.includes('data-group="buyer|supplier"')&&page.innerHTML.includes('China source'))
 Office.tile('cpCard',1);assert(page.innerHTML.includes('Расчёты покупателя')&&page.innerHTML.includes('Расчёты поставщика'))
 assert(!Office.activeBuyer(1));assert(Office.activeBuyer(0))
 Office.tile('shopsList');assert(!page.innerHTML.includes('Assigned'))
 myRole=1;d.r=1;Office.tile('cpCard',1)
 assert(!page.innerHTML.includes('Расчёты покупателя')&&!page.innerHTML.includes('Расчёты поставщика'))
 myRole=3;d.r=3
 Office.tile('counterparties');assert(page.innerHTML.includes('China source')&&!page.innerHTML.includes('Новый поставщик'))
 d.purchaseHistory=[{id:912,counterpartyId:1,done:true}]
 Office.tile('cpCard',1);assert(page.innerHTML.includes('Заказ поставщику № 912')&&!page.innerHTML.includes('Office.cpEdit'))
 Office.tile('balances');assert(page.innerHTML.includes('Нет свободных'))
 delete d.purchaseHistory
 myRole=5;d.r=5;delete d.counterparties
 // Revenue uses the delivered-order quantity after returns, not unpaid drafts or demo values.
 const now=Date.now(),before=d.orders.slice()
 d.orders.push({id:9001,i:0,rep:1,q:[3],returned:[1],prices:[100],s:4,shipDate:now,created:now})
 d.orders.push({id:9002,i:0,rep:1,q:[10],prices:[100],s:11,shipDate:now,created:now})
 assert(Office.revenueTrend().includes('wl-trend-total">'+rub(200)))
 d.orders=before

 Office.tile('team');assert(page.innerHTML.includes('Agent')&&page.innerHTML.includes('sw-face'))
 Office.tile('repCard',1);assert(page.innerHTML.includes('План продаж'))
 go(homeTab(5))
 fs.writeFileSync('/tmp/owner.json',snapshot())
 state={rep:1,version:2,body:snapshot(),floor:0}
 await startLive()
 assert.equal(d.r,0)
 selectTeamUser(5);assert.equal(d.r,0)
 assert(settingsList().includes("Моя зарплата")&&!settingsList().includes("Сотрудники и коды"))
 idx=1;startOrder([1]);assert(page.innerHTML.includes('wl-catalog-rows')&&page.innerHTML.includes('Категории товаров'));assert.equal(cart[0],1)
 wlChooseCatalogue(catalogueGroups.findIndex(x=>x[1].includes(products[0].cat)));assert.equal(cart[0],1);createOrder()
 assert.equal(sheetTitle,'Подтвердить заказ')
 d.orders.push({id:1,i:0,rep:1,q:[1],s:11})
 fs.writeFileSync('/tmp/rep.json',snapshot())
 console.log('WorkLine owner + rep OK')
})().catch(e=>{console.error(e);process.exitCode=1})
`)
