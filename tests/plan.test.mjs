/* Mi plan, el archivo .ics y el día local. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BJ, INDICE, TURNOS } from './_util.mjs';

const GRUPOS = { ...Object.fromEntries(TURNOS.map((t) => [t.id, t.casos.map((c) => c.id)])), R: Array.from({ length: 10 }, (_, i) => 'R-' + i), N: Array.from({ length: 10 }, (_, i) => 'N-' + i) };
const enZona = (tz, f) => { const antes = process.env.TZ; process.env.TZ = tz; try { f(); } finally { if (antes === undefined) delete process.env.TZ; else process.env.TZ = antes; } };

test('catorce sesiones que cubren cada ejercicio una sola vez', () => {
  const s = BJ.sesionesPlan(GRUPOS);
  assert.equal(s.length, 14);
  const items = s.flatMap((x) => x.items);
  assert.equal(items.length, 60);
  assert.deepEqual([...items].sort(), Object.values(GRUPOS).flat().sort());
  assert.ok(BJ.IDS_PLAN.indexOf('N-a') > BJ.IDS_PLAN.indexOf('T4-b'), 'los expedientes vienen de alertas de los turnos 2 y 4');
});

test('reparto: una sesión por día elegido, en orden, cruzando mes, año y cambio de hora', () => {
  const f = BJ.repartirPlan(BJ.IDS_PLAN, '2026-12-23', [1, 3]);
  const v = Object.values(f);
  assert.deepEqual(v.slice(0, 4), ['2026-12-23', '2026-12-28', '2026-12-30', '2027-01-04']);
  assert.equal(new Set(v).size, 14);
  assert.deepEqual(v, [...v].sort());
  assert.deepEqual(Object.values(BJ.repartirPlan(['T1-a', 'T1-b'], '2027-03-28', [7, 1])), ['2027-03-28', '2027-03-29']);
  assert.deepEqual(BJ.repartirPlan(BJ.IDS_PLAN, '2026-12-23', []), {});
  assert.deepEqual(BJ.repartirPlan(BJ.IDS_PLAN, '2026-12-23', [0, 9]), {}, 'días imposibles no dejan el bucle sin fin');
});

test('.ics válido: CRLF, 75 octetos por línea, texto escapado y sin partir caracteres', () => {
  const titulo = 'Turno 2 · Correo, suplantación; «ñ» \\ ' + 'á'.repeat(80);
  const ics = BJ.icsPlan([{ id: 'T2-a', fecha: '2026-12-31', titulo, texto: 'uno\ndos' }], { hora: '23:30', sello: '2026-12-23T10:00:00Z' });
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.ok(!/[^\r]\n/.test(ics), 'saltos sin CR');
  for (const l of ics.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75, `${Buffer.byteLength(l)}: ${l}`);
  const plano = ics.replace(/\r\n /g, '');
  assert.ok(plano.includes('SUMMARY:Turno 2 · Correo\\, suplantación\\; «ñ» \\\\ ' + 'á'.repeat(80)));
  assert.ok(plano.includes('DESCRIPTION:uno\\ndos'));
  assert.ok(plano.includes('DTSTART:20261231T233000\r\n') && plano.includes('DTEND:20270101T001500\r\n'), 'cruza la medianoche y el año');
  assert.ok(plano.includes('DTSTAMP:20261223T100000Z'));
  assert.equal(plano.match(/BEGIN:VEVENT/g).length, 1);
});

test('copias: el plan se sanea campo a campo', () => {
  const s = (plan) => BJ.sanearEstado({ plan }, INDICE).plan;
  assert.equal(s(null), null);
  assert.equal(s({ fechas: { 'T9-z': '2026-12-23' } }), null, 'sin sesiones conocidas no hay plan');
  assert.deepEqual(s({ fechas: { 'T1-a': '2026-12-23', 'T1-b': '<img>', 'T2-a': '2026-99-99' }, dias: [7, 1, 'x', 1, 12], hora: '25:00', extra: 1 }), { fechas: { 'T1-a': '2026-12-23' }, dias: [1, 7], hora: '19:00' });
});

test('el día es el de quien practica: a las 00:30 en España ya es hoy', () => {
  enZona('Europe/Madrid', () => {
    assert.equal(BJ.diaLocal('2026-12-22T23:30:00Z'), '2026-12-23');
    assert.equal(BJ.diaLocal('2026-12-23'), '2026-12-23', 'una fecha sin hora no se mueve');
    const p = BJ.progreso({ a: { nota: 80, cuando: '2026-12-21T23:30:00Z' }, b: { nota: 90, cuando: '2026-12-22T23:30:00Z' } }, '2026-12-23');
    assert.equal(p.xpHoy, 90); assert.equal(p.racha, 2);
  });
  enZona('America/Bogota', () => assert.equal(BJ.diaLocal('2026-12-23T03:00:00Z'), '2026-12-22'));
});
