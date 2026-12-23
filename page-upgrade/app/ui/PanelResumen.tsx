'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { esES } from '@mui/x-date-pickers/locales';
import { format, isValid } from 'date-fns';
import { es } from 'date-fns/locale/es';
import Link from 'next/link';
import { useMemo, useState, type ReactNode } from 'react';
import {
  CAPACIDAD, dec, diaDelMes, DIAS, diaSemana, diasDelMes, diasEntre, fechaCorta, fechaLarga, mesLargo, metaDe, nf, nombreMes, PESOS, Resumen, sumarDias, sumarMeses, VENTA,
  type DatosResumen, type FiltroPeso, type Peso,
} from '../lib/dominio.ts';
import { BarrasCompradores, BarrasCuentas, GraficaFlujo, GraficaMeta, GraficaSemanas, MapaHoras, pico } from './graficas';
import { IconoMas } from './iconos';
import { Cambio, Curva, FiltroBolsa, Opciones, SelectorMes, Tarjeta } from './piezas';
import { TablaMovimientos } from './TablaMovimientos';

const aFecha = (d: string): Date => new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
const hora12 = (h: number): string => `${h % 12 || 12} ${h < 12 || h === 24 ? 'a. m.' : 'p. m.'}`;

export function PanelResumen({ datos }: { datos: DatosResumen }) {
  const r = useMemo(() => new Resumen(datos), [datos]), { hoy } = datos, actual = r.mesActual;
  const [mes, setMes] = useState(actual), meses = useMemo(() => r.meses(), [r]);

  const meta = metaDe(datos.metas, actual, VENTA)?.meta ?? null, vendido = r.delMes('V', actual), cierre = r.proyeccion(), quedan = diasDelMes(actual) - diaDelMes(hoy);
  const dias = PESOS.map((p) => ({ p, d: r.diasDeHielo(p) }));

  return (
    <LocalizationProvider adapterLocale={es} dateAdapter={AdapterDateFns} localeText={esES.components.MuiLocalizationProvider.defaultProps.localeText}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h2" component="p" sx={{ '&::first-letter': { textTransform: 'uppercase' } }}>{DIAS[diaSemana(hoy)]} {diaDelMes(hoy)} de {nombreMes(hoy)}</Typography>
        <Button component={Link} href="/registrar" variant="contained" startIcon={<IconoMas />}>Registrar</Button>
      </Box>

      <Box sx={{ display: 'grid', gap: 1.25, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', '&:empty': { display: 'none' } }}>
        {dias.filter((x) => x.d !== null && x.d < 6).map(({ p, d }) => (
          <Alert key={p} severity={(d ?? 0) < 3 ? 'error' : 'warning'}>Las bolsas de {p} kg alcanzan para {dec(d ?? 0)} días. <Link href="/registrar" style={{ color: 'inherit' }}>Registrar producción</Link></Alert>
        ))}
        {meta !== null && cierre < meta && <Alert severity="info">Al ritmo actual, {nombreMes(actual)} cierra {nf(meta - cierre)} bolsas por debajo de la meta. <Link href="/metas" style={{ color: 'inherit' }}>Ver metas</Link></Alert>}
      </Box>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}><Inventario r={r} /></Grid>
        {([['Producido hoy', 'P', 'var(--prod)'], ['Vendido hoy', 'V', 'var(--venta)']] as const).map(([t, c, color]) => (
          <Grid key={t} size={{ xs: 6, md: 3 }}>
            <Card sx={{ height: '100%' }}><CardContent>
              <Typography color="text.secondary">{t}</Typography>
              <Typography variant="h4" component="p">{nf(r.total(c, hoy, hoy))} <Typography component="span" color="text.secondary">bolsas</Typography></Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Ayer: {nf(r.total(c, sumarDias(hoy, -1), sumarDias(hoy, -1)))}</Typography>
              <Curva color={color} valores={Array.from({ length: 30 }, (_, i) => sumarDias(hoy, i - 29)).map((d) => r.total(c, d, d))} />
            </CardContent></Card>
          </Grid>
        ))}

        <Grid size={{ xs: 12, lg: 8 }}>
          {meta === null
            ? <Tarjeta titulo="Este mes no tiene meta de ventas" sub={`Van ${nf(vendido)} bolsas vendidas en ${nombreMes(actual)}.`}><Button component={Link} href="/metas" variant="outlined">Definir meta</Button></Tarjeta>
            : <Tarjeta
                titulo={vendido >= meta ? 'La meta del mes ya se cumplió' : cierre >= meta ? `${nombreMes(actual)[0].toUpperCase()}${nombreMes(actual).slice(1)} va camino a cumplir la meta` : `Faltan ${nf(meta - vendido)} bolsas para la meta`}
                sub={vendido >= meta ? `${nf(vendido)} vendidas, sobre una meta de ${nf(meta)}.`
                  : quedan === 0 ? `Hoy es el último día de ${nombreMes(actual)}.`
                  : `Hay que vender ${nf(Math.ceil((meta - vendido) / quedan))} por día en ${quedan === 1 ? 'el día que queda' : `los ${quedan} días que quedan`}; el ritmo actual es ${nf(r.ritmoDeVenta())}.`}
                tabla={{ titulos: ['Día', 'Vendido acumulado', 'Ritmo necesario'], filas: Array.from({ length: diaDelMes(hoy) }, (_, i) => [i + 1, nf(r.delMes('V', actual, i + 1)), nf((meta * (i + 1)) / diasDelMes(actual))]) }}
              ><GraficaMeta r={r} meta={meta} /></Tarjeta>}
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}><DiasDeHielo r={r} dias={dias} /></Grid>
        <Grid size={12}><Flujo r={r} /></Grid>
      </Grid>

      <Box component="section" aria-labelledby="titulo-mes" sx={{ bgcolor: 'var(--fondo-mes)', borderRadius: '16px', p: { xs: 1.5, sm: 2.5 }, mx: { xs: -0.5, sm: 0 }, my: 1, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', justifyContent: 'space-between' }}>
          <Box>
            <Typography variant="h2" id="titulo-mes" aria-live="polite">Resultados de {mesLargo(mes)}</Typography>
            <Typography color="text.secondary">Elige el mes que quieres ver. Cambian las tres gráficas de este recuadro.</Typography>
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
            <SelectorMes mes={mes} meses={meses} alCambiar={setMes} />
            {([['Este mes', actual], ['Mes pasado', sumarMeses(actual, -1)]] as const).filter(([, m]) => meses.includes(m)).map(([t, m]) => (
              <Button key={t} variant={mes === m ? 'contained' : 'outlined'} aria-pressed={mes === m} onClick={() => setMes(m)} sx={mes === m ? undefined : { bgcolor: 'background.paper' }}>{t}</Button>
            ))}
          </Box>
        </Box>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, lg: 6 }}><Semanas r={r} mes={mes} /></Grid>
          <Grid size={{ xs: 12, lg: 6 }}><Compradores r={r} mes={mes} /></Grid>
          <Grid size={12}><Cuentas r={r} mes={mes} /></Grid>
        </Grid>
      </Box>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 5 }}><HorasPico r={r} /></Grid>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Tarjeta titulo="Últimos movimientos" sub="Lo más reciente primero.">
            <TablaMovimientos filas={datos.ultimos} />
            <Button component={Link} href="/movimientos" sx={{ mt: 1 }}>Ver todos</Button>
          </Tarjeta>
        </Grid>
      </Grid>
    </LocalizationProvider>
  );
}

