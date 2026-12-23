/* Mi plan: las catorce sesiones de Blue-Jr repartidas en días reales, con calendario y archivo .ics.
 * Solo se guarda la fecha de cada sesión: si está hecha se deduce de los tickets, así que nunca hay que marcarla. */

const GRUPOS_PLAN = { ...Object.fromEntries(TURNOS.map((t) => [t.id, t.casos.map((c) => c.id)])), R: DATOS.revision.casos.map((c) => c.id), N: DATOS.avisos.casos.map((c) => c.id) };
const SESIONES = BJ.sesionesPlan(GRUPOS_PLAN);
const itemHecho = (id) => (id[0] === 'R' ? revCerrada(id) : id[0] === 'N' ? avisoCerrado(id) : cerrado(id));
const sesionHecha = (s) => s.items.every(itemHecho);
const tituloItem = (id) => L((id[0] === 'R' ? REV : id[0] === 'N' ? AVI : CASOS)[id].titulo);
const iconoSesion = (s) => (s.grupo === 'R' ? 'bot' : s.grupo === 'N' ? 'landmark' : 'siren');
const nombreSesion = (s) => T('pl_parte', { t: s.grupo === 'R' ? T('rev_corto') : s.grupo === 'N' ? T('av_corto') : `${T('turno_n', { n: s.grupo.slice(1) })} · ${L(turnoDe(s.grupo).tema)}`, n: s.mitad });
const diaUtc = (iso) => new Date(iso + 'T00:00:00Z');
const fechaTxt = (iso, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat(locale(), { ...o, timeZone: 'UTC' }).format(diaUtc(iso));
const nombreDia = (n, estilo) => fechaTxt(`2024-01-0${n}`, { weekday: estilo }); // el 1 de enero de 2024 fue lunes
const masDias = (iso, n) => new Date(diaUtc(iso).getTime() + n * 86400000).toISOString().slice(0, 10);
const atrasadas = () => (S.plan ? SESIONES.filter((s) => S.plan.fechas[s.id] < hoyLocal() && !sesionHecha(s)) : []);
const proximaSesion = () => (S.plan ? SESIONES.filter((s) => S.plan.fechas[s.id] && !sesionHecha(s)).sort((a, b) => S.plan.fechas[a.id].localeCompare(S.plan.fechas[b.id]))[0] : null);

function vPlan() {
  const hechas = SESIONES.filter(sesionHecha).length;
  const cab = cabecera(T('pl_ante'), 'calendar-days', T('pl_titulo'), T('pl_entradilla'), `<span class="pildora num">${esc(T('pl_hechas', { a: hechas, b: SESIONES.length }))}</span>`);
  if (!S.plan) return cab + formPlan();
  if (!UI.dia) UI.dia = S.plan.fechas[proximaSesion()?.id] || hoyLocal();
  if (!UI.mes) UI.mes = UI.dia.slice(0, 7);
  const tarde = atrasadas().length;
  return cab + (tarde ? `<div class="rev-aviso plan-tarde" data-entra>${ic('triangle-alert')}<p>${esc(T(tarde === 1 ? 'pl_tarde_1' : 'pl_tarde', { n: tarde }))}</p><button type="button" class="btn peq" data-plan-hoy>${ic('calendar-clock')}${esc(T('pl_hoy_btn'))}</button></div>` : '')
    + `<div class="plan-rej"><div class="plan-izq" data-entra>${calendarioHtml()}
        <div class="acciones-datos"><button type="button" class="btn sec" data-plan-ics>${ic('calendar-plus')}${esc(T('pl_ics'))}</button><button type="button" class="btn sec" data-plan-rehacer>${ic('rotate-ccw')}${esc(T('pl_rehacer'))}</button></div>
        <p class="nota">${esc(T('pl_ics_nota', { h: S.plan.hora, m: BJ.MIN_SESION }))}</p></div>
      <div class="plan-der" data-entra>${diaHtml()}${listaPlan()}</div></div>`;
}

function formPlan() {
  const dias = S.plan?.dias || [1, 2, 3, 4, 5];
  return `<form class="panel plan-form" id="f-plan" data-entra><h2 class="panel-t">${ic('calendar-plus')}${esc(T('pl_crear'))}</h2>
    <div class="plan-campos"><label class="campo">${esc(T('pl_desde'))}<input type="date" name="desde" required min="${hoyLocal()}" value="${hoyLocal()}"></label><label class="campo">${esc(T('pl_hora'))}<input type="time" name="hora" required value="${S.plan?.hora || '19:00'}"></label></div>
    <fieldset><legend>${esc(T('pl_dias'))}</legend><div class="plan-dias">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<label title="${esc(nombreDia(n, 'long'))}"><input type="checkbox" name="dia" value="${n}"${dias.includes(n) ? ' checked' : ''}><span aria-hidden="true">${esc(nombreDia(n, 'short'))}</span><span class="sr-only">${esc(nombreDia(n, 'long'))}</span></label>`).join('')}</div></fieldset>
    <p class="nota" id="plan-fin" role="status">${esc(finPlan(hoyLocal(), dias))}</p>
    <div class="fila-der"><button type="submit" class="btn">${ic('calendar-days')}${esc(T('pl_crear_btn'))}</button></div></form>`;
}
const pendientesPlan = () => SESIONES.filter((s) => !sesionHecha(s)).map((s) => s.id);
function finPlan(desde, dias) {
  const f = Object.values(BJ.repartirPlan(pendientesPlan(), desde, dias));
  return !dias.length ? T('pl_sin_dias') : f.length ? T('pl_fin', { n: f.length, f: fechaTxt(f.at(-1)) }) : T('pl_todo');
}

/* Adapted from Pin UI (MIT): calendar-card. Sin React ni Motion; con la semana en lunes, teclado y una marca por sesión. */
function calendarioHtml() {
  const [a, m] = UI.mes.split('-').map(Number);
  const primero = `${UI.mes}-01`;
  const hueco = (diaUtc(primero).getUTCDay() || 7) - 1;
  const total = new Date(Date.UTC(a, m, 0)).getUTCDate();
  const porDia = {};
  for (const s of SESIONES) if (S.plan.fechas[s.id]) (porDia[S.plan.fechas[s.id]] ||= []).push(s);
  const enMes = Object.entries(porDia).filter(([d]) => d.startsWith(UI.mes)).flatMap(([, x]) => x);
  const foco = UI.dia.startsWith(UI.mes) ? UI.dia : primero;
  const celdas = Array.from({ length: total }, (_, i) => {
    const d = `${UI.mes}-${String(i + 1).padStart(2, '0')}`, ses = porDia[d] || [];
    const estado = !ses.length ? '' : ses.every(sesionHecha) ? 'ok' : d < hoyLocal() ? 'tarde' : 'pend';
    const nombre = `${fechaTxt(d)}${ses.length ? '. ' + ses.map(nombreSesion).join('. ') + '. ' + T('pl_estado.' + estado) : ''}`;
    return `<button type="button" class="pcal__date"${i ? '' : ` style="grid-column-start:${hueco + 1}"`} data-dia="${d}" aria-pressed="${d === UI.dia}"${d === hoyLocal() ? ' aria-current="date"' : ''} tabindex="${d === foco ? 0 : -1}" aria-label="${esc(nombre)}"><span class="num">${i + 1}</span>${estado ? `<i class="pcal__mark ${estado}"></i>` : ''}</button>`;
  }).join('');
  return `<section class="pcal" aria-label="${esc(T('pl_calendario'))}"><div class="pcal__card">
      <div class="pcal__head"><div><p class="pcal__day num">${+UI.dia.slice(8)}</p><h2 class="pcal__month" id="mes-t" aria-live="polite">${esc(fechaTxt(primero, { month: 'long', year: 'numeric' }))}</h2></div>
        <div class="pcal__steps"><button type="button" class="icono-b" data-mes="-1" aria-label="${esc(T('pl_mes_ant'))}">${ic('chevron-left')}</button><button type="button" class="icono-b" data-mes="1" aria-label="${esc(T('pl_mes_sig'))}">${ic('chevron-right')}</button></div></div>
      <div class="pcal__progress" aria-hidden="true">${enMes.length ? enMes.map((s) => `<i class="${sesionHecha(s) ? 'ok' : ''}"></i>`).join('') : '<i></i>'}</div>
      <div class="pcal__week" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<span>${esc(nombreDia(n, 'narrow'))}</span>`).join('')}</div>
      <div class="pcal__grid" role="group" aria-labelledby="mes-t">${celdas}</div>
    </div></section>`;
}

