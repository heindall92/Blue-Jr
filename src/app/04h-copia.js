/* Copias de seguridad: importar enseña qué hay en la copia y qué se pierde antes de tocar nada, y se puede deshacer. */

const MAX_COPIA = 2 * 1024 * 1024;
const sanear = (bruto) => BJ.sanearEstado(bruto, CASOS, REV_INDICE, AVI_INDICE);

function resumenEstado(E) {
  const cerr = Object.fromEntries(Object.entries(E.respuestas).filter(([, r]) => r.cerrado));
  const h = BJ.historial(TURNOS, cerr);
  const n = (o) => Object.values(o).filter((x) => x.cerrado).length;
  return { nombre: E.perfil.nombre || '—', tickets: h.tickets, media: h.tickets ? h.media : '—', revisiones: n(E.revisiones), avisos: n(E.avisos), xp: BJ.progreso(entradasXp(E), hoyLocal()).xp, plan: E.plan ? T('si') : T('no') };
}

function abrirImportar() {
  UI.copia = null;
  pintarImportar();
  abrirDialogo($('#dlg-importar'), '.pdz');
}
/* Adapted from Pin UI (MIT): dynamic-drop-zone. Un botón de verdad que también admite soltar el archivo encima. */
function pintarImportar(error = '') {
  const d = $('#dlg-importar'), c = UI.copia;
  d.setAttribute('aria-labelledby', 'imp-t');
  let cuerpo;
  if (!c) {
    cuerpo = `<p>${esc(T('imp_intro'))}</p><button type="button" class="pdz${error ? ' pdz--error' : ''}" data-elegir-archivo><span class="pdz__ring" aria-hidden="true"></span><span class="pdz__icon" aria-hidden="true">${ic(error ? 'triangle-alert' : 'upload')}</span><b>${esc(T('imp_suelta'))}</b><small>${esc(T('imp_formato'))}</small></button><p class="imp-error" role="alert">${esc(error)}</p>`;
  } else {
    const a = resumenEstado(S), b = resumenEstado(c.estado);
    const filas = ['nombre', 'tickets', 'media', 'revisiones', 'avisos', 'xp', 'plan'].map((k) => {
      const menos = typeof a[k] === 'number' && typeof b[k] === 'number' && b[k] < a[k];
      return `<tr><th scope="row">${esc(T('imp_fila.' + k))}</th><td class="num">${esc(a[k])}</td><td class="num${menos ? ' menos' : ''}">${esc(b[k])}${menos ? `<span class="sr-only"> (${esc(T('imp_menos'))})</span>` : ''}</td></tr>`;
    }).join('');
    const pierde = b.tickets < a.tickets || b.xp < a.xp || b.revisiones < a.revisiones || b.avisos < a.avisos;
    cuerpo = `<p class="imp-archivo">${ic('file-check')}<span>${esc(c.nombre)}</span></p>
      <p class="rev-aviso${pierde ? ' plan-tarde' : ''}">${ic(pierde ? 'triangle-alert' : 'info')}<span>${esc(T(pierde ? 'imp_pierde' : 'imp_sustituye'))}</span></p>
      <table class="imp-tabla"><thead><tr><td></td><th scope="col">${esc(T('imp_ahora'))}</th><th scope="col">${esc(T('imp_copia'))}</th></tr></thead><tbody>${filas}</tbody></table>
      <div><button type="button" class="btn sec peq" data-exportar-json>${ic('download')}${esc(T('imp_guardar_antes'))}</button></div>`;
  }
  d.innerHTML = `<div class="dlg-cab"><h2 id="imp-t">${esc(T('importar'))}</h2><button type="button" class="icono-b" data-cerrar-dlg aria-label="${esc(T('cerrar'))}">${ic('x')}</button></div>
    <div class="dlg-cuerpo">${cuerpo}</div>
    <div class="dlg-pie">${c ? `<button type="button" class="btn sec" data-elegir-archivo>${esc(T('imp_otro'))}</button><button type="button" class="btn" data-importar-ya>${ic('check')}${esc(T('imp_aplicar'))}</button>` : `<span>${esc(T('imp_pie'))}</span><button type="button" class="btn sec" data-cerrar-dlg>${esc(T('cancelar'))}</button>`}</div>`;
}
async function leerCopia(f) {
  if (!f) return;
  const d = $('#dlg-importar');
  if (!d.open) abrirImportar();
  UI.copia = null;
  const falla = (t) => { pintarImportar(T(t)); $('.pdz')?.focus(); };
  if (f.size > MAX_COPIA) return falla('imp_grande');
  let r;
  try { r = BJ.safeParse(await f.text()); } catch { return falla('import_error'); }
  if (!r.ok || !r.valor || r.valor.app !== 'bluejr') return falla('import_error');
  UI.copia = { nombre: String(f.name).slice(0, 120), estado: sanear(r.valor) };
  pintarImportar(); $('[data-importar-ya]')?.focus();
}

/* Sustituir el progreso (importar o borrar) deja el anterior en memoria hasta que se recarga la página. */
function sustituirEstado(nuevo, texto) {
  const antes = S;
  S = nuevo; UI.antes = antes; UI.rapido = null; UI.dia = null; UI.mes = null;
  guardar(); pintar();
  avisar(texto, 'circle-check', { texto: T('deshacer'), hacer: deshacerEstado });
}
function deshacerEstado() {
  if (!UI.antes) return;
  S = UI.antes; UI.antes = null; UI.rapido = null; UI.dia = null; UI.mes = null;
  guardar(); pintar(); $$('.toast [data-accion-aviso]').forEach((b) => b.closest('.toast').remove()); avisar(T('deshecho'), 'undo-2');
}
function aplicarCopia() {
  if (!UI.copia) return;
  const { estado } = UI.copia; UI.copia = null;
  cerrarDialogo($('#dlg-importar'));
  sustituirEstado(estado, T('importado', { n: Object.values(estado.respuestas).filter((x) => x.cerrado).length }));
}

const zona = () => ($('#dlg-importar').open ? $('.pdz') : null);
for (const tipo of ['dragenter', 'dragover', 'dragleave', 'drop']) {
  document.addEventListener(tipo, (e) => {
    if (![...(e.dataTransfer?.types || [])].includes('Files')) return;
    e.preventDefault(); // sin esto, soltar un archivo fuera de la zona sustituye la aplicación por el archivo
    const z = zona();
    z?.classList.toggle('pdz--over', tipo !== 'drop' && !!e.target.closest?.('.pdz') && !(tipo === 'dragleave' && !z.contains(e.relatedTarget)));
    if (tipo === 'drop' && (z || ruta().vista === 'historial')) leerCopia(e.dataTransfer.files[0]);
  });
}
