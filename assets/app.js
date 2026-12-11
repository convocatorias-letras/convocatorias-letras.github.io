{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const MESL = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const TIPOS = {
  todos:['Todas',''], dossier:['Dossiers','--t-dossier'], permanente:['Recepción permanente','--t-permanente'],
  resenas:['Reseñas','--t-resenas'], volumen:['Libros y capítulos','--t-volumen'], congreso:['Congresos y jornadas','--t-congreso'],
  beca:['Becas','--t-beca'], premio:['Premios académicos','--t-premio']
};
const LENG = {es:'En español', pt:'En portugués', en:'En inglés', fr:'En francés', it:'En italiano'};
const lang = i => i.lengua && i.lengua !== 'es' ? `<span class="pill lang lang-${i.lengua}">${LENG[i.lengua] || 'Otra lengua'}</span>` : '';
const col = t => TIPOS[t] ? `var(${TIPOS[t][1]})` : '#fff';
const pd = s => { const [a,b,c] = s.split('-').map(Number); return new Date(a, b-1, c); };
const t0 = new Date(); const today = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate());
const days = s => Math.round((pd(s) - today) / 864e5);
const fmt = s => { const d = pd(s); return d.getDate() + ' de ' + MESL[d.getMonth()] + ' de ' + d.getFullYear(); };
const ymd = d => d.getFullYear() + String(d.getMonth()+1).padStart(2,'0') + String(d.getDate()).padStart(2,'0');

let data, cfg = {}, st = {tipo:'todos', q:'', reg:'', area:'', leng:'', orden:'cierre', saved:false};
let saved = new Set();
try { saved = new Set(JSON.parse(localStorage.getItem('cl-saved') || '[]')); } catch(e) {}
try { const s = JSON.parse(localStorage.getItem('cl-filtros') || 'null'); if (s) st = {...st, ...s, saved:false}; } catch(e) {}
const store = () => { try { localStorage.setItem('cl-filtros', JSON.stringify(st)); localStorage.setItem('cl-saved', JSON.stringify([...saved])); } catch(e) {} };

const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2200); };
const vivos = () => data.items.filter(i => !i.cierre || days(i.cierre) >= 0);
const isNew = i => data.edicion > 1 && i.alta === data.actualizado;