/* Adapted from Pin UI (MIT): task-card. Las tareas son las alertas de la sesión y se marcan solas al cerrarlas. */
function diaHtml() {
  const ses = SESIONES.filter((s) => S.plan.fechas[s.id] === UI.dia);
  const titulo = `<h2 class="sec-t plan-dia-t" id="dia-t">${ic('calendar-days')}${esc(fechaTxt(UI.dia))}</h2>`;
  if (!ses.length) return `${titulo}<p class="panel vacio">${esc(T('pl_libre'))}</p>`;
  return titulo + ses.map((s) => {
    const n = s.items.filter(itemHecho).length, estado = n === s.items.length ? 'ok' : UI.dia < hoyLocal() ? 'tarde' : 'pend';
    const sig = s.items.find((id) => !itemHecho(id)) || s.items[0];
    return `<article class="ptask"><div class="ptask__head"><span class="ptask__logo" aria-hidden="true">${ic(iconoSesion(s))}</span><h3 class="ptask__title">${esc(nombreSesion(s))}</h3><span class="ptask__pill ${estado}">${esc(T('pl_estado.' + estado))}</span></div>
      <div class="ptask__progress"><span class="ptask__track" aria-hidden="true"><i style="width:${(n / s.items.length) * 100}%"></i></span><span class="num">${esc(T('tareas_n', { a: n, b: s.items.length }))}</span></div>
      <ul class="ptask__tasks">${s.items.map((id) => `<li class="${itemHecho(id) ? 'ok' : ''}">${ic(itemHecho(id) ? 'circle-check' : 'circle')}<span><span class="num">${id}</span> ${esc(tituloItem(id))}</span><span class="sr-only">${esc(itemHecho(id) ? T('hecha') : T('pendiente'))}</span></li>`).join('')}</ul>
      <div class="ptask__foot"><label class="campo">${esc(T('pl_mover'))}<input type="date" data-mover="${s.id}" value="${UI.dia}"></label><button type="button" class="btn" data-plan-ir="${sig}">${ic('play')}${esc(T(estado === 'ok' ? 'repasar' : n ? 'continuar' : 'empezar'))}</button></div></article>`;
  }).join('');
}
function listaPlan() {
  const orden = SESIONES.filter((s) => S.plan.fechas[s.id]).sort((a, b) => S.plan.fechas[a.id].localeCompare(S.plan.fechas[b.id]));
  return `<section class="panel" aria-labelledby="pl-todas"><h2 class="panel-t" id="pl-todas">${ic('list-checks')}${esc(T('pl_todas'))}</h2><ol class="plan-lista">${orden.map((s) => {
    const f = S.plan.fechas[s.id], ok = sesionHecha(s), tarde = !ok && f < hoyLocal();
    return `<li><button type="button" data-dia="${f}"${f === UI.dia ? ' aria-current="true"' : ''}>${ic(ok ? 'circle-check' : tarde ? 'triangle-alert' : 'circle', ok ? 'ok' : tarde ? 'ko' : '')}<span>${esc(nombreSesion(s))}</span><span class="num">${esc(fechaTxt(f, { weekday: 'short', day: 'numeric', month: 'short' }))}</span></button></li>`;
  }).join('')}</ol></section>`;
}

