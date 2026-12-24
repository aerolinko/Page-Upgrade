// Reglas del negocio y cálculos. No importa nada: se puede probar sin base de datos ni navegador.

export type Peso = 3 | 6;
export type FiltroPeso = 'ambos' | '3' | '6';
/** P producción, V venta, D bolsa defectuosa, O otra salida (evento, regalo). */
export type Clase = 'P' | 'V' | 'D' | 'O';

export const PRODUCCION = 'Produccion';
export const VENTA = 'Venta';
export const MOTIVOS = ['Bolsa defectuosa', 'Evento/Regalo'] as const;
export const TIPOS: readonly string[] = [PRODUCCION, VENTA, ...MOTIVOS];
export const MAX_CANTIDAD = 1000;
export const CAPACIDAD = 20000;
export const PESOS: readonly Peso[] = [3, 6];

export interface Fila { d: string; t: Clase; p: Peso; c: number; q: number }
export interface VentaHora { d: string; h: number; p: Peso; c: number; q: number }
export interface Meta { id: number; meta: number; tipo: string; creada: string }
export interface Distribuidor {
  id: number; cedula: string; nombre1: string; nombre2: string; apellido1: string; apellido2: string;
  telefono: string; contrato: string; activo: boolean;
}
export interface Movimiento {
  id: number; fecha: string; hora: string; tipo: string; cantidad: number; peso: Peso;
  comprador: string; anulado: string | null;
}
export interface DatosResumen {
  hoy: string; desde: string; apertura: Record<Peso, number>;
  filas: Fila[]; horas: VentaHora[]; metas: Meta[];
  distribuidores: { id: number; nombre: string; activo: boolean }[];
  ultimos: Movimiento[];
}

/** Error que se le puede mostrar a la persona tal cual. */
export class ErrorNegocio extends Error {
  readonly codigo: string;
  readonly estado: number;
  constructor(codigo: string, mensaje: string, estado = 400) {
    super(mensaje);
    this.codigo = codigo;
    this.estado = estado;
  }
}

export const esJefe = (rol: string): boolean => rol === 'admin' || rol === 'presidente';

// ---------- fechas: siempre texto 'AAAA-MM-DD', sin horas ni zonas ----------
const DIA = 86_400_000;
const utc = (d: string): number => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
const texto = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
export const sumarDias = (d: string, n: number): string => texto(utc(d) + n * DIA);
export const diasEntre = (a: string, b: string): number => Math.round((utc(b) - utc(a)) / DIA);
export const mesDe = (d: string): string => d.slice(0, 7);
export const diaDelMes = (d: string): number => +d.slice(8, 10);
export const diaSemana = (d: string): number => new Date(utc(d)).getUTCDay();
export const diasDelMes = (mes: string): number => new Date(Date.UTC(+mes.slice(0, 4), +mes.slice(5, 7), 0)).getUTCDate();
export const sumarMeses = (mes: string, n: number): string => texto(Date.UTC(+mes.slice(0, 4), +mes.slice(5, 7) - 1 + n, 1)).slice(0, 7);
export const esFecha = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && texto(utc(v)) === v;

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const MESES_NOMBRE: readonly string[] = MESES;
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const nombreMes = (mes: string): string => MESES[+mes.slice(5, 7) - 1];
export const mesLargo = (mes: string): string => `${nombreMes(mes)} ${mes.slice(0, 4)}`;
export const mayuscula = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
export const fechaCorta = (d: string): string => `${diaDelMes(d)} ${nombreMes(d).slice(0, 3)}`;
export const fechaLarga = (d: string): string => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

/** Fecha y hora de Venezuela, sin depender del reloj del servidor (en Vercel es UTC). */
export function ahoraEnCaracas(ahora: Date = new Date()): { fecha: string; hora: string } {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Caracas', hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(ahora).map((x) => [x.type, x.value]));
  const h = +p.hour % 24;
  // Mismo formato de texto que ya guarda la columna `hora`: 08:56 p.m.
  return {
    fecha: `${p.year}-${p.month}-${p.day}`,
    hora: `${String(h % 12 || 12).padStart(2, '0')}:${p.minute} ${h < 12 ? 'a.m.' : 'p.m.'}`,
  };
}

