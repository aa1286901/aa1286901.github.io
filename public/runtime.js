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
 return secondary('Кабинеты владельца','openPanel(0)')+secondary('Управление и импорт','leave()')+secondary('Добавить из копии','selectSource()')+(d.r===5?secondary('Мастер переноса справочников','openMigration()'):'')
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
  installSourceGroups();previous=snapshot();isLoading=false;selectTeamUser(5)
  if(new URLSearchParams(location.search||'').has('import'))openMigration()
  setInterval(persist,1500)
 }catch(e){document.querySelector('main').textContent='Ошибка запуска. '+e.message}
}

/* Initial migration: only confirmed, unmapped reference records. Never posts to the source. */
const migrationKinds={organization:'Организации',store:'Склады',employee:'Сотрудники',productfolder:'Группы товаров',currency:'Валюты',product:'Товары',counterparty:'Контрагенты'}
let migrationData=null,migrationBusy=false
const sourceId=v=>String(v?.id||v?.meta?.href?.split('?')[0].split('/').pop()||'')
const priceKey=p=>String(p.priceType?.id||p.priceType?.meta?.href||p.priceType?.name||'')
function rubSource(p,currencies){
 const v=currencies.find(x=>x.id===sourceId(p.currency))
 return !!v&&[v.isoCode,v.code,v.isoCodeNumeric].some(x=>['RUB','RUR','643','810'].includes(String(x||'').toUpperCase()))
}
function installSourceGroups(){
 for(let i=catalogueGroups.length-1;i>=0;i--)if(catalogueGroups[i][1][0].startsWith('ms:'))catalogueGroups.splice(i,1)
 for(const x of d.msRefs?.productfolder||[])if(/^[a-zA-Z0-9_-]+$/.test(x.id))catalogueGroups.push([clean(x.name),['ms:'+x.id]])
}
async function readMigrationKind(kind,progress){
 const p=progress[kind]
 if(!p||Number(p.cursor_n)<Number(p.total_n))return null
 const rows=[]
 for(let offset=0;;offset+=20){
  const page=await backend('archive',{type:kind,offset})
  rows.push(...page.map(x=>JSON.parse(x.body)))
  if(page.length<20)break
  if(rows.length>=20000)throw Error('Слишком много записей для одного переноса')
 }
 return rows
}
function migrationPlan(data,key,clientMode,rep){
 const groups=(data.productfolder||[]).filter(x=>/^[a-zA-Z0-9_-]+$/.test(x.id||'')&&!x.archived&&clean(x.name))
 const refs=Object.fromEntries(['organization','store','employee','productfolder'].filter(k=>data[k]!==null).map(k=>[k,(data[k]||[]).filter(x=>x.id&&!x.archived&&clean(x.name)).map(x=>({id:x.id,name:clean(x.name)}))]))
 const existingProducts=new Set(products.map(x=>x.source)),existingClients=new Set(d.sourceIds)
 const newProducts=[],newClients=[]
 let noPrice=0,noAddress=0,existing=0
 if(key)for(const p of data.product||[]){
  if(!p.id||p.archived||!clean(p.name))continue
  if(existingProducts.has(p.id)){existing++;continue}
  const sp=(p.salePrices||[]).find(x=>priceKey(x)===key&&rubSource(x,data.currency||[]))
  if(!sp||!Number.isFinite(sp.value)||sp.value<=0||sp.value>10000000000){noPrice++;continue}
  const group=groups.find(g=>g.id===sourceId(p.productFolder))
  newProducts.push({source:p.id,local:true,cat:group?'ms:'+group.id:'other',name:clean([p.article,p.name].filter(Boolean).join(' ')),desc:clean(p.description),barcode:clean(Object.values(p.barcodes?.[0]||{})[0]),price:(sp.value/100).toFixed(2)+' ₽',kg:Number(p.weight)||0,liters:0})
  existingProducts.add(p.id)
 }
 if(clientMode&&d.reps[rep])for(const p of data.counterparty||[]){
  if(!p.id||p.archived||!clean(p.name))continue
  if(clientMode==='buyers'&&!data.buyerIds?.includes(p.id))continue
  if(existingClients.has(p.id))continue
  const address=clean(p.actualAddress||p.legalAddress)
  if(!address){noAddress++;continue}
  newClients.push({id:p.id,name:clean(p.name),address,phone:clean(p.phone),contact:clean(p.contactPerson)})
  existingClients.add(p.id)
 }
 return {refs,newProducts,newClients,noPrice,noAddress,existing,rep}
}
function applyMigrationPlan(plan){
 d.msRefs??={}
 for(const [k,list] of Object.entries(plan.refs))d.msRefs[k]=Array.from(new Map([...(d.msRefs[k]||[]),...list].map(x=>[x.id,x])).values())
 installSourceGroups()
 for(const p of plan.newProducts)Stock.extend({...p,id:10000+products.length},0)
 for(const p of plan.newClients){
  const j=shops.length
  shops.push(p.name);addr.push(p.address);stops.push([p.address,''])
  d.sourceIds.push(p.id);d.owners.push(plan.rep);d.debt.push(0);d.tasks.push('')
  Object.assign(CRM.profile(j),{tiers:{},brand:{},contact:{address:p.address,coords:'',name:p.contact,phone:p.phone,buyer:'',hours:'',status:2}})
 }
}
async function openMigration(){
 if(d.r!==5||migrationBusy)return
 migrationBusy=true
 try{
  infoSheet('Перенос справочников','<p>Читаем архив MariaDB. Подождите…</p>')
  const status=await backend('status')
  const progress=Object.fromEntries(status.progress.map(p=>[p.kind,p]))
  const data={}
  for(const kind of Object.keys(migrationKinds))data[kind]=await readMigrationKind(kind,progress)
  data.buyerIds=await backend('buyerids')
  migrationData=data
  const types=new Map()
  for(const p of data.product||[])for(const v of p.salePrices||[])if(priceKey(v)&&rubSource(v,data.currency||[]))types.set(priceKey(v),clean(v.priceType?.name)||priceKey(v))
  infoSheet('Перенос справочников',
   '<p>Загружаются только завершённые разделы. Уже связанные записи не перезаписываются.</p>'+
   Object.entries(migrationKinds).map(([k,label])=>'<p>'+label+' · '+(data[k]===null?'Не импортировано':data[k].length)+'</p>').join('')+
   '<label>Цена продажи в рублях<select id="ms-price"><option value="">Не переносить товары</option>'+Array.from(types,([id,name])=>'<option value="'+esc(id)+'">'+esc(name)+'</option>').join('')+'</select></label>'+
   '<label>Контрагенты<select id="ms-clients"><option value="">Не переносить</option><option value="buyers"'+(data.buyerIds.length?'':' disabled')+'>Покупатели по заказам и отгрузкам ('+data.buyerIds.length+')</option><option value="all">Все активные с адресом (включая поставщиков)</option></select></label>'+
   '<label>Назначить торговому<select id="ms-rep"><option value="">Выберите сотрудника</option>'+d.reps.map((r,i)=>'<option value="'+i+'">'+esc(r.name)+'</option>').join('')+'</select></label>'+
   '<p>Организации, склады, сотрудники и группы сохраняются справочно. Роли не назначаются автоматически. Остатки и долги не загружаются.</p>'+
   button('Проверить и перенести','confirmMigration()')+secondary('Справочники в WorkLine','showMigrationRefs()'))
 }catch(e){infoSheet('Перенос справочников','<p>'+esc(e.message)+'</p>')}
 finally{migrationBusy=false}
}
function showMigrationRefs(){
 infoSheet('Справочники МойСклад',Object.entries(d.msRefs||{}).map(([k,list])=>'<h3>'+esc(migrationKinds[k]||k)+'</h3>'+list.map(x=>'<p>'+esc(x.name)+'</p>').join('')).join('')||'<p>Справочники пока не перенесены.</p>')
}
async function confirmMigration(){
 if(d.r!==5||migrationBusy||!migrationData)return
 const key=$('#ms-price').value,clients=$('#ms-clients').value,repValue=$('#ms-rep').value
 if(clients&&(repValue===''||!d.reps[+repValue]))return alert('Выберите торгового для контрагентов')
 if(writing||broken)return alert('Дождитесь сохранения или обновите страницу')
 const plan=migrationPlan(migrationData,key,clients,+repValue)
 if(!confirm('Добавить товаров: '+plan.newProducts.length+'; контрагентов: '+plan.newClients.length+'; пропущено без рублёвой цены: '+plan.noPrice+'; без адреса: '+plan.noAddress+'; уже связанных товаров: '+plan.existing+'. Остатки и долги не перенесены. Продолжить?'))return
 migrationBusy=true
 try{
  await persist()
  if(broken||unsafe())throw Error('Сначала сохраните текущие изменения')
  applyMigrationPlan(plan)
  await persist()
  if(broken||unsafe())throw Error('Перенос не подтверждён сервером. Обновите страницу для проверки.')
  closePanel();render();notifyWL('Перенос сохранён')
 }catch(e){alert(e.message)}
 finally{migrationBusy=false}
}
