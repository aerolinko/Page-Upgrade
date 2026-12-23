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
import { IconoBien, IconoDefecto, IconoEspecial, IconoProduccion, IconoRegalo, IconoVenta } from './iconos';

const TIENDA = { id: 0, nombre: 'Tienda (venta directa)' };
type Comprador = typeof TIENDA;

const BORDE = { borderColor: 'divider', color: 'text.primary' };

type Parte = 'tipo' | 'peso' | 'cantidad' | 'comprador' | 'motivo';
const PIDE: Record<Parte, string> = { tipo: 'Elige el tipo de movimiento', peso: 'Elige el tamaño de bolsa', cantidad: 'Escribe la cantidad', comprador: 'Elige el comprador', motivo: 'Elige el motivo' };

/** Mientras falte, la parte se ve ámbar y dice qué hacer. Al llenarla vuelve a su color y lleva una marca. */
function Campo({ parte, nombre, falta, mal, children }: { parte: Parte; nombre: string; falta: boolean; mal?: boolean; children: ReactNode }) {
  const pendiente = {
    '& .MuiToggleButton-root, & .MuiOutlinedInput-root, & .MuiButton-root, & .elegible': { bgcolor: 'var(--fondo-falta)' },
    '& .MuiToggleButton-root, & .MuiOutlinedInput-notchedOutline, & .MuiButton-root, & .elegible': { borderColor: 'var(--borde-falta)' },
  };
  return (
    <Box id={`parte-${parte}`} role="group" aria-label={falta ? `${nombre}. ${PIDE[parte]}` : nombre} sx={falta ? pendiente : undefined}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 0.75, minHeight: 24 }}>
        <Typography sx={{ fontWeight: 600 }}>{nombre}</Typography>
        {falta ? <Typography variant="body2" sx={{ fontWeight: 600, color: 'warning.main' }}>{PIDE[parte].split(' ')[0]} {parte === 'cantidad' ? 'cuántas' : 'uno'}</Typography> : mal ? <Typography variant="body2" sx={{ fontWeight: 600, color: 'error.main' }}>Revisa</Typography> : <IconoBien sx={{ fontSize: 20, color: 'success.main' }} />}
      </Box>
      {children}
    </Box>
  );
}

function Fila<T extends string>({ valor, lista, nombre, alCambiar }: { valor: T | null; lista: readonly (readonly [T, string, ReactNode])[]; nombre: string; alCambiar: (v: T) => void }) {
  const elegido = { bgcolor: 'primary.main', color: 'primary.contrastText', '&:hover': { bgcolor: 'primary.main' } };
  return (
    <ToggleButtonGroup exclusive fullWidth value={valor} aria-label={nombre} onChange={(_e, v: T | null) => { if (v !== null) alCambiar(v); }}>
      {lista.map(([v, t, icono]) => <ToggleButton key={v} value={v} sx={{ flexDirection: { xs: 'column', sm: 'row' }, gap: { xs: 0.25, sm: 1 }, px: 0.5, minHeight: 48, fontSize: { xs: '0.875rem', sm: '0.95rem' }, '& svg': { fontSize: 20 }, '&.Mui-selected': elegido }}>{icono}{t}</ToggleButton>)}
    </ToggleButtonGroup>
  );
}

const Renglon = ({ nombre, children }: { nombre: string; children: ReactNode }) => (
  <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}><Typography color="text.secondary">{nombre}</Typography>{children ? <Typography sx={{ fontWeight: 500, textAlign: 'right' }}>{children}</Typography> : <Typography sx={{ fontWeight: 500, color: 'warning.main' }}>Falta</Typography>}</Box>
);