/** '08:56 p.m.' → hora 0-23; null si no se entiende. */
export function horaDelDia(hora: string): number | null {
  const m = /(\d{1,2}):(\d{2})/.exec(hora);
  if (!m) return null;
  const h = +m[1];
  if (h > 23) return null;
  if (/p/i.test(hora)) return h % 12 + 12;
  if (/a/i.test(hora)) return h % 12;
  return h;
}

// ---------- texto ----------
export const nf = (n: number): string => (Math.round(n) < 0 ? '−' : '') + String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+$)/g, '.');
/** Redondea hacia arriba a un número cómodo para el eje de una gráfica. */
export const tope = (x: number): number => {
  const p = 10 ** Math.floor(Math.log10(Math.max(1, x))), k = x / p;
  return ([1, 1.2, 1.5, 2, 3, 4, 5, 6, 8].find((n) => k <= n) ?? 10) * p;
};
export const dec = (n: number): string => n.toFixed(1).replace('.', ',');

export function claseDe(tipo: string): Clase {
  const t = tipo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  return t === 'produccion' ? 'P' : t === 'venta' ? 'V' : t.includes('defect') ? 'D' : 'O';
}
export function pesoDe(peso: unknown): Peso | null {
  const n = parseInt(String(peso), 10);
  return n === 3 || n === 6 ? n : null;
}
export const nombreTipo = (tipo: string): string => (claseDe(tipo) === 'P' ? 'Producción' : tipo);

// ---------- reglas ----------
export interface Entrada { tipo: string; peso: Peso; cantidad: number; distribuidorId: number | null }

export const cantidadValida = (q: unknown): q is number => typeof q === 'number' && Number.isInteger(q) && q >= 1 && q <= MAX_CANTIDAD;

/** Convierte lo que llega del navegador en una entrada válida, o explica qué está mal. */
export function leerEntrada(x: unknown): Entrada {
  const o = (typeof x === 'object' && x !== null ? x : {}) as Record<string, unknown>;
  const peso = pesoDe(o.peso);
  if (typeof o.tipo !== 'string' || !TIPOS.includes(o.tipo)) throw new ErrorNegocio('TIPO', 'Elige si es producción, venta o un caso especial.');
  if (peso === null) throw new ErrorNegocio('PESO', 'Elige bolsas de 3 kg o de 6 kg.');
  if (!cantidadValida(o.cantidad)) throw new ErrorNegocio('CANTIDAD', `La cantidad debe ser un número entero entre 1 y ${nf(MAX_CANTIDAD)}.`);
  const id = o.distribuidorId;
  if (o.tipo === VENTA && id !== null && !(typeof id === 'number' && Number.isInteger(id) && id > 0)) throw new ErrorNegocio('COMPRADOR', 'Elige quién compra.');
  return { tipo: o.tipo, peso, cantidad: o.cantidad, distribuidorId: o.tipo === VENTA ? (id as number | null) : null };
}

/** Un cambio no puede dejar la existencia en negativo. Si ya estaba negativa, sí puede mejorarla. */
export function exigirExistencia(antes: number, despues: number, peso: Peso): void {
  if (despues < 0 && despues < antes) {
    throw new ErrorNegocio('SIN_EXISTENCIA', `No alcanza: hay ${nf(antes)} bolsas de ${peso} kg y quedarían ${nf(despues)}.`, 409);
  }
}

export function leerMotivo(x: unknown): string {
  const m = typeof x === 'string' ? x.trim() : '';
  if (m.length < 4 || m.length > 200) throw new ErrorNegocio('MOTIVO', 'Escribe el motivo (entre 4 y 200 letras).');
  return m;
}

