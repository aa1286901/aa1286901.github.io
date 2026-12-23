set -eu
php accounts/payroll-test.php
php accounts/ms-test.php
php accounts/counterparties-test.php
php accounts/ms-doc-test.php
cat >workline-private.php <<'PHP'
<?php return ['hash'=>password_hash('ci-test',PASSWORD_DEFAULT),'host'=>'127.0.0.1;port=33079','database'=>'wl_ci','user'=>'wl_ci','password'=>'ephemeral_ci'];
PHP
php -r 'file_put_contents("workline-private.php","<?php return ".var_export(require "workline-private.php",true).";");'
php -S localhost:8082 -t build >/tmp/wla-server 2>&1 &
pid=$!
trap 'kill "$pid"; rm -f workline-private.php' EXIT
sleep 1
python3 - <<'PY'
import json,re,urllib.request as http,urllib.parse as parse,urllib.error as err
def login(code,setup=False):
    from http import cookiejar as cj
    jar=cj.CookieJar()
    browser=http.build_opener(http.HTTPCookieProcessor(jar))
    url='http://localhost:8082/'
    def csrf(page):
        return re.search('name="csrf" content="([^"]+)"',page.read().decode())[1]
    fields=dict(code=code,csrf=csrf(browser.open(url)))
    if setup: fields.update(password='ci-test',repeat=code)
    token=csrf(browser.open(url,parse.urlencode(fields).encode()))
    if any(c.name=='WLDEVICE' for c in jar):
        assert any(c.name=='WLDEVICE' and not c.discard and c.has_nonstandard_attr('HttpOnly') for c in jar)
        jar.clear_session_cookies()
        browser=http.build_opener(http.HTTPCookieProcessor(jar))
        assert csrf(browser.open(url))==token
    route=url+'api/v1/index.php?route='
    ticket=''
    if any(c.name=='WLDEVICE' for c in jar):
        headers={'X-CSRF':token,'Content-Type':'application/json'}
        ticket=json.load(browser.open(http.Request(route+'ticket',b'{}',headers)))['ticket']
        for auth in ['', 'Bearer invalid']:
            try: browser.open(http.Request(route+'status',b'{}',dict(headers,Authorization=auth)))
            except err.HTTPError as e: assert e.code==403
            else: raise AssertionError('Invalid token accepted')
        assert json.load(browser.open(http.Request(route+'status',b'{}',dict(headers,**{'X-WorkLine-Authorization':'Bearer '+ticket}))))['version']>=0
    def api(endpoint,status=200,**body):
        try:
            resp=browser.open(http.Request(route+endpoint,json.dumps(body).encode(),{'Authorization':'Bearer '+ticket,'X-CSRF':token,'Content-Type':'application/json'}))
        except err.HTTPError as e:resp=e
        data=resp.read()
        assert resp.status==status,(endpoint,resp.status,data[:200])
        return json.loads(data)
    def logout():
        browser.open(url,parse.urlencode(dict(logout=1,csrf=token)).encode())
    def image(path,status=200):
        try: resp=browser.open(url+path.removeprefix('./'))
        except err.HTTPError as e: resp=e
        assert resp.status==status
        if status==200: assert resp.headers['Content-Type']=='image/jpeg' and len(resp.read())>50
    api.image=image
    api.logout=logout
    return api
