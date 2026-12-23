'use client';

import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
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
import { IconoDefecto, IconoEspecial, IconoProduccion, IconoRegalo, IconoVenta } from './iconos';

const TIENDA = { id: 0, nombre: 'Tienda (venta directa)' };
type Comprador = typeof TIENDA;

const BORDE = { borderColor: 'divider', color: 'text.primary' };

/** Cada parte del formulario lleva su nombre arriba. */
function Campo({ nombre, children }: { nombre: string; children: ReactNode }) {
  return <Box role="group" aria-label={nombre}><Typography variant="body2" color="text.secondary" sx={{ mb: 0.75, fontWeight: 500 }}>{nombre}</Typography>{children}</Box>;
}

function Fila<T extends string>({ valor, lista, nombre, alCambiar }: { valor: T; lista: readonly (readonly [T, string, ReactNode])[]; nombre: string; alCambiar: (v: T) => void }) {
  const elegido = { bgcolor: 'primary.main', color: 'primary.contrastText', '&:hover': { bgcolor: 'primary.main' } };
  return (
    <ToggleButtonGroup exclusive fullWidth value={valor} aria-label={nombre} onChange={(_e, v: T | null) => { if (v !== null) alCambiar(v); }}>
      {lista.map(([v, t, icono]) => <ToggleButton key={v} value={v} sx={{ flexDirection: { xs: 'column', sm: 'row' }, gap: { xs: 0.25, sm: 1 }, px: 0.5, minHeight: 48, fontSize: { xs: '0.875rem', sm: '0.95rem' }, '& svg': { fontSize: 20 }, '&.Mui-selected': elegido }}>{icono}{t}</ToggleButton>)}
    </ToggleButtonGroup>
  );
}