/* ---------- hero ---------- */
function countUp(el, n) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = n; return; }
  const t = performance.now();
  const step = now => { const p = Math.min(1, (now - t) / 900); el.textContent = Math.round(n * (1 - (1-p)**3)); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function hero() {
  const v = vivos(), soon = v.filter(i => i.cierre && days(i.cierre) <= 30).length, nu = v.filter(isNew).length;
  const ar = v.filter(i => i.region === 'Argentina').length;
  $('#stats').innerHTML = [[v.length,'abiertas ahora'],[soon,'cierran en 30 días'],[nu,'nuevas esta semana'],[ar,'de Argentina']]
    .map(([n,l]) => `<div class="stat"><b data-n="${n}">0</b><span>${l}</span></div>`).join('');
  document.querySelectorAll('.stat b').forEach(b => countUp(b, +b.dataset.n));
  $('#upd').textContent = `Última actualización: ${fmt(data.actualizado)}. Se actualiza todos los lunes a las 9 (hora de Argentina).`;
  $('#foot').textContent = `Edición n.º ${data.edicion} · actualizado el ${fmt(data.actualizado)}. ${data.notas || ''}`;
  // countdown to next Monday 09:00 ART (12:00 UTC)
  const target = new Date(data.proxima + 'T12:00:00Z');
  const cells = [...document.querySelectorAll('#cd b')];
  const tick = () => {
    let s = Math.floor((target - Date.now()) / 1000);
    if (s <= 0) { $('#cd').outerHTML = '<p style="margin:0;color:#fff">Actualizando… volvé en un rato.</p>'; clearInterval(tick.h); return; }
    const vals = [Math.floor(s/86400), Math.floor(s%86400/3600), Math.floor(s%3600/60), s%60];
    cells.forEach((c,k) => c.textContent = String(vals[k]).padStart(2,'0'));
  };
  tick(); tick.h = setInterval(tick, 1000);
}

/* ---------- timeline ---------- */
function timeline() {
  const tl = $('#tl'), end = new Date(today.getFullYear(), today.getMonth() + 8, 1), span = end - today;
  const narrow = innerWidth < 600, x = d => (d - today) / span * 100;
  let h = '';
  for (let m = 1; m < 8; m++) { const d = new Date(today.getFullYear(), today.getMonth() + m, 1); h += `<div class="mo" style="left:${x(d)}%">${MES[d.getMonth()]}${d.getMonth() === 0 && !narrow ? ' ' + d.getFullYear() : ''}</div>`; }
  h += '<div class="now" style="left:0"><span>hoy</span></div><div class="tip" id="tip"></div>';
  const placed = [], gap = 1100 / Math.max(tl.clientWidth, 300); // min distance in % between dots on one lane
  vivos().filter(i => i.cierre && pd(i.cierre) < end).sort((a,b) => a.cierre < b.cierre ? -1 : 1).forEach((i, k) => {
    const px = x(pd(i.cierre));
    let lane = 0; while (placed.some(p => p.l === lane && Math.abs(p.x - px) < gap)) lane++;
    placed.push({x: px, l: lane});
    const top = 26 + (lane % 5) * 15;
    h += `<button class="dot${days(i.cierre) <= 30 ? ' soon' : ''}" style="left:${x(pd(i.cierre))}%;top:${top}px;--c:${col(i.tipo)};--i:${k}" data-id="${esc(i.id)}" aria-label="${esc(i.revista)}: cierra el ${esc(fmt(i.cierre))}"></button>`;
  });
  tl.innerHTML = h;
  const tip = $('#tip');
  const show = b => { const i = data.items.find(z => z.id === b.dataset.id); tip.innerHTML = `<b>${esc(i.revista.split(/[.:(]/)[0].trim())} · ${pd(i.cierre).getDate()} ${MES[pd(i.cierre).getMonth()]}${i.lengua && i.lengua !== 'es' ? ' · ' + LENG[i.lengua] : ''}</b>${esc(i.resumen || '')}`; tip.style.left = Math.min(Math.max(parseFloat(b.style.left), 18), 82) + '%'; tip.style.display = 'block'; };
  tl.onpointerover = e => { const b = e.target.closest('.dot'); if (b) show(b); };
  tl.onpointerout = () => tip.style.display = 'none';
  tl.onfocusin = e => { const b = e.target.closest('.dot'); if (b) show(b); };
  tl.onfocusout = () => tip.style.display = 'none';
  tl.onclick = e => { const b = e.target.closest('.dot'); if (b) jump(b.dataset.id); };
  $('#legend').innerHTML = Object.entries(TIPOS).filter(([k]) => k !== 'todos').map(([k,[l]]) => `<span style="--c:${col(k)}">${l}</span>`).join('');
}

/* ---------- rail ---------- */
function rail() {
  const v = vivos().filter(i => i.cierre && days(i.cierre) <= 30).sort((a,b) => a.cierre < b.cierre ? -1 : 1);
  $('#rail').innerHTML = v.length ? v.map(i => {
    const n = days(i.cierre);
    return `<a class="rc" href="#c-${esc(i.id)}" data-id="${esc(i.id)}" style="--c:${col(i.tipo)}"><span class="big">${n === 0 ? 'Hoy' : n}</span><small>${n === 0 ? 'cierra hoy' : n === 1 ? 'día · ' + fmt(i.cierre) : 'días · ' + fmt(i.cierre)}</small><span class="rv">${esc(i.revista)}</span><small>${esc(TIPOS[i.tipo][0])} · ${esc(i.pais)}${i.lengua && i.lengua !== 'es' ? ' · <b class="rl">' + LENG[i.lengua] + '</b>' : ''}</small><span class="rs">${esc(i.resumen || '')}</span></a>`;
  }).join('') : '<p class="empty-rail">Nada cierra en los próximos 30 días.</p>';
  $('#rail').onclick = e => { const a = e.target.closest('.rc'); if (a) { e.preventDefault(); jump(a.dataset.id); } };
  document.querySelectorAll('.arr').forEach(b => b.onclick = () => $('#rail').scrollBy({left: +b.dataset.dir * 320, behavior: 'smooth'}));
}

/* ---------- filters ---------- */
function controls() {
  const v = vivos(), cnt = t => t === 'todos' ? v.length : v.filter(i => i.tipo === t).length;
  $('#tipos').innerHTML = Object.entries(TIPOS).filter(([k]) => cnt(k) > 0).map(([k,[l]]) => `<button class="chip" data-t="${k}" aria-pressed="${st.tipo === k}">${k !== 'todos' ? `<i style="--c:${col(k)}"></i>` : ''}${l} <em>${cnt(k)}</em></button>`).join('');
  const order = ['Argentina','América Latina','España y Europa','Hispanismo internacional','Brasil y Portugal','Otras lenguas','En inglés'];
  const regs = [...new Set(data.items.map(i => i.region))].sort((a,b) => (order.indexOf(a)+99) % 99 - (order.indexOf(b)+99) % 99);
  $('#reg').innerHTML = '<option value="">Todas las regiones</option>' + regs.map(r => `<option>${esc(r)}</option>`).join('');
  const areas = [...new Set(data.items.flatMap(i => i.areas))].sort((a,b) => a.localeCompare(b, 'es'));
  $('#area').innerHTML = '<option value="">Todas las áreas</option>' + areas.map(r => `<option>${esc(r)}</option>`).join('');
  $('#tipos').onclick = e => { const b = e.target.closest('.chip'); if (b) { st.tipo = b.dataset.t; sync(); render(); } };
  $('#q').oninput = e => { st.q = e.target.value; store(); render(); };
  const ls = Object.keys(LENG).filter(k => v.some(i => (i.lengua || 'es') === k));
  $('#leng').innerHTML = '<option value="">Todas las lenguas</option>' + ls.map(k => `<option value="${k}">${LENG[k]} (${v.filter(i => (i.lengua || 'es') === k).length})</option>`).join('');
  $('#leng').onchange = e => { st.leng = e.target.value; store(); render(); };
  $('#reg').onchange = e => { st.reg = e.target.value; store(); render(); };
  $('#area').onchange = e => { st.area = e.target.value; store(); render(); };
  $('#orden').onchange = e => { st.orden = e.target.value; store(); render(); };
  $('#saved').onclick = () => { st.saved = !st.saved; sync(); render(); };
  sync();
}
function sync() {
  document.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === st.tipo));
  $('#q').value = st.q; $('#reg').value = st.reg; $('#area').value = st.area; $('#leng').value = st.leng; $('#orden').value = st.orden;
  $('#saved').setAttribute('aria-pressed', st.saved); $('#savedn').textContent = saved.size ? `(${saved.size})` : '';
  store();
}

