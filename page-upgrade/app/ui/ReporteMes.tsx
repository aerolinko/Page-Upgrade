'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { mayuscula, nf, nombreMes, Resumen, type DatosResumen } from '../lib/dominio.ts';
import { nombreArchivo, pdfDelMes } from '../lib/reporte-pdf.ts';
import { fichaMes } from '../lib/reporte.ts';
import { GraficaAcumulada } from './graficas';
import { IconoBajar, IconoIzquierda } from './iconos';
import { Cambio, SelectorMes, Tarjeta } from './piezas';
import { Compradores, Cuentas, Semanas } from './tarjetasMes';

function descargar(datos: Uint8Array<ArrayBuffer>, nombre: string): void {
  const url = URL.createObjectURL(new Blob([datos], { type: 'application/pdf' })), a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000); // en el teléfono la descarga puede tardar en empezar
}

export function ReporteMes({ datos, inicial }: { datos: DatosResumen; inicial: string }) {
  const r = useMemo(() => new Resumen(datos), [datos]), [mes, setMes] = useState(inicial), [error, setError] = useState(false), f = useMemo(() => fichaMes(r, mes), [r, mes]);
  const cambiar = (m: string) => { setMes(m); setError(false); window.history.replaceState(null, '', `/reportes/${m}`); };
  const bajar = () => { try { descargar(pdfDelMes(r, mes), nombreArchivo(mes)); setError(false); } catch { setError(true); } };
  const raya = { borderStyle: 'solid', borderColor: 'divider' };
  return (
    <>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', justifyContent: 'space-between' }}>
        <Button component={Link} href={`/reportes?anio=${mes.slice(0, 4)}`} startIcon={<IconoIzquierda />} sx={{ ml: -1 }}>Todos los meses</Button>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center' }}>
          <SelectorMes mes={mes} meses={r.meses()} alCambiar={cambiar} />
          <Button variant="contained" startIcon={<IconoBajar />} onClick={bajar}>Descargar PDF</Button>
        </Box>
      </Box>
      {error && <Alert severity="error">No se pudo crear el PDF. Intenta de nuevo.</Alert>}
      <Box>
        <Typography variant="h2" aria-live="polite">{f.titulo}</Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>{f.nota}</Typography>
      </Box>
      <Card sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' } }}>
        {f.cifras.map((c, i) => (
          <Box key={c.nombre} sx={{ ...raya, p: { xs: 1.5, sm: 2 }, borderWidth: { xs: `${i > 1 ? 1 : 0}px 0 0 ${i % 2}px`, md: `0 0 0 ${i ? 1 : 0}px` } }}>
            <Typography variant="body2" color="text.secondary">{c.nombre}</Typography>
            <Typography variant="h4" component="p">{nf(c.ahora)}</Typography>
            {f.previo && c.antes !== null && <Typography component="div" variant="body2" color="text.secondary" sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, alignItems: 'center' }}>{mayuscula(nombreMes(f.previo))}: {nf(c.antes)}{i === 0 && <Cambio ahora={c.ahora} antes={c.antes} />}</Typography>}
          </Box>
        ))}
      </Card>
      {f.enCurso && f.previo && <Typography variant="body2" color="text.secondary">El mes está en curso: {nombreMes(f.previo)} se cuenta hasta la misma fecha.</Typography>}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Tarjeta titulo="Ventas acumuladas" sub={f.meta === null ? 'Lo vendido hasta cada día.' : 'Lo vendido hasta cada día, contra la meta.'}
            tabla={{ titulos: ['Día', mayuscula(nombreMes(mes)), ...(f.previo ? [mayuscula(nombreMes(f.previo))] : [])], filas: Array.from({ length: Math.max(f.acumulado.length, f.acumuladoPrevio?.length ?? 0) - 1 }, (_, i) => [i + 1, ...[f.acumulado, ...(f.acumuladoPrevio ? [f.acumuladoPrevio] : [])].map((c) => (i + 1 < c.length ? nf(c[i + 1]) : '—'))]) }}>
            <GraficaAcumulada mes={mes} ahora={f.acumulado} antes={f.acumuladoPrevio} previo={f.previo} meta={f.meta} />
          </Tarjeta>
        </Grid>
        <Grid size={{ xs: 12, lg: 6 }}><Semanas r={r} mes={mes} /></Grid>
        <Grid size={{ xs: 12, lg: 6 }}><Compradores r={r} mes={mes} /></Grid>
        <Grid size={{ xs: 12, lg: 6 }}><Cuentas r={r} mes={mes} /></Grid>
      </Grid>
    </>
  );
}