const Renglon = ({ nombre, children }: { nombre: string; children: ReactNode }) => (
  <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}><Typography color="text.secondary">{nombre}</Typography><Typography sx={{ fontWeight: 500, textAlign: 'right' }}>{children}</Typography></Box>
);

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
    const fallo = await enviar('/api/movimientos', { tipo: clase === 'produccion' ? PRODUCCION : clase === 'venta' ? VENTA : motivo, peso, cantidad: q, distribuidorId: clase === 'venta' && comprador.id ? comprador.id : null });
    setGuardando(false);
    if (fallo !== null) { setError(fallo); return; }
    setAviso(`Guardado: ${nf(q)} bolsas de ${peso} kg`);
    setTexto(''); setComprador(TIENDA);
    router.refresh(); // trae la existencia real después de guardar
  }

  const mal = texto === '' || listo ? '' : !entera ? `Escribe un número entre 1 y ${nf(MAX_CANTIDAD)}.` : `Solo hay ${nf(hay)} bolsas de ${peso} kg.`;
  const falta = mal !== '' && entera, final = falta ? q - hay : entera ? queda : hay; // con una cantidad inválida se muestra lo que hay
  const finalNombre = falta ? 'Faltan' : 'Quedan', finalColor = falta ? 'error.main' : 'text.primary';
  const nombreClase = { produccion: 'Producción', venta: 'Venta', especial: motivo === MOTIVOS[0] ? 'Bolsa defectuosa' : 'Evento o regalo' }[clase];

  return (
    <Card component="form" onSubmit={(e: { preventDefault: () => void }) => { e.preventDefault(); if (listo && !guardando && !soloLectura) void guardar(); }}
      sx={{ mb: { xs: 5, md: 0 }, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.6fr) minmax(0, 1fr)' } }}>
      <Box sx={{ display: 'grid', gap: 3, alignContent: 'start', p: { xs: 2, sm: 3 } }}>
        <Campo nombre="Tipo de movimiento">
          <Fila nombre="Tipo de movimiento" valor={clase} alCambiar={setClase} lista={[['produccion', 'Producción', <IconoProduccion key="p" />], ['venta', 'Venta', <IconoVenta key="v" />], ['especial', 'Especial', <IconoEspecial key="e" />]]} />
        </Campo>
        <Campo nombre="Tamaño de bolsa">
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
            {PESOS.map((p) => (
              <Card key={p} sx={{ borderColor: peso === p ? 'primary.main' : 'divider', bgcolor: peso === p ? 'action.selected' : undefined, boxShadow: peso === p ? 'inset 0 0 0 1px var(--mui-palette-primary-main)' : undefined }}>
                <CardActionArea onClick={() => setPeso(p)} aria-pressed={peso === p} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 0.5, px: { xs: 1.5, sm: 2 }, minHeight: 56, whiteSpace: 'nowrap' }}>
                  <Typography component="span" sx={{ fontWeight: 600, fontSize: '1.0625rem' }}>{p} kg</Typography><Typography component="span" variant="body2" color="text.secondary">Hay {nf(existencia[p])}</Typography>
                </CardActionArea>
              </Card>
            ))}
          </Box>
        </Campo>
        <Campo nombre="Cantidad de bolsas">
          <Box sx={{ display: 'grid', gridTemplateColumns: '56px minmax(0, 1fr) 56px' }}>
            <Button variant="outlined" onClick={() => mas(-10)} aria-label="Restar 10" sx={{ ...BORDE, minWidth: 0, px: 0, borderRadius: '8px 0 0 8px', borderRight: 0 }}>−10</Button>
            <TextField value={texto} onChange={(e) => setTexto(e.target.value.replace(/\D/g, '').slice(0, 5))} autoComplete="off" placeholder="0" error={mal !== ''} sx={{ '& .MuiOutlinedInput-root': { borderRadius: 0 }, '& .MuiOutlinedInput-notchedOutline': { borderColor: 'divider' } }}
              slotProps={{ htmlInput: { inputMode: 'numeric', 'aria-label': 'Cantidad de bolsas', 'aria-describedby': 'aviso-cantidad', style: { textAlign: 'center', fontSize: 22, fontWeight: 600, padding: '12px 8px' } } }} />
            <Button variant="outlined" onClick={() => mas(10)} aria-label="Sumar 10" sx={{ ...BORDE, minWidth: 0, px: 0, borderRadius: '0 8px 8px 0', borderLeft: 0 }}>+10</Button>
          </Box>
          <Typography id="aviso-cantidad" role="status" variant="body2" sx={{ color: 'error.main', mt: mal ? 0.75 : 0 }}>{mal}</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1, mt: 1 }}>
            {[20, 50, 100, 500].map((n) => <Button key={n} variant="outlined" aria-pressed={q === n} onClick={() => setTexto(String(n))} sx={{ ...BORDE, minWidth: 0, px: 0, ...(q === n ? { borderColor: 'primary.main', bgcolor: 'action.selected' } : {}) }}>{n}</Button>)}
          </Box>
        </Campo>
        {clase === 'especial' && <Campo nombre="Motivo"><Fila nombre="Motivo" valor={motivo} alCambiar={setMotivo} lista={[[MOTIVOS[0], 'Bolsa defectuosa', <IconoDefecto key="d" />], [MOTIVOS[1], 'Evento o regalo', <IconoRegalo key="r" />]]} /></Campo>}
        {clase === 'venta' && <Campo nombre="Comprador"><Autocomplete options={[TIENDA, ...distribuidores]} value={comprador} onChange={(_e, v) => setComprador(v ?? TIENDA)} getOptionLabel={(o) => o.nombre} getOptionKey={(o) => o.id} isOptionEqualToValue={(a, b) => a.id === b.id}
          noOptionsText="No hay un distribuidor activo con ese nombre" renderInput={(p) => <TextField {...p} placeholder="Buscar comprador" slotProps={{ htmlInput: { ...p.inputProps, 'aria-label': 'Comprador' } }} />} /></Campo>}
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, p: { xs: 2, sm: 3 }, bgcolor: 'var(--fondo-resumen)', borderTop: { xs: 1, lg: 0 }, borderLeft: { xs: 0, lg: 1 }, borderColor: 'divider' }}>
        <Typography variant="h3" component="h2">Antes de guardar</Typography>
        <Renglon nombre="Movimiento">{nombreClase}</Renglon>
        {clase === 'venta' && <Renglon nombre="Comprador">{comprador.id ? comprador.nombre : 'Tienda'}</Renglon>}
        <Renglon nombre={`Hay de ${peso} kg`}>{nf(hay)}</Renglon>
        <Renglon nombre={clase === 'produccion' ? 'Entran' : 'Salen'}>{q ? `${clase === 'produccion' ? '+' : '−'}${nf(q)}` : '0'}</Renglon>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
          <Typography sx={{ fontWeight: 600 }}>{finalNombre}</Typography><Typography variant="h4" component="p" sx={{ color: finalColor }}>{nf(final)}</Typography>
        </Box>
        <Box sx={{ display: 'flex', height: 10, borderRadius: '3px', overflow: 'hidden', bgcolor: 'var(--rejilla)' }} aria-hidden="true">
          <Box sx={{ flex: Math.max(0, Math.min(hay, queda)), bgcolor: 'var(--prod)' }} /><Box sx={{ flex: Math.min(q, clase === 'produccion' ? q : Math.max(0, hay)), bgcolor: clase === 'produccion' ? 'var(--prod-claro)' : falta ? 'error.main' : 'var(--venta)' }} />
        </Box>
        {error && <Alert severity="error">{error}</Alert>}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: { md: 'auto' }, position: { xs: 'fixed', md: 'static' }, inset: 'auto 0 calc(64px + env(safe-area-inset-bottom)) 0', zIndex: 1090, p: { xs: 1.25, md: 0 }, px: { xs: 2, md: 0 }, bgcolor: { xs: 'background.paper', md: 'transparent' }, borderTop: { xs: 1, md: 0 }, borderColor: { xs: 'divider' } }}>
          <Typography component="div" variant="body2" color="text.secondary" sx={{ flex: 1, display: { md: 'none' } }}>{finalNombre}, {peso} kg<Typography component="b" sx={{ display: 'block', fontWeight: 700, color: finalColor }}>{nf(final)}</Typography></Typography>
          <Button type="submit" variant="contained" disabled={!listo || guardando || soloLectura} sx={{ flex: { xs: 1.6, md: 1 }, minHeight: 48 }}>{boton}</Button>
        </Box>
      </Box>
      <Snackbar open={aviso !== null} autoHideDuration={5000} onClose={() => setAviso(null)} sx={{ bottom: { xs: 150, md: 24 } }}><Alert severity="success" variant="filled" onClose={() => setAviso(null)}>{aviso}</Alert></Snackbar>
    </Card>
  );
}
