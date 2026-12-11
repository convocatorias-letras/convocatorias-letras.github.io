/* Folio: asistente que propone convocatorias, eventos y revistas según intereses.
   Funciona solo en el navegador: busca coincidencias en data/convocatorias.json y
   data/revistas.json. No usa IA ni envía a ningún lado lo que se escribe. */
(() => {
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ]+/g, ' ').trim();
const MES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const LENG = {pt:'En portugués', en:'En inglés', fr:'En francés', it:'En italiano', otra:'Otra lengua'};
const TIPO = {dossier:['Dossier','--t-dossier'], permanente:['Recepción permanente','--t-permanente'], resenas:['Reseñas','--t-resenas'], volumen:['Libro o capítulo','--t-volumen'], congreso:['Congreso o jornada','--t-congreso'], beca:['Beca','--t-beca'], premio:['Premio académico','--t-premio']};
const KEY = 'cl-folio';

/* Campos de interés: etiqueta visible, términos que los detectan y áreas del sitio que les corresponden. */
const CAMPOS = [
  {l:'Poesía', t:['poesia','poetica','poeticas','poeta','poetas','poemas','poema','lirica','verso'], a:['Poesía']},
  {l:'Teatro', t:['teatro','teatral','teatrales','drama','dramaturgia','dramatico','escena','escenico','artes escenicas','performance'], a:['Teatro']},
  {l:'Narrativa', t:['narrativa','narrativas','novela','novelas','cuento','cuentos','relato','relatos','minificcion','microrrelato','narrador'], a:['Narrativa contemporánea']},
  {l:'Literatura argentina', t:['argentina','argentino','argentinas','argentinos','rioplatense','gauchesca','borges','cortazar','sarmiento'], a:['Argentina'], r:['Argentina']},
  {l:'Latinoamericana', t:['latinoamerica','latinoamericana','latinoamericano','latinoamericanas','america latina','hispanoamericana','hispanoamericano','caribe','caribena','mexicana','chilena','peruana','colombiana','cubana','uruguaya'], a:['Latinoamericana'], r:['América Latina']},
  {l:'Española', t:['espanola','espanol peninsular','literatura espanola','peninsular','hispanica','hispanismo','hispanistas'], a:['Española']},
  {l:'Siglo de Oro', t:['siglo de oro','aurisecular','aureo','barroco','renacimiento','cervantes','quijote','lope','calderon','gongora','quevedo','comedia nueva','teatro clasico'], a:['Española'], sub:1},
  {l:'Medieval', t:['medieval','medievales','edad media','romancero','cantar','juglaria','poesia cancioneril','cancionero'], a:['Española','Clásica'], sub:1},
  {l:'Siglo XIX', t:['siglo xix','decimononico','romanticismo','romantica','realismo','naturalismo','modernismo','ilustracion'], a:[]},
  {l:'Género y feminismos', t:['genero','feminismo','feminismos','feminista','mujeres','escritoras','queer','disidencias','diversidad sexual','lgbt','masculinidades','sexualidad'], a:['Género y feminismos']},
  {l:'Traducción', t:['traduccion','traducciones','traductologia','traductor','traductores','traducir','autotraduccion'], a:['Traducción']},
  {l:'Infancia y juventud', t:['infantil','infantiles','juvenil','juveniles','infancia','infancias','lij','ninez','adolescencia','album ilustrado'], a:['Infantil y juvenil']},
  {l:'Fantástico y terror', t:['fantastico','fantastica','fantasticos','terror','horror','gotico','gotica','ciencia ficcion','especulativa','weird','monstruo','monstruos','vampiro'], a:['Terror y fantástico']},
  {l:'Teoría y crítica', t:['teoria','teoria literaria','critica literaria','critica','hermeneutica','semiotica','narratologia','retorica','estetica','metodologia'], a:['Teoría y crítica']},
  {l:'Comparada', t:['comparada','comparadas','comparatismo','comparatista','comparatistas','poscolonial','decolonial','transatlantico','mundial','world literature','intertextualidad'], a:['Comparada y poscolonial']},
  {l:'Ecocrítica', t:['ecocritica','ecologia','ecologico','naturaleza','ambiente','ambiental','antropoceno','animal','animales','paisaje','extractivismo'], a:['Ecocrítica']},
  {l:'Literatura y otras artes', t:['cine','audiovisual','cinematografico','film','pelicula','series','comic','historieta','novela grafica','musica','artes visuales','fotografia','intermedialidad','videojuegos'], a:['Literatura y otras artes']},
  {l:'Edición y libro', t:['edicion','editorial','editoriales','libro','libros','lectura','lectores','circulacion','mercado editorial','archivo','archivos','manuscrito','manuscritos','bibliografia','edicion critica','ecdotica','filologia'], a:['Edición y circulación']},
  {l:'Clásicas', t:['clasica','clasicas','grecolatina','griego','griega','latin','latina antigua','antiguedad','homero','tragedia griega','mitologia'], a:['Clásica']},
  {l:'Humanidades digitales', t:['digital','digitales','humanidades digitales','electronica','internet','redes sociales','inteligencia artificial'], a:['Humanidades digitales']},
  {l:'Inglesa y norteamericana', t:['inglesa','ingles','anglofona','norteamericana','estadounidense','shakespeare','britanica'], a:['Inglesa y norteamericana']},
  {l:'Francesa', t:['francesa','frances','francofona','francofonia'], a:['Francesa']},
  {l:'Italiana', t:['italiana','italiano','italianistica','dante'], a:['Italiana']},
  {l:'Brasileña y portuguesa', t:['brasilena','brasileira','brasil','portuguesa','lusofona','lusofonas'], a:['Brasileña'], r:['Brasil y Portugal']},
  {l:'Oralidad y cultura popular', t:['oralidad','oral','popular','populares','folclore','folklore','tradicion oral','cancion','canciones','literatura popular'], a:[]},
  {l:'Didáctica', t:['didactica','ensenanza','educacion','escuela','aula','formacion docente','alfabetizacion','escritura academica'], a:[]},
  {l:'Memoria y política', t:['memoria','dictadura','violencia','exilio','migracion','migraciones','politica','testimonio','derechos humanos','frontera','fronteras'], a:[]},
];
const SUG = ['Poesía','Teatro','Narrativa','Literatura argentina','Latinoamericana','Siglo de Oro','Medieval','Género y feminismos','Traducción','Infancia y juventud','Fantástico y terror','Teoría y crítica','Comparada','Ecocrítica','Literatura y otras artes','Clásicas'];
const STOP = new Set(norm(`a al algo ante antes como con contra cual cuando de del desde donde dos e el ella ellas ellos en entre era es esa ese eso esta este esto estos estas fue ha hacia hasta hay la las le les lo los mas me mi mis muy ni no nos o otra otro para pero poco por que quiero quisiera se sea ser si sin sobre su sus tambien te tengo toda todo todos tu un una uno unos unas y ya yo
  investigo investigacion investigar investigando trabajo trabajando estudio estudios estudiando estudiar interesa interesan intereses me interesa campo campos area areas tema temas linea lineas tesis doctorado doctoral maestria
  literatura literaturas literario literaria literarios literarias letras texto textos autor autores autora autoras obra obras publicar publicacion revista revistas congreso congresos evento eventos convocatoria convocatorias busco buscar algo cosas sobre acerca relacionado relacionados vinculado siglo xx xxi`).split(' '));