function repintarPlan(foco) {
  $('#main .vista').innerHTML = vPlan();
  $$('#main [data-entra]').forEach((x) => x.removeAttribute('data-entra'));
  if (foco) $(foco)?.focus({ preventScroll: true });
}
function elegirDia(d, foco = `.pcal [data-dia="${d}"]`) { UI.dia = d; UI.mes = d.slice(0, 7); repintarPlan(foco); }
function cambiarMes(n) {
  const [a, m] = UI.mes.split('-').map(Number);
  UI.mes = new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7);
  repintarPlan(`[data-mes="${n}"]`);
}
function crearPlan(form) {
  const f = new FormData(form), dias = f.getAll('dia').map(Number), hora = String(f.get('hora')), desde = String(f.get('desde'));
  if (!dias.length) return avisar(T('pl_sin_dias'), 'triangle-alert');
  if (!pendientesPlan().length) return avisar(T('pl_todo'));
  if (!BJ.HORA_CORTA.test(hora) || !/^\d{4}-\d{2}-\d{2}$/.test(desde)) return;
  S.plan = { fechas: BJ.repartirPlan(pendientesPlan(), desde, dias), dias, hora };
  guardar(); UI.dia = null; UI.mes = null; repintarPlan('#main h1'); avisar(T('pl_creado'), 'calendar-days');
}
/** Mueve lo pendiente a partir de hoy sin tocar las sesiones ya hechas. */
function replanificar() {
  Object.assign(S.plan.fechas, BJ.repartirPlan(pendientesPlan(), hoyLocal(), S.plan.dias));
  guardar(); UI.dia = null; UI.mes = null; repintarPlan(); $('#dia-t')?.setAttribute('tabindex', '-1'); $('#dia-t')?.focus(); avisar(T('pl_movidas'), 'calendar-days');
}
function moverSesion(id, fecha) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(Date.parse(fecha))) return;
  S.plan.fechas[id] = fecha; guardar(); elegirDia(fecha, `[data-mover="${id}"]`); avisar(T('pl_movida', { f: fechaTxt(fecha) }), 'calendar-days');
}
function exportarIcs() {
  const ev = SESIONES.filter((s) => S.plan.fechas[s.id] && !sesionHecha(s)).map((s) => ({ id: s.id, fecha: S.plan.fechas[s.id], titulo: `Blue-Jr · ${nombreSesion(s)}`, texto: s.items.map((id) => `${id} ${tituloItem(id)}`).join('\n') }));
  if (!ev.length) return avisar(T('pl_todo'));
  descargar(`bluejr-plan-${hoyLocal()}.ics`, BJ.icsPlan(ev, { hora: S.plan.hora }), 'text/calendar;charset=utf-8');
}
/** Abre una alerta, una revisión o un expediente por su ID, desde el plan o el buscador. */
function abrirItem(id) {
  UI.panel = 'caso';
  const [clave, hash] = id[0] === 'R' ? ['rev', 'revision'] : id[0] === 'N' ? ['aviso', 'avisos'] : ['caso', CASOS[id].turno];
  UI[clave] = id;
  if (location.hash === '#' + hash) pintar(); else location.hash = hash;
}
