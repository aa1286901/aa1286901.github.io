let version=0,previous='',isLoading=true,writing=false,broken=false
function snapshot(){
 const {r,dark,driver,rep,routes,active,...data}=d
 return JSON.stringify({data,shops,stops,addr,products,stock:Stock.snapshot(),fin:Fin.snapshot()})
}
function syncText(t){document.getElementById('save-status').textContent=t}
async function persist(){
 if(previewMode||isLoading||broken||writing||![0,5,6].includes(myRole))return
 writing=true
 try{
  let body=snapshot()
  while(body!==previous){
   syncText('Сохранение…')
   const res=await backend('save',{version,body})
   version=res.version;previous=body;body=snapshot()
  }
  syncText('')
 }catch(e){broken=true;syncText('Ошибка сохранения');alert(e.message+' Последние изменения не записаны.')}
 finally{writing=false}
}
function unsafe(){return !previewMode&&[0,5,6].includes(myRole)&&!isLoading&&(writing||broken||snapshot()!==previous)}
window.addEventListener('beforeunload',event=>{if(unsafe()){event.preventDefault();event.returnValue=''}})
async function leave(out=false){
 await persist()
 if(unsafe()&&!(out&&confirm('Выйти без сохранения последних изменений?')))return alert('Дождитесь сохранения или проверьте соединение.')
 isLoading=true;if(out)document.getElementById('exit').submit()
 else location.assign('./')
}

let myRole=5,myUid=0,myName='',isOwner=false,previewMode=false,orderFloor=0
function settingsList(){
 if(previewMode)return row('ArrowLeft','Кабинет владельца','Завершить просмотр','leavePreview()')
 return isOwner?row('Team','Сотрудники и коды','Роли и доступ','accessList()')+row('Store','Добавить магазин','Карточка и ответственный торговый','Office.shop()')+row('UserRound','Просмотр от лица роли','Выбрать рабочий кабинет','roleMenu()')+row('Database','МойСклад','Сканирование и выбор данных','msScanMenu()'):''
}

