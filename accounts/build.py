from pathlib import Path
import shutil
out=Path('build')
out.mkdir(exist_ok=True)
for p in Path('public').iterdir():
    if p.suffix in ('.png','.svg','.webmanifest') or p.name in ['team.php','portal.css','wl-icons.js','finance.js','inventory.js','crm.js','logistics.js']:
        shutil.copy(p,out)
for name in ['index.php','scope.php','operations.php','runtime.js','office.js']:
    shutil.copy(Path('accounts')/name,out)
s=Path('public/work.js').read_text()
a=s.index("['leave()','LayoutGrid'")
b=s.index("],'Управление'",a)
s=s[:a]+"""['accessList()','Team','Сотрудники','Коды и доступ'],['newShop()','Store','Магазин','Добавить и назначить'],['chooseRole(3)','ClipboardList','Продажи','Команда и заказы']"""+s[b:]
s=s.replace('function selectTeamUser(n){','function selectTeamUser(n){if(!isOwner&&n!==myRole)return;').replace('function openPanel(kind){','function openPanel(kind){if(!isOwner&&[0,6,7].includes(kind))return;')
s=s.replace('Math.max(0,...d.orders.map(o=>o.id))+1','Math.max(orderFloor,...d.orders.map(o=>o.id))+1')
s=s.replace("function addRep(){","function addRep(){").replace('target:5,monthPlan:360000','target:0,monthPlan:0')
assert 'selectSource(' not in s


# Split the existing vector artwork so the wordmark stays centered independently.
for mode in ('light','dark'):
    svg=Path(f'public/bar-{mode}.svg').read_text()
    assert '0 0 584 90' in svg
    (out/f'word-{mode}.svg').write_text(svg.replace('0 0 584 90','180 15 404 60'))
    if mode=='light':
        (out/'emblem.svg').write_text(svg.replace('0 0 584 90','0 17 166 56'))
a=s.index(" const header='<header>")
b=s.index('\n',a)
s=s[:a]+""" const header='<header><button class="brand-home" aria-label="Главная" onclick="go(homeTab(d.r))"><img src="emblem.svg?v=__BUILD__" alt=""></button><strong class="center-word"><img src="word-light.svg?v=__BUILD__" class="ink-light" alt="WorkLine"><img src="word-dark.svg?v=__BUILD__" class="ink-dark" alt="WorkLine"></strong></header>'"""+s[b:]
a=s.index(" head.insertAdjacentHTML('beforeend',tab===homeTab")
b=s.index(' const key=[tab',a)
s=s[:a]+""" head.insertAdjacentHTML('beforeend',button(icon('UserRound'),'go('+profileTab(d.r)+')','repstart account-link').replace('<button','<button aria-label="Профиль"'))
 }
"""+s[b:]
s=s.replace("""<div class="repgrid ""","""<div data-section="'+esc(title)+'" class="repgrid """)
exec(Path('accounts/ui.py').read_text())
(out/'work.js').write_text(s)
css="""
html[data-role] #workline header{display:grid;grid-template-columns:1fr auto 1fr;gap:4px;align-items:center}
html[data-role] #workline header .brand-home{justify-self:start;display:flex;align-items:center;min-height:44px;padding:0;background:none}
.brand-home img{width:clamp(48px,15vw,72px);display:block}
.center-word img{width:clamp(106px,32vw,150px);height:auto;vertical-align:middle}
html[data-role] #workline header .account-link{justify-self:end;padding:0;width:44px;height:44px;justify-content:flex-end;background:none;color:var(--red)}
#workline .account-link svg{width:24px;height:24px}
html[data-role="1"] #workline .repdesk .repgrid[data-section="Склад"] .reptile,
html[data-role="5"] #workline .repdesk .repgrid[data-section="Финансы"] .reptile:not(:nth-last-child(-n+2)),
html[data-role="3"] #workline .repdesk .repgrid[data-section="Продажи"] .reptile{grid-column:span 2!important;min-height:110px}
html[data-role="1"] #workline .repdesk .repgrid[data-section="Операции"] .reptile,
html[data-role="5"] #workline .repdesk .repgrid[data-section] .reptile,
html[data-role="3"] #workline .repdesk .repgrid[data-section="Контроль"] .reptile{grid-column:span 3!important}
html:is([data-role="1"],[data-role="5"],[data-role="3"]) #workline .repdesk .repgrid[data-section] .reptile :is(b,small){overflow-wrap:anywhere;hyphens:auto;max-width:100%}
html:is([data-role="1"],[data-role="5"],[data-role="3"]) #workline .repdesk .repgrid[data-section] .reptile b{font-size:clamp(12px,3.35vw,16px)}
"""
page=(out/'team.php').read_text()
(out/'team.php').write_text(page.replace('</style>',css+Path('accounts/office.css').read_text()+'</style>').replace('<script>startLive()', '<script src="office.js?v=__BUILD__"></script><script>startLive()'))
