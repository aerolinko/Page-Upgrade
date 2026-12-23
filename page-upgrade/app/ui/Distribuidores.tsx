'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { diaDelMes, esFecha, fechaLarga, mesDe, mesLargo, nf, nombreMes, Resumen, sumarDias, sumarMeses, type DatosResumen, type Distribuidor } from '../lib/dominio.ts';
import { useSesion } from './Armazon';
import { enviar } from './enviar';
import { IconoDerecha, IconoIzquierda, IconoMas } from './iconos';
import { Compradores } from './PanelResumen';
import { Cambio, Curva } from './piezas';

const VACIO = { cedula: '', nombre1: '', nombre2: '', apellido1: '', apellido2: '', telefono: '' };

export function Distribuidores({ lista, datos }: { lista: Distribuidor[]; datos: DatosResumen }) {
  const r = useMemo(() => new Resumen(datos), [datos]), { jefe, soloLectura } = useSesion(), [ficha, setFicha] = useState<Distribuidor | 'nuevo' | null>(null), [texto, setTexto] = useState(''), [mes, setMes] = useState(r.mesActual);
  const { hoy, filas } = datos, previo = sumarMeses(r.mesActual, -1), tope = diaDelMes(hoy), meses = r.meses(), im = meses.indexOf(mes);
  const de = (id: number, f: (d: string) => boolean) => filas.reduce((s, x) => s + (x.t === 'V' && x.c === id && f(x.d) ? x.q : 0), 0);
  const b = texto.trim().toLowerCase();
  const vistos = lista.filter((d) => !b || `${d.nombre1} ${d.nombre2} ${d.apellido1} ${d.apellido2} ${d.cedula} ${d.telefono}`.toLowerCase().includes(b))
    .map((d) => ({ d, ahora: de(d.id, (x) => mesDe(x) === r.mesActual), antes: de(d.id, (x) => mesDe(x) === previo && diaDelMes(x) <= tope), semanas: Array.from({ length: 12 }, (_, i) => de(d.id, (x) => x > sumarDias(hoy, i * 7 - 84) && x <= sumarDias(hoy, i * 7 - 77))) }))
    .sort((x, y) => Number(y.d.activo) - Number(x.d.activo) || y.ahora - x.ahora);

  return (
    <>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center' }}>
        <TextField type="search" size="small" label="Buscar por nombre, cédula o teléfono" value={texto} onChange={(e) => setTexto(e.target.value)} sx={{ flex: '1 1 260px' }} />
        {jefe && <Button variant="contained" startIcon={<IconoMas />} disabled={soloLectura} onClick={() => setFicha('nuevo')}>Añadir distribuidor</Button>}
      </Box>
      <Typography variant="body2" color="text.secondary">Bolsas de {nombreMes(r.mesActual)}, contra los mismos días de {nombreMes(previo)}. La curva cubre 12 semanas.</Typography>
      {!vistos.length && <Typography>Ningún distribuidor coincide con esa búsqueda.</Typography>}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 2 }}>
        {vistos.map(({ d, ahora, antes, semanas }) => (
          <Card key={d.id}><CardActionArea onClick={() => setFicha(d)} sx={{ p: 2, height: '100%' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}><Typography sx={{ fontWeight: 700 }}>{d.nombre1} {d.apellido1}</Typography><Chip size="small" color={d.activo ? 'success' : 'default'} variant="outlined" label={d.activo ? 'Activo' : 'Inactivo'} /></Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, my: 0.75, minHeight: 36 }}><Typography variant="h2" component="p">{nf(ahora)}</Typography><Cambio ahora={ahora} antes={antes} /></Box>
            <Curva valores={semanas} color="var(--venta)" alto={40} />
          </CardActionArea></Card>
        ))}
      </Box>
      <Compradores r={r} mes={mes} selector={
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <IconButton aria-label="Mes anterior" disabled={im <= 0} onClick={() => setMes(meses[im - 1])}><IconoIzquierda /></IconButton>
          <Typography sx={{ minWidth: 126, textAlign: 'center' }}>{mesLargo(mes)}</Typography>
          <IconButton aria-label="Mes siguiente" disabled={im >= meses.length - 1} onClick={() => setMes(meses[im + 1])}><IconoDerecha /></IconButton>
        </Box>} />
      {ficha && <Ficha d={ficha === 'nuevo' ? null : ficha} editable={jefe && !soloLectura} cerrar={() => setFicha(null)} />}
    </>
  );
}

function Ficha({ d, editable, cerrar }: { d: Distribuidor | null; editable: boolean; cerrar: () => void }) {
  const router = useRouter(), [v, setV] = useState(d ?? VACIO), [activo, setActivo] = useState(d?.activo ?? true), [error, setError] = useState<string | null>(null), [guardando, setGuardando] = useState(false);
  const campo = (k: keyof typeof VACIO, label: string, numero = false) => <TextField key={k} label={label} value={v[k]} disabled={!editable || (d !== null && (k === 'cedula' || k === 'nombre2' || k === 'apellido2'))} onChange={(e) => setV({ ...v, [k]: e.target.value })} slotProps={numero ? { htmlInput: { inputMode: 'numeric' } } : undefined} />;
  async function guardar() {
    setGuardando(true);
    const mal = d ? await enviar('/api/distribuidores', { ...v, id: d.id, activo }, 'PATCH') : await enviar('/api/distribuidores', v);
    setGuardando(false);
    if (mal !== null) { setError(mal); return; }
    cerrar(); router.refresh();
  }
  return (
    <Dialog open onClose={cerrar} fullWidth maxWidth="sm">
      <DialogTitle>{d ? `${d.nombre1} ${d.apellido1}` : 'Añadir distribuidor'}</DialogTitle>
      <DialogContent>
        {d && esFecha(d.contrato) && <Typography color="text.secondary" sx={{ mb: 1 }}>Desde el {fechaLarga(d.contrato)}</Typography>}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, pt: 1 }}>
          {campo('nombre1', 'Primer nombre')}{campo('nombre2', 'Segundo nombre (opcional)')}{campo('apellido1', 'Primer apellido')}{campo('apellido2', 'Segundo apellido (opcional)')}{campo('cedula', 'Cédula', true)}{campo('telefono', 'Teléfono', true)}
        </Box>
        {d && <FormControlLabel sx={{ mt: 1.5 }} control={<Switch checked={activo} disabled={!editable} onChange={(_e, x) => setActivo(x)} />} label="Activo" />}
        {d && <Typography variant="body2" color="text.secondary">Al desactivarlo no recibe ventas nuevas. Las anteriores siguen en los totales.</Typography>}
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      </DialogContent>
      <DialogActions sx={{ p: 2 }}><Button onClick={cerrar}>{editable ? 'Cancelar' : 'Cerrar'}</Button>{editable && <Button variant="contained" disabled={guardando} onClick={guardar}>{guardando ? 'Guardando…' : 'Guardar'}</Button>}</DialogActions>
    </Dialog>
  );
}