owner=login('012 345 678',True)
assert owner('load')['rep']==0
owner('ms-scan',503,kind='product',offset=0)
owner('ms-scan',503,kind='stockall',offset=0)
owner('ms-scan',503,kind='pricetype',offset=0)
owner('ms-scan',503,kind='paymentin',offset=0)
owner('ms-scan',400,kind='../secret',offset=0)
owner('ms-scan',403,kind='product',offset=0,_previewRole=2)
owner('ms-import',503,kind='product',offset=0,ids=['022cae9d-07f5-11f1-0a80-0f1a0009ee75'],version=0)
owner('ms-import',400,kind='customerorder',ids=[])
owner('ms-stock',400,ids=[])
owner('ms-import',403,kind='product',_previewRole=2)
archive_version=owner('status')['version']
assert owner('ms-doc-list')['total']==3
assert owner('ms-doc-list',kind='customerorder',product=0)['total']==1
assert owner('ms-doc-list',shop=1)['total']==3
assert owner('ms-doc-list',q='HIST-PAY')['total']==1
assert owner('ms-doc-list',**{'from':'2026-10-02'})['total']==2
ship=owner('ms-doc-detail',kind='demand',id='21111111-2222-3333-4444-555555555555')
assert len(ship['links'])==2 and all(r['present'] for r in ship['links'])
assert owner('ms-doc-import',kind='customerorder',id='11111111-2222-3333-4444-555555555555')['skipped']
assert owner('status')['version']==archive_version
owner('ms-doc-import',400,kind='../secret',id='11111111-2222-3333-4444-555555555555')
owner('ms-doc-import',503,kind='customerorder',id='71111111-2222-3333-4444-555555555555')
owner('ms-doc-list',403,_previewRole=6)
# Legacy directory driver without a login forces the preview and real driver's
# indices to be nonzero, reproducing the production JSON-object bug.
initial=json.load(open('/tmp/owner.json'))
assert not initial['data']['drivers']
initial['data']['drivers']=[{'name':'Legacy private driver','phone':'123456'}]
owner('save',version=0,body=json.dumps(initial))
owner('access',id=1,version=1,code='123456789')
rep=login('123456789')
old=rep
rep=login('123456789')
old('status',401)
rep('ms-doc-list',403)
rep('ms-doc-import',403,kind='customerorder',id='11111111-2222-3333-4444-555555555555')
old('save',401,version=2,body=open('/tmp/rep.json').read())
assert owner('status')['version']==2
assert rep('status')['version']==2
# Preview is owner-only and never writes, even for roles without employees.
for role in [0,1,2,3,6]:
    view=owner('load',_previewRole=role)
    assert view['preview'] is True and view['role']==role and view['rep']!=0
    if role==2:
        drivers=json.loads(view['body'])['data']['drivers']
        assert view['index']==1 and isinstance(drivers,list)
        assert drivers[0]=={'name':'','phone':''} and drivers[1]['name']=='Водитель'
        assert 'Legacy private driver' not in view['body']
        with open('/tmp/screen-2-empty.json','w') as f:json.dump(view,f)
    assert owner('status',_previewRole=role)['version']==2
    owner('save',403,_previewRole=role,version=2,body=view['body'])
    owner('operate',403,_previewRole=role,version=2,op='employee')
    owner('geo',403,_previewRole=role,on=True)
    rep('load',403,_previewRole=role)
assert owner('load')['role']==5 and owner('status')['version']==2
assert 'Private' not in owner('load',_previewRole=0,_previewUid=1)['body']
owner('load',404,_previewRole=2,_previewUid=1)
owner('load',400,_previewRole=5)
rep('users',403)
rep('ms-scan',403,kind='product',offset=0)
rep('ms-import',403,kind='product',ids=[])
rep('ms-photo-list',403)
rep('ms-stock',403,ids=[])
rep('access',403,id=0,version=2,disable=True)
state=rep('load')
assert 'Private' not in state['body'] and 'Assigned' in state['body']
bad=json.load(open('/tmp/rep.json'))
bad['data']['orders'][0]['i']=0
rep('save',403,version=2,body=json.dumps(bad))
def data(user):
    return json.loads(user('load')['body'])
def act(user,op,status=200,**body):
    return user('operate',status,op=op,version=user('status')['version'],**body)
rep('save',403,version=2,body=open('/tmp/rep.json').read())
for role in [1,2,3,6]:
    act(owner,'employee',name='User'+str(role),role=role,code='51234567'+str(role))
