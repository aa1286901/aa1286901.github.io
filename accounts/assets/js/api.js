const backend=(()=>{
 const csrf=document.querySelector('[name=csrf]').content
 let ticket=document.querySelector('[name=api-ticket]')?.content||'',renewing
 async function request(op,body,retry=true){
  const headers={'Content-Type':'application/json','X-CSRF':csrf}
  const view=new URLSearchParams(location.search)
  if(view.has('preview')){
   if(!['ticket','load','status','map'].includes(op))throw Error('Режим просмотра: изменения не сохраняются.')
   if(op!=='ticket')body={...body,_previewRole:Number(view.get('preview')),...(view.has('employee')?{_previewUid:Number(view.get('employee'))}:{})}
  }
  if(op!=='ticket'){
   const auth='Bearer '+ticket
   headers.Authorization=auth
   // Some FastCGI gateways consume Authorization before forwarding the request.
   headers['X-WorkLine-Authorization']=auth
  }
  const res=await fetch('./api/v1/index.php?route='+encodeURIComponent(op),{
   method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',headers,body:JSON.stringify(body)
  })
  const val=await res.json()
  if(res.ok)return val
  if(res.status===401&&val.error==='Обновите токен API.'&&retry){
   renewing??=request('ticket',{},false).finally(()=>{renewing=null})
   ticket=(await renewing).ticket
   return request(op,body,false)
  }
  if(res.status===401||res.status===403&&val.error?.startsWith('Обновите страницу')){
   isLoading=true;location.replace('./')
  }
  throw Error(val.error||'Ошибка сервера')
 }
 return (op,body={})=>request(op,body)
})()
