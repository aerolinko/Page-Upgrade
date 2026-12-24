// Hace las imágenes de la página de Ayuda con el panel de verdad y datos inventados.
// Lo corre .github/workflows/capturas.yml. Borra y crea sus tablas, por eso solo acepta la base hielo_prueba.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import mysql from 'mysql2/promise';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { crearClave } from '../app/lib/clave.ts';
import { ahoraEnCaracas, diaSemana, sumarDias } from '../app/lib/dominio.ts';

const { DB_HOST, DB_USER, DB_PASS, DB_NAME, WEB = 'http://localhost:3000', SALIDA = 'capturas' } = process.env;
if (DB_NAME !== 'hielo_prueba') throw new Error('Solo se puede correr contra la base hielo_prueba.');

// ---------- datos inventados ----------
const GENTE = ['Marta Rivas', 'Luis Peña', 'Carla Soto', 'Pedro León', 'Andrea Gil', 'José Marín'];
let semilla;
const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
const entre = (a, b) => Math.round(a + azar() * (b - a));
const reloj = (h, m) => `${String(h % 12 || 12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${h < 12 ? 'a.m.' : 'p.m.'}`;

async function sembrar() {
  semilla = 7; // los mismos datos en claro y en oscuro
  const cn = await mysql.createConnection({ host: DB_HOST, user: DB_USER, password: DB_PASS, database: DB_NAME });
  const correr = (s, v = []) => cn.query(s, v);
  for (const t of ['usuarios', 'rol', 'registrocompleto', 'meta', 'distribuidor']) await correr(`DROP TABLE IF EXISTS ${t}`);
  await correr('CREATE TABLE rol (rol_id INT AUTO_INCREMENT PRIMARY KEY, nombre VARCHAR(45))');
  await correr('CREATE TABLE usuarios (username VARCHAR(45) PRIMARY KEY, pass VARCHAR(100), fk_rol INT)');
  await correr('CREATE TABLE distribuidor (distribuidor_id INT AUTO_INCREMENT PRIMARY KEY, cedula INT NOT NULL UNIQUE, primer_nombre VARCHAR(45), segundo_nombre VARCHAR(45), primer_apellido VARCHAR(45), segundo_apellido VARCHAR(45), telefono VARCHAR(20), fecha_contrato TIMESTAMP DEFAULT CURRENT_TIMESTAMP, activo BOOLEAN DEFAULT 1)');
  await correr('CREATE TABLE registrocompleto (registro_id INT AUTO_INCREMENT PRIMARY KEY, tipodemovimiento VARCHAR(45), cantidad INT, peso VARCHAR(10), hora VARCHAR(20), fecha_correcta DATE, cod_distribuidor INT NULL)');
  await correr('CREATE TABLE meta (meta_id INT AUTO_INCREMENT PRIMARY KEY, meta INT, fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP, alcanzada BOOLEAN DEFAULT 0, tipo VARCHAR(45))');
  execFileSync('mysql', ['-h', DB_HOST, '-u', DB_USER, `-p${DB_PASS}`, DB_NAME], { input: readFileSync(new URL('../../SQL/2026-12-panel-nuevo.sql', import.meta.url)) });

  await correr("INSERT INTO rol (nombre) VALUES ('presidente')");
  await correr("INSERT INTO usuarios VALUES ('ana', ?, 1)", [crearClave('clave de muestra')]);
  await correr('INSERT INTO distribuidor (cedula, primer_nombre, segundo_nombre, primer_apellido, segundo_apellido, telefono, fecha_contrato, activo) VALUES ?',
    [GENTE.map((n, i) => [10000 + i, n.split(' ')[0], '', n.split(' ')[1], '', `0414555010${i}`, '2025-08-29 10:00:00', i !== 5])]);

  const hoy = ahoraEnCaracas().fecha, inicio = `${sumarDias(hoy, -130).slice(0, 7)}-01`, hay = { 3: 0, 6: 0 }, filas = [];
  const poner = (d, tipo, p, q, h, m, c = null) => { hay[p] += tipo === 'Produccion' ? q : -q; filas.push([tipo, q, `${p}Kg`, reloj(h, m), d, c]); };
  for (let d = inicio; d <= hoy; d = sumarDias(d, 1)) {
    const domingo = diaSemana(d) === 0, dia = [];
    for (const [p, tope] of [[3, 950], [6, 2500]]) if (hay[p] < tope && !domingo) dia.push([p === 3 ? 7 : 9, entre(0, 50), 'Produccion', p, Math.min(900, Math.ceil(((tope - hay[p]) * (d < sumarDias(inicio, 6) ? 1 : 0.75) + 60) / 50) * 50)]);
    for (let i = entre(5, 8) - (domingo ? 3 : 0); i > 0; i--) {
      const h = [8, 10, 11, 13, 14, 15, 16, 16, 17][entre(0, 8)], c = azar() < 0.42 ? null : [1, 1, 2, 3, 4, 5, 5, 6][entre(0, 7)];
      dia.push([h, entre(0, 59), 'Venta', azar() < 0.4 ? 3 : 6, entre(c ? 30 : 10, c ? 85 : 55), c]);
    }
    if (azar() < 0.16) dia.push([12, entre(0, 59), azar() < 0.7 ? 'Bolsa defectuosa' : 'Evento/Regalo', azar() < 0.5 ? 3 : 6, entre(3, 20)]);
    dia.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (const [h, m, t, p, q, c] of dia) if (t === 'Produccion' || hay[p] >= q) poner(d, t, p, q, h, m, c);
  }
  await correr('INSERT INTO registrocompleto (tipodemovimiento, cantidad, peso, hora, fecha_correcta, cod_distribuidor) VALUES ?', [filas]);
  const [[ventas]] = await correr("SELECT SUM(cantidad) AS q, COUNT(DISTINCT fecha_correcta) AS dias FROM registrocompleto WHERE tipodemovimiento = 'Venta' AND fecha_correcta >= ?", [`${hoy.slice(0, 7)}-01`]);
  const mes = Math.round((Number(ventas.q) / Number(ventas.dias)) * 31 / 500) * 500;
  await correr("INSERT INTO meta (meta, tipo, fecha_creacion) VALUES (?, 'Venta', ?), (?, 'Venta', ?), (?, 'Venta', ?)", [mes - 1500, `${inicio} 09:00:00`, mes - 500, `${sumarDias(inicio, 62).slice(0, 7)}-01 09:00:00`, mes + 500, `${hoy.slice(0, 7)}-01 09:00:00`]);
  await cn.end();
}

