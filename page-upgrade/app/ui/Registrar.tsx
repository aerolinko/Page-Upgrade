'use client';

import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid';
import Snackbar from '@mui/material/Snackbar';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { cantidadValida, MAX_CANTIDAD, MOTIVOS, nf, PESOS, PRODUCCION, VENTA, type Peso } from '../lib/dominio.ts';
import { useSesion } from './Armazon';
import { enviar } from './enviar';
import { IconoBien, IconoDefecto, IconoEspecial, IconoInfo, IconoProduccion, IconoRegalo, IconoVenta } from './iconos';

const TIENDA = { id: 0, nombre: 'Tienda (venta directa)' };
type Comprador = typeof TIENDA;

function Fila<T extends string>({ valor, lista, nombre, alCambiar }: { valor: T; lista: readonly (readonly [T, string, ReactNode])[]; nombre: string; alCambiar: (v: T) => void }) {
  return (
    <ToggleButtonGroup exclusive fullWidth color="primary" value={valor} aria-label={nombre} onChange={(_e, v: T | null) => { if (v !== null) alCambiar(v); }}>
      {lista.map(([v, t, icono]) => <ToggleButton key={v} value={v} sx={{ flexDirection: { xs: 'column', sm: 'row' }, gap: { xs: 0.25, sm: 1 }, px: 0.5, py: 1 }}>{icono}{t}</ToggleButton>)}
    </ToggleButtonGroup>
  );
}

