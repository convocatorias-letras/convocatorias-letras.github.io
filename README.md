# Convocatorias de Letras

Tablón semanal de convocatorias **académicas** abiertas en letras y estudios literarios: dossiers de revistas, recepción permanente, reseñas, libros y capítulos, congresos, becas y premios académicos. No incluye concursos literarios de creación. Foco en Argentina y América Latina.

**Sitio:** https://convocatorias-letras.github.io/

## Cómo funciona

- `data/convocatorias.json`: la lista. Es la única fuente de datos de la página.
- `data/config.json`: URL del sitio, repo, servicio RSS→email y formulario de sugerencias.
- `scripts/build.py`: genera `feed.xml` (una entrada por convocatoria), `ediciones.xml` (una entrada por edición semanal) y la edición en `newsletter/`.
- `scripts/validate.py`: comprueba el JSON. Corre en GitHub Actions en cada cambio de `data/`.
- Cada lunes una tarea programada de Claude revisa las convocatorias, actualiza el JSON, corre `build.py` y hace push. GitHub Pages publica solo.

## Campos de cada convocatoria

`id, tipo (dossier|permanente|resenas|volumen|congreso|beca|premio), region, revista, institucion, pais, titulo, desc, resumen (condiciones, máx. 30 palabras), areas[], idiomas, referato, indexacion, requisitos, cierre (AAAA-MM-DD o null), cierreNota, publicacion, envio, url, fuente (pagina|buscador), alta, lengua (es|pt|en|fr|it|otra)`

**Lengua:** la mayoría de las convocatorias debe ser en español. Las en inglés son un mínimo (como máximo 5 o el 10 %, lo que sea mayor) y van con región «En inglés». `validate.py` lo controla. La lengua se muestra en cada ficha, en el RSS y en la edición semanal.

`fuente: "buscador"` se muestra como «a confirmar»: se vio en un agregador pero no en la página oficial.

## Sugerir una convocatoria

Abrí un issue con la plantilla «Sugerir una convocatoria».

## Suscripción por email

No hay servicio de newsletter con cuenta propia: la suscripción es por RSS→email.

- **Email vía RSS:** `ediciones.xml` publica una entrada por semana con la edición completa. Quien quiera recibirla por correo la carga en [Blogtrottr](https://blogtrottr.com/) (gratis, sin cuenta) u otro servicio RSS→email. La página guía el paso a paso.

## Folio, el asistente

Botón flotante (un librito-fantasma) que propone convocatorias abiertas, congresos y revistas según los temas que escribe cada visitante. Funciona solo en el navegador: busca coincidencias en `data/convocatorias.json` y `data/revistas.json`, sin IA ni servidor, y no envía a ningún lado lo que se escribe (solo recuerda la última búsqueda en el propio navegador).

- Código: `assets/folio.js` y `assets/folio.css`.
- Campos de interés y sinónimos: lista `CAMPOS` al principio de `assets/folio.js`.
- `data/revistas.json`: catálogo de revistas verificado en sus páginas oficiales. Campos: `id`, `nombre`, `institucion`, `pais`, `region`, `areas` (las mismas etiquetas que las convocatorias), `temas`, `lenguas`, `recepcion` (`permanente`, `por convocatoria` o `No especificado`), `lengua`, `url`, `envios`. Solo se suman revistas cuya página oficial se pudo leer; `scripts/validate.py` revisa el formato.
