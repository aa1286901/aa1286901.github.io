import ftplib, os, ssl, pathlib, io
env=os.environ
server=env['FTP_SERVER'].removeprefix('ftp://').rstrip('/')
ctx=ssl.create_default_context()
ctx.load_verify_locations('/tmp/ca.pem')
ftp=ftplib.FTP_TLS(context=ctx, timeout=40)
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
files=sorted(pathlib.Path('build').iterdir(),key=lambda x:x.name=='index.php')
if not created and not set(ftp.nlst()).issubset({'.','..'}) and 'wl-accounts-release.txt' not in {x.split('/')[-1] for x in ftp.nlst()}:
    raise RuntimeError('workline directory already contains unrelated files')
def put(name,data):
    temp='wl-'+env['GITHUB_SHA'][:12]+'-'+name
    ftp.storbinary('STOR '+temp,io.BytesIO(data))
    ftp.rename(temp,name)
put('wl-accounts-release.txt',b'workline')
for p in files:
    assert p.is_file() and not p.is_symlink() and p.suffix in {'.php','.svg','.png','.css','.js','.webmanifest'}
    put(p.name,p.read_bytes().replace(b'__BUILD__',env['GITHUB_SHA'].encode()))
ftp.quit()