function Inventario({ r }: { r: Resumen }) {
  const total = r.existencia(), color: Record<Peso, string> = { 3: 'var(--prod-claro)', 6: 'var(--prod)' }, n = (p: Peso) => r.existencia(String(p) as FiltroPeso);
  return (
    <Tarjeta titulo="Inventario">
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, mb: 1.5 }}>
        {PESOS.map((p) => <Box key={p}><Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: 12.5, sm: 14 }, whiteSpace: 'nowrap' }}><i className="punto"style={{ background: color[p] }} />Bolsas de {p} kg</Typography><Typography variant="h4" component="p">{nf(n(p))}</Typography></Box>)}
        <Box><Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: 12.5, sm: 14 } }}>Total</Typography><Typography variant="h4" component="p">{nf(total)}</Typography></Box>
      </Box>
      <Box sx={{ display: 'flex', gap: '2px', height: 14, mb: 1 }} aria-hidden="true">{PESOS.map((p) => <Box key={p} sx={{ flex: Math.max(0, n(p)), bgcolor: color[p], borderRadius: '4px' }} />)}</Box>
      <Typography variant="body2" color="text.secondary">{Math.round((total / CAPACIDAD) * 100)} % de la capacidad ({nf(CAPACIDAD)} bolsas)</Typography>
    </Tarjeta>
  );
}

