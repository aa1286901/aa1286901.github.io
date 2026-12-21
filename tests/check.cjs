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
 console.log('WorkLine checks completed')
})()`)
