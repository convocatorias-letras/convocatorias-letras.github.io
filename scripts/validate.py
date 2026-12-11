#!/usr/bin/env python3
"""Valida data/convocatorias.json: campos obligatorios, tipos, fechas e ids únicos."""
import json, sys, datetime as dt
from pathlib import Path
d = json.loads((Path(__file__).resolve().parent.parent / "data/convocatorias.json").read_text(encoding="utf-8"))
REQ = "id tipo region revista institucion pais titulo desc resumen areas idiomas referato indexacion requisitos cierre cierreNota publicacion envio url fuente alta lengua".split()
REGIONES = {"Argentina", "América Latina", "España y Europa", "Hispanismo internacional", "Brasil y Portugal", "Otras lenguas", "En inglés"}
LENGUAS = {"es", "pt", "en", "fr", "it", "otra"}
TIPOS = {"dossier", "permanente", "resenas", "volumen", "congreso", "beca", "premio"}
err, ids = [], set()
for k in ("edicion", "actualizado", "proxima", "items"):
    if k not in d: err.append(f"falta {k}")
for i in d.get("items", []):
    for k in REQ:
        if k not in i: err.append(f"{i.get('id')}: falta {k}")
    if i.get("tipo") not in TIPOS: err.append(f"{i.get('id')}: tipo inválido {i.get('tipo')}")
    if i.get("region") not in REGIONES: err.append(f"{i.get('id')}: región inválida {i.get('region')}")
    if i.get("lengua") not in LENGUAS: err.append(f"{i.get('id')}: lengua inválida {i.get('lengua')}")
    if i.get("lengua") == "en" and i.get("region") != "En inglés": err.append(f"{i.get('id')}: si la lengua es inglés, la región debe ser «En inglés»")
    if i.get("id") in ids: err.append(f"id duplicado {i.get('id')}")
    ids.add(i.get("id"))
    for k in ("cierre", "alta"):
        if i.get(k):
            try: dt.date.fromisoformat(i[k])
            except ValueError: err.append(f"{i['id']}: fecha inválida en {k}")
    if len(str(i.get("resumen", "")).split()) > 30: err.append(f"{i.get('id')}: resumen de más de 30 palabras")
    if not str(i.get("url", "")).startswith("http"): err.append(f"{i.get('id')}: url inválida")
items = d.get("items", [])
en = sum(1 for i in items if i.get("lengua") == "en"); es = sum(1 for i in items if i.get("lengua") == "es")
if en > max(5, len(items) // 10): err.append(f"demasiadas convocatorias en inglés: {en} (máximo {max(5, len(items) // 10)})")
if es * 2 <= len(items): err.append(f"las convocatorias en español deben ser mayoría: {es} de {len(items)}")
# catálogo de revistas que usa el asistente Folio
rp = Path(__file__).resolve().parent.parent / "data/revistas.json"
nrev = 0
if rp.exists():
    rv = json.loads(rp.read_text(encoding="utf-8")).get("revistas", [])
    nrev, rids = len(rv), set()
    for r in rv:
        for k in "id nombre institucion pais region areas temas lenguas recepcion lengua url envios".split():
            if k not in r: err.append(f"revista {r.get('id')}: falta {k}")
        if r.get("id") in rids: err.append(f"revista: id duplicado {r.get('id')}")
        rids.add(r.get("id"))
        if r.get("region") not in REGIONES: err.append(f"revista {r.get('id')}: región inválida")
        if r.get("lengua") not in LENGUAS: err.append(f"revista {r.get('id')}: lengua inválida")
        if r.get("recepcion") not in ("permanente", "por convocatoria", "No especificado"): err.append(f"revista {r.get('id')}: recepcion inválida")
        for k in ("url", "envios"):
            if r.get(k) and not str(r[k]).startswith("http"): err.append(f"revista {r.get('id')}: {k} inválida")
print("\n".join(err) or f"OK: {len(d['items'])} convocatorias, {nrev} revistas")
sys.exit(1 if err else 0)
