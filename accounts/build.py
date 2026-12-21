from pathlib import Path
import shutil
out=Path('build')
out.mkdir(exist_ok=True)
for p in Path('public').iterdir():
    if p.suffix in ('.png','.svg','.webmanifest') or p.name in ['team.php','portal.css','wl-icons.js','finance.js','inventory.js','crm.js','logistics.js']:
        shutil.copy(p,out)
for name in ['index.php','scope.php','runtime.js']:
    shutil.copy(Path('accounts')/name,out)
s=Path('public/work.js').read_text()
a=s.index("['leave()','LayoutGrid'")
b=s.index("],'Управление'",a)
s=s[:a]+"""['accessList()','Team','Сотрудники','Коды и доступ'],['newShop()','Store','Магазин','Добавить и назначить'],['chooseRole(3)','ClipboardList','Продажи','Команда и заказы']"""+s[b:]
s=s.replace('function selectTeamUser(n){','function selectTeamUser(n){if(!isOwner&&n!==0)return;').replace('function openPanel(kind){','function openPanel(kind){if(!isOwner&&[0,6,7].includes(kind))return;')
s=s.replace('Math.max(0,...d.orders.map(o=>o.id))+1','Math.max(orderFloor,...d.orders.map(o=>o.id))+1')
s=s.replace("function addRep(){","function addRep(){").replace('target:5,monthPlan:360000','target:0,monthPlan:0')
assert 'selectSource(' not in s
(out/'work.js').write_text(s)