wh,driver,lead,books=[login('51234567'+str(role)) for role in [1,2,3,6]]
assert [x('load')['role'] for x in [wh,driver,lead,books]]==[1,2,3,6]
actual_driver=driver('load')
assert actual_driver['index']==1
drivers=json.loads(actual_driver['body'])['data']['drivers']
assert isinstance(drivers,list) and drivers[0]=={'name':'','phone':''} and drivers[1]['name']=='User2'
assert 'Legacy private driver' not in actual_driver['body']
for u in [rep,wh,driver,lead,books]:
    real=u('load')
    preview=owner('load',_previewRole=real['role'],_previewUid=real['rep'])
    assert preview['preview'] and preview['rep']==real['rep'] and preview['body']==real['body']
    u('load',403,_previewRole=0)
assert owner('load')['role']==5
act(owner,'employee',403,name='Second',role=3,code='812345678')
act(lead,'employee',403,name='No',role=1,code='812345678')
act(lead,'shop',title='North',district='Town',town='City',address='Main',to=1,photo='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAADAAMDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABgf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCLAGVxf//Z',opening=0)
pic=data(owner)['data']['crm']['2']['contact']['photo']
rep.image(pic)
driver.image(pic,403)
act(lead,'district',district='Town',to=1)
assert 'North' in data(rep)['shops'] and 'North' not in data(driver)['shops']
assert data(lead)['fin'] is None
act(wh,'receive',i=0,n=12,cost=5000,supplier='A')
act(wh,'adjust',i=0,n=1,kind='Недостача',why='test')
act(wh,'adjustDecision',403,id=1,yes=True)
assert data(wh)['stock']['site']['on']==[12]
act(owner,'adjustDecision',id=1,yes=True)
assert data(wh)['stock']['site']['on']==[11]
act(lead,'targets',id=1,target=3,plan=1000)
assert data(rep)['data']['reps'][1]['monthPlan']==1000
act(rep,'route',ids=[1,2])
act(rep,'visit',i=1)
act(rep,'visit',403,i=1,why='')
act(rep,'visit',i=1,why='closed')
act(rep,'order',403,i=0,q=[1],channel='Телефон')
act(rep,'order',i=1,q=[8],channel='WhatsApp')
act(rep,'order',id=1,i=1,q=[10])
act(lead,'order',403,i=2,q=[2],channel='Телефон')
act(wh,'pick',id=1)
act(rep,'cancel',403,id=1)
act(owner,'cancel',403,id=1)
act(lead,'order',id=1,i=1,q=[10])
act(wh,'pack',id=1,boxes=2)
act(lead,'trip',driver=1,ids=[1],name='Test')
act(wh,'load',id=1)
assert data(wh)['stock']['site']['on']==[1] and data(owner)['data']['debt'][1]==0
act(driver,'deliver',id=1,q=[7],why='damaged')
act(driver,'move',403,id=1,ids=[1])
act(driver,'deliver',403,id=1,q=[10])
act(lead,'decision',id=1,yes=True)
act(driver,'deliver',403,id=1,q=[10])
assert data(owner)['data']['debt'][1]==700
act(wh,'back',id=1)
act(wh,'back',403,id=1)
assert data(wh)['stock']['site']['on']==[4]
# The refusal and warehouse restock keep their own actual documents.
old_order=next(x for x in data(owner)['data']['orders'] if x['id']==1)
assert {x['kind'] for x in old_order['stockDocuments']}=={'load','back'}
assert old_order['backAt'] and old_order['returned']==[3]
act(driver,'cash',i=1,n=30000)
assert data(owner)['data']['debt'][1]==700
act(lead,'confirmCash',403,id=1,to=0,yes=True)
act(books,'confirmCash',id=1,to=0,yes=True)
act(books,'confirmCash',403,id=1,to=0,yes=True)
assert data(owner)['data']['debt'][1]==400
act(rep,'cash',i=1,n=40000)
act(owner,'confirmCash',id=2,to=0,yes=True)
assert data(rep)['data']['debt'][1]==0
act(lead,'order',i=2,q=[1],channel='Телефон')
act(rep,'cancel',id=2)
act(rep,'order',i=2,q=[1],channel='Телефон')
act(wh,'pick',id=3)
act(wh,'pack',id=3,boxes=1)
act(wh,'trip',driver=1,ids=[3],name='Back')
act(wh,'load',id=3)
act(driver,'deliver',id=3,q=[0],why='full')
act(wh,'decision',id=3,yes=True)
assert data(owner)['data']['debt'][2]==0
act(wh,'back',id=3)
assert data(wh)['stock']['site']['on']==[4]
rep('geo',403,lat=42,lon=48)
rep('geo',on=True)
rep('geo',lat=42,lon=48,note='Visit')
assert len(lead('map'))==1
driver('map',403)
rep('geo',on=False)
rep('geo',403,lat=42,lon=48)
assert books('ms-doc-list')['total']==3
books('ms-doc-import',403,kind='customerorder',id='11111111-2222-3333-4444-555555555555')
wh('ms-doc-list',403)
driver('ms-doc-list',403)
lead('ms-doc-list',403)
# Real server entry point for payroll: accrual does not move cash, two
# partial payments close it; other roles cannot alter salary terms or issue cash.
from datetime import datetime, timedelta, timezone
wage_month=datetime.now(timezone(timedelta(hours=3))).strftime('%Y-%m')
terms=dict(worker=101,salary=10000,salesBp=100,productBonus=False,metric='paidOrders',piece=100)
act(books,'payrollTerms',403,**terms)
act(owner,'payrollTerms',**terms)
accrual=dict(worker=101,month=wage_month,salary=10000,premium=500)
act(rep,'payrollAccrue',403,**accrual)
act(books,'payrollAccrue',**accrual)
slip=next(s for s in data(owner)['fin']['slips'] if s['worker']==101 and s['month']==wage_month)
assert slip['salary']==10000 and slip['premium']==500 and slip['kpi']==800 and slip['paid']==0
act(owner,'payrollAccrue',403,**accrual)
pay=dict(worker=101,month=wage_month,slip=slip['id'],from_=0,n=5000,key='payroll-ci-one')
pay['from']=pay.pop('from_')
act(driver,'payrollPay',403,**pay)
act(books,'payrollPay',**pay)
act(books,'payrollPay',403,**pay)
act(owner,'payrollPay',**{**pay,'n':6300,'key':'payroll-ci-two'})
self_pay=data(rep)['data']['payrollSelf']
assert self_pay['slips'][0]['paid']==11300 and len(self_pay['payments'])==2
assert all('from' not in e for e in self_pay['payments'])
assert not data(driver)['data']['payrollSelf']['slips']
assert 'payrollTerms' not in data(rep)['data'] and 'payrollTerms' not in data(wh)['data']
tampered=data(books);tampered['fin']['slips'][0]['paid']=0
books('save',403,version=books('status')['version'],body=json.dumps(tampered))
# Full linked three-screwdriver lifecycle, in an isolated CI workspace.
act(owner,'product',i=-1,title='Screwdriver',sku='CHAIN-3',price=320000,brand='WL',category='Tools')
chain=data(owner);j=len(chain['products'])-1
assert chain['stock']['site']['on'][j]==0
stock=chain['stock'];buy=max([stock['seq'],*(x['id'] for x in stock['docs'])])+1
stock['seq']=buy
stock['docs'].append({'id':buy,'supplier':'Chain China supplier','rate':10,'freight':600,'extra':0,'method':3,'date':'22.12.2026','sent':True,'lines':[{'i':j,'n':3,'yuan':200,'c':3,'w':3,'x':10,'y':10,'z':10,'key':buy}]})
owner('save',version=owner('status')['version'],body=json.dumps(chain))
# The expected purchase is visible to the warehouse without monetary terms.
queue=data(wh)['data']['purchaseQueue']
expected=next(x for x in queue if x['id']==buy)
assert expected['supplier']=='Chain China supplier' and expected['lines'][0]['left']==3
assert 'rate' not in expected and 'yuan' not in expected['lines'][0]
for u in [rep,driver,lead,books]:
    assert not data(u)['data'].get('purchaseQueue')
    act(u,'purchaseReceive',403,id=buy,q=[1])
