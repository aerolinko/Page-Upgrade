'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { fechaLarga, mesLargo, metaDe, nf, nombreMes, nombreTipo, PRODUCCION, Resumen, VENTA, type DatosResumen } from '../lib/dominio.ts';
import { useSesion } from './Armazon';
import { enviar } from './enviar';
import { GraficaMeta } from './graficas';
import { IconoMas } from './iconos';
import { Grafica, Opciones, Tarjeta } from './piezas';

export function Metas({ datos }: { datos: DatosResumen }) {
  const r = useMemo(() => new Resumen(datos), [datos]), { jefe, soloLectura } = useSesion(), [abierto, setAbierto] = useState(false);
  const actual = metaDe(datos.metas, r.mesActual, VENTA), vendido = r.delMes('V', r.mesActual);
  return (
    <>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center' }}>
        <Typography color="text.secondary" sx={{ flex: '1 1 300px' }}>Las metas de ventas y de producción se renuevan cada mes. Definir una nueva cambia la del mes actual y guarda la anterior.</Typography>
        {jefe && <Button variant="contained" startIcon={<IconoMas />} disabled={soloLectura} onClick={() => setAbierto(true)}>Definir meta</Button>}
      </Box>
      <Grid container spacing={2}>
        {actual && <Grid size={12}><Tarjeta titulo={`Ventas de ${nombreMes(r.mesActual)}`} sub={`${nf(vendido)} de ${nf(actual.meta)} bolsas (${Math.round((vendido / actual.meta) * 100)} %).`}><GraficaMeta r={r} meta={actual.meta} /></Tarjeta></Grid>}
        <Grid size={{ xs: 12, lg: 6 }}><Historial r={r} tipo={VENTA} titulo="Metas de ventas" /></Grid>
        <Grid size={{ xs: 12, lg: 6 }}><Historial r={r} tipo={PRODUCCION} titulo="Metas de producción" /></Grid>
        <Grid size={12}>
          <Tarjeta titulo="Metas definidas" sub="Todas las que se han guardado, la más reciente primero.">
            <Box sx={{ maxHeight: 280, overflowY: 'auto' }}>{[...datos.metas].reverse().map((m) => (
              <Box key={m.id} sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 1, py: 1, borderBottom: 1, borderColor: 'divider' }}><span>{fechaLarga(m.creada)}</span><span>{nombreTipo(m.tipo)}</span><b>{nf(m.meta)}</b></Box>
            ))}</Box>
          </Tarjeta>
        </Grid>
      </Grid>
      {abierto && <Definir venta={actual?.meta ?? null} cerrar={() => setAbierto(false)} />}
    </>
  );
}

/** Se compara con lo vendido o producido de verdad en ese mes y ese año, no con la marca guardada en la base. */
function Historial({ r, tipo, titulo }: { r: Resumen; tipo: string; titulo: string }) {
  const filas = r.meses().reverse().slice(0, 12).flatMap((mes) => {
    const m = metaDe(r.datos.metas, mes, tipo);
    return m ? [{ mes, meta: m.meta, real: r.delMes(tipo === VENTA ? 'V' : 'P', mes) }] : [];
  });
  const mx = Math.max(1, ...filas.map((f) => Math.max(f.meta, f.real)));
  if (!filas.length) return <Tarjeta titulo={titulo}><Typography>Aún no hay metas de este tipo.</Typography></Tarjeta>;
  return (
    <Tarjeta titulo={titulo} sub="Bolsas por mes. La línea vertical es la meta." tabla={{ titulos: ['Mes', 'Meta', 'Real', '%'], filas: filas.map((f) => [mesLargo(f.mes), nf(f.meta), nf(f.real), `${Math.round((f.real / f.meta) * 100)} %`]) }}>
      <Grafica>{() => <div className="barras">{filas.map((f) => [
        <span key={`m${f.mes}`}>{mesLargo(f.mes)}</span>,
        <span key={`b${f.mes}`} className="pista" data-detalle={`${mesLargo(f.mes)}\n${nf(f.real)} de ${nf(f.meta)}`}><i style={{ width: `${(f.real / mx) * 100}%`, background: tipo === VENTA ? 'var(--venta)' : 'var(--prod)' }} /><u style={{ left: `${(f.meta / mx) * 100}%` }} /></span>,
        <Chip key={`c${f.mes}`} size="small" variant="outlined" color={f.real >= f.meta ? 'success' : f.mes === r.mesActual ? 'primary' : 'error'} label={f.real >= f.meta ? 'Lograda' : f.mes === r.mesActual ? 'En curso' : 'No lograda'} />,
      ])}</div>}</Grafica>
    </Tarjeta>
  );
}

function Definir({ venta, cerrar }: { venta: number | null; cerrar: () => void }) {
  const router = useRouter(), [tipo, setTipo] = useState<'Venta' | 'Produccion'>('Venta'), [q, setQ] = useState(venta ? String(venta) : ''), [error, setError] = useState<string | null>(null), [guardando, setGuardando] = useState(false);
  async function guardar() {
    setGuardando(true);
    const mal = await enviar('/api/metas', { tipo, meta: Number(q) });
    setGuardando(false);
    if (mal !== null) { setError(mal); return; }
    cerrar(); router.refresh();
  }
  return (
    <Dialog open onClose={cerrar} fullWidth maxWidth="xs">
      <DialogTitle>Definir meta del mes</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2 }}>
        <Opciones nombre="Tipo de meta" lleno valor={tipo} lista={[['Venta', 'Ventas'], ['Produccion', 'Producción']]} alCambiar={setTipo} />
        <TextField label="Bolsas" value={q} onChange={(e) => setQ(e.target.value.replace(/\D/g, '').slice(0, 7))} slotProps={{ htmlInput: { inputMode: 'numeric' } }} />
        {error && <Alert severity="error">{error}</Alert>}
      </DialogContent>
      <DialogActions sx={{ p: 2 }}><Button onClick={cerrar}>Cancelar</Button><Button variant="contained" disabled={!Number(q) || guardando} onClick={guardar}>{guardando ? 'Guardando…' : 'Guardar meta'}</Button></DialogActions>
    </Dialog>
  );
}
