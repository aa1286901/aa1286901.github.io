const el=id=>document.getElementById(id),type=()=>el('type').value
let cache={},busy=false,stop=false,offset=0
async function api(action,params={}){
 const response=await fetch('?api='+action,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF':document.querySelector('[name=csrf]').content},body:JSON.stringify({type:type(),...params})})
 const data=await response.json()
 if(!response.ok)throw Error(data.error||'Ошибка запроса')
 return data
}
function show(data){el('result').hidden=false;el('result').textContent=JSON.stringify(data,null,2)}
function summary(){
 const item=cache[type()]||{},n=+item.cursor_n||0,total=+item.total_n||0
 el('progress').max=total||1;el('progress').value=n
 el('summary').textContent=item.kind?'Обработано '+n+' из '+total:'Импорт ещё не запускался'
 el('start').textContent=n&&n<total?'Продолжить':item.kind?'Обновить копию':'Импортировать'
}
function clear(){offset=0;el('result').hidden=el('pager').hidden=true;el('rows').replaceChildren();el('search').value='';summary()}
el('type').onchange=clear
async function refresh(){
 const data=await api('status')
 cache=Object.fromEntries(data.progress.map(x=>[x.kind,x]));summary()
 el('log').replaceChildren(...data.log.map(x=>{const p=document.createElement('p');p.textContent=x.created+' · '+x.event;return p}))
 if(!data.log.length)el('log').textContent='Операций пока нет'
}
async function run(fn){
 if(busy)return
 busy=true;stop=false;stopAll.disabled=false;el('status').textContent='Запрос…'
 el('type').disabled=true;el('stop').disabled=false
 try{await fn();el('status').textContent=stop?'Остановлено':'Готово'}
 catch(e){el('status').textContent=e.message}
 finally{busy=false;stopAll.disabled=true;el('type').disabled=false;el('stop').disabled=true}
}
el('check').onclick=()=>run(async()=>{clear();const c=await api('connect');const org=await api('inspect',{type:'organization'});show({сотрудник:c.name,организаций:org.meta.size,организации:org.rows.map(x=>x.name)} )})
el('scan').onclick=()=>run(async()=>{
 el('counts').replaceChildren()
 for(const opt of el('type').options){
  if(stop)break
  const b=document.createElement('button');b.textContent=opt.text+' · '
  try{const res=await api('inspect',{type:opt.value});b.textContent+=res.meta.size}
  catch(e){b.textContent+=e.message;if(/токен|token|Лимит/.test(e.message))stop=true}
  b.onclick=()=>{if(!busy){el('type').value=opt.value;clear()}}
  el('counts').append(b)
  await new Promise(r=>setTimeout(r,300))
 }
})
for(const [id,a] of [['preview','inspect'],['fields','meta']])el(id).onclick=()=>run(async()=>{clear();show(await api(a))})
el('stop').onclick=()=>{stop=true}
const all=document.createElement('button');all.id='import-all';all.textContent='Импортировать всё';el('scan').parentNode.after(all)
const report=document.createElement('div');report.setAttribute('aria-live','polite');all.after(report)
const stopAll=document.createElement('button');stopAll.className='minor';stopAll.textContent='Остановить загрузку';stopAll.disabled=true;all.after(stopAll);stopAll.onclick=()=>{stop=true}
const wizard=document.createElement('a');wizard.className='card';wizard.href='?app=1&import=1';wizard.textContent='Перенести справочники в WorkLine →';report.after(wizard)
async function importSection(kind,onProgress){
 const p=cache[kind]
 let cursor=p&&+p.cursor_n<+p.total_n?+p.cursor_n:0
 while(!stop){
  const res=await api('batch',{type:kind,offset:cursor})
  if(res.offset<=cursor&&res.offset<res.total)throw Error('Импорт не продвигается')
  cursor=res.offset;cache[kind]={kind,cursor_n:cursor,total_n:res.total};summary()
  onProgress?.(cursor,res.total)
  if(cursor>=res.total)return true
  await new Promise(r=>setTimeout(r,450))
 }
 return false
}
all.onclick=()=>run(async()=>{
 if(!confirm('Скопировать все доступные разделы в архив MariaDB? МойСклад не изменяется.'))return
 report.replaceChildren()
 let done=0,failed=0
 const options=Array.from(el('type').options)
 for(const opt of options){
  if(stop)break
  el('type').value=opt.value;clear()
  const line=document.createElement('p');line.textContent=opt.text+' · Загрузка…';report.append(line)
  try{
   const ok=await importSection(opt.value,(n,total)=>line.textContent=opt.text+' · '+n+' / '+total)
   if(ok){done++;line.textContent+=' · Готово'}else line.textContent+=' · Остановлено'
  }catch(e){
   failed++;line.textContent=opt.text+' · '+e.message
   if(/токен|token|Лимит|Код 0|сервер/i.test(e.message))stop=true
  }
  await new Promise(r=>setTimeout(r,450))
 }
 await refresh()
 const status=document.createElement('p');status.textContent='Завершено: '+done+' из '+options.length+'; ошибок: '+failed+(stop?' · остановлено':'');report.prepend(status)
})
el('start').onclick=()=>run(async()=>{
 if(!confirm('Сохранить раздел «'+el('type').selectedOptions[0].text+'» в MariaDB?'))return
 await importSection(type())
 await refresh()
})
function archive(at){run(async()=>{
 const rows=await api('archive',{offset:at,q:el('search').value})
 offset=at;el('result').hidden=true;el('pager').hidden=false;el('prev').disabled=!at;el('next').disabled=rows.length<20
 el('rows').replaceChildren(...rows.map(x=>{const b=document.createElement('button');b.textContent=x.label;b.onclick=()=>show(JSON.parse(x.body));return b}))
 if(!rows.length)el('rows').textContent='Нет записей'
})}
el('archive').onclick=()=>archive(0);el('prev').onclick=()=>archive(offset-20);el('next').onclick=()=>archive(offset+20)
run(refresh)
