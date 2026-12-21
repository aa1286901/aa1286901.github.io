set -eu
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
    browser=http.build_opener(http.HTTPCookieProcessor())
    url='http://localhost:8082/'
    def csrf(page):
        return re.search('name="csrf" content="([^"]+)"',page.read().decode())[1]
    fields=dict(code=code,csrf=csrf(browser.open(url)))
    if setup: fields.update(password='ci-test',repeat=code)
    token=csrf(browser.open(url,parse.urlencode(fields).encode()))
    def api(op,status=200,**body):
        try:
            resp=browser.open(http.Request(url+'?api='+op,json.dumps(body).encode(),{'X-CSRF':token,'Content-Type':'application/json'}))
        except err.HTTPError as e:resp=e
        data=resp.read()
        assert resp.status==status,(op,resp.status,data[:200])
        return json.loads(data)
    return api
owner=login('012 345 678',True)
assert owner('load')['rep']==0
owner('save',version=0,body=open('/tmp/owner.json').read())
owner('access',id=1,version=1,code='123456789')
rep=login('123456789')
rep('users',403)
rep('access',403,id=0,version=2,disable=True)
state=rep('load')
assert 'Private' not in state['body'] and 'Assigned' in state['body']
bad=json.load(open('/tmp/rep.json'))
bad['data']['orders'][0]['i']=0
rep('save',403,version=2,body=json.dumps(bad))
rep('save',version=2,body=open('/tmp/rep.json').read())
assert json.loads(owner('load')['body'])['data']['orders'][0]['rep']==1
owner('access',id=1,version=3,disable=True)
rep('load',401)
login('123456789')('load',401)
assert login('012345678')('load')['rep']==0
print('Authentication, permissions, revocation and order checks passed')
PY
