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
 if(unsafe()&&!(out&&confirm('Выйти без сохранения последних изменений?')))return alert('Дождитесь сохранения или проверьте соединение.')
 isLoading=true;if(out)document.getElementById('exit').submit()
 else location.assign('./')
}

let isOwner=false,orderFloor=0
function settingsList(){
 return isOwner?secondary('Кабинеты владельца','openPanel(0)')+secondary('Сотрудники и коды','accessList()')+secondary('Добавить магазин','newShop()'):''
}
function safeName(v){return v.trim().replace(/[<>"'&]/g,'').trim()}
async function accessList(){
 if(!isOwner)return
 try{
  const users=await backend('users')
  infoSheet('Сотрудники',button('Добавить торгового','codeForm(-1)')+d.reps.map((p,i)=>{
   const active=users.some(x=>Number(x.rep)===i&&Number(x.enabled))
   return row('UserRound',esc(p.name),(i?'Торговый':'Владелец')+' · '+(active?'Доступ открыт':'Без доступа'),'codeForm('+i+','+active+')')
  }).join(''))
 }catch(e){alert(e.message)}
}
function codeForm(i,active=false){
 if(!isOwner)return
 infoSheet(i<0?'Новый торговый':esc(d.reps[i].name),
 (i<0?'<label>Имя и фамилия<input id="staffName" maxlength="70" autocomplete="off"></label>':'')+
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
  if(!name||d.reps.some(x=>x.name.toLowerCase()===name.toLowerCase()))return alert('Укажите уникальное имя')
  id=d.reps.length
  d.reps.push({name,active:null,target:0,monthPlan:0,routes:[[],[]]})
  Fin.snapshot().staff.push({name,id:100+id})
  codeForm(id)
 }
 managing=true
 try{
  await persist()
  if(unsafe())return alert('Дождитесь сохранения и повторите')
  const result=await backend('access',{id,disable,code,version})
  version=result.version
  await accessList()
  notifyWL(disable?'Доступ закрыт':'Код сохранён')
 }catch(e){alert(e.message)}finally{managing=false}
}
function newShop(){
 if(!isOwner)return
 infoSheet('Добавить магазин','<label>Название<input id="shopName" maxlength="100"></label><label>Адрес<input id="shopAddress" maxlength="200"></label>'+
 '<label>Ответственный<select id="shopRep">'+d.reps.map((p,i)=>'<option value="'+i+'">'+esc(p.name)+'</option>').join('')+'</select></label>'+button('Добавить','storeShop()'))
}
async function storeShop(){
 if(!isOwner)return
 const name=safeName($('#shopName').value),address=safeName($('#shopAddress').value),rep=Number($('#shopRep').value)
 if(!name||!address||!d.reps[rep])return alert('Заполните название, адрес и ответственного')
 const i=shops.length
 shops.push(name);addr.push(address);stops.push([address,''])
 d.owners.push(rep);d.debt.push(0);d.tasks.push('')
 Object.assign(CRM.profile(i),{tiers:{},brand:{},contact:{address,coords:'',name:'',phone:'',buyer:'',hours:'',status:2}})
 closePanel();render();await persist();if(!unsafe())notifyWL('Магазин добавлен')
}
async function startLive(){
 try{
  const state=await backend('load')
  const a=state.body?JSON.parse(state.body):null
  version=Number(state.version)
  d=a?.data||{debt:[],tasks:[],visits:[],payments:[],orders:[],cash:[],trips:[],team:[],drivers:[],cars:[],audit:[],reps:[{name:names[5],routes:[[],[]],target:0,active:null,monthPlan:0}],rates:[],unitGoal:0,owners:[],sourceIds:[]}
  isOwner=state.rep===0;orderFloor=state.floor;d.r=isOwner?5:0;d.rep=state.rep;d.driver=0;d.dark=localStorage.getItem(themeKey)==='dark'
  shops=a?.shops||[];addr=a?.addr||[];stops=a?.stops||[];products=a?.products||[]
  Stock.init();Fin.init();Road.init()
  if(a){Stock.restore(a.stock);Fin.restore(a.fin)}else CRM.seed()
  previous=a?snapshot():'';isLoading=false;selectTeamUser(d.r)
  if(!a)await persist()
  async function checkSession(){
   if(document.hidden||isLoading)return
   try{
    const x=await backend('status')
    if(x.version!==version&&!unsafe()&&!writing&&!managing){
     if(!detail&&tab===homeTab(d.r)&&!$('#workline-panel').open)location.reload()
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

