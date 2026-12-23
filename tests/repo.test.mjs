/* Coherencia del repositorio: build al día, CSP, i18n, versión y enlaces del README. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { ROOT, BJ, I18N } from './_util.mjs';
import { build, VERSION } from '../scripts/build.mjs';

const html = build();

test('dist/index.html e index.html están al día con src/', () => {
  for (const f of ['dist/index.html', 'index.html']) assert.equal(readFileSync(join(ROOT, f), 'utf8'), html, `${f} desactualizado: npm run build`);
});

test('CSP estricta por hashes y sin recursos externos', () => {
  const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /script-src 'sha256-[^']+'/);
  assert.doesNotMatch(csp, /'unsafe-eval'|script-src[^;]*'unsafe-inline'/);
  assert.match(csp, /connect-src 'none'/);
  assert.doesNotMatch(html, /<(script|link|img|iframe)[^>]+(src|href)=["']https?:/i);
  assert.doesNotMatch(html, /fonts\.googleapis|cdn\.|unpkg|jsdelivr/);
});

test('i18n: mismas claves y misma forma en español e inglés', () => {
  const forma = (o, p = '') => Object.entries(o).flatMap(([k, v]) => Array.isArray(v) ? [`${p}${k}[${v.length}]`] : v && typeof v === 'object' ? forma(v, `${p}${k}.`) : [`${p}${k}`]).sort();
  assert.deepEqual(forma(I18N.en), forma(I18N.es));
});

test('una sola versión: package.json, CHANGELOG y README', () => {
  assert.match(VERSION, /^\d+\.\d+\.\d+$/);
  assert.ok(html.includes(`'${VERSION}'`), 'versión en el HTML');
  assert.match(readFileSync(join(ROOT, 'CHANGELOG.md'), 'utf8'), new RegExp(`## \\[${VERSION.replace(/\./g, '\\.')}\\]`));
  assert.ok(readFileSync(join(ROOT, 'README.md'), 'utf8').includes(VERSION), 'README sin la versión');
});

test('el README enlaza ficheros que existen y sus cifras cuadran con el código', () => {
  const md = readFileSync(join(ROOT, 'README.md'), 'utf8');
  for (const m of md.matchAll(/\]\((?!https?:|mailto:|#)([^)#\s]+)/g)) assert.ok(existsSync(join(ROOT, m[1])), `enlace roto ${m[1]}`);
  for (const [k, v] of Object.entries(BJ.PESOS)) assert.ok(md.includes(`| ${v} |`), `peso ${k} en el README`);
  assert.ok(md.includes(`${BJ.UMBRAL_APTO}`), 'umbral en el README');
});

test('README: las etiquetas <p> están emparejadas (sin aperturas ni cierres huérfanos)', () => {
  const md = readFileSync(join(ROOT, 'README.md'), 'utf8').replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, ''); // el código no son etiquetas
  let abiertos = 0;
  for (const [i, linea] of md.split('\n').entries()) {
    for (const m of linea.matchAll(/<(\/?)p(?=[\s>])/g)) {
      abiertos += m[1] ? -1 : 1;
      assert.ok(abiertos >= 0 && abiertos <= 1, `README.md:${i + 1}: <p> ${m[1] ? 'cerrado sin abrir' : 'anidado'}`);
    }
  }
  assert.equal(abiertos, 0, 'queda un <p> sin cerrar');
});

test('portada: una imagen WebP por acento y tema, todas incrustadas, y ninguna imagen suelta en la raíz', async () => {
  const { ACENTOS, TEMAS_PORTADA, buildImagenes } = await import('../scripts/build.mjs');
  assert.equal(ACENTOS.length, 7);
  const css = buildImagenes();
  for (const a of ACENTOS) {
    for (const t of TEMAS_PORTADA) {
      const f = join(ROOT, 'src/img', `portada-${a}-${t}.webp`);
      assert.ok(existsSync(f), `falta src/img/portada-${a}-${t}.webp`);
      const b = readFileSync(f);
      assert.equal(b.subarray(8, 12).toString(), 'WEBP', `${a}-${t} no es WebP`);
      assert.ok(b.length < 120 * 1024, `${a}-${t} pesa demasiado (${b.length} bytes)`);
      assert.ok(css.includes(`--portada-${a}-${t}: url(data:image/webp;base64,`), `${a}-${t} sin incrustar`);
    }
    assert.ok(css.includes(`[data-accent='${a}'] { --portada-oscuro: var(--portada-${a}-oscuro); --portada-claro: var(--portada-${a}-claro); }`), `${a} sin regla`);
  }
  assert.ok(css.indexOf(':root { --portada-oscuro') < css.indexOf("[data-accent='rosa']"), 'el azul por defecto va antes que los acentos');
  const sueltas = readdirSync(ROOT).filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f));
  assert.deepEqual(sueltas, [], 'imágenes sueltas en la raíz del repositorio');
});

test('autoría y licencia', () => {
  assert.match(readFileSync(join(ROOT, 'LICENSE'), 'utf8'), /Yoandy Ramírez Delgado/);
  assert.match(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).author, /Yoandy Ramírez Delgado/);
});

test('GitHub Pages: index.html es la aplicación (en main y en dist/) y no queda ninguna dirección vieja', () => {
  const app = readFileSync(join(ROOT, 'index.html'), 'utf8');
  assert.match(app, /const BJ = /, 'la raíz es la aplicación, no una redirección');
  assert.doesNotMatch(app, /http-equiv="refresh"/);
  assert.ok(existsSync(join(ROOT, '.nojekyll')), 'sin Jekyll: se sirve tal cual');
  for (const f of ['bluejr.html', 'dist/bluejr.html']) assert.ok(!existsSync(join(ROOT, f)), `${f} ya no existe`);
  // Ningún enlace al nombre de archivo ni a la dirección de antes del cambio de nombre.
  const viejo = /bluejr\.html|github\.io\/bluejr\b|github\.com\/heindall92\/bluejr\b/i;
  for (const f of ['README.md', 'CONTRIBUTING.md', 'SECURITY.md', 'ROADMAP.md', 'index.html', 'src/index.html', 'src/app/01-core.js', '.github/workflows/ci.yml', '.github/workflows/pages.yml', 'package.json']) {
    assert.doesNotMatch(readFileSync(join(ROOT, f), 'utf8'), viejo, `${f} apunta a una dirección vieja`);
  }
});

test('Pin UI: cada componente adaptado lleva su cabecera y NOTICE recoge la licencia MIT', () => {
  const notice = readFileSync(join(ROOT, 'NOTICE'), 'utf8');
  assert.match(notice, /Pin UI/); assert.match(notice, /MIT License/);
  for (const f of ['src/styles/pinui.css', 'src/app/04g-plan.js', 'src/app/04h-copia.js']) assert.match(readFileSync(join(ROOT, f), 'utf8'), /Adapted from Pin UI \(MIT\)/, f);
  for (const k of ['calendar-card', 'task-card', 'dynamic-drop-zone']) assert.ok(notice.includes(k), k);
});

test('CI: el sistema está fijado a una versión que admite Playwright', () => {
  for (const f of ['ci', 'pages']) assert.doesNotMatch(readFileSync(join(ROOT, `.github/workflows/${f}.yml`), 'utf8'), /runs-on: ubuntu-latest/, f);
});
