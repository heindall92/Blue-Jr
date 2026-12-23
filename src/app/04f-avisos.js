/* A quién se avisa: diez expedientes ya investigados y las cinco decisiones que vienen después del ticket.
 * Contexto español: RGPD y AEPD, ENS, INCIBE-CERT y CCN-CERT. La corrección está en el motor (corregirAviso). */

const AVISOS = DATOS.avisos;
const AVI = Object.fromEntries(AVISOS.casos.map((c) => [c.id, c]));
const PASOS_AVISO = Object.keys(BJ.OPCIONES_AVISO);
const avisoResp = (id) => S.avisos[id] || (S.avisos[id] = { ...Object.fromEntries(PASOS_AVISO.map((k) => [k, null])), cuando: null });
const avisoCerrado = (id) => S.avisos[id]?.cerrado === true;
const avisosHechos = () => AVISOS.casos.filter((c) => avisoCerrado(c.id)).length;
const avisosAptos = () => AVISOS.casos.filter((c) => avisoCerrado(c.id) && S.avisos[c.id].nota >= BJ.UMBRAL_APTO).length;

/* Fuentes oficiales de cada regla. Consultadas el 23 de diciembre de 2026 (docs/fuentes-avisos.md). */
const RGPD = 'https://www.boe.es/buscar/doc.php?id=DOUE-L-2016-80807';
const AEPD = 'https://www.aepd.es/guias/guia-brechas-seguridad.pdf';
const ENS = 'https://www.boe.es/buscar/act.php?id=BOE-A-2022-7191';
const NORMAS = {
  4.12: RGPD, 33.1: RGPD, 33.2: RGPD, 33.5: RGPD, 34: RGPD, ens332: ENS, ens337: ENS, computo: AEPD, cifrado: AEPD,
  edpb: 'https://www.edpb.europa.eu/our-work-tools/our-documents/guidelines/guidelines-012021-examples-regarding-personal-data-breach_en'
};

