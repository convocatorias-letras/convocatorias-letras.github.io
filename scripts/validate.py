#!/usr/bin/env python3
"""Valida data/convocatorias.json: campos obligatorios, tipos, fechas e ids únicos."""
import json, sys, datetime as dt
from pathlib import Path
d = json.loads((Path(__file__).resolve().parent.parent / "data/convocatorias.json").read_text(encoding="utf-8"))
REQ = "id tipo region revista institucion pais titulo desc resumen areas idiomas referato indexacion requisitos cierre cierreNota publicacion envio url fuente alta".split()
TIPOS = {"dossier", "permanente", "resenas", "volumen", "congreso", "beca", "premio"}
err, ids = [], set()
for k in ("edicion", "actualizado", "proxima", "items"):
    if k not in d: err.append(f"falta {k}")
for i in d.get("items", []):
    for k in REQ:
        if k not in i: err.append(f"{i.get('id')}: falta {k}")
    if i.get("tipo") not in TIPOS: err.append(f"{i.get('id')}: tipo inválido {i.get('tipo')}")
    if i.get("id") in ids: err.append(f"id duplicado {i.get('id')}")
    ids.add(i.get("id"))
    for k in ("cierre", "alta"):
        if i.get(k):
            try: dt.date.fromisoformat(i[k])
            except ValueError: err.append(f"{i['id']}: fecha inválida en {k}")
    if len(str(i.get("resumen", "")).split()) > 30: err.append(f"{i.get('id')}: resumen de más de 30 palabras")
    if not str(i.get("url", "")).startswith("http"): err.append(f"{i.get('id')}: url inválida")
print("\n".join(err) or f"OK: {len(d['items'])} convocatorias")
sys.exit(1 if err else 0)
