# Live-only integration with existing purchase-order documents.
p=out/'inventory.js'
iv=p.read_text()
a=iv.index("field('supplier','Поставщик',b.supplier,'text','list=\"vendors\"')")
b=iv.index("+field('eta'",a)
iv=iv[:a]+"Office.purchaseSupplierField(b.counterpartyId)"+iv[b:]
iv=iv.replace("const supplier=value('supplier'),rate=", "const cp=Office.purchaseSupplier(),rate=")
iv=iv.replace("if(!supplier||!rate", "if(!cp||!rate")
iv=iv.replace("Object.assign(b,{supplier,rate,freight,extra,method,eta:", "Object.assign(b,{...cp,rate,freight,extra,method,eta:")
iv=iv.replace("u={id:++seq,supplier:b.supplier,rate:", "u={id:++seq,supplier:b.supplier,counterpartyId:b.counterpartyId,rate:")
p.write_text(iv)

p=out/'finance.js'
f=p.read_text()
f=f.replace("shops.map((s,i)=>({s,i,l:late(i),a:credit(i)})).sort", "shops.map((s,i)=>({s,i,l:late(i),a:credit(i)})).filter(({i})=>Office.activeBuyer(i)).sort")
f=f.replace("""shops.map((s,i)=>'<div data-fin="">'+link('Store',esc(s),esc(addr[i]),'pay('+i+')',rub(d.debt[i]))+'</div>')""", """shops.map((s,i)=>Office.activeBuyer(i)?'<div data-fin="">'+link('Store',esc(s),esc(addr[i]),'pay('+i+')',rub(d.debt[i]))+'</div>':'')""")
p.write_text(f)

# Offsets settle invoices without moving cash.
f=f.replace("const status=p=>({","const status=p=>p.localOffset?'Взаимозачёт':({")
f=f.replace("sheet('Входящий платёж № '+id", "sheet((p.localOffset?'Взаимозачёт № ':'Входящий платёж № ')+id")
f=f.replace("p.status==='ok'?act('Распределить вручную'", "p.status==='ok'&&!p.localOffset?act('Распределить вручную'")
f=f.replace("if(!office()||p?.status!=='ok')return","if(!office()||p?.localOffset||p?.status!=='ok')return")
f=f.replace("label(p.to)","(p.localOffset?'Закупка в ₽ № '+p.localOffset:label(p.to))")
p.write_text(f)

p=out/'inventory.js'
iv=p.read_text().replace('sum(lots.flat().map(x=>x.cost*x.n))*100','(sum(lots.flat().map(x=>x.cost*x.n))+sum((d.depots||[]).flatMap(w=>Object.values(w.lots).flat()).map(x=>(x.cost||0)*x.n)))*100')
p.write_text(iv)