const msSections={
 'Каталог и справочники':{productfolder:'Группы товаров',product:'Товары',variant:'Модификации',bundle:'Комплекты',service:'Услуги',assortment:'Весь ассортимент',uom:'Единицы измерения',pricetype:'Типы цен',currency:'Валюты',country:'Страны',customentity:'Пользовательские справочники'},
 'Контрагенты и компания':{counterparty:'Контрагенты',employee:'Сотрудники',organization:'Организации',store:'Склады',group:'Отделы',project:'Проекты',contract:'Договоры',saleschannel:'Каналы продаж',expenseitem:'Статьи расходов'},
 'Продажи и закупки':{customerorder:'Заказы покупателей',demand:'Отгрузки',salesreturn:'Возвраты покупателей',invoiceout:'Счета покупателям',purchaseorder:'Заказы поставщикам',supply:'Приёмки',purchasereturn:'Возвраты поставщикам',invoicein:'Счета поставщиков',internalorder:'Внутренние заказы',commissionreportin:'Входящие отчёты комиссионера',commissionreportout:'Исходящие отчёты комиссионера'},
 'Склад и производство':{move:'Перемещения',inventory:'Инвентаризации',enter:'Оприходования',loss:'Списания',processingorder:'Заказы на производство',processing:'Техоперации',processingplan:'Техкарты',processingstage:'Этапы производства',processingprocess:'Техпроцессы',shipmentout:'Исходящие отгрузки',shipmentin:'Входящие отгрузки'},
 'Финансы и розница':{paymentin:'Входящие платежи',paymentout:'Исходящие платежи',cashin:'Приходные ордера',cashout:'Расходные ордера',retailstore:'Точки продаж',retaildemand:'Розничные продажи',retailsalesreturn:'Розничные возвраты',retailshift:'Розничные смены',prepayment:'Предоплаты',prepaymentreturn:'Возвраты предоплат'},
 'Отчёты и настройки':{stockall:'Остатки общие',stockbystore:'Остатки по складам',counterpartyreport:'Взаиморасчёты',task:'Задачи',entitymetadata:'Метаданные API'}
}
const msKinds=Object.assign({},...Object.values(msSections))
let msReport={},msBusy=false,msProgress='',msStop=false,msChosen={},msSelectedKinds=new Set(Object.keys(msKinds))
function msScanMenu(){if(isOwner)go(32)}
sectionRoutes.set(32,()=>{
 if(!isOwner)return
 infoSheet('МойСклад','<p>Сканирование только читает данные. Выберите разделы для проверки, затем записи для будущего переноса.</p><div id="ms-scan-result">'+msScanBody()+'</div>')
})
function msToggleKind(k,on){if(on)msSelectedKinds.add(k);else msSelectedKinds.delete(k)}
function msToggleSection(i,on){for(const k of Object.keys(Object.values(msSections)[i]))msToggleKind(k,on);msScanRefresh()}
function msChoose(k,i,on){const x=msChosen[k]??=new Set();if(on)x.add(i);else x.delete(i);const status=document.getElementById('ms-selected');if(status)status.textContent=Object.values(msChosen).reduce((n,x)=>n+x.size,0)}
function msChooseAll(k,on){msChosen[k]=new Set(on?msReport[k].rows.map((_,i)=>i):[]);for(const el of document.querySelectorAll('[data-ms-kind="'+k+'"]'))el.checked=on;const status=document.getElementById('ms-selected');if(status)status.textContent=Object.values(msChosen).reduce((n,x)=>n+x.size,0)}
function msScanBody(){
 const summary=Object.entries(msReport).map(([kind,x])=>{
  const rows=x.rows,complete=!x.error&&x.total!==null&&rows.length===x.total
  return '<details class="box"><summary>'+esc(msKinds[kind])+' · '+rows.length+(x.total!=null?' / '+x.total:'')+(x.error?' · Не завершено':complete?' · Готово':'')+'</summary>'+
    (x.error?'<p>'+esc(x.error)+'</p>':'')+
    (rows.length?'<p>'+esc(msStats(kind,rows))+'</p>'+(!msBusy&&complete?'<button class="btn alt" onclick="msChooseAll(\''+kind+'\',true)">Выбрать все</button><button class="btn alt" onclick="msChooseAll(\''+kind+'\',false)">Снять выбор</button>'+rows.map((r,i)=>'<label style="display:flex;gap:12px;padding:8px 0;align-items:center"><input type="checkbox" data-ms-kind="'+kind+'" '+(msChosen[kind]?.has(i)?'checked':'')+' onchange="msChoose(\''+kind+'\','+i+',this.checked)"><span>'+esc(msLine(r)||'Запись '+(i+1))+'</span></label>').join(''):rows.slice(0,30).map(r=>'<p>'+esc(msLine(r))+'</p>').join('')):'')+'</details>'
 }).join('')
 const picker=Object.entries(msSections).map(([name,kinds],i)=>'<details class="box"><summary>'+esc(name)+'</summary><label><input type="checkbox" '+(Object.keys(kinds).every(k=>msSelectedKinds.has(k))?'checked':'')+' onchange="msToggleSection('+i+',this.checked)"> Все разделы</label>'+Object.entries(kinds).map(([k,l])=>'<label style="display:block;padding:6px 0"><input type="checkbox" '+(msSelectedKinds.has(k)?'checked':'')+' onchange="msToggleKind(\''+k+'\',this.checked)"> '+esc(l)+'</label>').join('')+'</details>').join('')
 return (msBusy?'<p>'+esc(msProgress)+'</p>'+button('Остановить','msStop=true','btn alt'):'<details class="box"><summary>Разделы сканирования ('+Object.keys(msKinds).length+')</summary>'+picker+'</details>'+button(Object.keys(msReport).length?'Сканировать заново':'Сканировать','msScanAll()'))+summary+
 (Object.keys(msReport).length&&!msBusy?'<div class="box">Выбрано для переноса: <strong id="ms-selected">'+Object.values(msChosen).reduce((n,x)=>n+x.size,0)+'</strong><p>Выбор не изменяет MariaDB. Магазины будут без торгового; остатки и документы — отдельные этапы.</p>'+button('Скопировать список для переноса','msCopySelection()','btn alt')+'</div><details class="box"><summary>Полный текстовый отчёт</summary><textarea id="ms-report-text" readonly rows="10">'+esc(msReportText())+'</textarea>'+button('Скопировать отчёт','msCopyReport()','btn alt')+'</details>':'')
}
async function msCopySelection(){
 const lines=Object.entries(msChosen).filter(([,v])=>v.size).map(([k,v])=>msKinds[k]+' ('+v.size+'):\n'+[...v].map(i=>{const r=msReport[k].rows[i];return [r.id,msLine(r)].filter(Boolean).join(' · ')}).join('\n'))
 if(!lines.length)return alert('Выберите записи для переноса.')
 try{await navigator.clipboard.writeText(lines.join('\n\n'));notifyWL('Список скопирован')}catch{alert('Не удалось скопировать список.')}
}
function msLine(r){return [r.path,r.name,r.article?'арт. '+r.article:'',r.tags.join(', '),r.contactType,r.archived?'архив':'',r.images!==null?'фото: '+r.images:''].filter(Boolean).join(' · ')}
function msStats(kind,rows){
 const fields=new Set(),attrs=new Set(),prices=new Set(),groups=new Map(),tags=new Map()
 let withImages=0,imageCount=0,unknown=0,archived=0
 for(const r of rows){
  r.fields.forEach(v=>fields.add(v));r.attributes.forEach(v=>attrs.add(v));r.prices.forEach(v=>prices.add(v))
  if(r.path)groups.set(r.path,(groups.get(r.path)||0)+1)
  r.tags.forEach(v=>tags.set(v,(tags.get(v)||0)+1))
  if(r.images===null)unknown++;else if(r.images>0){withImages++;imageCount+=r.images}
  if(r.archived)archived++
 }
 const counts=m=>[...m].map(([k,v])=>k+' ('+v+')').join(', ')
 return ['Поля API: '+[...fields].sort().join(', '),attrs.size?'Доп. поля: '+[...attrs].sort().join(', '):'',prices.size?'Типы цен: '+[...prices].sort().join(', '):'',groups.size?'Группы: '+counts(groups):'',tags.size?'Метки: '+counts(tags):'', ['product','bundle','variant'].includes(kind)?'С фото: '+withImages+'; изображений: '+imageCount+'; неизвестно: '+unknown:'', 'Архивных в ответе: '+archived].filter(Boolean).join('\n')
}
function msReportText(){
 return 'WorkLine — диагностика МойСклад\n'+new Date().toLocaleString('ru')+'\n'+Object.entries(msReport).map(([kind,x])=>msKinds[kind]+': '+x.rows.length+' / '+(x.total??'?')+(x.error?' · '+x.error:'')+'\n'+msStats(kind,x.rows)+'\n'+x.rows.map(msLine).join('\n')).join('\n\n')
}
function msScanRefresh(){
 const el=document.querySelector('.page-current #ms-scan-result')
 if(el)el.innerHTML=msScanBody()
}
async function msScanAll(){
 if(!isOwner||msBusy)return
 msBusy=true;msReport={};msChosen={};msStop=false
 try{
  for(const [kind,label] of Object.entries(msKinds)){
   if(msStop)break
   if(!msSelectedKinds.has(kind))continue
   const x=msReport[kind]={rows:[],total:null,error:''}
   try{
    let off=0
    do{
     msProgress=label+' · '+off+(x.total==null?'':' / '+x.total)
     msScanRefresh()
     const page=await backend('ms-scan',{kind,offset:off})
     x.rows.push(...page.rows);x.total=page.total
     if(page.next<=off&&off<page.total)throw Error('Не удалось продолжить.')
     off=page.next
    }while(off<x.total&&!msStop)
    if(msStop&&off<x.total)x.error='Остановлено пользователем'
   }catch(e){x.error=e.message;if(/\(401\)|отсутствует токен/.test(e.message))break; if(/\(429\)/.test(e.message)){msStop=true;break}}
  }
 }finally{msBusy=false;msProgress='';msScanRefresh()}
}
async function msCopyReport(){
 const box=document.querySelector('.page-current #ms-report-text')
 if(!box)return
 try{await navigator.clipboard.writeText(box.value);notifyWL('Отчёт скопирован')}
 catch{box.focus();box.select();alert('Выделен текст отчёта. Нажмите «Копировать».')}
}