function DiasDeHielo({ r, dias }: { r: Resumen; dias: { p: Peso; d: number | null }[] }) {
  const { hoy } = r.datos, con = dias.filter((x): x is { p: Peso; d: number } => x.d !== null).sort((a, b) => a.d - b.d)[0];
  return (
    <Tarjeta titulo={con ? `Lo primero en agotarse: ${con.p} kg` : 'Días de hielo'} sub={con ? `Alcanza hasta el ${fechaCorta(sumarDias(hoy, Math.floor(con.d)))} si no se produce más.` : 'Sin salidas en los últimos 14 días.'}
      tabla={{ titulos: ['Bolsa', 'Hay', 'Salen por día', 'Días'], filas: dias.map(({ p, d }) => [`${p} kg`, nf(r.existencia(String(p) as FiltroPeso)), nf(r.salidaDiaria(p)), d === null ? '—' : dec(d)]) }}>
      <Box sx={{ display: 'grid', gap: 2.5 }}>
        {dias.map(({ p, d }) => (
          <Box key={p}>
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5, flexWrap: 'wrap', mb: 0.75 }}>
              <Typography variant="h4" component="p">{d === null ? '—' : `${dec(d)} días`}</Typography>
              <Typography variant="body2" color="text.secondary">Bolsas de {p} kg: salen {nf(r.salidaDiaria(p))} por día</Typography>
            </Box>
            <LinearProgress variant="determinate" value={Math.min(100, ((d ?? 14) / 14) * 100)} aria-label={`Días de hielo de ${p} kg`}
              sx={{ height: 12, borderRadius: 6, bgcolor: 'var(--rejilla)', '& .MuiLinearProgress-bar': { borderRadius: 6, bgcolor: d === null || d >= 6 ? 'var(--prod)' : d >= 3 ? 'var(--especial)' : 'error.main' } }} />
            <Box sx={{ mt: 1 }}><Curva alto={42} color="var(--prod)" valores={Array.from({ length: 60 }, (_, i) => r.existencia(String(p) as FiltroPeso, sumarDias(hoy, i - 59)))} /></Box>
          </Box>
        ))}
        <Typography variant="body2" color="text.secondary">Barra llena: 14 días o más. Curva: existencia de los últimos 60 días.</Typography>
      </Box>
    </Tarjeta>
  );
}

function Flujo({ r }: { r: Resumen }) {
  const { hoy, desde } = r.datos, [a, setA] = useState(sumarDias(hoy, -29)), [b, setB] = useState(hoy), [peso, setPeso] = useState<FiltroPeso>('ambos');
  const tramos = useMemo(() => r.flujo(a, b, peso), [r, a, b, peso]), entra = r.total('P', a, b, peso), sale = r.total('salidas', a, b, peso);
  const n = b === hoy ? String(diasEntre(a, b) + 1) : null, rango = n === '7' || n === '30' || n === '90' ? n : null;
  const cambiar = (cual: 'a' | 'b') => (v: Date | null) => {
    if (!v || !isValid(v)) return;
    const d = format(v, 'yyyy-MM-dd');
    if (d > hoy || d < '2000-01-01') return;
    if (cual === 'a') { setA(d); if (d > b) setB(d); } else { setB(d); if (d < a) setA(d); }
  };
  const largo = a.slice(0, 4) !== b.slice(0, 4) || a.slice(0, 4) !== hoy.slice(0, 4);
  const campo = { slotProps: { textField: { size: 'small' as const, sx: { width: { xs: '100%', sm: 170 } } } }, format: 'dd/MM/yyyy', views: ['month', 'year', 'day'] as const, openTo: 'day' as const, minDate: aFecha(desde), maxDate: aFecha(hoy) };
  return (
    <Tarjeta titulo={entra >= sale ? 'La producción cubrió la salida' : 'Salió más de lo que se produjo'}
      sub={`Entraron ${nf(entra)} y salieron ${nf(sale)} bolsas${peso === 'ambos' ? '' : ` de ${peso} kg`}, del ${largo ? fechaLarga(a) : fechaCorta(a)} al ${largo ? fechaLarga(b) : fechaCorta(b)}.`}
      filtros={<>
        <FiltroBolsa valor={peso} alCambiar={setPeso} />
        <Opciones nombre="Periodo" valor={rango} lista={[['7', '7 días'], ['30', '30 días'], ['90', '90 días']]} alCambiar={(v) => { setA(sumarDias(hoy, 1 - +v)); setB(hoy); }} />
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1, width: { xs: '100%', sm: 'auto' }, '& > *': { minWidth: 0 } }}>
          <DatePicker label="Desde" value={aFecha(a)} onChange={cambiar('a')} {...campo} />
          <DatePicker label="Hasta" value={aFecha(b)} onChange={cambiar('b')} {...campo} />
        </Box>
      </>}
      tabla={{ titulos: ['Desde', 'Producción', 'Ventas', 'Especiales', 'Existencia'], filas: tramos.map((t) => [fechaLarga(t.a), nf(t.entra), nf(t.ventas), nf(t.especiales), nf(t.existencia)]) }}>
      <GraficaFlujo tramos={tramos} />
    </Tarjeta>
  );
}

