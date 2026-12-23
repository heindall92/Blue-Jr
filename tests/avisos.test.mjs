/* Brechas y avisos: los diez expedientes, su corrección, el cómputo de las 72 horas y el saneado de copias. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BJ, CASOS, I18N, INDICE, leerJson } from './_util.mjs';

const AVISOS = leerJson('src/data/avisos.json').casos;
const AVI = Object.fromEntries(AVISOS.map((c) => [c.id, c]));
const bil = (o) => o && typeof o.es === 'string' && o.es.trim() && typeof o.en === 'string' && o.en.trim();
const perfecta = (c) => ({ tipo: c.tipo[0], autoridad: c.autoridad, afectados: c.afectados, cert: c.cert, plazo: c.plazo });

test('diez expedientes completos, bilingües y con cada respuesta dentro de las opciones', () => {
  assert.equal(AVISOS.length, 10);
  AVISOS.forEach((c, i) => {
    assert.equal(c.id, `N-${String(i + 1).padStart(2, '0')}`);
    for (const k of ['titulo', 'resumen', 'explica']) assert.ok(bil(c[k]), `${c.id}.${k}`);
    for (const k of ['datos', 'personas', 'proteccion', 'medidas']) assert.ok(bil(c.hechos[k]), `${c.id}.hechos.${k}`);
    assert.ok(c.tipo.length && c.tipo.every((t) => BJ.OPCIONES_AVISO.tipo.includes(t)), c.id);
    for (const k of ['autoridad', 'afectados', 'cert', 'plazo']) assert.ok(BJ.OPCIONES_AVISO[k].includes(c[k]), `${c.id}.${k}`);
    assert.ok(I18N.es.av_rol[c.rol] && c.normas.every((n) => I18N.es.av_norma[n]), c.id);
    if (c.caso) assert.ok(CASOS.some((x) => x.id === c.caso), `${c.id} enlaza ${c.caso}`);
  });
});

test('coherencia legal: el plazo solo corre si se notifica, y cada CERT exige su papel en el ENS', () => {
  for (const c of AVISOS) {
    assert.equal(c.plazo === 'constancia', c.autoridad === 'notificar', `${c.id}: plazo y autoridad`);
    if (c.afectados === 'comunicar') assert.equal(c.autoridad, 'notificar', `${c.id}: riesgo alto implica notificar`);
    assert.equal(c.tipo.includes('ninguna'), c.autoridad === 'nada', `${c.id}: sin brecha no hay nada que registrar`);
    assert.equal(c.cert === 'ccn', c.rol === 'publico', `${c.id}: CCN solo para entidades públicas`);
    assert.equal(c.cert === 'incibe', c.rol === 'encargado', `${c.id}: INCIBE-CERT obligatorio solo para quien presta servicios al sector público`);
    // Lo que obliga al CERT (ENS e impacto) tiene que poder leerse en el expediente.
    if (c.cert !== 'nadie') assert.match(c.hechos.contexto.es, /ENS.*impacto (Alto|Muy alto)/s, c.id);
  }
  for (const a of BJ.OPCIONES_AVISO.autoridad) assert.ok(AVISOS.some((c) => c.autoridad === a), `ningún expediente acaba en «${a}»`);
  assert.ok(AVISOS.some((c) => c.autoridad === 'notificar' && c.afectados === 'no'), 'falta el caso con riesgo, pero no alto');
});

test('la cronología va en orden y contiene el suceso y el momento en que se supo', () => {
  for (const c of AVISOS) {
    const h = c.cronologia.map(([t, x]) => { assert.match(t, /^2026-11-0\dT\d{2}:\d{2}$/); assert.ok(bil(x), c.id); return t; });
    assert.deepEqual(h, [...h].sort(), c.id);
    assert.ok(h.includes(c.ocurrio), `${c.id}: suceso`);
    assert.ok(h.includes(c.constancia), `${c.id}: constancia`);
    assert.ok(c.ocurrio < c.constancia, c.id);
  }
});

test('72 horas: naturales y desde la constancia, con los dos errores habituales como alternativas distintas', () => {
  const p = Object.fromEntries(BJ.plazosAviso(AVI['N-01']).map((x) => [x.id, x.vence]));
  assert.equal(p.constancia, '2026-11-08T17:20', 'jueves + 72 h = domingo');
  assert.equal(p.suceso, '2026-11-08T11:41');
  assert.equal(p.laborables, '2026-11-10T17:20', 'saltando sábado y domingo');
  for (const c of AVISOS) {
    const v = BJ.plazosAviso(c).map((x) => x.vence);
    assert.equal(new Set(v).size, 3, `${c.id}: fechas repetidas`);
    assert.deepEqual(v, [...v].sort(), c.id);
  }
  const zona = process.env.TZ;
  for (const tz of ['Europe/Madrid', 'America/Bogota', 'Pacific/Auckland']) { process.env.TZ = tz; assert.equal(BJ.plazosAviso(AVI['N-10']).find((x) => x.id === 'constancia').vence, '2026-11-10T10:00', tz); }
  if (zona === undefined) delete process.env.TZ; else process.env.TZ = zona;
});

test('corrección: 100 con todo bien, los pesos suman 100 y cada fallo resta lo suyo', () => {
  assert.equal(Object.values(BJ.PESOS_AVISO).reduce((a, b) => a + b, 0), 100);
  for (const c of AVISOS) {
    assert.equal(BJ.corregirAviso(c, perfecta(c)).nota, 100, c.id);
    assert.equal(BJ.corregirAviso(c, {}).nota, 0, c.id);
    for (const [k, peso] of Object.entries(BJ.PESOS_AVISO)) {
      const mala = BJ.OPCIONES_AVISO[k].find((v) => ![].concat(c[k]).includes(v));
      assert.equal(BJ.corregirAviso(c, { ...perfecta(c), [k]: mala }).nota, 100 - peso, `${c.id}.${k}`);
    }
  }
  // Un portátil perdido admite las dos lecturas: pérdida o posible acceso.
  for (const tipo of AVI['N-02'].tipo) assert.equal(BJ.corregirAviso(AVI['N-02'], { ...perfecta(AVI['N-02']), tipo }).nota, 100);
});

test('contestar siempre lo mismo no aprueba el conjunto', () => {
  const media = (r) => AVISOS.reduce((a, c) => a + BJ.corregirAviso(c, r).nota, 0) / AVISOS.length;
  assert.ok(media({ tipo: 'confidencialidad', autoridad: 'notificar', afectados: 'comunicar', cert: 'nadie', plazo: 'constancia' }) < BJ.UMBRAL_APTO, 'notificarlo todo');
  assert.ok(media({ tipo: 'confidencialidad', autoridad: 'registro', afectados: 'no', cert: 'nadie', plazo: 'ninguno' }) < BJ.UMBRAL_APTO, 'no notificar nunca');
});

test('copias: la nota se recalcula, lo desconocido se descarta y sin las cinco respuestas no cuenta', () => {
  const s = BJ.sanearEstado({ avisos: {
    'N-01': { ...perfecta(AVI['N-01']), autoridad: 'nada', cerrado: true, nota: 100, cuando: '2026-12-23T10:00:00Z', extra: '<img>' },
    'N-02': { tipo: 'disponibilidad', cerrado: true, nota: 100 },
    'N-03': { ...perfecta(AVI['N-03']), plazo: '<script>', cerrado: true },
    'N-99': perfecta(AVI['N-01']), toString: perfecta(AVI['N-01'])
  } }, INDICE, {}, AVI);
  assert.equal(s.avisos['N-01'].nota, 70);
  assert.ok(!('extra' in s.avisos['N-01']));
  assert.ok(!s.avisos['N-02'].cerrado);
  assert.equal(s.avisos['N-03'].plazo, null);
  assert.ok(!s.avisos['N-03'].cerrado);
  assert.deepEqual(Object.keys(s.avisos).sort(), ['N-01', 'N-02', 'N-03']);
  assert.deepEqual(BJ.sanearEstado({ avisos: [1], plan: 'x' }, INDICE, {}, AVI).avisos, {});
});