let conv = [], revs = [], ready = null, onlyEs = false, opened = false, lastFocus = null;
try { onlyEs = !!JSON.parse(localStorage.getItem(KEY) || '{}').es; } catch(e) {}
const saveSt = o => { try { localStorage.setItem(KEY, JSON.stringify({...JSON.parse(localStorage.getItem(KEY) || '{}'), ...o})); } catch(e) {} };
const loadSt = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch(e) { return {}; } };

const t0 = new Date(), today = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate());
const pd = s => { const [a,b,c] = s.split('-').map(Number); return new Date(a, b-1, c); };
const days = s => Math.round((pd(s) - today) / 864e5);

/* ---------- datos ---------- */
function load() {
  if (ready) return ready;
  const j = u => fetch(u, {cache:'no-cache'}).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
  ready = Promise.all([j('data/convocatorias.json'), j('data/revistas.json').catch(() => ({revistas:[]}))]).then(([c, r]) => {
    conv = c.items.filter(i => !i.cierre || days(i.cierre) >= 0).map(i => ({...i, _k:'conv', _txt: norm([i.revista, i.titulo, i.desc, i.institucion, i.pais, (i.areas||[]).join(' ')].join(' ')), _ar: i.areas || []}));
    revs = (r.revistas || []).map(i => ({...i, _k:'rev', _txt: norm([i.nombre, i.institucion, i.pais, (i.temas||[]).join(' '), (i.areas||[]).join(' ')].join(' ')), _ar: i.areas || []}));
  });
  return ready;
}

