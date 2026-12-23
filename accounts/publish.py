import ftplib, time

def publish():
    import ftplib, os, ssl, pathlib, io
    env=os.environ
    server=env['FTP_SERVER'].removeprefix('ftp://').rstrip('/')
    ctx=ssl.create_default_context()
    ctx.load_verify_locations('/tmp/ca.pem')
    ftp=ftplib.FTP_TLS(context=ctx, timeout=70)
    import ipaddress,socket
    try:
        ipaddress.ip_address(server)
    except ValueError:
        hostname=server
    else:
        hostname=socket.gethostbyaddr(server)[0].lower().rstrip('.')
        if not hostname.endswith(('.handyhost.ru','.handyhost.com')) or server not in socket.gethostbyname_ex(hostname)[2]:
            raise RuntimeError('Hosting hostname needs confirmation')
    ftp.connect(server,21)
    # Connect to the configured IP. Verify the hosting DNS name in TLS.
    ftp.host=hostname
    ftp.login(env['FTP_USERNAME'],env['FTP_PASSWORD'])
    ftp.prot_p()
    ftp.cwd('/ahmedov.online')
    created=False
    try: ftp.mkd('workline'); created=True
    except ftplib.error_perm: pass
    ftp.cwd('workline')
    if ftp.pwd().rstrip('/').split('/')[-1]!='workline' or 'wl-release.txt' in {x.split('/')[-1] for x in ftp.nlst()}:
        raise RuntimeError('Refusing to overwrite legacy deployment')
    import json,hashlib,subprocess
    from pathlib import Path
    def listing():
        return {f.split('/')[-1] for f in ftp.nlst()}-{'.','..',''}
    old=listing()
    if old and 'wl-accounts-release.txt' not in old and 'app' not in old:
        raise RuntimeError('Unrelated workline directory')
    if old and 'wl-accounts-release.txt' not in old:
        assert 'release.txt' in {x.split('/')[-1] for x in ftp.nlst('app')}
    build=Path('build')
    sha=env['GITHUB_SHA']
    def put(name,data):
        temp=str(Path(name).with_name('wl-'+sha[:12]+'-'+Path(name).name))
        ftp.storbinary('STOR '+temp,io.BytesIO(data))
        ftp.rename(temp,name)
    def check(path,expected):
        url='https://ahmedov.online/workline/'+path
        res=subprocess.run(['curl','-sS','--max-time','15','--retry','2','-w','%{http_code}',url],capture_output=True,check=True)
        assert res.stdout[-3:]==str(expected).encode(),path
        return res.stdout[:-3]
    paths=sorted(build.rglob('*'))
    for p in paths:
        if p.is_symlink():raise RuntimeError('Unexpected symlink')
        if p.is_dir():
            name=p.relative_to(build).as_posix()
            try:ftp.mkd(name)
            except ftplib.error_perm:
                start=ftp.pwd()
                ftp.cwd(name)
                assert ftp.pwd()==start.rstrip('/')+'/'+name
                ftp.cwd(start)
    put('app/release.txt',sha.encode())
    for p in paths:
        if p.is_dir() or p==build/'index.php':continue
        assert p.suffix in {'.php','.svg','.png','.css','.js','.webmanifest'}
        put(p.relative_to(build).as_posix(),p.read_bytes().replace(b'__BUILD__',sha.encode()))
    assert b'Authorization' in check('assets/js/api.js?v='+sha,200)
    assert b'.ops' in check('assets/css/office.css?v='+sha,200)
    assert b'--wl-radius' in check('assets/css/design.css?v='+sha,200)
    assert b'error' in check('api/v1/index.php?route=status',401)
    check('app/database.php',404)
    check('favicon.png',200)
    put('index.php',(build/'index.php').read_bytes().replace(b'__BUILD__',sha.encode()))
    page=check('?build='+sha,200)
    assert sha.encode() in page and b'assets/css/login.css' in page
    # Remove only byte-identical files deployed by the old flat build.
    for name,expected in json.loads(Path('accounts/legacy.json').read_text()).items():
        assert Path(name).name==name and name not in ['index.php','team.webmanifest']
        if name not in old:continue
        h=hashlib.sha256()
        ftp.retrbinary('RETR '+name,h.update)
        if h.hexdigest()==expected:ftp.delete(name)
        else:print('Preserved modified file:',name)
    print('WorkLine root:', sorted(listing()))
    ftp.quit()

if __name__ == '__main__':
    for attempt in range(2):
        try:
            publish()
            break
        except (TimeoutError, ConnectionError, EOFError, ftplib.error_temp):
            if attempt:
                raise
            print('FTPS transport interrupted; retrying publication once.', flush=True)
            time.sleep(5)