export function Registrar({ existencia, distribuidores }: { existencia: Record<Peso, number>; distribuidores: Comprador[] }) {
  const router = useRouter(), { soloLectura } = useSesion();
  const [clase, setClase] = useState<'produccion' | 'venta' | 'especial'>('venta'), [motivo, setMotivo] = useState<(typeof MOTIVOS)[number]>(MOTIVOS[0]);
  const [peso, setPeso] = useState<Peso>(3), [texto, setTexto] = useState(''), [comprador, setComprador] = useState<Comprador>(TIENDA);
  const [guardando, setGuardando] = useState(false), [error, setError] = useState<string | null>(null), [aviso, setAviso] = useState<string | null>(null);

  const q = Number(texto), entera = texto !== '' && cantidadValida(q), hay = existencia[peso], queda = clase === 'produccion' ? hay + q : hay - q;
  const alcanza = clase === 'produccion' || (entera && q <= hay), listo = entera && alcanza;
  const boton = soloLectura ? 'Solo lectura' : guardando ? 'Guardando…' : texto !== '' && entera && !alcanza ? 'No alcanza' : { produccion: 'Guardar producción', venta: 'Guardar venta', especial: 'Guardar caso especial' }[clase];
  const mas = (n: number) => setTexto(String(Math.min(MAX_CANTIDAD, Math.max(0, q + n)) || ''));

  async function guardar() {
    setGuardando(true); setError(null);
    const mal = await enviar('/api/movimientos', { tipo: clase === 'produccion' ? PRODUCCION : clase === 'venta' ? VENTA : motivo, peso, cantidad: q, distribuidorId: clase === 'venta' && comprador.id ? comprador.id : null });
    setGuardando(false);
    if (mal !== null) { setError(mal); return; }
    setAviso(`Guardado: ${nf(q)} bolsas de ${peso} kg`);
    setTexto(''); setComprador(TIENDA);
    router.refresh(); // trae la existencia real después de guardar
  }

  const Regla = ({ bien, children }: { bien: boolean; children: ReactNode }) => (
    <Box sx={{ display: 'flex', gap: 1, color: bien ? 'success.main' : texto === '' ? 'text.secondary' : 'error.main' }}>{bien ? <IconoBien /> : <IconoInfo />}<Typography color="text.primary">{children}</Typography></Box>
  );

  return (
    <Grid container spacing={2} component="form" onSubmit={(e: { preventDefault: () => void }) => { e.preventDefault(); if (listo && !guardando && !soloLectura) void guardar(); }}>
      <Grid size={{ xs: 12, lg: 7 }}>
        <Card><CardContent sx={{ display: 'grid', gap: 2.5 }}>
          <Fila nombre="Tipo de movimiento" valor={clase} alCambiar={setClase} lista={[['produccion', 'Producción', <IconoProduccion key="p" />], ['venta', 'Venta', <IconoVenta key="v" />], ['especial', 'Especial', <IconoEspecial key="e" />]]} />
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }} role="group" aria-label="Tamaño de bolsa">
            {PESOS.map((p) => (
              <Card key={p} sx={{ borderWidth: 2, borderColor: peso === p ? 'primary.main' : 'divider', bgcolor: peso === p ? 'action.selected' : undefined }}>
                <CardActionArea onClick={() => setPeso(p)} aria-pressed={peso === p} sx={{ p: 1.75 }}><Typography variant="h2" component="p">{p} kg</Typography><Typography variant="body2" color="text.secondary">Hay {nf(existencia[p])}</Typography></CardActionArea>
              </Card>
            ))}
          </Box>
          <Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: '52px 1fr 52px', gap: 1, mb: 1 }}>
              <Button variant="outlined" onClick={() => mas(-10)} aria-label="Restar 10" sx={{ minWidth: 0, px: 0, fontSize: 22 }}>−</Button>
              <TextField label="Cantidad de bolsas" value={texto} onChange={(e) => setTexto(e.target.value.replace(/\D/g, '').slice(0, 5))} autoComplete="off" error={texto !== '' && !listo}
                slotProps={{ htmlInput: { inputMode: 'numeric', style: { textAlign: 'center', fontSize: 22, fontWeight: 600 } } }} />
              <Button variant="outlined" onClick={() => mas(10)} aria-label="Sumar 10" sx={{ minWidth: 0, px: 0, fontSize: 22 }}>+</Button>
            </Box>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{[20, 50, 100, 500].map((n) => <Button key={n} size="small" variant="outlined" onClick={() => setTexto(String(n))} sx={{ minWidth: 60 }}>{n}</Button>)}</Box>
          </Box>
          {clase === 'venta' && <Autocomplete options={[TIENDA, ...distribuidores]} value={comprador} onChange={(_e, v) => setComprador(v ?? TIENDA)} getOptionLabel={(o) => o.nombre} getOptionKey={(o) => o.id} isOptionEqualToValue={(a, b) => a.id === b.id}
            noOptionsText="No hay un distribuidor activo con ese nombre" renderInput={(p) => <TextField {...p} label="Comprador" />} />}
          {clase === 'especial' && <Fila nombre="Motivo" valor={motivo} alCambiar={setMotivo} lista={[[MOTIVOS[0], 'Bolsa defectuosa', <IconoDefecto key="d" />], [MOTIVOS[1], 'Evento o regalo', <IconoRegalo key="r" />]]} />}
        </CardContent></Card>
      </Grid>
      <Grid size={{ xs: 12, lg: 5 }}>
        <Card><CardContent sx={{ display: 'grid', gap: 1.75, pb: { xs: 10, md: 2.5 } }}>
          <Typography variant="h3" component="h2">Así queda la existencia de {peso} kg</Typography>
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5 }}><Typography variant="h4" component="p">{nf(Math.max(0, queda))}</Typography><Typography color="text.secondary">ahora hay {nf(hay)}</Typography></Box>
          <Box sx={{ display: 'flex', height: 26, borderRadius: '6px', overflow: 'hidden', bgcolor: 'var(--rejilla)' }} aria-hidden="true">
            <Box sx={{ flex: Math.max(0, Math.min(hay, queda)), bgcolor: 'var(--prod)' }} /><Box sx={{ flex: Math.min(q, clase === 'produccion' ? q : Math.max(0, hay)), bgcolor: clase === 'produccion' ? 'var(--prod-claro)' : alcanza ? 'var(--venta)' : 'error.main' }} />
          </Box>
          <Regla bien={entera}>Cantidad entera entre 1 y {nf(MAX_CANTIDAD)}</Regla>
          {clase !== 'produccion' && <Regla bien={entera && alcanza}>Hay existencia: {nf(hay)} bolsas de {peso} kg</Regla>}
          {error && <Alert severity="error">{error}</Alert>}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, position: { xs: 'fixed', md: 'static' }, inset: 'auto 0 calc(64px + env(safe-area-inset-bottom)) 0', zIndex: 1090, p: { xs: 1.25, md: 0 }, px: { xs: 2 }, bgcolor: 'background.paper', borderTop: { xs: 1, md: 0 }, borderColor: { xs: 'divider' } }}>
            <Typography variant="body2" color="text.secondary" sx={{ flex: 1, display: { md: 'none' } }}>Quedan, {peso} kg<Typography component="b" sx={{ display: 'block', fontWeight: 700, color: 'text.primary' }}>{nf(Math.max(0, queda))}</Typography></Typography>
            <Button type="submit" variant="contained" disabled={!listo || guardando || soloLectura} sx={{ flex: { xs: 1.6, md: 1 } }}>{boton}</Button>
          </Box>
        </CardContent></Card>
      </Grid>
      <Snackbar open={aviso !== null} autoHideDuration={5000} onClose={() => setAviso(null)} sx={{ bottom: { xs: 150, md: 24 } }}><Alert severity="success" variant="filled" onClose={() => setAviso(null)}>{aviso}</Alert></Snackbar>
    </Grid>
  );
}