/**
 * Meta vigente de un mes: la última de ese tipo creada antes de que el mes terminara.
 * Así no se mezclan metas de venta y producción, y si un mes no se renovó sigue la anterior.
 */
export function metaDe(metas: Meta[], mes: string, tipo: string): Meta | null {
  const c = metas.filter((m) => claseDe(m.tipo) === claseDe(tipo) && mesDe(m.creada) <= mes);
  return c.length ? c.reduce((a, b) => (b.id > a.id ? b : a)) : null;
}

// ---------- cálculos del resumen ----------
const suma = <T>(a: T[], f: (x: T) => number): number => a.reduce((s, x) => s + f(x), 0);
const enPeso = (p: Peso, f: FiltroPeso): boolean => f === 'ambos' || p === +f;

export interface Tramo { a: string; b: string; nombre: string; entra: number; ventas: number; especiales: number; existencia: number }
export type Comprador = { id: number; nombre: string; activo: boolean; ahora: number; antes: number };

export class Resumen {
  readonly datos: DatosResumen;
  readonly mesActual: string;
  constructor(datos: DatosResumen) {
    this.datos = datos;
    this.mesActual = mesDe(datos.hoy);
  }

  existencia(peso: FiltroPeso = 'ambos', d = '9999-12-31'): number {
    const { apertura, filas } = this.datos;
    return suma(PESOS.filter((p) => enPeso(p, peso)), (p) => apertura[p])
      + suma(filas, (f) => (f.d <= d && enPeso(f.p, peso) ? (f.t === 'P' ? f.q : -f.q) : 0));
  }

  total(clase: Clase | 'salidas', a: string, b: string, peso: FiltroPeso = 'ambos'): number {
    return suma(this.datos.filas, (f) => (f.d >= a && f.d <= b && enPeso(f.p, peso) && (clase === 'salidas' ? f.t !== 'P' : f.t === clase) ? f.q : 0));
  }

  delMes(clase: Clase, mes: string, hasta = 31): number {
    return this.total(clase, `${mes}-01`, `${mes}-${String(hasta).padStart(2, '0')}`);
  }

  /** Lo vendido cada día del mes. En el mes en curso llega hasta hoy. */
  ventasPorDia(mes: string): number[] {
    const r = Array<number>(mes === this.mesActual ? diaDelMes(this.datos.hoy) : diasDelMes(mes)).fill(0);
    for (const f of this.datos.filas) if (f.t === 'V' && mesDe(f.d) === mes && diaDelMes(f.d) <= r.length) r[diaDelMes(f.d) - 1] += f.q;
    return r;
  }

  /** Bolsas que salen por día: promedio de los últimos 14 días completos. */
  salidaDiaria(peso: Peso): number {
    const { hoy } = this.datos;
    return this.total('salidas', sumarDias(hoy, -14), sumarDias(hoy, -1), String(peso) as FiltroPeso) / 14;
  }

  /** Días que alcanza la existencia; null si no ha salido nada en 14 días. */
  diasDeHielo(peso: Peso): number | null {
    const s = this.salidaDiaria(peso);
    return s > 0 ? Math.max(0, this.existencia(String(peso) as FiltroPeso)) / s : null;
  }

  ritmoDeVenta(): number {
    const { hoy } = this.datos;
    return this.total('V', sumarDias(hoy, -14), sumarDias(hoy, -1)) / 14;
  }

  proyeccion(): number {
    const { hoy } = this.datos;
    return this.delMes('V', this.mesActual) + this.ritmoDeVenta() * (diasDelMes(this.mesActual) - diaDelMes(hoy));
  }

