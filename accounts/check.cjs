const assert=require('node:assert/strict');const mockPanel={addEventListener(){},showModal(){this.open=true},close(){this.open=false},querySelector(){return this}};const page={},fields={},document={addEventListener(){},querySelector:q=>q==='main'?page:q==='#workline-panel'?mockPanel:fields[q],documentElement:{dataset:{}},body:{classList:{add(){},remove(){}}}},window={matchMedia:()=>({matches:false}),addEventListener(){}},location={hash:'#roles'},localStorage={getItem(){},setItem(k,v){saved=v}},scrollTo=()=>{},alert=m=>{throw Error(m)},confirm=()=>true;let saved;
const vm=require('node:vm'),fs=require('node:fs')
document.getElementById=()=>({});fields['[name=csrf]']={content:'test'}
let state={version:0,rep:0,floor:0}
const fetch=async(url,{body})=>({ok:true,json:async()=>url.endsWith('load')?state:(state={version:state.version+1,body:JSON.parse(body).body})})
const setInterval=()=>{},queueMicrotask=()=>{}
let source=['wl-icons','inventory','finance','crm','logistics','work','api','runtime','office'].map(x=>fs.readFileSync('build/assets/js/'+x+'.js','utf8')).join('\n;\n')
eval(source+`
;(async()=>{
 await startLive()
 assert(signedIn, page.textContent);assert.equal(d.r,5)
 assert(!products.length&&!shops.length&&!d.orders.length)
 function test(){
 for(let r=0;r<7;r++){
 if(r===4)continue;myRole=r;myUid=r===5?0:1;myName=roles[r];isOwner=r===5
 selectTeamUser(r)
 const acts=Array.from(page.innerHTML.split('<nav')[0].matchAll(/onclick="([^"]+)"/g),x=>x[1]).filter(x=>!x.match(/leave|selectSource|openPanel|accessList|newShop|Office.shift|Office.map|Office.tripForm/))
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
 d.reps.push({name:'Agent',active:null,target:0,monthPlan:0,routes:[[],[]]})
 for(let i=0;i<2;i++){
  shops.push(i?'Assigned':'Private');addr.push('address');stops.push(['address','']);d.owners.push(i);d.debt.push(0);d.tasks.push('')
  Object.assign(CRM.profile(i),{tiers:{},brand:{},contact:{status:2}})
 }
 Stock.extend({name:'Test',price:'100 ₽',local:true,id:10000,cat:'other'},0)
 Office.tile('shopsList');assert(page.innerHTML.includes('office-record')&&page.innerHTML.includes('sw-face')&&page.innerHTML.includes('Private'))
 Office.tile('shopCard',0);assert(page.innerHTML.includes('Задолженность')&&page.innerHTML.includes('Не назначен'))
 Office.tile('goods');assert(page.innerHTML.includes('office-thumb')&&page.innerHTML.includes('Test'))
 Office.tile('productCard',0);assert(page.innerHTML.includes('Оптовая цена')&&page.innerHTML.includes('Себестоимость'))
 Office.tile('team');assert(page.innerHTML.includes('Agent')&&page.innerHTML.includes('sw-face'))
 Office.tile('repCard',1);assert(page.innerHTML.includes('План продаж'))
 go(homeTab(5))
 fs.writeFileSync('/tmp/owner.json',snapshot())
 state={rep:1,version:2,body:snapshot(),floor:0}
 await startLive()
 assert.equal(d.r,0)
 selectTeamUser(5);assert.equal(d.r,0)
 assert(!settingsList())
 idx=1;startOrder([1]);createOrder()
 assert.equal(sheetTitle,'Подтвердить заказ')
 d.orders.push({id:1,i:0,rep:1,q:[1],s:11})
 fs.writeFileSync('/tmp/rep.json',snapshot())
 console.log('WorkLine owner + rep OK')
})().catch(e=>{console.error(e);process.exitCode=1})
`)