function roleMenu(){if(isOwner)go(31)}
sectionRoutes.set(31,()=>{
 if(!isOwner)return
 const people=[...d.reps.map((p,id)=>({id,name:p.name,role:0})).filter(p=>p.id>0),...Object.entries(d.workers||{}).map(([id,p])=>({...p,id:Number(id)}))]
 infoSheet('Просмотр от лица роли','<p>Просмотр кабинетов без изменения рабочих данных.</p>'+[5,0,1,2,3,6].map(r=>{
  if(r===5)return row(icons[r],roles[r],'Текущий кабинет','go(homeTab(5))',icon('Check'))
  const staff=people.filter(p=>p.role===r)
  return row(icons[r],roles[r],staff.length>1?'Выбрать сотрудника':staff.length?esc(staff[0].name):'Без назначенного сотрудника',staff.length>1?'rolePeople('+r+')':'previewRole('+r+')')
 }).join(''))
})
function rolePeople(role){
 if(!isOwner)return
 const people=role===0?d.reps.map((p,id)=>({id,name:p.name})).slice(1):Object.entries(d.workers||{}).filter(([,p])=>p.role===role).map(([id,p])=>({id:Number(id),name:p.name}))
 infoSheet(roles[role],people.map(p=>row('UserRound',esc(p.name),'Открыть кабинет','previewRole('+role+','+p.id+')')).join(''))
}
async function previewRole(role,uid){
 if(!isOwner||![0,1,2,3,6].includes(role))return
 await persist()
 if(unsafe())return alert('Дождитесь сохранения изменений.')
 isLoading=true
 location.assign('./?preview='+role+(uid===undefined?'':'&employee='+uid))
}
function leavePreview(){if(previewMode){isLoading=true;location.assign('./')}}
function previewBanner(){return previewMode?'<div class="role-preview"><span>Просмотр · '+esc(roles[myRole])+'</span>'+button('В кабинет владельца','leavePreview()','role-preview-return')+'</div>':''}
function safeName(v){return v.trim().replace(/[<>"'&]/g,'').trim()}
async function accessList(target){
 if(!isOwner)return
 try{
  const users=await backend('users')
  const content=button('Добавить сотрудника','codeForm(-1)')+Object.entries({...d.reps,...d.workers}).map(([key,p])=>{const i=+key;
   const active=users.some(x=>Number(x.rep)===i&&Number(x.enabled))
   return row('UserRound',esc(p.name),(i?roles[p.role??0]:'Владелец')+' · '+(active?'Доступ открыт':'Без доступа'),'codeForm('+i+','+active+')')
  }).join('')
  if(target){if(target.isConnected)target.innerHTML=content}
  else infoSheet('Сотрудники',content)
 }catch(e){alert(e.message)}
}
function codeForm(i,active=false){
 if(!isOwner)return
 infoSheet(i<0?'Новый сотрудник':esc((d.reps[i]||d.workers[i]).name),
 (i<0?'<label>Имя и фамилия<input id="staffName" maxlength="70" autocomplete="off"></label><label>Роль<select id="staffRole">'+[0,3,1,2,6].map(n=>'<option value="'+n+'">'+roles[n]+'</option>').join('')+'</select></label>':'')+
 '<label>Личный код · 9 цифр<input type="password" id="staffCode" inputmode="numeric" autocomplete="new-password" maxlength="11" placeholder="000 000 000"></label>'+
 '<label>Повторите код<input type="password" id="staffRepeat" inputmode="numeric" autocomplete="new-password" maxlength="11"></label>'+
 button(active?'Сменить код':'Открыть доступ','setAccess('+i+')')+
 (i>0&&active?secondary('Закрыть доступ','setAccess('+i+',true)'):'')+secondary('К списку','accessList()'))
}
let managing=false
async function setAccess(id,disable=false){
 if(!isOwner||managing)return
 const code=$('#staffCode').value.replaceAll(' ','')
 if(!disable&&(!/^[0-9]{9}$/.test(code)||code!==$('#staffRepeat').value.replaceAll(' ','')))return alert('Введите одинаковые коды из 9 цифр')
 if(disable&&!confirm('Завершить сеансы сотрудника и закрыть доступ?'))return
 if(id<0){
  const name=safeName($('#staffName').value)
  if(!name)return alert('Укажите имя')
  return Office.send('employee',{name,role:+$('#staffRole').value,code})
 }
 managing=true
 try{
  await persist()
  if(unsafe())return alert('Дождитесь сохранения и повторите')
  const result=await backend('access',{id,disable,code,version})
  version=result.version
  const target=document.querySelector('.page-current #office-remote')
  if(target)closePanel()
  await accessList(target)
  notifyWL(disable?'Доступ закрыт':'Код сохранён')
 }catch(e){alert(e.message)}finally{managing=false}
}
async function startLive(){
 try{
  const state=await backend('load')
  const a=state.body?JSON.parse(state.body):null
  version=Number(state.version)
  d=a?.data||{debt:[],tasks:[],visits:[],payments:[],orders:[],cash:[],trips:[],team:[],drivers:[],cars:[],audit:[],reps:[{name:names[5],routes:[[],[]],target:0,active:null,monthPlan:0}],rates:[],unitGoal:0,owners:[],sourceIds:[]}
  myUid=state.rep;previewMode=state.preview===true;isOwner=!previewMode&&myUid===0;myRole=state.role??(isOwner?5:0);myName=state.name||roles[myRole];names[myRole]=myName
  orderFloor=state.floor;d.r=myRole;d.rep=myRole===0?myUid:0;d.driver=myRole===2?state.index:0;d.dark=localStorage.getItem(themeKey)==='dark'
  // Compatibility with older scoped API responses containing only a nonzero driver key.
  if(myRole===2&&!Array.isArray(d.drivers)){
   const own=d.drivers?.[d.driver]
   d.drivers=Array.from({length:d.driver+1},(_,i)=>i===d.driver&&own?own:{name:'',phone:''})
  }
  shops=a?.shops||[];addr=a?.addr||[];stops=a?.stops||[];products=a?.products||[]
  Stock.init();Fin.init();Road.init()
  if(a){if(a.stock.docs)Stock.restore(a.stock);else Object.assign(Stock.snapshot().site,a.stock.site);if(a.fin)Fin.restore(a.fin)}else CRM.seed()
  previous=a?snapshot():'';isLoading=false;selectTeamUser(d.r)
  if(!a&&!previewMode)await persist()
  Office.boot()
  async function checkSession(){
   if(document.hidden||isLoading)return
   try{
    const x=await backend('status')
    if(x.version!==version&&!unsafe()&&!writing&&!managing){
     if(!detail&&((tab===homeTab(d.r)&&!$('#workline-panel').open)||([30,homeTab(d.r)].includes(tab)&&Office.live())))location.reload()
     else syncText('Данные изменились · обновите страницу')
    }
   }catch{}
  }
  document.addEventListener("visibilitychange",checkSession)
  window.addEventListener("online",checkSession)
  setInterval(checkSession,15000)
  setInterval(persist,1500)
 }catch(e){
  const main=document.querySelector('main')
  main.textContent='Ошибка запуска. '+e.message
  if(new URLSearchParams(location.search).has('preview')&&document.createElement){
   const back=document.createElement('a')
   back.href='./';back.className='btn';back.textContent='Вернуться в кабинет владельца'
   main.appendChild(back)
  }
 }
}


window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
