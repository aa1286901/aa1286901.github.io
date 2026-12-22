set -eu
php accounts/ms-test.php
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