/* ---------- comprensión del pedido ---------- */
const hasTerm = (txt, term) => (' ' + txt + ' ').includes(' ' + term + ' ');
function parse(raw) {
  const n = norm(raw);
  const campos = CAMPOS.filter(c => c.t.some(t => hasTerm(n, t)) || hasTerm(n, norm(c.l)));
  const used = new Set(campos.flatMap(c => c.t.filter(t => hasTerm(n, t)).flatMap(t => t.split(' '))));
  const libres = [...new Set(n.split(' ').filter(w => w.length >= 4 && !STOP.has(w) && !used.has(w) && !/^\d+$/.test(w)))].slice(0, 8);
  return {n, campos, libres};
}
const stem = w => w.length > 6 ? w.slice(0, w.length - 2) : w.length > 4 ? w.slice(0, w.length - 1) : w;
const hitFree = (txt, w) => new RegExp('(^| )' + stem(w).replace(/[^a-z0-9ñ]/g, '')).test(txt);

function score(it, q) {
  let s = 0; const why = new Set();
  for (const c of q.campos) {
    let h = 0; const term = c.t.some(t => hasTerm(it._txt, t)) || hasTerm(it._txt, norm(c.l));
    if (term) h += 3;
    if ((!c.sub || term) && c.a.some(a => it._ar.includes(a))) h += c.sub ? 1 : 4;
    if (c.r && c.r.includes(it.region)) h += 1.5;
    if (h) { s += h; why.add(c.l); }
  }
  for (const w of q.libres) if (hitFree(it._txt, w)) { s += 2.5; why.add(w); }
  if (!s) return null;
  if (why.size > 1) s += 3 * (why.size - 1);
  if ((it.lengua || 'es') === 'es') s += .5;
  return {it, s, why:[...why]};
}
function rank(list, q, k) {
  return list.map(i => score(i, q)).filter(Boolean).filter(r => !onlyEs || (r.it.lengua || 'es') === 'es')
    .sort((a, b) => b.s - a.s || (a.it.cierre || '9999') .localeCompare(b.it.cierre || '9999')).slice(0, k);
}

