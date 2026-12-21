const assert=require('node:assert/strict');const mockPanel={addEventListener(){},showModal(){this.open=true},close(){this.open=false},querySelector(){return this}};const page={},fields={},document={addEventListener(){},querySelector:q=>q==='main'?page:q==='#workline-panel'?mockPanel:fields[q],documentElement:{dataset:{}},body:{classList:{add(){},remove(){}}}},window={matchMedia:()=>({matches:false}),addEventListener(){}},location={hash:'#roles'},localStorage={getItem(){},setItem(k,v){saved=v}},scrollTo=()=>{},alert=m=>{throw Error(m)},confirm=()=>true;let saved;
const vm=require('node:vm'),fs=require('node:fs')
document.getElementById=()=>({});fields['[name=csrf]']={content:'test'}
let state={version:0}
const fetch=async(url,{body})=>({ok:true,json:async()=>url.endsWith('load')?state:(state={version:state.version+1,body:JSON.parse(body).body})})
const setInterval=()=>{},queueMicrotask=()=>{}
let source=['wl-icons','inventory','finance','crm','logistics','work','runtime'].map(x=>fs.readFileSync('public/'+x+'.js','utf8')).join('\n;\n')
eval(source+`
;(async()=>{
 await startLive()
 assert(signedIn, page.textContent);assert.equal(d.r,5)
 assert(!products.length&&!shops.length&&!d.orders.length)
 function test(){
 for(let r=0;r<7;r++){
 if(r===2&&!d.drivers.length)continue
 selectTeamUser(r)
 const acts=Array.from(page.innerHTML.split('<nav')[0].matchAll(/onclick="([^"]+)"/g),x=>x[1]).filter(x=>!x.match(/leave|selectSource|openPanel/))
 for(let a of acts){
  try{eval(a);assert(!/NaN|undefined|Infinity/.test(page.innerHTML),page.innerHTML.match(/.{0,50}(NaN|undefined|Infinity).{0,50}/)?.[0]);go(homeTab(r))}
  catch(e){console.error(r,a,e.message);process.exitCode=1}
 }
 }
 }
 test()
 d.drivers.push({name:'Test',phone:''})
 global.prompt=()=> '100'
 picked=[{id:'one',name:'Test',salePrices:[]}];pickType='product';applySource(0)
 picked=[{id:'two',name:'Shop'}];pickType='counterparty';applySource(0)
 test()
 selectTeamUser(0);idx=0;startOrder([2]);createOrder()
 assert.equal(d.orders[0].id,1)
 while(writing)await new Promise(r=>setTimeout(r,5))
 await persist();assert(!broken)
 await startLive()
 assert.equal(products.length,1);assert.equal(shops.length,1);assert.equal(d.orders.length,1);assert.equal(price(0),100)
 const m={organization:[{id:'org',name:'Org'}],store:[{id:'store',name:'Warehouse'}],employee:[{id:'staff',name:'Employee'}],productfolder:[{id:'group',name:'Tools'}],currency:[{id:'rub',isoCode:'643'},{id:'usd',isoCode:'840'}],product:[
 {id:'one',name:'Already linked',salePrices:[]},
 {id:'new',name:'New drill',productFolder:{meta:{href:'https://api.moysklad.ru/api/remap/1.2/entity/productfolder/group'}},salePrices:[{priceType:{id:'wholesale'},currency:{meta:{href:'https://api.moysklad.ru/api/remap/1.2/entity/currency/rub'}},value:12345}]},
 {id:'foreign',name:'Foreign',salePrices:[{priceType:{id:'wholesale'},currency:{meta:{href:'https://api.moysklad.ru/api/remap/1.2/entity/currency/usd'}},value:100}]}
 ],counterparty:[{id:'buyer',name:'Buyer',actualAddress:'Town'},{id:'supplier',name:'Supplier',actualAddress:'Town'}],buyerIds:['buyer']}
 const plan=migrationPlan(m,'wholesale','buyers',0)
 assert.equal(plan.newProducts.length,1);assert.equal(plan.noPrice,1);assert.equal(plan.newClients.length,1)
 applyMigrationPlan(plan)
 assert.equal(price(1),123.45);assert.equal(products[1].cat,'ms:group');assert.equal(shops[1],'Buyer');assert.equal(d.orders[0].q.length,2)
 const repeat=migrationPlan(m,'wholesale','buyers',0);assert.equal(repeat.newProducts.length,0);assert.equal(repeat.newClients.length,0)
 while(writing)await new Promise(r=>setTimeout(r,5))
 await persist();await startLive()
 assert.equal(products.length,2);assert.equal(shops.length,2);assert.equal(d.msRefs.organization[0].name,'Org');assert(catalogueGroups.some(x=>x[1].includes('ms:group')))
 console.log('WorkLine checks completed')
})()`)
