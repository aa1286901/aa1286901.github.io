let version=0,previous='',isLoading=true,writing=false,broken=false
const csrf=document.querySelector('[name=csrf]').content
async function backend(op,body={}){
 const res=await fetch('./?api='+op,{method:'POST',headers:{'X-CSRF':csrf,'Content-Type':'application/json'},body:JSON.stringify(body)})
 const val=await res.json()
 if(res.status===401||res.status===403&&val.error?.startsWith("Обновите страницу")){isLoading=true;location.replace('./');throw Error('Сеанс завершён.')}
 if(!res.ok)throw Error(val.error||'Ошибка сервера')
 return val
}
function snapshot(){
 const {r,dark,driver,rep,routes,active,...data}=d
 return JSON.stringify({data,shops,stops,addr,products,stock:Stock.snapshot(),fin:Fin.snapshot()})
}
function syncText(t){document.getElementById('save-status').textContent=t}
async function persist(){
 if(isLoading||broken||writing||![0,5,6].includes(myRole))return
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
function unsafe(){return [0,5,6].includes(myRole)&&!isLoading&&(writing||broken||snapshot()!==previous)}
window.addEventListener('beforeunload',event=>{if(unsafe()){event.preventDefault();event.returnValue=''}})
async function leave(out=false){
 await persist()
 if(unsafe()&&!(out&&confirm('Выйти без сохранения последних изменений?')))return alert('Дождитесь сохранения или проверьте соединение.')
 isLoading=true;if(out)document.getElementById('exit').submit()
 else location.assign('./')
}

let myRole=5,myUid=0,myName='',isOwner=false,orderFloor=0
function settingsList(){
 return isOwner?row('Team','Сотрудники и коды','Роли и доступ','accessList()')+row('Store','Добавить магазин','Карточка и ответственный торговый','Office.shop()'):''
}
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
  myUid=state.rep;isOwner=myUid===0;myRole=state.role??(isOwner?5:0);myName=state.name||roles[myRole];names[myRole]=myName
  orderFloor=state.floor;d.r=myRole;d.rep=myRole===0?myUid:0;d.driver=myRole===2?state.index:0;d.dark=localStorage.getItem(themeKey)==='dark'
  shops=a?.shops||[];addr=a?.addr||[];stops=a?.stops||[];products=a?.products||[]
  Stock.init();Fin.init();Road.init()
  if(a){if(a.stock.docs)Stock.restore(a.stock);else Object.assign(Stock.snapshot().site,a.stock.site);if(a.fin)Fin.restore(a.fin)}else CRM.seed()
  previous=a?snapshot():'';isLoading=false;selectTeamUser(d.r)
  if(!a)await persist()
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
 }catch(e){document.querySelector('main').textContent='Ошибка запуска. '+e.message}
}


window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})

