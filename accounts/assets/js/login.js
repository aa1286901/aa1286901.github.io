const pin=document.querySelector('#pin')
function show(){pin.value=pin.value.replace(/\D/g,'').slice(0,9);document.querySelector('#dots').textContent=pin.value.replace(/\d/g,'•').match(/.{1,3}/g)?.join(' ')||''}
pin.oninput=show;window.onpageshow=show
