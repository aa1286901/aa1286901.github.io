import ftplib, os, ssl, pathlib, io
env=os.environ
server=env['FTP_SERVER'].removeprefix('ftp://').rstrip('/')
ctx=ssl.create_default_context()
ctx.load_verify_locations('/tmp/ca.pem')
ftp=ftplib.FTP_TLS(context=ctx, timeout=40)
ftp.connect(server,21)
ftp.login(env['FTP_USERNAME'],env['FTP_PASSWORD'])
ftp.prot_p()
ftp.cwd('/ahmedov.online')
created=False
try: ftp.mkd('WorkLine'); created=True
except ftplib.error_perm: pass
ftp.cwd('WorkLine')
files=sorted(pathlib.Path('public').iterdir(),key=lambda x:x.name=='index.php')
if not created and not set(ftp.nlst()).issubset({'.','..'}) and 'wl-release.txt' not in {x.split('/')[-1] for x in ftp.nlst()}:
    raise RuntimeError('WorkLine directory already contains unrelated files')
def put(name,data):
    temp='wl-'+env['GITHUB_SHA'][:12]+'-'+name
    ftp.storbinary('STOR '+temp,io.BytesIO(data))
    ftp.rename(temp,name)
put('wl-release.txt',b'WorkLine')
for p in files:
    assert p.is_file() and not p.is_symlink() and p.suffix in {'.php','.svg','.png','.css','.js','.webmanifest'}
    put(p.name,p.read_bytes().replace(b'__BUILD__',env['GITHUB_SHA'].encode()))
ftp.quit()
