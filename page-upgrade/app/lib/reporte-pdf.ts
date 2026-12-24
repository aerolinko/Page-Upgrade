// El reporte de un mes en una hoja carta. Los números y las frases salen de reporte.ts, igual que en la pantalla.
import { fechaLarga, mayuscula, mesLargo, nf, nombreMes, tope, type Resumen } from './dominio.ts';
import { ALTO, ANCHO, anchoTexto, Pdf } from './pdf.ts';
import { fichaMes, type Ficha } from './reporte.ts';

const AZUL = '#3c57a6', CELESTE = '#1a9fd4', CLARO = '#a0d1eb', FONDO = '#e3f3fa', GRIS = '#525b78', LINEA = '#d3d9ea', TINTA = '#141b33';
const M = 42, DER = ANCHO - M, PIE = ALTO - 30;
/** El cristal de public/logo.svg, en un cuadro de 1 × 1. */
const LOGO: [string, [number, number][][]][] = [['#4f65b0',[[[0.5011,0.4956],[0.5833,0.8111],[0.5956,0.8278],[0.6472,0.775],[0.6028,0.5989],[0.7806,0.64],[0.8333,0.5822]],[[0.49,0.4956],[0.1583,0.59],[0.2156,0.6433],[0.3861,0.5972],[0.3456,0.775],[0.4067,0.8278]],[[0.1583,0.3956],[0.4917,0.4861],[0.4011,0.1556],[0.3444,0.2111],[0.3861,0.3861],[0.2111,0.3433]],[[0.5844,0.1544],[0.5011,0.4861],[0.8306,0.3972],[0.7789,0.34],[0.6028,0.3844],[0.6433,0.21]]]],['#5b8fcb',[[[0.3267,0.6622],[0.0789,0.7322],[0.1333,0.7861],[0.2211,0.7667],[0.2011,0.8528],[0.2611,0.9067]],[[0.6622,0.6583],[0.7278,0.9028],[0.7878,0.8489],[0.7694,0.7611],[0.8556,0.7822],[0.9111,0.7278]],[[0.0778,0.2544],[0.0806,0.2622],[0.325,0.3233],[0.26,0.0806],[0.2,0.1333],[0.2178,0.2211],[0.1322,0.2011]],[[0.7278,0.0767],[0.6622,0.3211],[0.9111,0.2567],[0.8556,0.1972],[0.7694,0.2167],[0.7878,0.1289]]]],['#4bc9f1',[[[0.4933,0.6694],[0.4122,0.9878],[0.4944,0.9267],[0.5767,0.9878]],[[0.9889,0.4111],[0.6678,0.4944],[0.9889,0.5767],[0.9278,0.4944]],[[0.0,0.4111],[0.0611,0.4889],[0.0011,0.5767],[0.3222,0.4944]],[[0.4122,0.0011],[0.5,0.3178],[0.5767,0.0011],[0.4989,0.0611]]]]];

export const nombreArchivo = (mes: string): string => `Reporte ${mesLargo(mes)} - Hielo Tia Ana.pdf`;

function encabezado(p: Pdf, mes: string): void {
  for (const [color, figuras] of LOGO) for (const f of figuras) p.camino(f.map(([x, y]) => [M + x * 42, 32 + y * 42] as const), { relleno: color });
  p.texto(M + 53, 51, 'Hielo Tía Ana', { t: 15, negrita: true });
  p.texto(M + 53, 66, 'Reporte del mes', { t: 10.5, color: GRIS });
  p.texto(DER, 51, mayuscula(mesLargo(mes)), { t: 15, negrita: true, a: 'fin' });
  p.linea(M, 84, DER, 84, { color: AZUL, g: 2.2 });
}

