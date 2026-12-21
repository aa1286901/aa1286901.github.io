let version=0,previous='',isLoading=true,writing=false,broken=false
const csrf=document.querySelector('[name=csrf]').content
async function backend(op,body={}){
 const res=await fetch('./?api='+op,{method:'POST',headers:{'X-CSRF':csrf,'Content-Type':'application/json'},body:JSON.stringify(body)})
 const val=await res.json()
 if(!res.ok)throw Error(val.error||'Ошибка сервера')
 return val
}
function snapshot(){
 const {r,dark,driver,rep,routes,active,...data}=d
 return JSON.stringify({data,shops,stops,addr,products,stock:Stock.snapshot(),fin:Fin.snapshot()})
}
function syncText(t){document.getElementById('save-status').textContent=t}
async function persist(){
 if(isLoading||broken||writing)return
 writing=true
 try{
  let body=snapshot()
  while(body!==previous){
   syncText('Сохранение…')
   const res=await backend('save',{version,body})
   version=res.version;previous=body;body=snapshot()
  }
  syncText('Сохранено')
 }catch(e){broken=true;syncText('Ошибка сохранения');alert(e.message+' Последние изменения не записаны.')}
 finally{writing=false}
}
function unsafe(){return !isLoading&&(writing||broken||snapshot()!==previous)}
window.addEventListener('beforeunload',event=>{if(unsafe()){event.preventDefault();event.returnValue=''}})
async function leave(out=false){
 await persist()
 if(unsafe())return alert('Дождитесь сохранения или проверьте соединение.')
 if(out)document.getElementById('exit').submit()
 else location.assign('./')
}
function settingsList(){
 return secondary('Кабинеты владельца','openPanel(0)')+secondary('Управление и импорт','leave()')+secondary('Добавить из копии','selectSource()')
}
let pickType='product',pickOffset=0,picked=[]
async function selectSource(kind='product',offset=0,q=''){
 try{
  const result=await backend('archive',{type:kind,offset,q})
  picked=result.map(x=>JSON.parse(x.body));pickType=kind;pickOffset=offset
  infoSheet('Добавить из копии',tabs(['Товары','Магазины'],kind==='product'?0:1,'pickSection')+
   '<input id="source-query" type="search" placeholder="Поиск по названию" value="'+esc(q)+'">'+secondary('Найти','searchSource(0)')+
   '<p>Выберите запись из MariaDB. Остатки, долги и оплаты отдельно сверяются перед вводом.</p>'+
   (picked.map((x,i)=>row(kind==='product'?'Package':'Store',esc(x.name),x.archived?'В архиве':esc(x.code||''),'applySource('+i+')')).join('')||'<p>Записей нет. Сначала импортируйте раздел.</p>')+
   (offset?secondary('Назад','searchSource('+(offset-20)+')'):'')+(result.length===20?secondary('Далее','searchSource('+(offset+20)+')'):''))
 }catch(e){alert(e.message)}
}
function searchSource(n){selectSource(pickType,n,$('#source-query').value)}
function pickSection(n){selectSource(n?'counterparty':'product')}
function clean(v){return String(v??'').replace(/[<>"'&\x00-\x1f]/g,' ').trim()}
function applySource(i){
 const p=picked[i]
 if(!p||p.archived)return alert('Запись недоступна')
 if(pickType==='product'){
  if(products.some(x=>x.source===p.id))return alert('Товар уже добавлен')
  const prices=(p.salePrices||[]).map(x=>clean(x.priceType?.name)+' · '+x.value/100+' в валюте прайса').join('\n')
  const input=prompt(prices+'\nУкажите подтверждённую цену продажи в рублях')
  if(!input)return
  const n=Number(input.replace(',','.'))
  if(!Number.isFinite(n)||n<=0||n>100000000)return alert('Проверьте цену')
  Stock.extend({source:p.id,local:true,cat:'other',name:clean([p.article,p.name].filter(Boolean).join(' ')),id:10000+products.length,desc:clean(p.description),barcode:clean(Object.values(p.barcodes?.[0]||{})[0]),price:n.toFixed(2)+' ₽',kg:p.weight||0,liters:0},0)
 }else{
  if(d.sourceIds.includes(p.id))return alert('Контрагент уже добавлен')
  const address=prompt('Проверьте адрес магазина',clean(p.actualAddress||p.legalAddress))
  if(!clean(address))return
  const j=shops.length
  shops.push(clean(p.name));addr.push(clean(address));stops.push([addr[j],''])
  d.sourceIds.push(p.id);d.owners.push(d.rep);d.debt.push(0);d.tasks.push('')
  Object.assign(CRM.profile(j),{tiers:{},brand:{},contact:{address:addr[j],coords:'',name:clean(p.contactPerson),phone:clean(p.phone),buyer:'',hours:'',status:2}})
 }
 closePanel();render();persist();notifyWL('Добавлено в WorkLine')
}
async function startLive(){
 try{
  const state=await backend('load')
  const a=state.body?JSON.parse(state.body):null
  version=Number(state.version)
  d=a?.data||{debt:[],tasks:[],visits:[],payments:[],orders:[],cash:[],trips:[],team:[],drivers:[],cars:[],audit:[],reps:[{name:names[5],routes:[[],[]],target:0,active:null,monthPlan:0}],rates:[],unitGoal:0,owners:[],sourceIds:[]}
  d.r=5;d.rep=0;d.driver=0;d.dark=localStorage.getItem(themeKey)==='dark'
  shops=a?.shops||[];addr=a?.addr||[];stops=a?.stops||[];products=a?.products||[]
  Stock.init();Fin.init();Road.init()
  if(a){Stock.restore(a.stock);Fin.restore(a.fin)}else CRM.seed()
  previous=snapshot();isLoading=false;selectTeamUser(5)
  setInterval(persist,1500)
 }catch(e){document.querySelector('main').textContent='Ошибка запуска. '+e.message}
}