export function Registrar({ existencia, distribuidores }: { existencia: Record<Peso, number>; distribuidores: Comprador[] }) {
  const router = useRouter(), { soloLectura } = useSesion();
  // Nada viene elegido: un valor puesto de antemano se guarda por descuido.
  const [clase, setClase] = useState<'produccion' | 'venta' | 'especial' | null>(null), [motivo, setMotivo] = useState<(typeof MOTIVOS)[number] | null>(null);
  const [peso, setPeso] = useState<Peso | null>(null), [texto, setTexto] = useState(''), [comprador, setComprador] = useState<Comprador | null>(null);
  const [guardando, setGuardando] = useState(false), [error, setError] = useState<string | null>(null), [aviso, setAviso] = useState<string | null>(null);

  const q = Number(texto), entera = texto !== '' && cantidadValida(q), hay = peso === null ? null : existencia[peso];
  const alcanza = hay === null || clase === null || clase === 'produccion' || q <= hay;
  const faltan = ([['tipo', clase === null], ['peso', peso === null], ['cantidad', texto === ''], ['comprador', clase === 'venta' && comprador === null], ['motivo', clase === 'especial' && motivo === null]] as const).filter(([, f]) => f).map(([p]) => p);
  const falta = (p: Parte) => faltan.includes(p), siguiente: Parte | undefined = faltan[0], listo = !siguiente && entera && alcanza;
  const boton = !entera && texto !== '' ? 'Revisa la cantidad' : !alcanza ? 'No alcanza' : soloLectura ? 'Solo lectura' : guardando ? 'Guardando…' : clase === null ? '' : { produccion: 'Guardar producción', venta: 'Guardar venta', especial: 'Guardar caso especial' }[clase];
  const irA = (p: Parte) => {
    const el = document.getElementById(`parte-${p}`);
    el?.scrollIntoView({ block: 'center' });
    el?.querySelector<HTMLElement>(p === 'cantidad' || p === 'comprador' ? 'input' : 'button')?.focus({ preventScroll: true });
  };
  const elegirClase = (c: 'produccion' | 'venta' | 'especial') => { setClase(c); setComprador(null); setMotivo(null); };
  const mas = (n: number) => setTexto(String(Math.min(MAX_CANTIDAD, Math.max(0, q + n)) || ''));

  async function guardar() {
    if (clase === null || peso === null || !listo) return;
    setGuardando(true); setError(null);
    const fallo = await enviar('/api/movimientos', { tipo: clase === 'produccion' ? PRODUCCION : clase === 'venta' ? VENTA : motivo, peso, cantidad: q, distribuidorId: clase === 'venta' && comprador?.id ? comprador.id : null });
    setGuardando(false);
    if (fallo !== null) { setError(fallo); return; }
    setAviso(`Guardado: ${nf(q)} bolsas de ${peso} kg`);
    setTexto(''); setComprador(null); setMotivo(null); setPeso(null); setClase(null);
    router.refresh(); // trae la existencia real después de guardar
  }

  const mal = texto === '' ? '' : !entera ? `Escribe un número entre 1 y ${nf(MAX_CANTIDAD)}.` : !alcanza ? `Solo hay ${nf(hay ?? 0)} bolsas de ${peso} kg.` : '';
  const sobran = hay === null ? null : clase === null || !entera ? hay : clase === 'produccion' ? hay + q : hay - q; // sin tipo o sin cantidad se muestra lo que hay
  const finalNombre = alcanza ? 'Quedan' : 'Faltan', finalColor = alcanza ? 'text.primary' : 'error.main', final = sobran === null ? '—' : nf(Math.abs(sobran));
  const nombreClase = clase === null ? null : { produccion: 'Producción', venta: 'Venta', especial: 'Especial' }[clase];

  return (
    <Card component="form" onSubmit={(e: { preventDefault: () => void }) => { e.preventDefault(); if (listo && !guardando && !soloLectura) void guardar(); }}
      sx={{ mb: { xs: 5, md: 0 }, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.6fr) minmax(0, 1fr)' } }}>
      <Box sx={{ display: 'grid', gap: 3, alignContent: 'start', p: { xs: 2, sm: 3 } }}>
        <Campo parte="tipo" nombre="Tipo de movimiento" falta={falta('tipo')}>
          <Fila nombre="Tipo de movimiento" valor={clase} alCambiar={elegirClase} lista={[['produccion', 'Producción', <IconoProduccion key="p" />], ['venta', 'Venta', <IconoVenta key="v" />], ['especial', 'Especial', <IconoEspecial key="e" />]]} />
        </Campo>
        <Campo parte="peso" nombre="Tamaño de bolsa" falta={falta('peso')}>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
            {PESOS.map((p) => (
              <Card key={p} className="elegible" sx={{ borderColor: peso === p ? 'primary.main' : 'divider', bgcolor: peso === p ? 'action.selected' : undefined, boxShadow: peso === p ? 'inset 0 0 0 1px var(--mui-palette-primary-main)' : undefined }}>
                <CardActionArea onClick={() => setPeso(p)} aria-pressed={peso === p} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 0.5, px: { xs: 1.5, sm: 2 }, minHeight: 56, whiteSpace: 'nowrap' }}>
                  <Typography component="span" sx={{ fontWeight: 600, fontSize: '1.0625rem' }}>{p} kg</Typography><Typography component="span" variant="body2" color="text.secondary">Hay {nf(existencia[p])}</Typography>
                </CardActionArea>
              </Card>
            ))}
          </Box>
        </Campo>
        <Campo parte="cantidad" nombre="Cantidad de bolsas" falta={falta('cantidad')} mal={mal !== ''}>
          <Box sx={{ display: 'grid', gridTemplateColumns: '56px minmax(0, 1fr) 56px' }}>
            <Button variant="outlined" onClick={() => mas(-10)} aria-label="Restar 10" sx={{ ...BORDE, minWidth: 0, px: 0, borderRadius: '8px 0 0 8px', borderRight: 0 }}>−10</Button>
            <TextField value={texto} onChange={(e) => setTexto(e.target.value.replace(/\D/g, '').slice(0, 5))} autoComplete="off" placeholder="Escribe aquí" error={mal !== ''} sx={{ '& .MuiOutlinedInput-root': { borderRadius: 0 }, '& .MuiOutlinedInput-notchedOutline': { borderColor: 'divider' } }}
              slotProps={{ htmlInput: { inputMode: 'numeric', 'aria-label': 'Cantidad de bolsas', 'aria-describedby': 'aviso-cantidad', style: { textAlign: 'center', fontSize: 22, fontWeight: 600, padding: '12px 8px' } } }} />
            <Button variant="outlined" onClick={() => mas(10)} aria-label="Sumar 10" sx={{ ...BORDE, minWidth: 0, px: 0, borderRadius: '0 8px 8px 0', borderLeft: 0 }}>+10</Button>
          </Box>
          <Typography id="aviso-cantidad" role="status" variant="body2" sx={{ color: 'error.main', mt: mal ? 0.75 : 0 }}>{mal}</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1, mt: 1 }}>
            {[20, 50, 100, 500].map((n) => <Button key={n} variant="outlined" aria-pressed={q === n} onClick={() => setTexto(String(n))} sx={{ ...BORDE, minWidth: 0, px: 0, ...(q === n ? { borderColor: 'primary.main', bgcolor: 'action.selected' } : {}) }}>{n}</Button>)}
          </Box>
        </Campo>
        {clase === 'especial' && <Campo parte="motivo" nombre="Motivo" falta={falta('motivo')}><Fila nombre="Motivo" valor={motivo} alCambiar={setMotivo} lista={[[MOTIVOS[0], 'Bolsa defectuosa', <IconoDefecto key="d" />], [MOTIVOS[1], 'Evento o regalo', <IconoRegalo key="r" />]]} /></Campo>}
        {clase === 'venta' && <Campo parte="comprador" nombre="Comprador" falta={falta('comprador')}><Autocomplete options={[TIENDA, ...distribuidores]} value={comprador} openOnFocus onChange={(_e, v) => setComprador(v)} getOptionLabel={(o) => o.nombre} getOptionKey={(o) => o.id} isOptionEqualToValue={(a, b) => a.id === b.id}
          noOptionsText="No hay un distribuidor activo con ese nombre" renderInput={(p) => <TextField {...p} placeholder="Toca para elegir" slotProps={{ htmlInput: { ...p.inputProps, 'aria-label': 'Comprador' } }} />} /></Campo>}
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, p: { xs: 2, sm: 3 }, bgcolor: 'var(--fondo-resumen)', borderTop: { xs: 1, lg: 0 }, borderLeft: { xs: 0, lg: 1 }, borderColor: 'divider' }}>
        <Typography variant="h3" component="h2">Antes de guardar</Typography>
        <Renglon nombre="Movimiento">{nombreClase}</Renglon>
        {clase === 'venta' && <Renglon nombre="Comprador">{comprador && (comprador.id ? comprador.nombre : 'Tienda')}</Renglon>}
        {clase === 'especial' && <Renglon nombre="Motivo">{motivo && (motivo === MOTIVOS[0] ? 'Bolsa defectuosa' : 'Evento o regalo')}</Renglon>}
        <Renglon nombre="Tamaño">{peso && `${peso} kg`}</Renglon>
        <Renglon nombre="Hay ahora">{hay === null ? '—' : nf(hay)}</Renglon>
        <Renglon nombre={clase === null ? 'Cantidad' : clase === 'produccion' ? 'Entran' : 'Salen'}>{q ? `${clase === null ? '' : clase === 'produccion' ? '+' : '−'}${nf(q)}` : null}</Renglon>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
          <Typography sx={{ fontWeight: 600 }}>{finalNombre}</Typography><Typography variant="h4" component="p" sx={{ color: finalColor }}>{final}</Typography>
        </Box>
        <Box sx={{ display: 'flex', height: 10, borderRadius: '3px', overflow: 'hidden', bgcolor: 'var(--rejilla)' }} aria-hidden="true">
          {hay !== null && sobran !== null && <><Box sx={{ flex: Math.max(0, Math.min(hay, sobran)), bgcolor: 'var(--prod)' }} /><Box sx={{ flex: Math.abs(hay - sobran), bgcolor: clase === 'produccion' ? 'var(--prod-claro)' : alcanza ? 'var(--venta)' : 'error.main' }} /></>}
        </Box>
        {error && <Alert severity="error">{error}</Alert>}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: { md: 'auto' }, position: { xs: 'fixed', md: 'static' }, inset: 'auto 0 calc(64px + env(safe-area-inset-bottom)) 0', zIndex: 1090, p: { xs: 1.25, md: 0 }, px: { xs: 2, md: 0 }, bgcolor: { xs: 'background.paper', md: 'transparent' }, borderTop: { xs: 1, md: 0 }, borderColor: { xs: 'divider' } }}>
          <Typography component="div" variant="body2" color="text.secondary" sx={{ flex: 1, display: { md: 'none' } }}>{finalNombre}{peso && `, ${peso} kg`}<Typography component="b" sx={{ display: 'block', fontWeight: 700, color: finalColor }}>{final}</Typography></Typography>
          {siguiente
            ? <Button key="falta" variant="outlined" color="warning" onClick={() => irA(siguiente)} sx={{ flex: { xs: 1.8, md: 1 }, minHeight: 48, px: 1, bgcolor: 'var(--fondo-falta)', borderColor: 'var(--borde-falta)', lineHeight: 1.2 }}>{PIDE[siguiente]}</Button>
            : <Button key="guardar" type="submit" variant="contained" disabled={!listo || guardando || soloLectura} sx={{ flex: { xs: 1.8, md: 1 }, minHeight: 48 }}>{boton}</Button>}
        </Box>
      </Box>
      <Snackbar open={aviso !== null} autoHideDuration={5000} onClose={() => setAviso(null)} sx={{ bottom: { xs: 150, md: 24 } }}><Alert severity="success" variant="filled" onClose={() => setAviso(null)}>{aviso}</Alert></Snackbar>
    </Card>
  );
}