/* ---------- vistas ---------- */
const langTag = l => l && l !== 'es' ? `<span class="fo-lang${l === 'en' ? ' en' : ''}">${LENG[l] || 'Otra lengua'}</span>` : '';
const whyTag = w => w.length ? `<span class="fo-why">${w.slice(0, 3).map(x => `<em>${esc(x)}</em>`).join('')}</span>` : '';
function cierre(i) {
  if (!i.cierre) return 'Sin fecha de cierre';
  const d = days(i.cierre), f = pd(i.cierre), t = `${f.getDate()} ${MES[f.getMonth()]} ${f.getFullYear()}`;
  return d <= 14 ? `<span class="fo-soon">Cierra ${d === 0 ? 'hoy' : d === 1 ? 'mañana' : 'en ' + d + ' días'}</span> · ${t}` : 'Cierra el ' + t;
}
function convItem({it, why}) {
  const [tl, tv] = TIPO[it.tipo] || ['Convocatoria', '--t-premio'];
  return `<div class="fo-it" style="--c:var(${tv})"><b>${esc(it.revista)}</b>${it.titulo && it.titulo !== it.revista ? `<span class="fo-m">${esc(it.titulo.length > 110 ? it.titulo.slice(0, 108) + '…' : it.titulo)}</span>` : ''}<span class="fo-m">${esc(tl)} · ${esc(it.pais || '')}${langTag(it.lengua)}</span><span class="fo-m">${cierre(it)}</span>${whyTag(why)}
    <div class="fo-acts"><button type="button" data-jump="${esc(it.id)}">Ver ficha</button><a href="${esc(it.url)}" target="_blank" rel="noopener">Abrir ↗</a></div></div>`;
}
function revItem({it, why}) {
  const rec = it.recepcion === 'permanente' ? 'Recibe artículos todo el año' : it.recepcion === 'por convocatoria' ? 'Recibe por convocatorias' : '';
  return `<div class="fo-it" style="--c:var(--t-permanente)"><b>${esc(it.nombre)}</b><span class="fo-m">${esc(it.institucion)} · ${esc(it.pais)}${langTag(it.lengua)}</span>${rec ? `<span class="fo-m">${rec}</span>` : ''}${whyTag(why)}
    <div class="fo-acts"><a href="${esc(it.envios || it.url)}" target="_blank" rel="noopener">${it.envios ? 'Normas de envío ↗' : 'Ver revista ↗'}</a>${it.envios && it.url !== it.envios ? `<a href="${esc(it.url)}" target="_blank" rel="noopener">Revista ↗</a>` : ''}</div></div>`;
}
function section(title, items, fn, show = 3) {
  if (!items.length) return '';
  const head = items.slice(0, show).map(fn).join(''), rest = items.slice(show).map(fn).join('');
  return `<div class="fo-sec"><h4>${title} <span>(${items.length})</span></h4>${head}${rest ? `<div hidden>${rest}</div><button type="button" class="fo-more">Ver ${items.length - show} más</button>` : ''}</div>`;
}
const lista = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1];

function answer(raw) {
  const q = parse(raw), n = q.n;
  if (!n) return '<p>Escribime un tema, un período, un autor o un género y te propongo dónde publicar.</p>';
  if (/^(hola|buenas|buen dia|buenos dias|buenas tardes|buenas noches|hey|que tal)( .*)?$/.test(n) && !q.campos.length && q.libres.every(w => /^(hola|buenas|tardes|noches|dias)$/.test(w)))
    return '<p>¡Hola! Contame qué investigás: un tema, un período, un autor, un género. Por ejemplo: <em>poesía argentina y género</em> o <em>teatro del Siglo de Oro</em>.</p>';
  if (/^(gracias|muchas gracias|genial|buenisimo|perfecto|ok|dale)( .*)?$/.test(n) && !q.campos.length)
    return '<p>¡De nada! Si querés, probá con otro tema o sumá uno más para afinar.</p>';
  if (/^(ayuda|como funciona|que haces|que sos|quien sos)/.test(n))
    return '<p>Soy Folio. Busco coincidencias entre lo que me contás y las convocatorias abiertas del sitio, los congresos y un catálogo de revistas académicas. Escribí tus temas o tocá un campo de abajo.</p><p>No uso inteligencia artificial y no envío lo que escribís a ningún lado: todo pasa en tu navegador, que solo recuerda tu última búsqueda.</p>';

  const c = rank(conv.filter(i => i.tipo !== 'congreso'), q, 12), e = rank(conv.filter(i => i.tipo === 'congreso'), q, 8), r = rank(revs, q, 10);
  const temas = [...q.campos.map(x => x.l.toLowerCase()), ...q.libres.filter(w => !c.concat(e, r).every(x => !x.why.includes(w)))];
  if (!c.length && !e.length && !r.length) {
    const gen = revs.filter(x => (x.areas || []).includes('Teoría y crítica') && (x.lengua || 'es') === 'es').slice(0, 3).map(it => ({it, why:[]}));
    return `<p>No encontré coincidencias directas para «${esc(raw.trim().slice(0, 80))}». Probá con un término más amplio (por ejemplo <em>narrativa</em>, <em>poesía</em> o <em>teoría</em>) o tocá uno de los campos de abajo.</p>${section('Revistas de temática amplia', gen, revItem, 3)}`;
  }
  const tot = c.length + e.length + r.length;
  const intro = `<p>Para <b>${esc(lista(temas.length ? temas : [raw.trim().slice(0, 60)]))}</b> encontré ${tot} propuesta${tot === 1 ? '' : 's'}${onlyEs ? ', solo en español' : ''}. Primero lo que mejor coincide:</p>`;
  const tip = q.campos.length + q.libres.length < 2 ? '<p class="fo-m">Sumá otro tema (un período, un autor, un enfoque) para afinar.</p>' : '';
  return intro + section('Convocatorias abiertas', c, convItem) + section('Congresos y jornadas', e, convItem) + section('Revistas', r, revItem) + tip;
}

