// Escribe un PDF de tamaño carta sin librerías: texto en Helvetica, líneas y figuras. Las medidas van en puntos, desde arriba.

/** Anchos de cada letra (de la 32 a la 255 de Windows-1252), en milésimas del tamaño. */
const NORMAL = '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584 278 556 278 222 556 333 1000 556 556 333 1000 667 333 1000 278 611 278 278 222 222 333 333 350 556 1000 333 1000 500 333 944 278 500 667 278 333 556 556 556 556 260 556 333 737 370 556 584 333 737 333 400 584 333 333 333 556 537 278 333 333 365 556 834 834 834 611 667 667 667 667 667 667 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 500 556 556 556 556 278 278 278 278 556 556 556 556 556 556 556 584 611 556 556 556 556 500 556 500'.split(' ').map(Number);
const NEGRITA = '278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584 278 556 278 278 556 500 1000 556 556 333 1000 667 333 1000 278 611 278 278 278 278 500 500 350 556 1000 333 1000 556 333 944 278 500 667 278 333 556 556 556 556 280 556 333 737 370 556 584 333 737 333 400 584 333 333 333 611 556 278 333 333 365 556 834 834 834 611 722 722 722 722 722 722 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 556 556 556 556 556 278 278 278 278 611 611 611 611 611 611 611 584 611 611 611 611 611 556 611 556'.split(' ').map(Number);
const ESPECIALES: Record<string, number> = { '−': 0x96, '–': 0x96, '—': 0x97, '“': 0x93, '”': 0x94, '‘': 0x91, '’': 0x92, '…': 0x85, '•': 0x95, '€': 0x80, '\u00a0': 0x20, '\u202f': 0x20 };
const codigos = (s: string): number[] => Array.from(s.normalize('NFC'), (c) => {
  const n = ESPECIALES[c] ?? c.charCodeAt(0);
  return c.length === 1 && n >= 32 && n < 256 && (n < 127 || n > 159 || c in ESPECIALES) ? n : 63; // lo que no existe en la fuente sale como "?"
});
const n2 = (n: number): string => String(Math.round(n * 100) / 100);
const cadena = (c: number[]): string => `(${c.map((n) => (n === 40 || n === 41 || n === 92 ? `\\${String.fromCharCode(n)}` : n > 126 ? `\\${n.toString(8).padStart(3, '0')}` : String.fromCharCode(n))).join('')})`;
const rgb = (h: string): string => [1, 3, 5].map((i) => n2(parseInt(h.slice(i, i + 2), 16) / 255)).join(' ');

export const ANCHO = 612, ALTO = 792;
export type Punto = readonly [number, number];
interface Texto { t?: number; negrita?: boolean; color?: string; a?: 'inicio' | 'medio' | 'fin' }
interface Trazo { color?: string; g?: number; guion?: readonly number[] }

export const anchoTexto = (s: string, t = 10, negrita = false): number => codigos(s).reduce((x, c) => x + (negrita ? NEGRITA : NORMAL)[c - 32], 0) * t / 1000;

export class Pdf {
  private readonly paginas: string[][] = [[]];
  private actual = 0;

  get total(): number { return this.paginas.length; }
  nuevaPagina(): void { this.actual = this.paginas.push([]) - 1; }
  irA(i: number): void { this.actual = i; }
  private poner(s: string): void { this.paginas[this.actual].push(s); }

  texto(x: number, y: number, s: string, { t = 10, negrita = false, color = '#141b33', a = 'inicio' }: Texto = {}): void {
    const x0 = a === 'inicio' ? x : x - anchoTexto(s, t, negrita) / (a === 'medio' ? 2 : 1);
    this.poner(`BT /${negrita ? 'B' : 'N'} ${t} Tf ${rgb(color)} rg ${n2(x0)} ${n2(ALTO - y)} Td ${cadena(codigos(s))} Tj ET`);
  }

  /** Reparte el texto en varias líneas y devuelve la altura de la siguiente. */
  parrafo(x: number, y: number, ancho: number, s: string, o: Texto = {}): number {
    const t = o.t ?? 10;
    let linea = '', y1 = y;
    for (const p of s.split(' ')) {
      const nueva = linea ? `${linea} ${p}` : p;
      if (linea && anchoTexto(nueva, t, o.negrita) > ancho) { this.texto(x, y1, linea, o); y1 += t * 1.28; linea = p; } else linea = nueva;
    }
    this.texto(x, y1, linea, o);
    return y1 + t * 1.28;
  }

  /** Línea quebrada, o figura rellena si lleva `relleno`. */
  camino(puntos: readonly Punto[], { color = '#141b33', g = 1, guion = [], relleno }: Trazo & { relleno?: string } = {}): void {
    if (puntos.length < 2) return;
    const d = puntos.map(([x, y], i) => `${n2(x)} ${n2(ALTO - y)} ${i ? 'l' : 'm'}`).join(' ');
    this.poner(relleno ? `${rgb(relleno)} rg ${d} h f` : `${rgb(color)} RG ${g} w 1 j [${guion.join(' ')}] 0 d ${d} S`);
  }
  linea(x1: number, y1: number, x2: number, y2: number, o: Trazo = {}): void { this.camino([[x1, y1], [x2, y2]], o); }
  rect(x: number, y: number, w: number, h: number, relleno: string): void { if (w > 0 && h > 0) this.poner(`${rgb(relleno)} rg ${n2(x)} ${n2(ALTO - y - h)} ${n2(w)} ${n2(h)} re f`); }
  marco(x: number, y: number, w: number, h: number, color: string): void { this.poner(`${rgb(color)} RG 0.75 w [] 0 d ${n2(x)} ${n2(ALTO - y - h)} ${n2(w)} ${n2(h)} re S`); }
  circulo(x: number, y: number, r: number, relleno: string): void { this.camino(Array.from({ length: 24 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 12), y + r * Math.sin((i * Math.PI) / 12)] as const), { relleno }); }

  bytes(titulo: string): Uint8Array<ArrayBuffer> {
    const n = this.paginas.length, objetos = [
      '<< /Type /Catalog /Pages 2 0 R /Lang (es-VE) /ViewerPreferences << /DisplayDocTitle true >> >>',
      `<< /Type /Pages /Count ${n} /Kids [${this.paginas.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] >>`,
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
      `<< /Title ${cadena(codigos(titulo))} /Producer (Hielo Tia Ana) >>`,
      ...this.paginas.flatMap((p, i) => {
        const c = p.join('\n');
        return [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ANCHO} ${ALTO}] /Resources << /Font << /N 3 0 R /B 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`, `<< /Length ${c.length} >>\nstream\n${c}\nendstream`];
      }),
    ];
    // Todo es ASCII, así que cada letra es un byte y las posiciones se pueden contar en el texto.
    let s = '%PDF-1.4\n';
    const lugar = objetos.map((o, i) => { const x = s.length; s += `${i + 1} 0 obj\n${o}\nendobj\n`; return x; });
    const tabla = s.length;
    s += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${lugar.map((x) => `${String(x).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${tabla}\n%%EOF\n`;
    return Uint8Array.from(s, (c) => c.charCodeAt(0));
  }
}
