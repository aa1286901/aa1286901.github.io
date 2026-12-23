"""Render the published application with sanitized CI-only HTTP fixtures."""
import json,re,subprocess,tempfile,pathlib,shutil
root=pathlib.Path('build').resolve()
runtime=root/"assets/js/runtime.js"
source=runtime.read_text()
(root.parent/".runtime-smoke.js").write_text(source.replace("main.textContent='Ошибка запуска. '+e.message","main.textContent=e.stack"))
page=re.sub(r'<\?php.*?\?>','',(root/'views/team.php').read_text(),flags=re.S)
page=page.replace("assets/js/runtime.js","../.runtime-smoke.js")
chrome=shutil.which('google-chrome') or shutil.which('chromium')
assert chrome
cases=[(str(r),False) for r in [0,1,2,3,5,6]]+[(str(r),True) for r in [0,1,2,3,6]]
cases += [('2-empty',True),('2-second',False),('2-second-preview',True)]
for role,preview,size in [(r,p,'390,844') for r,p in cases]+[(str(r),False,'1440,900') for r in [0,1,2,3,5,6]]:
    data=json.loads(pathlib.Path('/tmp/screen-'+role+'.json').read_text())
    data['preview']=preview
    fixture=json.dumps(data)
    script="""
    const fixture=FIXTURE
    const archived={kind:'demand',id:'21111111-2222-3333-4444-555555555555',name:'HIST-SHIP',moment:'2026-10-02',sum:960000,agent:{name:'Example shop'},applicable:true,lines:[{name:'Tool',quantity:3,price:320000}],links:[]}
    window.fetch=async (url,options)=>({ok:true,status:200,json:async()=>url.endsWith('ms-doc-list')?{rows:[archived],total:1,next:1}:url.endsWith('ms-doc-detail')?archived:url.endsWith('ms-scan')?{kind:JSON.parse(options.body).kind,total:1,next:1,rows:[{name:'Sample record',path:'Test group',article:'A1',tags:['Test tag'],contactType:'',archived:false,images:2,fields:['name','images'],attributes:['Brand'],prices:['Wholesale']}]}:url.endsWith('load')?fixture:url.endsWith('users')?[]:url.endsWith('map')?[]:{on:false,version:fixture.version}})
    window.alert=m=>{throw Error(m)}
    window.addEventListener('error',e=>document.body.setAttribute('data-error',e.message))
    async function smoke(){
      await startLive()
      if(!signedIn||!document.querySelector('.account-link'))throw Error(document.querySelector('main').textContent)
      const word=document.querySelector('.center-word').getBoundingClientRect()
      if(Math.abs(word.x+word.width/2-innerWidth/2)>3)throw Error('wordmark')
      if(!getComputedStyle(document.body).getPropertyValue('--wl-radius').trim())throw Error('Design CSS missing')
      setTheme(true)
      if(!document.documentElement.classList.contains('dark')||getComputedStyle(document.body).getPropertyValue('--bg').trim()!=='#141518')throw Error('Dark design')
      setTheme(false)
      if(document.documentElement.classList.contains('dark'))throw Error('Light design')
      const grids=[...document.querySelectorAll('.page-current .repgrid')]
      if(!grids.length)throw Error('No tiles')
      const shortcuts=[...document.querySelectorAll('.page-current .wl-section')]
      if(myRole===5&&shortcuts.length!==grids.length)throw Error('Missing section links')
      shortcuts.forEach((b,i)=>{b.click();if(document.activeElement!==grids[i].previousElementSibling)throw Error('Section focus '+i)})
      if([1,3,5,6].includes(myRole))for(const g of grids){
       let rows={}
       for(const el of g.children)rows[el.offsetTop]=(rows[el.offsetTop]||0)+1
       let counts=Object.values(rows)
       if(g.dataset.section==='Финансы'&&counts.join()!=(myRole===5?'2,2,2,2':'3,3,2'))throw Error('Finance '+counts)
       if(g.dataset.section==='Операции'&&counts.join()!= '2,2')throw Error('Operations '+counts)
      }
      const acts=grids.flatMap(g=>Array.from(g.children,b=>b.getAttribute('onclick')))
      for(const act of acts){
       if(!act)throw Error('Missing tile action')
       await eval(act)
       if(document.querySelector('dialog[open]'))throw Error('Tile opened modal: '+act)
       const backButton=document.querySelector('.page-current .wl-back')
       if(!backButton)throw Error('No Back for '+act)
       backButton.click()
       if(!document.querySelector('.page-current .repgrid'))throw Error('Back failed: '+act)
      }
      if(myRole===0){idx=1;openItem(1,1);go(2);openItem(2,1);go(5)}
      if(myRole===2){
       if(!Array.isArray(d.drivers)||d.drivers[d.driver]?.name!==fixture.name)throw Error('Driver index')
       if(d.trips.some(t=>t.id===1)){Office.trip(1);closePanel()}
      }
      if(myRole===5){
       if(products.length&&d.counterparties?.length){
        Office.tile('newLocal')
        const root=document.querySelector('.page-current .ops')
        for(const k of ['cp','i']){
         const field=root.querySelector('[data-key="'+k+'"]')
         const input=field.querySelector('input[type=search]')
         input.value='__WORKLINE_NOT_FOUND__';input.dispatchEvent(new Event('input',{bubbles:true}))
         if(field.querySelector('.wl-choice'))throw Error('Lookup did not clear')
         input.value='';input.dispatchEvent(new Event('input',{bubbles:true}))
         field.querySelector('.wl-choice').click()
         if(field.querySelector('[type=hidden]').value==='')throw Error('Missing selection')
        }
        root.querySelector('#op-n').value='3'
        const cost=root.querySelector('#op-cost');cost.value='12.50';cost.dispatchEvent(new Event('input',{bubbles:true}))
        if(!root.querySelector('.wl-checkline').textContent.includes('37,50'))throw Error('RUB preview')
        go(homeTab(5))
       }
       if(shops.length){
        Office.tile('shopsList')
        const debtChip=document.querySelector('.page-current [data-office-chip=owed]')
        if(!debtChip)throw Error('Missing shop debt filter')
        debtChip.click()
        if([...document.querySelectorAll('.page-current .wl-record-shop:not([hidden])')].some(x=>!['owed','overdue'].includes(x.dataset.balance)))throw Error('Shop chip filter')
        document.querySelector('.page-current [data-office-chip=""]').click()
        const face=document.querySelector('.page-current .office-face')
        if(!face)throw Error('Missing shop row')
        face.click()
        if(!document.querySelector('.page-current .office-hero'))throw Error('Shop did not open')
        document.querySelector('.page-current .wl-back').click()
        if(!document.querySelector('.page-current .office-face'))throw Error('Shop back failed')
       }
       if(products.length){
        Office.tile('goods')
        const categories=[...document.querySelectorAll('.page-current [data-chip-dimension=group] [data-office-chip]')]
        if(categories.length<2)throw Error('No product category chips')
        categories[1].click()
        if([...document.querySelectorAll('.page-current .wl-record-product:not([hidden])')].some(x=>x.dataset.group!==categories[1].dataset.officeChip))throw Error('Product category filter')
        const input=document.querySelector('.page-current input[type=search]')
        input.value='__WORKLINE_NOT_FOUND__';input.dispatchEvent(new Event('input',{bubbles:true}))
        if(document.querySelector('.page-current [data-no-results]')?.hidden)throw Error('Empty search')
        input.value='';input.dispatchEvent(new Event('input',{bubbles:true}))
        categories[0].click()
        const more=document.querySelector('.page-current .wl-row-more')
        if(more){more.click();if(more.getAttribute('aria-expanded')!=='true')throw Error('Row actions');more.click();if(more.getAttribute('aria-expanded')!=='false')throw Error('Row action close')}
        categories[1].click()
        let visible=document.querySelector('.page-current .wl-record-product:not([hidden]) .office-face')
        if(visible){
         visible.click()
         document.querySelector('.page-current .wl-back').click()
         if(document.querySelector('.page-current [data-chip-dimension=group] [aria-pressed=true]')?.dataset.officeChip!==categories[1].dataset.officeChip)throw Error('Filter restore')
         document.querySelector('.page-current .wl-clear-filter').click()
        }
        const face=document.querySelector('.page-current .office-face')
        if(!face||!face.querySelector('.office-thumb'))throw Error('Missing product row')
        face.click()
        if(!document.querySelector('.page-current .wl-product-metrics')||!document.querySelector('.page-current .wl-product-title'))throw Error('Product did not open')
       }
       go(homeTab(5))
       await accessList();codeForm(-1);closePanel()
      }
      document.querySelector('.account-link').click()
      const profile=document.querySelector('.page-current .screen')
      const exit=profile.querySelector('.exit')
      const rows=Array.from(profile.querySelectorAll(':scope > .row'))
      if(myRole===5&&(!rows[1]?.textContent.includes('Сотрудники и коды')||!rows[2]?.textContent.includes('Добавить магазин')))throw Error('Profile rows')
      const viewport=profile.closest('.page-content')
      if(exit.getBoundingClientRect().top<rows.at(-1).getBoundingClientRect().bottom||exit.getBoundingClientRect().bottom<viewport.getBoundingClientRect().bottom-45)throw Error('Logout spacing')
      if(!document.body.textContent.includes('Выйти из аккаунта'))throw Error('Profile')
      if(!fixture.preview&&[5,6].includes(myRole)){
       const archiveRow=rows.find(r=>r.textContent.includes('История МоегоСклада'))
       if(!archiveRow)throw Error('Archive link absent')
       await MSDocs.open()
       await new Promise(resolve=>setTimeout(resolve,30))
       if(!document.querySelector('dialog[open]')?.textContent.includes('HIST-SHIP'))throw Error('Archive list missing')
       await MSDocs.detail(archived.kind,archived.id)
       if(!document.querySelector('dialog[open]')?.textContent.includes('Tool'))throw Error('Archive detail missing')
       closePanel()
      }
      if(fixture.preview){
       if(!document.querySelector('.page-current .role-preview-return')||isOwner||unsafe())throw Error('Preview mode')
       if(!rows.some(r=>r.textContent.includes('Кабинет владельца')))throw Error('No return in profile')
      }else if(myRole===5){
       if(!rows.some(r=>r.textContent.includes('Просмотр от лица роли')))throw Error('No preview menu')
       roleMenu()
       if(!document.querySelector('.page-current').textContent.includes('Просмотр от лица роли'))throw Error('Preview screen')
       if(!document.querySelector('.page-current').textContent.includes('Бухгалтер'))throw Error('Role missing')
       msScanMenu()
       await msScanAll()
       if(!document.querySelector('.page-current #ms-report-text')?.value.includes('Sample record'))throw Error('Scan report missing')
       if(!msReportText().includes('изображений: 2'))throw Error('Image inventory missing')
       if(Object.keys(msReport).length<50||!msReport.stockall||!msReport.paymentin)throw Error('Expanded scan missing')
       msChooseAll('product',true)
       if(document.querySelector('#ms-selected').textContent!=='1')throw Error('Selection count')
       msChoose('product',0,false)
       if(document.querySelector('#ms-selected').textContent!=='0')throw Error('Selection removal')
      }else if(rows.some(r=>r.textContent.includes('Просмотр от лица роли')))throw Error('Staff preview access')
      document.body.setAttribute('data-pass','yes')
    }
    smoke().catch(e=>document.body.setAttribute('data-error',e.stack))
    """.replace('FIXTURE',fixture)
    with tempfile.TemporaryDirectory() as tmp:
        f=pathlib.Path(tmp)/'smoke.html'
        f.write_text(page.replace('<html lang="ru">','<html lang="ru"><base href="'+root.as_uri()+'/">').replace('<script>startLive()</script>','<script>'+script+'</script>'))
        cmd=[chrome,'--headless','--disable-gpu','--disable-dev-shm-usage','--no-sandbox','--disable-background-networking','--user-data-dir='+tmp+'/user','--window-size='+size,'--virtual-time-budget=1700','--dump-dom',f.as_uri()]
        result=subprocess.run(cmd,capture_output=True,text=True,timeout=35)
        body=re.search('<body[^>]*>',result.stdout)
        print('Screen',role,size,body[0][:650] if body else result.stderr[-350:],flush=True)
        assert body and 'data-error' not in body[0] and 'data-pass="yes"' in body[0]