// ---------- imágenes ----------
async function retratar(modo) {
  const nav = await chromium.launch({ channel: 'chrome' });
  const cx = await nav.newContext({ viewport: { width: 400, height: 3000 }, deviceScaleFactor: 2, colorScheme: modo, reducedMotion: 'reduce', locale: 'es-VE', timezoneId: 'America/Caracas' });
  const pg = await cx.newPage();
  pg.on('pageerror', (e) => console.log('ERROR DE PÁGINA', modo, pg.url(), pg.viewportSize().width, e.message.slice(0, 120)));
  pg.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLA', modo, pg.url(), m.text().slice(0, 400)); });
  mkdirSync(`${SALIDA}/revision`, { recursive: true });
  const guardar = (nombre, png) => sharp(png).webp({ quality: 84 }).toFile(`${SALIDA}/${nombre}${modo === 'dark' ? '-oscuro' : ''}.webp`);
  const intentar = async (nombre, f) => { try { await guardar(nombre, await f()); } catch (e) { console.log('FALTÓ', modo, nombre, e.message.split('\n')[0]); process.exitCode = 1; } };
  const ir = async (ruta) => { await pg.goto(`${WEB}${ruta}`, { waitUntil: 'networkidle' }); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(400); };
  const tarjeta = (t) => pg.locator('.MuiCard-root', { has: pg.locator('h2', { hasText: t }) }).first();
  const dialogo = async () => { await pg.waitForTimeout(500); return pg.locator('.MuiDialog-paper').screenshot(); };
  /** Recorta desde el borde de arriba de un elemento hasta el borde de abajo de otro. */
  const tramo = async (a, b, m = 10) => {
    const x = await a.boundingBox(), y = await b.boundingBox();
    return pg.screenshot({ clip: { x: 0, y: Math.max(0, x.y - m), width: 400, height: y.y + y.height - x.y + 2 * m } });
  };

  await ir('/');
  await pg.fill('[name=usuario]', 'ana'); await pg.fill('[name=clave]', 'clave de muestra');
  await pg.click('button[type=submit]'); await pg.waitForURL('**/resumen');

  await ir('/resumen');
  const letras = await pg.evaluate(() => [...document.fonts].filter((x) => x.status === 'loaded').length);
  if (letras < 2) console.log('FALTÓ', modo, 'una de las letras');
  await intentar('resumen-inventario', () => tarjeta(/^Inventario$/).screenshot());
  await intentar('resumen-meta', () => tarjeta(/meta/).screenshot());
  await intentar('resumen-dias', () => tarjeta(/agotarse/).screenshot());
  const flujo = tarjeta(/producción cubrió|Salió más/);
  await intentar('resumen-flujo', () => flujo.screenshot());
  await intentar('resumen-calendario', async () => {
    await flujo.scrollIntoViewIfNeeded();
    await flujo.locator('.MuiInputAdornment-root button').first().click(); await pg.waitForTimeout(500);
    const png = await tramo(flujo, pg.locator('.MuiDateCalendar-root'));
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
    return png;
  });
  await intentar('resumen-horas', () => tarjeta(/^El pico es/).screenshot());
  await intentar('resumen-tabla', async () => { await tarjeta(/meta/).getByLabel(/ver como tabla/).click(); await pg.mouse.move(1, 1); await pg.waitForTimeout(400); return tarjeta(/meta/).screenshot(); });

  await pg.setViewportSize({ width: 400, height: 1700 });
  await ir('/registrar');
  const form = pg.locator('form.MuiCard-root');
  await intentar('registrar-vacio', () => form.screenshot());
  await intentar('registrar-produccion', async () => {
    await pg.getByRole('button', { name: 'Producción', exact: true }).click(); await pg.getByRole('button', { name: /^6 kg/ }).click(); await pg.getByRole('button', { name: '500', exact: true }).click();
    await pg.evaluate(() => document.activeElement?.blur()); await pg.mouse.move(1, 1); await pg.waitForTimeout(400); return form.screenshot();
  });
  await pg.setViewportSize({ width: 400, height: 1010 });
  await intentar('registrar-venta', async () => {
    await pg.getByRole('button', { name: 'Venta', exact: true }).click(); await pg.getByRole('button', { name: /^3 kg/ }).click(); await pg.getByRole('button', { name: '50', exact: true }).click();
    await pg.getByRole('combobox', { name: 'Comprador' }).click(); await pg.getByRole('option', { name: 'Marta Rivas' }).click();
    await pg.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); }); await pg.waitForTimeout(400);
    return pg.screenshot();
  });
  await pg.setViewportSize({ width: 400, height: 1700 });
  await intentar('registrar-no-alcanza', async () => { await pg.getByRole('button', { name: /^3 kg/ }).click(); await pg.getByRole('textbox', { name: 'Cantidad de bolsas' }).fill('990'); await pg.waitForTimeout(300); return tramo(pg.locator('#parte-peso'), pg.locator('#parte-cantidad')); });
  await intentar('registrar-especial', async () => { await pg.getByRole('textbox', { name: 'Cantidad de bolsas' }).fill('5'); await pg.getByRole('button', { name: 'Especial', exact: true }).click(); await pg.getByRole('button', { name: 'Bolsa defectuosa' }).click(); await pg.waitForTimeout(400); return form.screenshot(); });

  await ir('/movimientos');
  await intentar('movimientos-anular', async () => { await pg.getByRole('button', { name: 'Anular movimiento' }).nth(3).click(); await pg.locator('.MuiDialog-paper').getByLabel('Motivo').fill('Se registró dos veces'); return dialogo(); });
  await ir('/movimientos');
  await intentar('movimientos-corregir', async () => {
    await pg.getByRole('button', { name: /corregir/i }).nth(1).click(); await pg.waitForTimeout(300);
    const d = pg.locator('.MuiDialog-paper'); await d.getByLabel('Cantidad correcta').fill('25'); await d.getByLabel('Motivo').fill('Se escribió mal la cantidad');
    const png = await dialogo();
    await d.getByRole('button', { name: 'Guardar corrección' }).click(); await d.waitFor({ state: 'detached' });
    return png;
  });
  await ir('/movimientos');
  await intentar('movimientos-lista', () => pg.screenshot({ clip: { x: 0, y: 60, width: 400, height: 1000 } }));

  await pg.setViewportSize({ width: 400, height: 3000 });
  await ir('/reportes');
  await intentar('reportes-anio', () => pg.screenshot({ clip: { x: 0, y: 60, width: 400, height: 760 } }));
  await pg.getByRole('link', { name: /noviembre/i }).first().click(); await pg.waitForURL('**/reportes/2*'); await pg.waitForTimeout(900);
  await intentar('reportes-mes', () => tramo(pg.getByRole('link', { name: 'Todos los meses' }), tarjeta(/^Ventas acumuladas/)));
  await intentar('reportes-compradores', () => tarjeta(/distribuidores mueven/).screenshot());
  await intentar('reportes-pdf', async () => {
    const [d] = await Promise.all([pg.waitForEvent('download'), pg.getByRole('button', { name: 'Descargar PDF' }).click()]);
    console.log('PDF', d.suggestedFilename());
    await d.saveAs(`${SALIDA}/reporte.pdf`);
    execFileSync('pdftoppm', ['-r', '96', '-png', '-singlefile', `${SALIDA}/reporte.pdf`, `${SALIDA}/reporte`]);
    return readFileSync(`${SALIDA}/reporte.png`);
  });
  await pg.setViewportSize({ width: 400, height: 1700 });

  await ir('/distribuidores');
  await intentar('distribuidores-tarjetas', () => pg.screenshot({ clip: { x: 0, y: 60, width: 400, height: 620 } }));
  await intentar('distribuidores-ficha', async () => { await pg.locator('.MuiCardActionArea-root').first().click(); return dialogo(); });
  await ir('/distribuidores');
  await intentar('distribuidores-nuevo', async () => { await pg.getByRole('button', { name: 'Añadir distribuidor' }).click(); return dialogo(); });

  await ir('/metas');
  await intentar('metas-mes', () => tarjeta(/^Ventas de/).screenshot());
  await intentar('metas-historial', () => tarjeta(/^Meta de cada mes/).screenshot());
  await intentar('metas-definir', async () => { await pg.getByRole('button', { name: 'Definir meta' }).click(); return dialogo(); });

  // Vistas completas, solo para revisar.
  for (const [w, h] of [[400, 860], [1366, 820]]) for (const r of ['resumen', 'registrar', 'movimientos', 'reportes', `reportes/${sumarDias(ahoraEnCaracas().fecha, -40).slice(0, 7)}`, 'distribuidores', 'metas', 'ayuda']) {
    await pg.setViewportSize({ width: w, height: h }); await ir(`/${r}`);
    if (r === 'ayuda') { const temas = pg.getByRole('group', { name: 'Secciones de la ayuda' }).getByRole('button'); const n = await temas.count(); for (let i = 0; i < n; i++) { await temas.nth(i).click(); await pg.evaluate(async () => { const l = [...document.querySelectorAll('main img')]; l.forEach((x) => { x.loading = 'eager'; }); await Promise.all(l.map((x) => x.decode().catch(() => undefined))); }); const sobra = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (sobra > 0) console.log('SE SALE', w, r, i, sobra); await sharp(await pg.screenshot({ fullPage: true })).webp({ quality: 70 }).toFile(`${SALIDA}/revision/${w}-${r}${i}-${modo}.webp`); } if (n) continue; }
    const sobra = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (sobra > 0) console.log('SE SALE', w, r, sobra);
    const cortadas = await pg.evaluate(() => [...document.querySelectorAll('.MuiTableContainer-root')].filter((x) => x.scrollWidth > x.clientWidth + 1).length);
    if (cortadas) console.log('SE SALE una tabla', w, r);
    await sharp(await pg.screenshot({ fullPage: true })).webp({ quality: 70 }).toFile(`${SALIDA}/revision/${w}-${r.replace('/', '_')}-${modo}.webp`);
  }
  await nav.close();
}

for (const modo of ['light', 'dark']) { await sembrar(); await retratar(modo); }
