import net from 'node:net';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
net.createServer((c) => { const s = net.connect(3306, '127.0.0.1'); c.on('data', (d) => setTimeout(() => s.writable && s.write(d), 60)); s.on('data', (d) => setTimeout(() => c.writable && c.write(d), 60)); for (const x of [c, s]) { x.on('error', () => {}); } c.on('close', () => s.destroy()); s.on('close', () => c.destroy()); }).listen(3307);
for (const [modo, puerto, db] of [['start', 3101, '3306'], ['start', 3102, '3307'], ['dev', 3103, '3307']]) {
  const p = spawn('npx', ['next', modo, '-p', String(puerto)], { env: { ...process.env, DB_PORT: db }, stdio: 'ignore', detached: true });
  for (let i = 0; i < 60; i++) { try { await fetch(`http://localhost:${puerto}/`); break; } catch { await espera(500); } }
  const nav = await chromium.launch({ channel: 'chrome' }), pg = await (await nav.newContext({ viewport: { width: 400, height: 900 } })).newPage();
  let n = 0; const ver = (t) => { n++; if (n <= 4) console.log('DIAG', modo, db, pg.url(), t.slice(0, 6000)); };
  pg.on('pageerror', (e) => ver(e.message)); pg.on('console', (m) => { if (m.type() === 'error') ver(m.text()); });
  await pg.goto(`http://localhost:${puerto}/`); await pg.waitForTimeout(3000);
  await pg.fill('[name=usuario]', 'ana'); await pg.fill('[name=clave]', 'clave de muestra'); await pg.click('button[type=submit]'); await pg.waitForURL('**/resumen', { waitUntil: 'networkidle' });
  console.log('DIAG', modo, db, 'tras entrar', n);
  for (let k = 0; k < 6; k++) for (const r of ['resumen', 'registrar', 'movimientos', 'distribuidores', 'metas', 'ayuda']) { const a = n; await pg.goto(`http://localhost:${puerto}/${r}`, { waitUntil: 'networkidle' }); if (n > a) console.log('DIAG', modo, db, 'vuelta', k, r, n - a); }
  console.log('DIAG', modo, db, 'total', n);
  await nav.close(); try { process.kill(-p.pid); } catch { /* ya cerró */ }
}
process.exit(0);
