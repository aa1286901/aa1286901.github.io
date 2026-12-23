from pathlib import Path
import shutil,re,subprocess
root=Path('build')
if root.exists():shutil.rmtree(root)
root.mkdir()
for name in ['app','api','assets','views']:
    shutil.copytree(Path('accounts')/name,root/name)
shutil.copy('accounts/index.php',root)
assets=root/'assets'
out=assets/'js'
brand=assets/'brand'
brand.mkdir()
icons=assets/'icons'
icons.mkdir()
for p in Path('public').iterdir():
    if p.name in ['wl-icons.js','finance.js','inventory.js','crm.js','logistics.js']:
        shutil.copy(p,out)
    elif p.name.startswith('brand-') and p.suffix=='.svg':
        shutil.copy(p,brand)
    elif p.name.startswith('team-wl-') and p.suffix=='.png':
        shutil.copy(p,root/'favicon.png' if p.name=='team-wl-32.png' else icons/p.name)
shutil.copy('public/portal.css',assets/'css/login.css')
(root/'team.webmanifest').write_text(Path('public/team.webmanifest').read_text().replace('./team-wl-', './assets/icons/team-wl-'))
s=Path('public/work.js').read_text()
a=s.index("['leave()','LayoutGrid'")
b=s.index("],'Управление'",a)
s=s[:a]+"""['accessList()','Team','Сотрудники','Коды и доступ'],['newShop()','Store','Магазин','Добавить и назначить'],['previewRole(3)','ClipboardList','Продажи','Команда и заказы']"""+s[b:]
s=s.replace('function selectTeamUser(n){','function selectTeamUser(n){if(n!==myRole)return;').replace('function openPanel(kind){','function openPanel(kind){if(!isOwner&&[0,6,7].includes(kind))return;')
s=s.replace('Math.max(0,...d.orders.map(o=>o.id))+1','Math.max(orderFloor,...d.orders.map(o=>o.id))+1')
s=s.replace("function addRep(){","function addRep(){").replace('target:5,monthPlan:360000','target:0,monthPlan:0')
assert 'selectSource(' not in s


# Split the existing vector artwork so the wordmark stays centered independently.
for mode in ('light','dark'):
    svg=Path(f'public/bar-{mode}.svg').read_text()
    assert '0 0 584 90' in svg
    (brand/f'word-{mode}.svg').write_text(svg.replace('0 0 584 90','180 15 404 60'))
    if mode=='light':
        (brand/'emblem.svg').write_text(svg.replace('0 0 584 90','0 17 166 56'))
a=s.index(" const header='<header>")
b=s.index('\n',a)
s=s[:a]+""" const header='<header><button class="brand-home" aria-label="Главная" onclick="go(homeTab(d.r))"><img src="assets/brand/emblem.svg?v=__BUILD__" alt=""></button><strong class="center-word"><img src="assets/brand/word-light.svg?v=__BUILD__" class="ink-light" alt="WorkLine"><img src="assets/brand/word-dark.svg?v=__BUILD__" class="ink-dark" alt="WorkLine"></strong></header>'"""+s[b:]
a=s.index(" head.insertAdjacentHTML('beforeend',tab===homeTab")
b=s.index(' const key=[tab',a)
s=s[:a]+""" head.insertAdjacentHTML('beforeend',button(icon('UserRound'),'go('+profileTab(d.r)+')','repstart account-link').replace('<button','<button aria-label="Профиль"'))
 }
"""+s[b:]
s=s.replace("function chooseRole(role){","function chooseRole(role){if(isOwner)return previewRole(role);return;")
s=s.replace("function enterAs(role,index){","function enterAs(role,index){return;")
s=s.replace("'<div class=\"screen\">'+content+'</div>'","previewBanner()+'<div class=\"screen\">'+content+'</div>'")
s=s.replace("""<div class="repgrid ""","""<div data-section="'+esc(title)+'" class="repgrid """)
exec(Path('accounts/ui.py').read_text())
exec(Path('accounts/counterparties.py').read_text())
s=s.replace(' paintTabs($(\'nav\'),activeTab)',' paintTabs($(\'nav\'),activeTab)\n Office.restoreFilters()')
s=s.replace(' swOpen=x?face:null',' swOpen=x?face:null\n face.closest(\'.office-record\')?.querySelector(\'.wl-row-more\')?.setAttribute(\'aria-expanded\',String(!!x))')
(out/'work.js').write_text(s)
page=Path('public/team.php').read_text()
styles=re.findall(r'<style>(.*?)</style>',page,re.S)
assert len(styles)==4
(assets/'css/app.css').write_text('\n'.join(styles))
page=re.sub(r'<style>.*?</style>','',page,flags=re.S)
page=re.sub(r'<link rel="stylesheet" href="\./team-ui.css[^"]*">','',page)
page=page.replace('<body id="workline">','<meta name="api-ticket" content="<?=apiTicket(time()+900)?>">'+
    ''.join(f'<link rel="stylesheet" href="assets/css/{name}.css?v=__BUILD__">' for name in ['app','layout','office','design'])+'<body id="workline">')
page=page.replace('./team-wl-32.png','./favicon.png').replace('./team-wl-180.png','./assets/icons/team-wl-180.png')
page=page.replace('<script src="runtime.js','<script src="api.js?v=__BUILD__"></script><script src="runtime.js')
page=page.replace('<script>startLive()', '<script src="office.js?v=__BUILD__"></script><script src="payroll.js?v=__BUILD__"></script><script src="ms-documents.js?v=__BUILD__"></script><script>startLive()')
(root/'views/team.php').write_text(page.replace('<script src="','<script src="assets/js/'))
if shutil.which('php'):
    for path in root.rglob('*.php'):
        subprocess.run(['php','-l',str(path)],check=True)