function acumuladas(p: Pdf, f: Ficha, x0: number, y0: number, w: number, h: number): void {
  const l = x0 + 36, mx = tope(Math.max(1, f.meta ?? 0, f.acumulado[f.acumulado.length - 1], ...(f.acumuladoPrevio ?? [])) * 1.02);
  const x = (i: number) => l + (i / 31) * (x0 + w - l), y = (v: number) => y0 + h - (v / mx) * h, puntos = (c: number[]) => c.map((v, i) => [x(i), y(v)] as const);
  for (const k of [0, 0.5, 1]) { p.linea(l, y(mx * k), x0 + w, y(mx * k), { color: k ? LINEA : GRIS, g: 0.75 }); p.texto(l - 5, y(mx * k) + 3, nf(mx * k), { t: 9, color: GRIS, a: 'fin' }); }
  const c = puntos(f.acumulado), fin = c[c.length - 1];
  p.camino([...c, [fin[0], y(0)], [l, y(0)]], { relleno: FONDO });
  if (f.meta !== null) { p.linea(l, y(f.meta), x0 + w, y(f.meta), { color: GRIS, guion: [5, 3] }); p.texto(l + 4, y(f.meta) + (y(f.meta) - y0 < 16 ? 11 : -5), `Meta ${nf(f.meta)}`, { t: 9, negrita: true }); }
  if (f.acumuladoPrevio) p.camino(puntos(f.acumuladoPrevio), { color: GRIS, g: 1.2, guion: [3, 2.5] });
  p.camino(c, { color: CELESTE, g: 2 });
  p.circulo(fin[0], fin[1], 3.4, CELESTE);
  for (const i of [1, 8, 15, 22, 30]) p.texto(x(i), y0 + h + 13, String(i), { t: 9, color: GRIS, a: 'medio' });
}

function semanas(p: Pdf, f: Ficha, x0: number, y0: number, w: number, h: number): void {
  const l = x0 + 36, n = f.semanas.length, bw = (x0 + w - l) / n, cw = Math.min(20, bw - 10), mx = tope(Math.max(1, ...f.semanas.map((s) => Math.max(s.kg3 + s.kg6, s.antes))) * 1.05), k = h / mx, base = y0 + h;
  for (const q of [0, 0.5, 1]) { p.linea(l, base - h * q, x0 + w, base - h * q, { color: q ? LINEA : GRIS, g: 0.75 }); p.texto(l - 5, base - h * q + 3, nf(mx * q), { t: 9, color: GRIS, a: 'fin' }); }
  f.semanas.forEach((s, i) => {
    const cx = l + (i + 0.5) * bw, suma = s.kg3 + s.kg6, choca = s.antes * k > suma * k - 4 && s.antes * k < suma * k + 17;
    p.rect(cx - cw / 2, base - s.kg6 * k, cw, s.kg6 * k, CELESTE);
    p.rect(cx - cw / 2, base - suma * k, cw, s.kg3 * k, CLARO);
    if (f.previo && s.antes > 0) p.linea(cx - cw / 2 - 4, base - s.antes * k, cx + cw / 2 + 4, base - s.antes * k, { color: TINTA, g: 1.5 });
    if (suma > 0) p.texto(cx, base - (choca && f.previo ? Math.max(suma, s.antes) : suma) * k - 5, nf(suma), { t: 9, negrita: true, a: 'medio' });
    p.texto(cx, base + 13, s.rango, { t: 9, color: GRIS, a: 'medio' });
  });
}

function leyenda(p: Pdf, x: number, y: number, items: readonly (readonly [string, string])[]): void {
  for (const [color, t] of items) { p.rect(x, y - 7, 8, 8, color); p.texto(x + 11, y, t, { t: 9, color: GRIS }); x += 22 + anchoTexto(t, 9); }
}

