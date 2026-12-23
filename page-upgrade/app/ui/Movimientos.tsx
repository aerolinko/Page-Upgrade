'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Pagination from '@mui/material/Pagination';
import Snackbar from '@mui/material/Snackbar';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { FiltroMovimientos } from '../lib/consultas.ts';
import { cantidadValida, fechaLarga, MESES_NOMBRE, nf, type Movimiento, type Peso } from '../lib/dominio.ts';
import { useSesion } from './Armazon';
import { enviar } from './enviar';
import { FiltroBolsa, Opciones } from './piezas';
import { TablaMovimientos } from './TablaMovimientos';

export function Movimientos({ f, anios, filas, total, entran, salen }: { f: FiltroMovimientos; anios: number[]; filas: Movimiento[]; total: number; entran: number; salen: number }) {
  const router = useRouter(), { jefe, soloLectura, anulacion } = useSesion(), [cargando, empezar] = useTransition();
  const [texto, setTexto] = useState(f.buscar), [accion, setAccion] = useState<{ que: 'anular' | 'corregir'; m: Movimiento } | null>(null), [aviso, setAviso] = useState<string | null>(null);

  const ir = (c: Partial<FiltroMovimientos>) => {
    const n = { ...f, pagina: 1, ...c };
    const p = new URLSearchParams({ tipo: n.tipo, peso: n.peso, mes: String(n.mes), anio: String(n.anio), buscar: n.buscar, anulados: n.anulados ? 'si' : 'no', pagina: String(n.pagina) });
    empezar(() => router.push(`/movimientos?${p.toString()}`));
  };

  return (
    <>
      {!jefe && <Alert severity="info">Puedes consultar y registrar. Corregir o anular le toca a administración o presidencia.</Alert>}
      {jefe && !anulacion && <Alert severity="warning">Anular y corregir se activan al aplicar <code>SQL/2026-12-panel-nuevo.sql</code> en la base.</Alert>}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25, alignItems: 'center' }}>
        <Opciones nombre="Tipo" valor={f.tipo} alCambiar={(tipo) => ir({ tipo })} lista={[['todos', 'Todos'], ['produccion', 'Producción'], ['venta', 'Ventas'], ['especial', 'Especiales']]} />
        <FiltroBolsa valor={f.peso} alCambiar={(peso) => ir({ peso })} />
        <Box sx={{ display: 'flex', gap: 1 }}>
          <TextField select size="small" label="Mes" value={f.mes} onChange={(e) => ir({ mes: Number(e.target.value) })} sx={{ width: 136 }}>
            <MenuItem value={0}>Todos</MenuItem>{MESES_NOMBRE.map((n, i) => <MenuItem key={n} value={i + 1}>{n}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Año" value={f.anio && anios.includes(f.anio) ? f.anio : 0} onChange={(e) => ir({ anio: Number(e.target.value) })} sx={{ width: 100 }}>
            <MenuItem value={0}>Todos</MenuItem>{anios.map((a) => <MenuItem key={a} value={a}>{a}</MenuItem>)}
          </TextField>
        </Box>
        {anulacion && <FormControlLabel control={<Switch checked={f.anulados} onChange={(_e, anulados) => ir({ anulados })} />} label="Ver anulados" />}
        <Box component="form" sx={{ flex: '1 1 260px' }} onSubmit={(e: { preventDefault: () => void }) => { e.preventDefault(); ir({ buscar: texto }); }}>
          <TextField type="search" size="small" fullWidth label="Buscar por fecha, comprador o cantidad" value={texto} onChange={(e) => setTexto(e.target.value)} onBlur={() => { if (texto !== f.buscar) ir({ buscar: texto }); }} />
        </Box>
      </Box>
      <Card sx={{ opacity: cargando ? 0.6 : 1, transition: 'opacity .15s' }}><CardContent>
        <Typography><b>{nf(total)} {total === 1 ? 'movimiento' : 'movimientos'}</b> <Typography component="span" variant="body2" color="text.secondary">Entran {nf(entran)}, salen {nf(salen)} bolsas</Typography></Typography>
        <TablaMovimientos filas={filas} detalle acciones={jefe && anulacion && !soloLectura ? { corregir: (m) => setAccion({ que: 'corregir', m }), anular: (m) => setAccion({ que: 'anular', m }) } : undefined} />
        {total > 10 && <Pagination sx={{ mt: 2, '& ul': { justifyContent: 'center' } }} count={Math.ceil(total / 10)} page={f.pagina} onChange={(_e, pagina) => ir({ pagina })} siblingCount={0} />}
      </CardContent></Card>
      {accion && <Cambiar key={accion.m.id} {...accion} cerrar={() => setAccion(null)} hecho={(t) => { setAccion(null); setAviso(t); router.refresh(); }} />}
      <Snackbar open={aviso !== null} autoHideDuration={5000} onClose={() => setAviso(null)} sx={{ bottom: { xs: 90, md: 24 } }}><Alert severity="success" variant="filled">{aviso}</Alert></Snackbar>
    </>
  );
}

function Cambiar({ que, m, cerrar, hecho }: { que: 'anular' | 'corregir'; m: Movimiento; cerrar: () => void; hecho: (t: string) => void }) {
  const [motivo, setMotivo] = useState(''), [q, setQ] = useState(String(m.cantidad)), [peso, setPeso] = useState<Peso>(m.peso), [error, setError] = useState<string | null>(null), [guardando, setGuardando] = useState(false);
  const corrige = que === 'corregir', listo = motivo.trim().length >= 4 && (!corrige || (cantidadValida(Number(q)) && (Number(q) !== m.cantidad || peso !== m.peso)));
  async function guardar() {
    setGuardando(true);
    const mal = await enviar(`/api/movimientos/${que}`, { id: m.id, motivo, ...(corrige ? { cantidad: Number(q), peso } : {}) });
    setGuardando(false);
    if (mal === null) hecho(corrige ? 'Corrección guardada' : 'Movimiento anulado'); else setError(mal);
  }
  return (
    <Dialog open onClose={cerrar} fullWidth maxWidth="xs">
      <DialogTitle>{corrige ? 'Corregir movimiento' : 'Anular movimiento'}</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2 }}>
        <Typography>{m.tipo} de {nf(m.cantidad)} bolsas de {m.peso} kg, {fechaLarga(m.fecha)}. {corrige ? 'El original queda anulado y se crea uno nuevo con los datos correctos.' : 'Sigue visible como anulado y deja de contar en la existencia.'}</Typography>
        {corrige && <>
          <TextField label="Cantidad correcta" value={q} onChange={(e) => setQ(e.target.value.replace(/\D/g, '').slice(0, 5))} slotProps={{ htmlInput: { inputMode: 'numeric' } }} />
          <Opciones nombre="Bolsa" lleno valor={String(peso) as '3' | '6'} lista={[['3', '3 kg'], ['6', '6 kg']]} alCambiar={(v) => setPeso(v === '3' ? 3 : 6)} />
        </>}
        <TextField label="Motivo" value={motivo} onChange={(e) => setMotivo(e.target.value.slice(0, 200))} multiline minRows={2} helperText="Queda guardado junto con tu usuario." />
        {error && <Alert severity="error">{error}</Alert>}
      </DialogContent>
      <DialogActions sx={{ p: 2 }}><Button onClick={cerrar}>Cancelar</Button><Button variant="contained" disabled={!listo || guardando} onClick={guardar}>{guardando ? 'Guardando…' : corrige ? 'Guardar corrección' : 'Anular'}</Button></DialogActions>
    </Dialog>
  );
}