function Semanas({ r, mes }: { r: Resumen; mes: string }) {
  const s = r.semanas(mes), previo = sumarMeses(mes, -1), esActual = mes === r.mesActual, total = r.delMes('V', mes), antes = r.delMes('V', previo, esActual ? diaDelMes(r.datos.hoy) : 31);
  return (
    <Tarjeta titulo={`Ventas por semana de ${nombreMes(mes)}`}
      sub={<>{nf(total)} bolsas{antes > 0 && <>; {esActual && 'a esta fecha, '}{nombreMes(previo)} llevaba {nf(antes)} <Cambio ahora={total} antes={antes} /></>}</>}
      tabla={{ titulos: ['Días', '3 kg', '6 kg', 'Total', 'Mes anterior'], filas: s.map((x) => [x.rango, nf(x.kg3), nf(x.kg6), nf(x.kg3 + x.kg6), nf(x.antes)]) }}>
      <GraficaSemanas semanas={s} conAntes={s.some((x) => x.antes > 0)} />
    </Tarjeta>
  );
}

export function Compradores({ r, mes, selector }: { r: Resumen; mes: string; selector?: ReactNode }) {
  const [peso, setPeso] = useState<FiltroPeso>('ambos'), [quien, setQuien] = useState<'todos' | 'particulares'>('todos');
  const todos = r.compradores(mes, peso, true), filas = quien === 'todos' ? todos : todos.filter((d) => d.id !== 0);
  const total = todos.reduce((s, d) => s + d.ahora, 0), dist = todos.reduce((s, d) => s + (d.id ? d.ahora : 0), 0);
  return (
    <Tarjeta titulo={quien === 'todos' ? `Los distribuidores mueven ${total ? Math.round((dist / total) * 100) : 0}\u00a0% de las ventas` : `Los distribuidores compraron ${nf(dist)} bolsas`}
      sub={`${mesLargo(mes)}, bolsas${peso === 'ambos' ? '' : ` de ${peso} kg`} por comprador.`}
      filtros={<>{selector}<FiltroBolsa valor={peso} alCambiar={setPeso} /><Opciones nombre="Compradores" valor={quien} lista={[['todos', 'Todos'], ['particulares', 'Particulares']]} alCambiar={setQuien} /></>}
      tabla={{ titulos: ['Comprador', 'Este mes', 'Mes anterior'], filas: filas.map((d) => [d.nombre, nf(d.ahora), nf(d.antes)]) }}>
      <BarrasCompradores filas={filas} />
    </Tarjeta>
  );
}

function Cuentas({ r, mes }: { r: Resumen; mes: string }) {
  const c = r.cuentas(mes), cierre = mes === r.mesActual ? 'Hoy' : 'Cierre';
  return (
    <Tarjeta titulo="De dónde sale la existencia" sub={`${mesLargo(mes)}: lo que entró y lo que salió, en bolsas.`}
      tabla={{ titulos: ['Concepto', 'Bolsas'], filas: [['Inicio del mes', nf(c.inicio)], ['Producción', nf(c.P)], ['Ventas', nf(-c.V)], ['Defectuosas', nf(-c.D)], ['Eventos y regalos', nf(-c.O)], [cierre, nf(c.cierre)]] }}>
      <BarrasCuentas c={c} cierre={cierre} />
    </Tarjeta>
  );
}

function HorasPico({ r }: { r: Resumen }) {
  const [peso, setPeso] = useState<FiltroPeso>('ambos'), [canal, setCanal] = useState<'todo' | 'tienda' | 'distribuidores'>('todo');
  const v = r.horasPico(peso, canal), m = pico(v);
  return (
    <Tarjeta titulo={m.q > 0 ? `El pico es el ${DIAS[m.dia]}, de ${hora12(m.hora)} a ${hora12(m.hora + 2)}` : 'Horas de más venta'}
      sub={`Bolsas${peso === 'ambos' ? '' : ` de ${peso} kg`} vendidas${canal === 'tienda' ? ' en la tienda' : canal === 'distribuidores' ? ' a distribuidores' : ''} en promedio, últimas 12 semanas.`}
      filtros={<><FiltroBolsa valor={peso} alCambiar={setPeso} /><Opciones nombre="Canal" valor={canal} lista={[['todo', 'Todo'], ['tienda', 'Tienda'], ['distribuidores', 'Distribuidores']]} alCambiar={setCanal} /></>}
      tabla={{ titulos: ['Día', '6a', '8a', '10a', '12p', '2p', '4p', '6p'], filas: [1, 2, 3, 4, 5, 6, 0].map((d) => [DIAS[d], ...v[d].map(nf)]) }}>
      <MapaHoras v={v} />
    </Tarjeta>
  );
}