/* ---------- interfaz ---------- */
const GHOST = (eyes = true) => `<svg viewBox="0 0 64 72" aria-hidden="true" focusable="false">
  <defs><path id="fo-b" d="M8 14a6 6 0 0 1 6-6h34a6 6 0 0 1 6 6v46c-2.5 4.5-9 4.5-11.5 0c-2.5 4.5-9 4.5-11.5 0c-2.5 4.5-9 4.5-11.5 0c-2.5 4.5-9 4.5-11.5 0z"/></defs>
  <use href="#fo-b" transform="translate(4 2)" fill="#e4e4e1"/>
  <path d="M57 16v40M59 18v36" stroke="#bdbdb9" stroke-width=".8"/>
  <use href="#fo-b" fill="#151515" stroke="#fff" stroke-opacity=".22" stroke-width="1"/>
  <path d="M15 9v52" stroke="#fff" stroke-opacity=".1" stroke-width="2"/>
  <path d="M39 2h7v15l-3.5-3-3.5 3z" fill="#d0112b"/>
  ${eyes ? `<g class="fo-eye" fill="#fff"><ellipse cx="26" cy="31" rx="3.3" ry="4.3"/><ellipse cx="40" cy="31" rx="3.3" ry="4.3"/></g>
  <circle cx="21" cy="39" r="2.4" fill="#d0112b" opacity=".55"/><circle cx="45" cy="39" r="2.4" fill="#d0112b" opacity=".55"/>
  <path d="M29.5 40q3.5 3 7 0" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/>` : ''}
  <path d="M20 50h16M20 54h10" stroke="#fff" stroke-opacity=".18" stroke-width="1.6" stroke-linecap="round"/>
</svg>`;