# Partial receipts are linked to the original purchase; stock is not inflated.
act(wh,'purchaseReceive',403,id=buy,q=[4])
act(wh,'purchaseReceive',id=buy,q=[1])
assert data(wh)['stock']['site']['on'][j]==1
assert next(x for x in data(wh)['data']['purchaseQueue'] if x['id']==buy)['lines'][0]['left']==2
act(wh,'purchaseReceive',id=buy,q=[2])
act(wh,'purchaseReceive',403,id=buy,q=[1])
chain=data(owner);assert chain['stock']['site']['on'][j]==3
received=[x for x in chain['data']['receipts'] if x.get('purchase')==buy]
assert sum(x['n'] for x in received)==3 and all(x['cost']==2200 for x in received)
assert next(x for x in chain['stock']['docs'] if x['id']==buy)['done']
assert all('cost' not in x for x in data(wh)['data']['receipts'])
for r in received:
    v=next(x for x in chain['stock']['journal'] if x['id']==r['stockDoc'])
    assert v['buy']==buy and v['receipt']==r['id']
assert sum(x['n']*x['cost'] for x in chain['stock']['lots'][j])==6600
q=[0]*len(chain['products']);q[j]=3
act(rep,'order',i=1,q=q,channel='Телефон')
o=next(x for x in data(owner)['data']['orders'] if x['q'][j]==3);oid=o['id']
assert data(wh)['stock']['site']['on'][j]==3 and data(rep)['data']['reserved'][str(j)]==3
more=q.copy();more[j]=1
act(rep,'order',403,i=1,q=more,channel='Телефон')
act(wh,'pick',id=oid)
act(wh,'pack',id=oid,boxes=1)
act(wh,'trip',driver=1,ids=[oid],name='Chain')
act(wh,'load',id=oid)
act(wh,'load',403,id=oid)
assert data(wh)['stock']['site']['on'][j]==0 and data(owner)['data']['debt'][1]==0
assert not data(rep)['data']['reserved'].get(str(j),0)
act(driver,'deliver',id=oid,q=q)
act(driver,'deliver',403,id=oid,q=q)
chain=data(owner);o=next(x for x in chain['data']['orders'] if x['id']==oid)
assert chain['data']['debt'][1]==9600 and o['costs'][j]==2200
assert len(o['stockDocuments'])==1 and o['stockDocuments'][0]['kind']=='load'
load_doc=next(x for x in chain['stock']['journal'] if x['id']==o['stockDocuments'][0]['id'])
assert load_doc['order']==oid and load_doc['lines'][0]['n']==-3
assert sum(x['n']*x['cost'] for x in load_doc['lines'][0]['used'])==6600
assert sum(o['q'][k]*o['prices'][k] for k in range(len(q)))-sum(o['q'][k]*o['costs'][k] for k in range(len(q)))==3000
bill=next(x for x in chain['fin']['bills'] if x.get('o',{}).get('id')==oid)
assert bill['n']==bill['left']==960000
act(driver,'cash',i=1,n=960000)
c=data(owner)['data']['collections'][0]
assert c['state']=='wait' and data(owner)['data']['debt'][1]==9600
act(lead,'confirmCash',403,id=c['id'],to=0,yes=True)
act(books,'confirmCash',id=c['id'],to=0,yes=True)
act(books,'confirmCash',403,id=c['id'],to=0,yes=True)
chain=data(owner);c=next(x for x in chain['data']['collections'] if x['id']==c['id'])
pay=next(p for p in chain['fin']['pays'] if p['id']==c['payment'])
assert pay['parts'][str(bill['id'])]==960000 and pay['rest']==0
entry=next(e for e in chain['fin']['book'] if e['id']==pay['entry'])
assert entry['payment']==pay['id'] and entry['n']==960000
assert chain['data']['debt'][1]==0 and next(x for x in chain['data']['orders'] if x['id']==oid)['paid']
assert 'costs' not in next(x for x in data(rep)['data']['orders'] if x['id']==oid)
assert 'costs' not in next(x for x in data(driver)['data']['orders'] if x['id']==oid)
print('Linked purchase -> receipts -> reservation -> shipment -> payment passed')
act(wh,'warehouseNew',403,name='Branch')
act(owner,'warehouseNew',name='Branch')
act(owner,'warehouseNew',403,name='Branch')
act(lead,'warehouseMove',403,i=j,n=1,to=1,**{'from':0})
cp=next(p['id'] for p in chain['data']['counterparties'] if p['shop']==1)
act(owner,'localBuy',cp=cp,i=j,n=4,cost=12500)
act(wh,'localReceive',id=1,n=3)
act(wh,'localReceive',403,id=1,n=2)
act(owner,'localCancel',403,id=1)
act(wh,'warehouseMove',i=j,n=2,to=1,**{'from':0})
assert data(owner)['stock']['site']['on'][j]==1
assert 'localBuys' not in data(rep)['data'] and 'depots' not in data(driver)['data']
assert 'cost' not in data(wh)['data']['localBuys'][0]
act(wh,'warehouseMove',403,i=j,n=3,to=0,**{'from':1})
act(wh,'warehouseMove',i=j,n=1,to=0,**{'from':1})
assert data(owner)['stock']['site']['on'][j]==2
assert data(owner)['data']['depots'][0]['lots'][str(j)][0]['cost']==125
act(books,'localPay',id=1,n=10000,**{'from':0})
act(books,'localPay',403,id=1,n=30000,**{'from':0})
act(books,'localOffset',403,id=1,n=1)
act(owner,'rateSet',agent=1,i=j,rate=249900)
assert data(rep)['products'][j]['price']=='2499 ₽'
act(rep,'order',i=1,q=more,channel='Телефон')
fresh=data(owner)['data']['orders'][0]
assert fresh['prices'][j]==2499
act(wh,'warehouseMove',403,i=j,n=2,to=1,**{'from':0})
act(owner,'rateSet',agent=1,i=j,rate=0)
act(rep,'order',id=fresh['id'],i=1,q=more,channel='Телефон')
assert data(owner)['data']['orders'][0]['prices'][j]==2499
act(rep,'cancel',id=fresh['id'])
act(owner,'shop',title='Offset Co',opening=8000,to=0)
a=data(owner);idx=len(a['shops'])-1
cp=next(p['id'] for p in a['data']['counterparties'] if p['shop']==idx)
act(owner,'localBuy',cp=cp,i=j,n=1,cost=10000)
act(wh,'localReceive',id=2,n=1)
act(books,'localOffset',id=2,n=6500)
z=data(owner)
assert z['fin']['book']==a['fin']['book'] and z['data']['debt'][idx]==15 and z['data']['localBuys'][0]['paid']==6500
print('Transfers, prices and domestic purchasing passed')
for u in [owner,rep,driver,books,lead,wh]:
    a=u('load')
    with open('/tmp/screen-'+str(a['role'])+'.json','w') as f:json.dump(a,f)
# Test the actual server response for another driver with no assigned trips.
act(owner,'employee',name='Second driver',role=2,code='623456789')
second_driver=login('623456789')
second=second_driver('load')
assert second['index']==2
assert json.loads(second['body'])['data']['drivers']==[{'name':'','phone':''},{'name':'','phone':''},{'name':'Second driver','phone':''}]
assert not json.loads(second['body'])['data']['trips']
second_preview=owner('load',_previewRole=2,_previewUid=second['rep'])
assert second_preview['body']==second['body']
with open('/tmp/screen-2-second.json','w') as f:json.dump(second,f)
with open('/tmp/screen-2-second-preview.json','w') as f:json.dump(second_preview,f)
owner('access',id=1,version=owner('status')['version'],disable=True)
rep('load',401)
login('123456789')('load',401)
new_owner=login('012345678')
assert new_owner('load')['rep']==0
owner('status',401)
new_owner.logout()
new_owner('load',401)
print('Authentication, permissions, revocation and order checks passed')
PY
python3 accounts/screen.py