export function pdfDelMes(r: Resumen, mes: string): Uint8Array<ArrayBuffer> {
  const p = new Pdf(), f = fichaMes(r, mes), previo = f.previo ? nombreMes(f.previo) : null;
  encabezado(p, mes);
  let y = p.parrafo(M, 108, DER - M, f.titulo, { t: 17, negrita: true });
  y = p.parrafo(M, y - 3, DER - M, f.nota, { t: 10.5, color: GRIS });

  const w = (DER - M) / 4;
  p.marco(M, y, DER - M, 60, LINEA);
  f.cifras.forEach((c, i) => {
    const x = M + i * w;
    if (i) p.linea(x, y, x, y + 60, { color: LINEA, g: 0.75 });
    p.texto(x + 10, y + 17, c.nombre, { t: 10, color: GRIS });
    p.texto(x + 10, y + 37, nf(c.ahora), { t: 18, negrita: true });
    if (c.antes !== null) p.texto(x + 10, y + 51, `${mayuscula(previo ?? '')}: ${nf(c.antes)}`, { t: 9, color: GRIS });
  });

  y += 86;
  const gw = (DER - M - 26) / 2, x2 = M + gw + 26, h = 176;
  p.texto(M, y, 'Ventas acumuladas', { t: 12, negrita: true });
  p.texto(x2, y, 'Ventas por semana', { t: 12, negrita: true });
  leyenda(p, M, y + 17, [[CELESTE, mayuscula(nombreMes(mes))], ...(previo ? [[GRIS, `${mayuscula(previo)} (punteada)`] as const] : [])]);
  leyenda(p, x2, y + 17, [[CELESTE, '6 kg'], [CLARO, '3 kg'], ...(previo ? [[TINTA, `${mayuscula(previo)} (línea)`] as const] : [])]);
  acumuladas(p, f, M, y + 34, gw, h);
  semanas(p, f, x2, y + 34, gw, h);

  y += 34 + h + 42;
  const total = f.compradores.reduce((s, c) => s + c.ahora, 0), col = [M, M + 330, M + 440, DER];
  const fila = (celdas: string[], negrita: boolean | 'ahora', color = TINTA) => celdas.forEach((t, i) => p.texto(col[i], y, t, { t: 10.5, negrita: negrita === 'ahora' ? i === 1 : negrita, color, a: i ? 'fin' : 'inicio' }));
  const titulos = () => {
    p.texto(M, y, 'Ventas por comprador', { t: 12, negrita: true });
    y += 18;
    fila(['Comprador', mayuscula(nombreMes(mes)), previo ? mayuscula(previo) : '', 'Parte'], false, GRIS);
    p.linea(M, y + 5.5, DER, y + 5.5, { color: GRIS, g: 0.75 });
    y += 17;
  };
  titulos();
  for (const c of f.compradores) {
    if (y > PIE - 40) { p.nuevaPagina(); encabezado(p, mes); y = 112; titulos(); }
    let nombre = c.nombre;
    while (nombre.length > 1 && anchoTexto(nombre, 10.5) > 240) nombre = `${nombre.slice(0, -2)}…`;
    fila([nombre, nf(c.ahora), previo ? nf(c.antes) : '', total ? `${Math.round((c.ahora / total) * 100)} %` : '–'], 'ahora');
    p.linea(M, y + 5, DER, y + 5, { color: LINEA, g: 0.5 });
    y += 18.5;
  }
  if (f.compradores.length) fila(['Total', nf(total), previo ? nf(f.compradores.reduce((s, c) => s + c.antes, 0)) : '', '100 %'], true);
  else p.texto(M, y, 'No hubo ventas.', { t: 10.5 });

  for (let i = 0; i < p.total; i++) {
    p.irA(i);
    p.texto(DER, 66, `Página ${i + 1} de ${p.total}`, { t: 10.5, color: GRIS, a: 'fin' });
    p.texto(M, PIE, `Generado el ${fechaLarga(r.datos.hoy)}${f.enCurso ? ', con el mes en curso' : ''}`, { t: 9, color: GRIS });
    p.texto(DER, PIE, 'Cantidades en bolsas', { t: 9, color: GRIS, a: 'fin' });
  }
  return p.bytes(`Reporte de ${mesLargo(mes)}, Hielo Tía Ana`);
}
