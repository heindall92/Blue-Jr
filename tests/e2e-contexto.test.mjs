/* E2E de la 0.7.0: brechas y avisos, Mi plan, importar con comparación y deshacer, y búsqueda completa. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lanzar, URL_APP, INDICE, leerJson, respuestaPerfecta } from './_util.mjs';

const AVISOS = leerJson('src/data/avisos.json').casos;
let navegador;
before(async () => { navegador = await lanzar(); });
after(async () => { await navegador?.close(); });

async function pagina(h, { estado, hora = '2026-12-23T10:00:00', ...op } = {}) {
  const ctx = await navegador.newContext({ viewport: { width: 1440, height: 900 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', acceptDownloads: true, ...op });
  const p = await ctx.newPage();
  p.fallos = [];
  p.on('pageerror', (e) => p.fallos.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') p.fallos.push(m.text()); });
  await p.clock.setFixedTime(new Date(hora + '+01:00'));
  if (estado) await p.addInitScript((s) => { if (!localStorage.getItem('bluejr-v1')) localStorage.setItem('bluejr-v1', JSON.stringify(s)); }, estado);
  await p.goto(`${URL_APP}?test#${h}`); await p.waitForSelector('.vista');
  return p;
}
const cerrar = async (p) => { assert.deepEqual(p.fallos, []); await p.context().close(); };
const S = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('bluejr-v1')));
const leer = async (p, accion) => { const [d] = await Promise.all([p.waitForEvent('download'), accion()]); return { nombre: d.suggestedFilename(), texto: readFileSync(await d.path(), 'utf8') }; };
const contestar = async (p, r) => { for (const [k, v] of Object.entries(r)) await p.click(`[data-av="${k}"][data-v="${v}"]`); };
const buena = (c) => ({ tipo: c.tipo[0], autoridad: c.autoridad, afectados: c.afectados, cert: c.cert, plazo: c.plazo });
const tickets = (...ids) => ({ perfil: { nombre: 'Ana' }, respuestas: Object.fromEntries(ids.map((id) => [id, { ...respuestaPerfecta(INDICE[id]), cerrado: true, cuando: '2026-12-22T10:00:00Z' }])) });
const copia = (estado) => ({ name: 'copia.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'bluejr', ...estado })) });

test('los diez expedientes se resuelven desde la pantalla, suman XP y dan la insignia', async () => {
  const p = await pagina('avisos');
  for (const c of AVISOS) {
    await p.click(`.cola [data-aviso="${c.id}"]`);
    assert.ok(await p.isDisabled('[data-av-enviar]'), 'no se envía a medias');
    await contestar(p, buena(c));
    await p.click('[data-av-enviar]');
    assert.match(await p.textContent('.nota-grande'), /^100/, c.id);
    assert.equal(await p.locator('.av-linea').count(), c.plazo === 'constancia' ? 1 : 0, c.id);
  }
  assert.match(await p.textContent('.pag-cab .pildora'), /10 de 10/);
  await p.goto(`${URL_APP}?test#historial`);
  assert.match(await p.textContent('.insignias'), /Avisa a quien toca/);
  assert.equal(await p.locator('.insignias li.ok').count(), 1);
  assert.match(await p.textContent('.cuenta-txt'), /1000 XP|1\.000 XP/);
  const md = await leer(p, () => p.click('[data-exportar-md]'));
  assert.match(md.texto, /## Brechas y avisos[\s\S]*N-10/);
  await cerrar(p);
});

test('un plazo mal contado dice qué error es, la nota para el DPD baja y se puede repetir', async () => {
  const p = await pagina('avisos');
  await contestar(p, { ...buena(AVISOS[0]), plazo: 'laborables' });
  await p.click('[data-av-enviar]');
  assert.match(await p.textContent('.criterios'), /domingo, 8 nov, 17:20[\s\S]*Contaste solo días laborables/);
  const n = await leer(p, () => p.click('[data-av-nota]'));
  assert.equal(n.nombre, 'bluejr-n-01-nota-dpd.md');
  assert.match(n.texto, /# Nota para el delegado de protección de datos/);
  assert.match(n.texto, /18 402 clientes/);
  assert.doesNotMatch(n.texto, /undefined|\[object|av_/);
  await p.click('[data-av-repetir]');
  assert.equal(await p.locator('[data-av][aria-checked="true"]').count(), 0);
  assert.equal((await S(p)).avisos['N-01'], undefined);
  await cerrar(p);
});

test('las respuestas se eligen con las flechas y la nota no se puede falsificar', async () => {
  const p = await pagina('avisos', { estado: { avisos: { 'N-02': { ...buena(AVISOS[1]), autoridad: 'nada', cerrado: true, nota: 100 } } } });
  assert.match(await p.textContent('.cola [data-aviso="N-02"]'), /70/);
  await p.focus('[data-av="tipo"][data-v="confidencialidad"]');
  await p.keyboard.press('ArrowDown');
  assert.equal(await p.evaluate(() => document.activeElement.dataset.v), 'integridad');
  assert.equal(await p.getAttribute('[data-av="tipo"][data-v="integridad"]', 'aria-checked'), 'true');
  await cerrar(p);
});

test('Mi plan: crear, moverse con el teclado, cambiar una sesión de día y exportar .ics', async () => {
  const p = await pagina('plan', { estado: tickets('T1-01', 'T1-02', 'T1-03', 'T1-04') });
  assert.match(await p.textContent('#plan-fin'), /13 sesiones/, 'la primera ya está hecha');
  await p.uncheck('[name=dia][value="5"]');
  assert.match(await p.textContent('#plan-fin'), /Acabas el/);
  await p.click('#f-plan [type=submit]');
  assert.equal((await S(p)).plan.fechas['T1-b'], '2026-12-23');
  assert.ok(!Object.values((await S(p)).plan.fechas).includes('2026-12-25'), 'viernes desmarcado');
  assert.match(await p.textContent('.ptask'), /T1-05/);
  await p.focus('.pcal [data-dia="2026-12-23"]');
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown');
  assert.equal(await p.evaluate(() => document.activeElement.dataset.dia), '2027-01-06');
  assert.match(await p.textContent('.pcal__month'), /enero de 2027/);
  await p.click('.plan-lista li:first-child button');
  await p.fill('[data-mover="T1-b"]', '2026-12-26');
  assert.equal((await S(p)).plan.fechas['T1-b'], '2026-12-26');
  const ics = await leer(p, () => p.click('[data-plan-ics]'));
  assert.equal(ics.nombre, 'bluejr-plan-2026-12-23.ics');
  assert.equal(ics.texto.match(/BEGIN:VEVENT/g).length, 13);
  assert.match(ics.texto, /DTSTART:20261226T190000\r\n/);
  await p.click('[data-plan-ir="T1-05"]'); await p.waitForSelector('#caso-t');
  assert.match(await p.textContent('.alerta-cab'), /T1-05/);
  await cerrar(p);
});

test('Mi plan: lo atrasado se reparte desde hoy y lo hecho no se mueve', async () => {
  const p = await pagina('plan', { estado: { ...tickets('T1-01', 'T1-02', 'T1-03', 'T1-04'), plan: { fechas: { 'T1-a': '2026-12-14', 'T1-b': '2026-12-15', 'T2-a': '2026-12-16' }, dias: [1, 2, 3, 4, 5], hora: '20:00' } } });
  assert.match(await p.textContent('.plan-tarde'), /2 sesiones atrasadas/);
  await p.click('[data-plan-hoy]');
  const f = (await S(p)).plan.fechas;
  assert.deepEqual([f['T1-a'], f['T1-b'], f['T2-a']], ['2026-12-14', '2026-12-23', '2026-12-24']);
  assert.equal(await p.locator('.plan-tarde').count(), 0);
  await p.goto(`${URL_APP}?test#turnos`);
  assert.match(await p.textContent('.modo-plan'), /Hoy toca: Turno 1/);
  await cerrar(p);
});

test('importar: compara, no toca nada hasta confirmar y se puede deshacer', async () => {
  const p = await pagina('historial', { estado: tickets('T1-01', 'T1-02') });
  await p.click('[data-importar]');
  await p.setInputFiles('#archivo', copia(tickets('T1-01')));
  await p.waitForSelector('[data-importar-ya]');
  assert.match(await p.textContent('.imp-tabla'), /Tickets cerrados21/);
  assert.match(await p.textContent('#dlg-importar'), /tiene menos que tu progreso/);
  assert.equal(Object.keys((await S(p)).respuestas).length, 2, 'todavía no se ha importado');
  await p.keyboard.press('Escape');
  assert.match(await p.textContent('.kpis'), /2\/40/);
  await p.click('[data-importar]');
  await p.setInputFiles('#archivo', copia(tickets('T1-01')));
  await p.click('[data-importar-ya]');
  assert.match(await p.textContent('.kpis'), /1\/40/);
  await p.click('.toast [data-accion-aviso]');
  assert.match(await p.textContent('.kpis'), /2\/40/);
  assert.equal(Object.keys((await S(p)).respuestas).length, 2);
  assert.equal(await p.locator('[data-deshacer]').count(), 0);
  await cerrar(p);
});

test('importar soltando el archivo en la zona, y soltarlo fuera no abre el archivo en la pestaña', async () => {
  const p = await pagina('historial');
  await p.click('[data-importar]');
  const soltar = (sel, texto) => p.evaluate(([s, t]) => {
    const dt = new DataTransfer(); dt.items.add(new File([t], 'copia.json', { type: 'application/json' }));
    const el = document.querySelector(s), ev = (tipo) => { const e = new DragEvent(tipo, { bubbles: true, cancelable: true, dataTransfer: dt }); el.dispatchEvent(e); return e.defaultPrevented; };
    ev('dragenter'); ev('dragover'); const encima = !!document.querySelector('.pdz--over');
    return [encima, ev('drop')];
  }, [sel, texto]);
  assert.deepEqual(await soltar('.pdz', 'no es json'), [true, true]);
  await p.waitForSelector('.pdz--error');
  assert.deepEqual(await soltar('.pdz', JSON.stringify({ app: 'bluejr', ...tickets('T1-01') })), [true, true]);
  await p.click('[data-importar-ya]');
  assert.match(await p.textContent('.kpis'), /1\/40/);
  await p.goto(`${URL_APP}?test#turnos`);
  assert.deepEqual(await soltar('main', 'x'), [false, true]);
  assert.equal(await p.locator('#dlg-importar[open]').count(), 0);
  await cerrar(p);
});

test('borrar el progreso también se puede deshacer, y al recargar ya no', async () => {
  const p = await pagina('historial', { estado: tickets('T1-01') });
  const borrar = async () => { await p.click('[data-borrar]'); await p.click('[data-borrar]'); assert.match(await p.textContent('.kpis'), /0\/40/); };
  await borrar();
  await p.click('.acciones-datos [data-deshacer]');
  assert.match(await p.textContent('.kpis'), /1\/40/);
  await borrar();
  await p.reload(); await p.waitForSelector('.vista');
  assert.equal(await p.locator('[data-deshacer]').count(), 0);
  await cerrar(p);
});

test('a las 00:30 en España la práctica cuenta para hoy', async () => {
  const p = await pagina('avisos', { hora: '2026-12-23T00:30:00' });
  await contestar(p, buena(AVISOS[0])); await p.click('[data-av-enviar]');
  assert.equal((await S(p)).avisos['N-01'].cuando, '2026-12-22T23:30:00.000Z');
  await p.goto(`${URL_APP}?test#turnos`);
  assert.match(await p.textContent('.pr-hoy'), /100 de 150/);
  const f = await leer(p, async () => { await p.goto(`${URL_APP}?test#historial`); await p.click('[data-exportar-json]'); });
  assert.equal(f.nombre, 'bluejr-copia-2026-12-23.json');
  await cerrar(p);
});

test('si el navegador no deja guardar, se avisa una sola vez', async () => {
  const p = await pagina('avisos');
  await p.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('cuota'); }; });
  await contestar(p, { tipo: 'integridad', cert: 'ccn' });
  assert.equal(await p.locator('.toast', { hasText: 'no deja guardar' }).count(), 1);
  await cerrar(p);
});

test('la búsqueda llega a todas las secciones, revisiones y expedientes', async () => {
  const p = await pagina('turnos');
  for (const [q, hash, espera] of [['mi plan', '#plan', /Mi plan/], ['triaje rápido', '#rapido', /CINCO MINUTOS/], ['N-08', '#avisos', /Web shell en el portal/], ['R-03', '#revision', /R-03/]]) {
    await p.keyboard.press('Control+k'); await p.fill('#q', q); await p.keyboard.press('Enter');
    // El hash cambia antes de que la vista se repinte: se espera a las dos cosas.
    await p.waitForFunction(([h, t]) => location.hash === h && new RegExp(t).test(document.querySelector('#main').textContent), [hash, espera.source]);
  }
  // Los títulos son públicos; las respuestas no se buscan.
  await p.keyboard.press('Control+k'); await p.fill('#q', 'MD5');
  assert.match(await p.textContent('#q-res'), /Sin resultados/);
  await cerrar(p);
});

test('acerca de: GitHub, LinkedIn, portafolio y Hack The Box', async () => {
  const p = await pagina('turnos');
  await p.click('[data-ayuda] >> visible=true'); await p.click('[data-tab="acerca"]');
  const h = await p.$$eval('.autor a', (as) => as.map((a) => a.href));
  for (const x of ['github.com/heindall92', 'linkedin.com/in/yoandyrd92', 'yoandyramirez.com', 'profile.hackthebox.com']) assert.ok(h.some((u) => u.includes(x)), x);
  await cerrar(p);
});

for (const [ancho, locale] of [[390, 'es-ES'], [320, 'en-GB']]) {
  test(`móvil ${ancho} px (${locale}): sin desbordes en avisos, plan, historial e importar`, async () => {
    const p = await pagina('avisos', { viewport: { width: ancho, height: 780 }, isMobile: true, hasTouch: true, locale });
    const cabe = async (donde) => {
      const fuera = await p.evaluate(() => [document.documentElement.scrollWidth > innerWidth ? 'página' : '', ...[...document.querySelectorAll('dialog[open] *, main *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 1 && e.offsetParent && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => `${e.tagName}.${e.className}`)].filter(Boolean));
      assert.deepEqual(fuera, [], donde);
    };
    await cabe('hechos');
    await p.click('[data-panel="ticket"]'); await cabe('decisión');
    await contestar(p, { ...buena(AVISOS[0]), plazo: 'laborables' }); await p.click('[data-av-enviar]'); await cabe('resultado');
    // El texto tampoco se corta dentro del panel.
    assert.ok(await p.evaluate(() => [...document.querySelectorAll('#adecide *')].every((e) => e.scrollWidth <= e.clientWidth + 1 || getComputedStyle(e).display === 'inline' || !e.clientWidth)), 'texto cortado');
    await p.goto(`${URL_APP}?test#plan`); await cabe('formulario del plan');
    await p.click('#f-plan [type=submit]'); await cabe('plan');
    await p.goto(`${URL_APP}?test#historial`); await cabe('historial');
    await p.click('[data-importar]'); await p.setInputFiles('#archivo', copia({})); await p.waitForSelector('[data-importar-ya]'); await cabe('importar');
    await cerrar(p);
  });
}