/* ---------- cards ---------- */
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function card(i) {
  let d, meter = '';
  if (i.cierre) {
    const n = days(i.cierre), dd = pd(i.cierre), pct = Math.max(4, Math.min(100, 100 - n / 180 * 100));
    d = `<div><div class="date"><span class="dd">${dd.getDate()}</span><span class="dm">${MES[dd.getMonth()]} ${dd.getFullYear()}</span></div>
      <span class="left${n <= 30 ? ' soon' : ''}">${n === 0 ? 'Cierra hoy' : n === 1 ? 'Falta 1 día' : 'Faltan ' + n + ' días'}</span></div>`;
    meter = `<div class="meter" title="Cercanía del cierre"><i style="width:${pct}%"></i></div>`;
  } else d = `<div class="perm">${esc(i.cierreNota ? i.cierreNota[0].toUpperCase() + i.cierreNota.slice(1) : 'Sin fecha de cierre')}</div>`;
  const on = saved.has(i.id);
  return `<article class="card" id="c-${esc(i.id)}" style="--c:${col(i.tipo)}">
  <div class="ctop">${d}<button class="star" data-star="${esc(i.id)}" aria-pressed="${on}" aria-label="Guardar">${on ? '★' : '☆'}</button></div>${meter}
  <div class="tags"><span class="pill typ">${esc(TIPOS[i.tipo]?.[0] || i.tipo)}</span>${lang(i)}${isNew(i) ? '<span class="pill new">Nueva</span>' : ''}${i.fuente === 'buscador' ? '<span class="pill chk">a confirmar</span>' : ''}${i.region !== 'En inglés' ? `<span class="pill">${esc(i.region)}</span>` : ''}${i.areas.map(a => `<span class="pill">${esc(a)}</span>`).join('')}</div>
  <h3>${esc(i.revista)}</h3>
  <p class="ttl">${esc(i.titulo)}</p>
  ${i.desc ? `<p class="desc">${esc(i.desc)}</p>` : ''}
  ${i.resumen ? `<p class="cond"><b>Condiciones</b>${esc(i.resumen)}</p>` : ''}
  <details><summary>Requisitos, referato y envío</summary><dl class="f">
    <dt>Institución</dt><dd>${esc(i.institucion)} · ${esc(i.pais)}</dd>
    <dt>Cierre</dt><dd>${i.cierre ? esc(fmt(i.cierre)) + (i.cierreNota ? ' (' + esc(i.cierreNota) + ')' : '') : esc(i.cierreNota || 'Sin fecha')}</dd>
    <dt>Referato</dt><dd>${esc(i.referato)}</dd><dt>Indexación</dt><dd>${esc(i.indexacion)}</dd>
    <dt>Idiomas</dt><dd>${esc(i.idiomas)}</dd><dt>Requisitos</dt><dd>${esc(i.requisitos)}</dd>
    <dt>${i.tipo === 'congreso' ? 'Fechas' : 'Publicación'}</dt><dd>${esc(i.publicacion)}</dd><dt>Envío</dt><dd>${esc(i.envio)}</dd>
  </dl></details>
  <div class="acts"><a class="btn" href="${esc(i.url)}" target="_blank" rel="noopener" title="Ver la convocatoria original">Abrir ↗</a>
  ${i.cierre ? `<button class="ab" data-ics="${esc(i.id)}">+ Calendario</button><a class="ab" target="_blank" rel="noopener" href="${esc(gcal(i))}" title="Agregar a Google Calendar">Google</a>` : ''}
  <button class="ab" data-share="${esc(i.id)}">Compartir</button></div>
</article>`;
}
function render() {
  const q = norm(st.q);
  let v = vivos().filter(i => (st.tipo === 'todos' || i.tipo === st.tipo) && (!st.reg || i.region === st.reg) && (!st.area || i.areas.includes(st.area)) && (!st.leng || (i.lengua || 'es') === st.leng) && (!st.saved || saved.has(i.id))
    && (!q || norm([i.revista, i.titulo, i.desc, i.resumen, i.pais, i.institucion, i.areas.join(' '), i.idiomas, LENG[i.lengua] || '', TIPOS[i.tipo]?.[0]].join(' ')).includes(q)));
  const k = i => i.cierre || '9999';
  if (st.orden === 'cierre') v.sort((a,b) => k(a) < k(b) ? -1 : k(a) > k(b) ? 1 : a.revista.localeCompare(b.revista, 'es'));
  if (st.orden === 'nuevas') v.sort((a,b) => (b.alta || '').localeCompare(a.alta || '') || (k(a) < k(b) ? -1 : 1));
  if (st.orden === 'az') v.sort((a,b) => a.revista.localeCompare(b.revista, 'es'));
  $('#count').textContent = `${v.length} ${v.length === 1 ? 'convocatoria' : 'convocatorias'}${st.saved ? ' guardadas' : ''}`;
  $('#grid').innerHTML = v.length ? v.map(card).join('') : `<div class="none">${st.saved ? 'Todavía no guardaste convocatorias. Tocá ☆ en una tarjeta.' : 'No hay convocatorias con estos filtros.'}<br><br><button class="ab" id="clear">Limpiar filtros</button></div>`;
  const c = $('#clear'); if (c) c.onclick = () => { st = {...st, tipo:'todos', q:'', reg:'', area:'', leng:'', saved:false}; sync(); render(); };
}
window.clJump = id => jump(id);
function jump(id) {
  let el = document.getElementById('c-' + id);
  if (!el) { st = {...st, tipo:'todos', q:'', reg:'', area:'', leng:'', saved:false}; sync(); render(); el = document.getElementById('c-' + id); }
  if (!el) return;
  history.replaceState(null, '', '#c-' + id);
  el.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center'});
  el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
}