function build() {
  const btn = document.createElement('button');
  btn.className = 'fo-btn'; btn.type = 'button'; btn.id = 'fo-btn';
  btn.setAttribute('aria-label', 'Abrir Folio, el asistente que propone dónde publicar'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'fo-panel');
  btn.innerHTML = GHOST();
  const hint = document.createElement('div');
  hint.className = 'fo-hint'; hint.id = 'fo-hint';
  hint.innerHTML = 'Contame qué investigás y te digo dónde publicar.<button type="button" aria-label="Cerrar aviso">×</button>';
  const p = document.createElement('section');
  p.className = 'fo-panel'; p.id = 'fo-panel'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Folio, asistente de convocatorias'); p.setAttribute('aria-modal', 'false');
  p.innerHTML = `<div class="fo-head">${GHOST()}<div><b>Folio</b><small>Te propone dónde publicar</small></div><button type="button" class="fo-reset" id="fo-reset">Empezar de nuevo</button><button type="button" class="fo-x" id="fo-x" aria-label="Cerrar">×</button></div>
    <div class="fo-log" id="fo-log" role="log" aria-live="polite"></div>
    <div class="fo-foot">
      <div class="fo-chips" id="fo-chips" role="group" aria-label="Campos sugeridos">${SUG.map(s => `<button type="button" class="fo-chip">${esc(s)}</button>`).join('')}</div>
      <form class="fo-form" id="fo-form"><label class="vh" for="fo-in">Tus intereses o campos de investigación</label><input id="fo-in" autocomplete="off" maxlength="300" placeholder="Ej.: poesía argentina, género, siglo XX"><button type="submit">Buscar</button></form>
      <div class="fo-opts"><label><input type="checkbox" id="fo-es"${onlyEs ? ' checked' : ''}> Solo en español</label><span>Sin IA · todo queda en tu navegador</span></div>
    </div>`;
  document.body.append(btn, hint, p);

  const log = p.querySelector('#fo-log'), inp = p.querySelector('#fo-in');
  const say = (html, me = false) => { const d = document.createElement('div'); d.className = 'fo-msg ' + (me ? 'fo-me' : 'fo-bot'); d.innerHTML = html; log.append(d); log.scrollTop = log.scrollHeight; return d; };
  const greet = () => {
    log.innerHTML = '';
    const last = loadSt().ult;
    say(`<p>¡Hola! Soy <b>Folio</b>. Contame qué investigás —un tema, un período, un autor, un género— y te propongo <b>convocatorias abiertas, congresos y revistas</b> donde podrías publicar.</p>${last ? `<p>La última vez buscaste <a href="#" data-again="${esc(last)}">${esc(last)}</a>.</p>` : '<p>Escribilo abajo o tocá uno o más campos.</p>'}`);
  };
  const ask = async raw => {
    raw = String(raw).trim().slice(0, 300); if (!raw) { inp.focus(); return; }
    say(esc(raw), true);
    const w = say('<span class="fo-typing" aria-label="Buscando"><i></i><i></i><i></i></span>');
    try { await load(); } catch(e) { w.innerHTML = '<p>No pude cargar los datos. Recargá la página y probá de nuevo.</p>'; return; }
    await new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 350));
    w.innerHTML = answer(raw);
    saveSt({ult: raw});
    w.scrollIntoView({block: 'start', behavior: 'auto'});
  };
  const open = () => {
    if (opened) return; opened = true; lastFocus = document.activeElement;
    p.classList.add('on'); btn.setAttribute('aria-expanded', 'true'); hint.classList.remove('on'); saveSt({visto: 1});
    if (!log.children.length) greet();
    load().catch(() => {});
    setTimeout(() => inp.focus(), 60);
  };
  const close = () => {
    if (!opened) return; opened = false;
    p.classList.remove('on'); btn.setAttribute('aria-expanded', 'false');
    (lastFocus && lastFocus !== document.body ? lastFocus : btn).focus();
  };
  btn.onclick = open; p.querySelector('#fo-x').onclick = close;
  p.querySelector('#fo-reset').onclick = () => { greet(); p.querySelectorAll('.fo-chip.fo-on').forEach(c => c.classList.remove('fo-on')); inp.value = ''; inp.focus(); };
  hint.querySelector('button').onclick = () => { hint.classList.remove('on'); saveSt({visto: 1}); };
  p.querySelector('#fo-form').onsubmit = e => { e.preventDefault(); const v = inp.value; inp.value = ''; p.querySelectorAll('.fo-chip.fo-on').forEach(c => c.classList.remove('fo-on')); ask(v); };
  p.querySelector('#fo-chips').onclick = e => {
    const c = e.target.closest('.fo-chip'); if (!c) return;
    c.classList.toggle('fo-on');
    const sel = [...p.querySelectorAll('.fo-chip.fo-on')].map(x => x.textContent);
    const free = inp.value.split(',').map(s => s.trim()).filter(s => s && !SUG.includes(s));
    inp.value = [...sel, ...free].join(', ');
    inp.focus();
  };
  p.querySelector('#fo-es').onchange = e => { onlyEs = e.target.checked; saveSt({es: onlyEs}); const last = loadSt().ult; if (last && log.querySelector('.fo-sec, .fo-me')) ask(last); };
  log.onclick = e => {
    const m = e.target.closest('.fo-more'); if (m) { m.previousElementSibling.hidden = false; m.remove(); return; }
    const a = e.target.closest('[data-again]'); if (a) { e.preventDefault(); ask(a.dataset.again); return; }
    const j = e.target.closest('[data-jump]');
    if (j) { if (typeof window.clJump === 'function') { if (innerWidth < 600) close(); window.clJump(j.dataset.jump); } else location.hash = 'c-' + j.dataset.jump; }
  };
  p.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && opened) close(); });
  if (!loadSt().visto) setTimeout(() => { if (!opened) hint.classList.add('on'); }, 4000);
}

/* Para pruebas automáticas: expone la lógica sin la interfaz. */
window.Folio = {load, answer: q => load().then(() => answer(q)), parse, rankAll: q => load().then(() => { const x = parse(q); return {conv: rank(conv.filter(i => i.tipo !== 'congreso'), x, 12), ev: rank(conv.filter(i => i.tipo === 'congreso'), x, 8), rev: rank(revs, x, 10)}; })};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
