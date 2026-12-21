set -eu
trap 'echo "HTTP test failure on line $LINENO"; tail -10 /tmp/wlserver' ERR
php -S localhost:8082 -t public >/tmp/wlserver 2>&1 &
pid=$!
trap 'kill "$pid"; rm -f workline-private.php' EXIT
sleep 1
u=http://localhost:8082/
curl -fsS "$u" | grep -q 'Вход пока закрыт'
cat >workline-private.php <<'PHP'
<?php return ['hash'=>password_hash('ci-test',PASSWORD_DEFAULT),'host'=>'127.0.0.1;port=33079','database'=>'wl_ci','user'=>'wl_ci','password'=>'ephemeral_ci'];
PHP
php -r 'file_put_contents("workline-private.php","<?php return ".var_export(require "workline-private.php",true).";");'
curl -fsSc /tmp/wlc "$u" >/tmp/wlpage
csrf(){ sed -n 's/.*name="csrf" content="\([a-f0-9]*\)".*/\1/p' /tmp/wlpage|head -1; }
test "$(curl -sb /tmp/wlc -H "X-CSRF: $(csrf)" -o /dev/null -w '%{http_code}' -d '{}' "${u}?api=load")" = 401
curl -fsSb /tmp/wlc -c /tmp/wlc -d "csrf=$(csrf)&password=ci-test" "$u"
curl -fsSb /tmp/wlc -c /tmp/wlc "$u" >/tmp/wlpage
grep -q 'Импорт из' /tmp/wlpage
curl -fsSb /tmp/wlc "${u}?app=1" >/tmp/wlapp
grep -q 'startLive()' /tmp/wlapp
api(){ curl -fsSb /tmp/wlc -H "X-CSRF: $(csrf)" -d "$2" "${u}?api=$1"; }
api archive '{"type":"product"}' |grep -q 'Обновлено'
api save '{"version":0,"body":"{\"data\":{\"orders\":[]}}"}'|grep -q '"version":1'
api load '{}'|grep -q orders
test "$(curl -sb /tmp/wlc -H "X-CSRF: $(csrf)" -o /dev/null -w '%{http_code}' -d '{"version":0,"body":"{\"data\":{\"orders\":[]}}"}' "${u}?api=save")" = 409
echo 'Login, archive, persistence and conflict OK'