/* ---------- actions ---------- */
function gcal(i) {
  const d = pd(i.cierre), n = new Date(d); n.setDate(n.getDate() + 1);
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Cierre: ' + i.revista) + '&dates=' + ymd(d) + '/' + ymd(n) + '&details=' + encodeURIComponent(i.titulo + '\n' + i.url);
}
function ics(i) {
  const d = pd(i.cierre), n = new Date(d); n.setDate(n.getDate() + 1);
  const e = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const body = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Convocatorias de Letras//ES','BEGIN:VEVENT',
    'UID:' + i.id + '@convocatorias-letras', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z',
    'DTSTART;VALUE=DATE:' + ymd(d), 'DTEND;VALUE=DATE:' + ymd(n), 'SUMMARY:' + e('Cierre: ' + i.revista), 'DESCRIPTION:' + e(i.titulo + '\n' + i.url), 'URL:' + i.url,
    'BEGIN:VALARM','TRIGGER:-P7D','ACTION:DISPLAY','DESCRIPTION:' + e('Falta una semana: ' + i.revista),'END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([body], {type: 'text/calendar'}));
  a.download = i.id + '.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Evento descargado, con aviso una semana antes');
}
async function share(i) {
  const url = location.origin + location.pathname + '#c-' + i.id;
  const text = `${i.revista}: ${i.titulo}${i.cierre ? ' · cierra el ' + fmt(i.cierre) : ''}`;
  if (navigator.share) { try { await navigator.share({title: i.revista, text, url}); return; } catch(e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text + '\n' + url); toast('Enlace copiado'); }
  catch(e) { window.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), '_blank'); }
}
$('#grid').addEventListener('click', e => {
  const s = e.target.closest('[data-star]'), c = e.target.closest('[data-ics]'), sh = e.target.closest('[data-share]');
  const find = id => data.items.find(z => z.id === id);
  if (s) { const id = s.dataset.star; saved.has(id) ? saved.delete(id) : saved.add(id); s.setAttribute('aria-pressed', saved.has(id)); s.textContent = saved.has(id) ? '★' : '☆'; sync(); toast(saved.has(id) ? 'Guardada en este navegador' : 'Quitada de guardadas'); if (st.saved) render(); }
  if (c) ics(find(c.dataset.ics));
  if (sh) share(find(sh.dataset.share));
});

