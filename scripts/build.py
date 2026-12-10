#!/usr/bin/env python3
"""Genera los feeds y la edición semanal a partir de data/convocatorias.json.

Uso: python3 scripts/build.py
Salidas:
  feed.xml          RSS con una entrada por convocatoria
  ediciones.xml     RSS con una entrada por edición semanal (es el que usan los
                    suscriptores por email vía Blogtrottr u otro servicio RSS→email)
  newsletter/AAAA-MM-DD.md|.html, newsletter/ultimo.html
"""
import json, html, datetime as dt
from pathlib import Path
from email.utils import format_datetime

ROOT = Path(__file__).resolve().parent.parent
data = json.loads((ROOT / "data/convocatorias.json").read_text(encoding="utf-8"))
cfg = json.loads((ROOT / "data/config.json").read_text(encoding="utf-8"))
SITE = cfg["sitio"].rstrip("/") + "/"
TIPOS = {"dossier": "Dossiers", "permanente": "Recepción permanente", "resenas": "Reseñas",
         "volumen": "Libros y capítulos", "congreso": "Congresos y jornadas", "beca": "Becas", "premio": "Premios académicos"}
LENG = {"pt": "en portugués", "en": "en inglés", "fr": "en francés", "it": "en italiano"}
lg = lambda i: f" [{LENG[i['lengua']].upper()}]" if i.get("lengua") in LENG else ""
MESL = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()

hoy = dt.date.fromisoformat(data["actualizado"])
def d(s): return dt.date.fromisoformat(s)
def larga(s): x = d(s); return f"{x.day} de {MESL[x.month-1]} de {x.year}"
vivos = [i for i in data["items"] if not i.get("cierre") or d(i["cierre"]) >= hoy]
key = lambda i: (i.get("cierre") or "9999", i["revista"])
nuevas = sorted([i for i in vivos if i.get("alta") == data["actualizado"]], key=key)
pronto = sorted([i for i in vivos if i.get("cierre") and (d(i["cierre"]) - hoy).days <= 30], key=key)
link = lambda i: SITE + "#c-" + i["id"]
e = html.escape

# ---------- RSS: one item per call, newest first ----------
items = []
for i in sorted(vivos, key=lambda i: (i.get("alta", ""), i["id"]), reverse=True)[:60]:
    pub = dt.datetime.combine(d(i.get("alta", data["actualizado"])), dt.time(12), dt.timezone.utc)
    cierre = f"Cierre: {larga(i['cierre'])}. " if i.get("cierre") else "Sin fecha de cierre. "
    items.append(f"""<item><title>{e(i['revista'])}: {e(i['titulo'])}{e(lg(i))}</title><link>{e(link(i))}</link><guid isPermaLink="false">{e(i['id'])}</guid><pubDate>{format_datetime(pub)}</pubDate><category>{e(TIPOS.get(i['tipo'], i['tipo']))}</category><description>{e(cierre + i.get('resumen', '') + ' ' + i.get('desc', ''))}</description></item>""")
now = format_datetime(dt.datetime.combine(hoy, dt.time(12), dt.timezone.utc))
(ROOT / "feed.xml").write_text(f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Convocatorias de Letras</title><link>{SITE}</link><description>Convocatorias académicas abiertas en letras y estudios literarios. Se actualiza cada lunes.</description><language>es</language><lastBuildDate>{now}</lastBuildDate>
{chr(10).join(items)}
</channel></rss>
""", encoding="utf-8")

# ---------- Weekly edition (Markdown + HTML) ----------
def linea_md(i):
    c = f"**cierra el {larga(i['cierre'])}**" if i.get("cierre") else i.get("cierreNota") or "sin fecha de cierre"
    conf = " _(a confirmar)_" if i.get("fuente") == "buscador" else ""
    return f"- **{i['revista']}**{lg(i)} — {i['titulo']}. {c}.{conf} {i.get('resumen', '')} [Ver]({link(i)})"
def linea_html(i):
    c = f"<b>cierra el {larga(i['cierre'])}</b>" if i.get("cierre") else e(i.get("cierreNota") or "sin fecha de cierre")
    conf = " <i>(a confirmar)</i>" if i.get("fuente") == "buscador" else ""
    return f"<li><b>{e(i['revista'])}</b>{e(lg(i))}: {e(i['titulo'])}. {c}.{conf} {e(i.get('resumen', ''))} <a href=\"{e(link(i))}\">Ver</a></li>"

titulo = f"Convocatorias de Letras · semana del {larga(data['actualizado'])}"
intro = (f"Esta semana hay {len(vivos)} convocatorias abiertas: {len(nuevas)} nuevas y {len(pronto)} que cierran en los próximos 30 días. "
         f"La lista completa, con filtros y calendario, está en {SITE}")
md = [f"# {titulo}", "", intro, ""]
ht = [f"<h1>{e(titulo)}</h1>", f"<p>{e(intro).replace(e(SITE), f'<a href=\"{SITE}\">{SITE}</a>')}</p>"]
if pronto:
    md += ["## Cierran pronto", ""] + [linea_md(i) for i in pronto] + [""]
    ht += ["<h2>Cierran pronto</h2><ul>"] + [linea_html(i) for i in pronto] + ["</ul>"]
if nuevas:
    md += ["## Nuevas esta semana", ""]; ht += ["<h2>Nuevas esta semana</h2>"]
    for t, nombre in TIPOS.items():
        g = [i for i in nuevas if i["tipo"] == t]
        if g:
            md += [f"### {nombre}", ""] + [linea_md(i) for i in g] + [""]
            ht += [f"<h3>{e(nombre)}</h3><ul>"] + [linea_html(i) for i in g] + ["</ul>"]
md += ["---", f"Próxima actualización: {larga(data['proxima'])}. Fechas según cada convocatoria: confirmá siempre en la fuente."]
ht += ["<hr>", f"<p>Próxima actualización: {larga(data['proxima'])}. Fechas según cada convocatoria: confirmá siempre en la fuente.</p>"]
out = ROOT / "newsletter"; out.mkdir(exist_ok=True)
(out / f"{data['actualizado']}.md").write_text("\n".join(md) + "\n", encoding="utf-8")
(out / f"{data['actualizado']}.html").write_text("\n".join(ht) + "\n", encoding="utf-8")
(out / "ultimo.html").write_text("\n".join(ht) + "\n", encoding="utf-8")

# ---------- ediciones.xml: one item per weekly edition (for RSS-to-email) ----------
eds = []
for f in sorted(out.glob("????-??-??.html"), reverse=True)[:26]:
    fecha = f.stem
    cuerpo = f.read_text(encoding="utf-8")
    pub = format_datetime(dt.datetime.combine(d(fecha), dt.time(12), dt.timezone.utc))
    url = SITE + "newsletter/" + f.name
    eds.append(f"""<item><title>Convocatorias de Letras · semana del {e(larga(fecha))}</title><link>{e(url)}</link><guid isPermaLink="true">{e(url)}</guid><pubDate>{pub}</pubDate><description>{e(cuerpo)}</description></item>""")
(ROOT / "ediciones.xml").write_text(f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Convocatorias de Letras · edición semanal</title><link>{SITE}</link><description>Una edición por semana con las convocatorias académicas nuevas y las que cierran pronto, en letras y estudios literarios.</description><language>es</language><lastBuildDate>{now}</lastBuildDate>
{chr(10).join(eds)}
</channel></rss>
""", encoding="utf-8")
print(f"{len(vivos)} abiertas · {len(nuevas)} nuevas · {len(pronto)} cierran en 30 días")