/* Las horas del expediente son de pared: se formatean en UTC para que se lean igual en cualquier zona horaria. */
const fechaHora = (iso) => new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' }).format(new Date(iso + ':00Z'));
const fechaHoraCorta = (iso) => new Intl.DateTimeFormat(locale(), { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' }).format(new Date(iso + ':00Z'));
/** Nombre de una respuesta. En «plazo» es la fecha concreta del expediente, no la regla: elegirla es el ejercicio. */
function nombreAviso(c, k, v) {
  if (v == null) return T('sin_respuesta');
  if (k !== 'plazo' || v === 'ninguno') return T(`av_op.${k}.${v}`)[0];
  return fechaHora(BJ.plazosAviso(c).find((p) => p.id === v).vence);
}

function vAvisos() {
  if (!UI.aviso || !AVI[UI.aviso]) UI.aviso = (AVISOS.casos.find((c) => !avisoCerrado(c.id)) || AVISOS.casos[0]).id;
  const paneles = [['cola', 'av_seg_cola'], ['caso', 'av_seg_caso'], ['ticket', 'av_seg_decide']];
  const cola = AVISOS.casos.map((c) => {
    const act = UI.aviso === c.id, r = S.avisos[c.id], apto = r?.nota >= BJ.UMBRAL_APTO;
    return `<li><button type="button" class="cola-item${act ? ' activa' : ''}" data-aviso="${c.id}"${act ? ' aria-current="true"' : ''}>
      <span class="ci-fila"><span class="num hora">${c.id}</span><span class="ci-estado num">${avisoCerrado(c.id) ? `${ic(apto ? 'circle-check' : 'circle-x', apto ? 'ok' : 'ko')}${r.nota}` : ''}</span></span>
      <span class="ci-titulo">${esc(L(c.titulo))}</span>${c.caso ? `<span class="ci-id num">${ic('siren')}${esc(T('av_viene', { id: c.caso }))}</span>` : c.rol !== 'responsable' ? `<span class="ci-id">${ic('landmark')}${esc(T('av_publico'))}</span>` : ''}</button></li>`;
  }).join('');
  return cabecera(T('av_ante'), 'landmark', T('av_titulo'), T('av_entradilla'), `<span class="pildora num">${esc(T('av_hechos', { a: avisosHechos(), b: AVISOS.casos.length }))}</span>`)
    + `<div class="rev-aviso" data-entra>${ic('lightbulb')}<p>${esc(T('av_aviso'))}</p></div>`
    + `<div class="seg-movil" role="group" aria-label="${esc(T('paneles'))}">${paneles.map(([p, t]) => `<button type="button" data-panel="${p}" aria-pressed="${UI.panel === p}">${esc(T(t))}</button>`).join('')}</div>`
    + `<div class="puesto rev" data-panel-activo="${UI.panel}">
        <section class="panel cola" data-entra aria-labelledby="acola-t"><h2 id="acola-t" class="panel-t">${ic('inbox')}${esc(T('av_cola'))}</h2><ol class="cola-lista">${cola}</ol></section>
        <section class="panel caso" data-entra id="acaso" aria-labelledby="caso-t">${panelExpediente(AVI[UI.aviso])}</section>
        <section class="panel ticket" data-entra id="adecide" aria-labelledby="decide-t">${panelDecide(AVI[UI.aviso])}</section>
      </div>` + reglasHtml();
}

function panelExpediente(c) {
  const icono = { datos: 'file-text', personas: 'users', proteccion: 'lock', medidas: 'list-checks', contexto: 'landmark' };
  return `<div class="alerta">
      <div class="alerta-cab"><span class="num id">${c.id}</span><span class="pildora fina">${ic('landmark')}${esc(T('av_rol.' + c.rol))}</span></div>
      <h2 id="caso-t">${esc(L(c.titulo))}</h2><p class="resumen">${esc(L(c.resumen))}</p>
      ${c.caso ? `<p class="nota">${esc(T('av_origen'))} <a href="#${CASOS[c.caso].turno}" data-caso-ir="${c.caso}">${esc(c.caso)}</a></p>` : ''}
    </div>
    <h3 class="av-sub">${ic('clock')}${esc(T('av_crono'))}</h3>
    <ol class="av-crono">${c.cronologia.map(([t, x]) => `<li><time class="num" datetime="${t}">${esc(fechaHora(t))}</time><span>${esc(L(x))}</span></li>`).join('')}</ol>
    <h3 class="av-sub">${ic('list')}${esc(T('av_hechos_t'))}</h3>
    <dl class="av-hechos">${Object.entries(c.hechos).map(([k, x]) => `<div><dt>${ic(icono[k])}${esc(T('av_hecho.' + k))}</dt><dd>${esc(L(x))}</dd></div>`).join('')}</dl>`;
}

function panelDecide(c) {
  const r = avisoResp(c.id), hecho = avisoCerrado(c.id);
  const opciones = (k) => (k === 'plazo' ? [...BJ.plazosAviso(c).map((p) => p.id), 'ninguno'] : BJ.OPCIONES_AVISO[k]);
  const paso = (k, i) => {
    const lista = opciones(k);
    return `<fieldset><legend id="av-${k}-t"><span class="av-n num">${i + 1}</span>${esc(T('av_preg.' + k))}</legend>
      <div class="opciones${k === 'plazo' ? ' av-dos' : ''}" role="radiogroup" aria-labelledby="av-${k}-t">${lista.map((v) => {
        const desc = k === 'plazo' ? (v === 'ninguno' ? T('av_op.plazo.ninguno')[1] : '') : T(`av_op.${k}.${v}`)[1];
        return `<button type="button" role="radio" class="opcion" data-av="${k}" data-v="${v}" aria-checked="${r[k] === v}" tabindex="${r[k] === v || (!r[k] && v === lista[0]) ? 0 : -1}"${hecho ? ' disabled' : ''}><b>${esc(nombreAviso(c, k, v))}</b>${desc ? `<small>${esc(desc)}</small>` : ''}</button>`;
      }).join('')}</div></fieldset>`;
  };
  if (hecho) return `<h2 id="decide-t" class="panel-t">${ic('scale')}${esc(T('av_decide'))} <span class="num id">${c.id}</span></h2><div class="ticket-f">${resultadoAvisoHtml(c)}</div>`;
  const faltan = PASOS_AVISO.filter((k) => !r[k]).length;
  return `<h2 id="decide-t" class="panel-t">${ic('scale')}${esc(T('av_decide'))} <span class="num id">${c.id}</span></h2>
    <div class="ticket-f">${PASOS_AVISO.map(paso).join('')}
      <div class="ticket-pie"><span class="nota">${faltan ? esc(T(faltan === 1 ? 'av_falta_1' : 'av_falta', { n: faltan })) : ''}</span><button type="button" class="btn" data-av-enviar${faltan ? ' disabled' : ''}>${ic('send')}${esc(T('av_enviar'))}</button></div></div>`;
}

/** Línea de las 72 horas: cuándo pasó, cuándo se supo y cuándo vence, a escala. */
function lineaPlazo(c) {
  const vence = BJ.plazosAviso(c).find((p) => p.id === 'constancia').vence;
  const ms = (t) => Date.parse(t + ':00Z');
  const total = ms(vence) - ms(c.ocurrio);
  const x = ((ms(c.constancia) - ms(c.ocurrio)) / total) * 100;
  const p = (k, t) => `<li><b>${esc(T('av_linea.' + k))}</b><span class="num">${esc(fechaHoraCorta(t))}</span></li>`;
  return `<div class="av-linea"><div class="av-riel" aria-hidden="true"><i style="left:${x}%"></i><span style="left:${x}%"></span></div><ol>${p('ocurrio', c.ocurrio)}${p('constancia', c.constancia)}${p('vence', vence)}</ol></div>`;
}

function resultadoAvisoHtml(c) {
  const res = BJ.corregirAviso(c, S.avisos[c.id]);
  const filas = res.criterios.map((k) => {
    const ok = k.puntos === k.peso;
    const det = ok ? esc(nombreAviso(c, k.id, k.valor)) : `${esc(T('tu_respuesta', { v: nombreAviso(c, k.id, k.valor) }))} · ${esc(T('esperado', { v: nombreAviso(c, k.id, k.esperado) }))}`;
    // Quien falla el plazo ha caído en uno de los dos errores habituales: se dice cuál.
    const error = !ok && k.id === 'plazo' && T('av_error_plazo')[k.valor] ? `<small>${esc(T('av_error_plazo.' + k.valor))}</small>` : '';
    return `<li class="${ok ? 'ok' : 'ko'}">${ic(ok ? 'circle-check' : 'circle-x')}<span class="crit"><b>${esc(T('av_crit.' + k.id))}</b><small>${det}</small>${error}</span><span class="num">${esc(T('puntos', { a: k.puntos, b: k.peso }))}</span></li>`;
  }).join('');
  const sig = AVISOS.casos.find((x) => !avisoCerrado(x.id));
  const apto = res.nota >= BJ.UMBRAL_APTO;
  return `<div class="resultado ${apto ? 'ok' : 'ko'}" tabindex="-1" id="resultado">
      <div class="res-cab"><p class="etq">${esc(T(apto ? 'av_bien' : 'av_mal'))}</p><p class="nota-grande num">${res.nota}<span>/100</span></p></div>
      ${c.plazo === 'constancia' ? lineaPlazo(c) : ''}
      <ul class="criterios">${filas}</ul>
      <h3>${esc(T('explicacion'))}</h3><p class="explica">${esc(L(c.explica))}</p>
      <ul class="av-normas">${c.normas.map((n) => `<li><a href="${NORMAS[n]}" rel="noopener" target="_blank">${ic('book-open')}${esc(T('av_norma')[n])}</a></li>`).join('')}</ul>
      <button type="button" class="btn sec" data-av-nota>${ic('file-check')}${esc(T('av_nota'))}</button>
      <p class="nota">${esc(T('av_nota_txt'))}</p>
      <div class="ticket-pie"><button type="button" class="btn sec" data-av-repetir="${c.id}">${ic('rotate-ccw')}${esc(T('av_repetir'))}</button>${sig ? `<button type="button" class="btn" data-aviso="${sig.id}">${esc(T('av_siguiente'))}${ic('chevron-right')}</button>` : ''}</div>
    </div>`;
}

function reglasHtml() {
  return `<section class="panel av-reglas" aria-labelledby="reglas-t"><h2 id="reglas-t" class="panel-t">${ic('scale')}${esc(T('av_reglas_t'))}</h2>
    <ul>${T('av_reglas').map(([a, b]) => `<li><b>${esc(a)}</b><p>${esc(b)}</p></li>`).join('')}</ul><p class="nota">${esc(T('av_vigencia'))}</p></section>`;
}

function abrirAviso(id) {
  UI.aviso = id; UI.panel = 'caso';
  if (ruta().vista !== 'avisos') { location.hash = 'avisos'; return; }
  $('#acaso').innerHTML = panelExpediente(AVI[id]);
  $('#adecide').innerHTML = panelDecide(AVI[id]);
  $('#adecide').scrollTop = 0;
  $$('.cola [data-aviso]').forEach((b) => { const a = b.dataset.aviso === id; b.classList.toggle('activa', a); a ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); });
  activarPanel('caso');
  const h = $('#caso-t'); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true });
}
function activarPanel(p) {
  UI.panel = p;
  $('.puesto')?.setAttribute('data-panel-activo', p);
  $$('[data-panel]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.panel === p));
}
function elegirAviso(k, v) {
  if (!BJ.OPCIONES_AVISO[k]?.includes(v) || avisoCerrado(UI.aviso)) return;
  avisoResp(UI.aviso)[k] = v; guardar();
  const caja = $('#adecide'), y = caja.scrollTop;
  caja.innerHTML = panelDecide(AVI[UI.aviso]); caja.scrollTop = y;
  $(`[data-av="${k}"][data-v="${v}"]`)?.focus({ preventScroll: true });
}
function enviarAviso() {
  const c = AVI[UI.aviso], r = avisoResp(c.id);
  if (!BJ.avisoCompleto(r)) return;
  const antes = progresoActual();
  r.cerrado = true; r.cuando = new Date().toISOString(); r.nota = BJ.corregirAviso(c, r).nota;
  guardar(); pintar(); activarPanel('ticket');
  avisosXp(antes, progresoActual(), c.id, r.nota, T('av_xp', { n: r.nota, id: c.id }));
  $('#adecide').scrollTop = 0;
  $('#resultado')?.focus({ preventScroll: true });
}
function repetirAviso(id) {
  delete S.avisos[id]; guardar(); pintar(); activarPanel('ticket');
  $('[data-av]')?.focus();
}

/** Nota para el DPD: los hechos que pide el art. 33.3 del RGPD, listos para que decida quien tiene que decidir. */
function notaDpdMd(c) {
  const r = S.avisos[c.id];
  const o = [`# ${T('av_md.titulo')} · ${c.id}`, '', `> ${T('av_md.aviso')}`, '', `**${L(c.titulo)}**`, '', L(c.resumen), '', `## ${T('av_crono')}`, ''];
  for (const [t, x] of c.cronologia) o.push(`- ${fechaHora(t)}: ${L(x)}`);
  o.push('', `## ${T('av_hechos_t')}`, '', `- **${T('av_md.rol')}**: ${T('av_rol.' + c.rol)}`);
  for (const [k, x] of Object.entries(c.hechos)) o.push(`- **${T('av_hecho.' + k)}**: ${L(x)}`);
  o.push('', `## ${T('av_md.propuesta')}`, '');
  for (const k of PASOS_AVISO) o.push(`- **${T('av_crit.' + k)}**: ${nombreAviso(c, k, r[k])}`);
  o.push('', `## ${T('av_md.pendiente')}`, '', ...T('av_md.lista').map((x) => `- [ ] ${x}`), '', `${T('av_md.prepara')}: ${S.perfil.nombre || T('av_md.analista')} · ${T('perfil_rol')}`, '', `${T('av_md.correccion')}: ${r.nota}/100 · ${REPO}`, '');
  return o.join('\n');
}