/* ---------- newsletter + suggest ---------- */
function extras() {
  const feed = (cfg.sitio || (location.origin + location.pathname)).replace(/\/?$/, '/') + 'ediciones.xml';
  const svc = cfg.emailServicio || 'https://blogtrottr.com/';
  $('#subbox').innerHTML = `<ol>
      <li>Copiá la dirección de las ediciones semanales.</li>
      <li>En Blogtrottr pegala, escribí tu email y elegí cualquier frecuencia: hay un solo envío por semana.</li>
      <li>Confirmá desde el correo que te llega. Listo: un mail por semana.</li></ol>
    <div class="feedrow"><label class="vh" for="feedurl">Dirección de las ediciones</label><input id="feedurl" readonly value="${esc(feed)}"><button class="ab" id="copyfeed">Copiar</button></div>
    <button class="btn" id="gosub">Copiar y abrir Blogtrottr ↗</button>
    <p class="alt">Otras formas: <a href="https://feedly.com/i/subscription/feed/${encodeURIComponent(feed)}" target="_blank" rel="noopener">Feedly</a> · <a href="https://www.inoreader.com/?add_feed=${encodeURIComponent(feed)}" target="_blank" rel="noopener">Inoreader</a> · <a href="ediciones.xml">RSS</a></p>`;
  const copy = async () => { try { await navigator.clipboard.writeText(feed); toast('Dirección copiada'); } catch(e) { $('#feedurl').select(); toast('Seleccionada: copiala con Ctrl+C'); } };
  $('#copyfeed').onclick = copy;
  $('#gosub').onclick = async () => { await copy(); window.open(svc, '_blank', 'noopener'); };
  const sg = $('#suggest');
  if (cfg.sugerir) sg.href = cfg.sugerir; else sg.style.display = 'none';
}

Promise.all([
  fetch('data/convocatorias.json', {cache: 'no-cache'}).then(r => { if (!r.ok) throw 0; return r.json(); }),
  fetch('data/config.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : {}).catch(() => ({}))
]).then(([d, c]) => {
  data = d; cfg = c;
  hero(); timeline(); rail(); controls(); render(); extras();
  if (location.hash.startsWith('#c-')) setTimeout(() => jump(location.hash.slice(3)), 300);
  let w = innerWidth; addEventListener('resize', () => { if (Math.abs(innerWidth - w) > 80) { w = innerWidth; timeline(); } });
}).catch(() => { $('#count').textContent = 'No se pudieron cargar las convocatorias. Recargá la página.'; });
}
