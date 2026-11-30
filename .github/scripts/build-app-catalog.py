"""Build the public catalog index and detail batches from products.json."""
import hashlib
import json
import sys
from pathlib import Path

app_dir = Path(sys.argv[1])
products = json.loads((app_dir / "products.json").read_text(encoding="utf-8"))
detail_dir = app_dir / "product-details"
detail_dir.mkdir(exist_ok=True)
index_fields = ("id", "title", "category", "artistName", "img", "catalogOnly")
detail_fields = ("cover", "description", "version", "fileSize", "system", "updated", "screenshots")
batches = {}
index = []


def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


for app in products:
    app_id = app["id"]
    bucket = hashlib.sha256(app_id.encode()).hexdigest()[0]
    batch = batches.setdefault(bucket, {})
    if app_id in batch:
        raise ValueError(f"Duplicate app id: {app_id}")
    batch[app_id] = {field: app.get(field) for field in detail_fields}
    if app.get("installAlias"):
        batch[app_id]["installAlias"] = app["installAlias"]
    summary = {field: app[field] for field in index_fields}
    if app.get("canonicalBrand"):
        summary["canonicalBrand"] = True
    if app.get("formerIds"):
        summary["formerIds"] = app["formerIds"]
    if app.get("russian"):
        summary["russian"] = {"archivedRemoval": bool(app["russian"].get("archivedRemoval"))}
    index.append(summary | {"details": bucket})

revisions = {}
for bucket, batch in batches.items():
    data = encode(batch)
    (detail_dir / f"{bucket}.json").write_bytes(data)
    revisions[bucket] = hashlib.sha256(data).hexdigest()[:12]
for summary in index:
    bucket = summary["details"]
    summary["details"] = f"{bucket}.json?v={revisions[bucket]}"
(app_dir / "catalog-index.json").write_bytes(encode(index))