  flujo(a: string, b: string, peso: FiltroPeso): Tramo[] {
    // Por día hasta mes y medio, por semana hasta un año, y por mes en periodos más largos.
    const n = diasEntre(a, b), porMes = n > 370, paso = n > 44 ? 7 : 1, r: Tramo[] = [];
    for (let d = a, fin = a; d <= b; d = sumarDias(fin, 1)) {
      const f = porMes ? `${mesDe(d)}-${diasDelMes(mesDe(d))}` : sumarDias(d, paso - 1);
      fin = f < b ? f : b;
      const entra = this.total('P', d, fin, peso), ventas = this.total('V', d, fin, peso);
      r.push({ a: d, b: fin, nombre: porMes ? `${nombreMes(d).slice(0, 3)} ${d.slice(2, 4)}` : fechaCorta(d), entra, ventas, especiales: this.total('salidas', d, fin, peso) - ventas, existencia: this.existencia(peso, fin) });
    }
    return r;
  }

  semanas(mes: string): { rango: string; kg3: number; kg6: number; antes: number }[] {
    const previo = sumarMeses(mes, -1), n = diasDelMes(mes);
    return [[1, 7], [8, 14], [15, 21], [22, 28], [29, n]].filter(([a, b]) => a <= b).map(([a, b]) => {
      const f = (m: string, p: FiltroPeso) => this.total('V', `${m}-${String(a).padStart(2, '0')}`, `${m}-${String(b === n ? 31 : b).padStart(2, '0')}`, p);
      return { rango: `${a}–${b}`, kg3: f(mes, '3'), kg6: f(mes, '6'), antes: f(previo, 'ambos') };
    });
  }

  /** Ventas por comprador. Quien está inactivo también cuenta, para que el total cuadre. */
  compradores(mes: string, peso: FiltroPeso, conTienda: boolean): Comprador[] {
    const hasta = mes === this.mesActual ? diaDelMes(this.datos.hoy) : 31, previo = sumarMeses(mes, -1), ahora = new Map<number, number>(), antes = new Map<number, number>();
    for (const f of this.datos.filas) {
      if (f.t !== 'V' || !enPeso(f.p, peso) || diaDelMes(f.d) > hasta) continue;
      const m = mesDe(f.d) === mes ? ahora : mesDe(f.d) === previo ? antes : null;
      m?.set(f.c, (m.get(f.c) ?? 0) + f.q);
    }
    return [{ id: 0, nombre: 'Tienda', activo: true }, ...this.datos.distribuidores]
      .filter((d) => d.id !== 0 || conTienda)
      .map((d) => ({ ...d, ahora: ahora.get(d.id) ?? 0, antes: antes.get(d.id) ?? 0 }))
      .filter((d) => d.ahora > 0 || d.antes > 0)
      .sort((x, y) => y.ahora - x.ahora);
  }

  /** De dónde sale la existencia de un mes. */
  cuentas(mes: string): { inicio: number; P: number; V: number; D: number; O: number; cierre: number } {
    return {
      inicio: this.existencia('ambos', sumarDias(`${mes}-01`, -1)),
      P: this.delMes('P', mes), V: this.delMes('V', mes), D: this.delMes('D', mes), O: this.delMes('O', mes),
      cierre: this.existencia('ambos', `${mes}-31`),
    };
  }

  /** Bolsas promedio por día de la semana (0-6) y bloque de 2 horas (6 a. m. a 8 p. m.), en 12 semanas. */
  horasPico(peso: FiltroPeso, canal: 'todo' | 'tienda' | 'distribuidores'): number[][] {
    const r = Array.from({ length: 7 }, () => Array<number>(7).fill(0));
    for (const v of this.datos.horas) {
      if (!enPeso(v.p, peso) || (canal === 'tienda' && v.c !== 0) || (canal === 'distribuidores' && v.c === 0)) continue;
      const i = Math.floor((v.h - 6) / 2);
      if (i >= 0 && i < 7) r[diaSemana(v.d)][i] += v.q / 12;
    }
    return r;
  }

  meses(): string[] {
    const r: string[] = [];
    for (let m = mesDe(this.datos.desde); m <= this.mesActual; m = sumarMeses(m, 1)) r.push(m);
    return r;
  }
}
