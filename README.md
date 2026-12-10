# Convocatorias de Letras

Tablón semanal de convocatorias **académicas** abiertas en literatura y estudios literarios: dossiers de revistas, recepción permanente, reseñas, libros y capítulos, congresos, becas y premios académicos. No incluye concursos literarios de creación. Foco en Argentina y América Latina.

**Sitio:** https://tschonfeld.github.io/convocatorias-letras/

## Cómo funciona

- `data/convocatorias.json`: la lista. Es la única fuente de datos de la página.
- `data/config.json`: URL del sitio, del Substack (para el formulario de suscripción) y del formulario de sugerencias.
- `scripts/build.py`: genera `feed.xml` (RSS) y el borrador del newsletter en `newsletter/` (Markdown para pegar en Buttondown).
- `scripts/validate.py`: comprueba el JSON. Corre en GitHub Actions en cada cambio de `data/`.
- Cada lunes una tarea programada de Claude revisa las convocatorias, actualiza el JSON, corre `build.py` y hace push. GitHub Pages publica solo.

## Campos de cada convocatoria

`id, tipo (dossier|permanente|resenas|volumen|congreso|beca|premio), region, revista, institucion, pais, titulo, desc, resumen (condiciones, máx. 30 palabras), areas[], idiomas, referato, indexacion, requisitos, cierre (AAAA-MM-DD o null), cierreNota, publicacion, envio, url, fuente (pagina|buscador), alta`

`fuente: "buscador"` se muestra como «a confirmar»: se vio en un agregador pero no en la página oficial.

## Sugerir una convocatoria

Abrí un issue con la plantilla «Sugerir una convocatoria».
