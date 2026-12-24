'use client';

import Alert from '@mui/material/Alert';
import AppBar from '@mui/material/AppBar';
import BottomNavigation from '@mui/material/BottomNavigation';
import BottomNavigationAction from '@mui/material/BottomNavigationAction';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Paper from '@mui/material/Paper';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { esJefe } from '../lib/dominio.ts';
import { IconoAyuda, IconoCamion, IconoMenu, IconoMeta, IconoMovimientos, IconoRegistrar, IconoReportes, IconoResumen, IconoSalir } from './iconos';

interface Sesion { jefe: boolean; soloLectura: boolean; anulacion: boolean }
const Contexto = createContext<Sesion>({ jefe: false, soloLectura: true, anulacion: false });
export const useSesion = (): Sesion => useContext(Contexto);

const PAGINAS = [
  { ruta: '/resumen', nombre: 'Resumen', Icono: IconoResumen, abajo: true },
  { ruta: '/registrar', nombre: 'Registrar', Icono: IconoRegistrar, abajo: true },
  { ruta: '/movimientos', nombre: 'Movimientos', Icono: IconoMovimientos, abajo: true },
  { ruta: '/reportes', nombre: 'Reportes', Icono: IconoReportes, abajo: true },
  { ruta: '/distribuidores', nombre: 'Distribuidores', Icono: IconoCamion, abajo: false },
  { ruta: '/metas', nombre: 'Metas', Icono: IconoMeta, abajo: true },
  { ruta: '/ayuda', nombre: 'Ayuda', Icono: IconoAyuda, abajo: false },
];
const ANCHO = 256;

async function salir() {
  await fetch('/api/logout', { method: 'POST' }).catch(() => undefined);
  window.location.href = '/';
}

export function Armazon({ usuario, rol, soloLectura, anulacion, children }: { usuario: string; rol: string; soloLectura: boolean; anulacion: boolean; children: ReactNode }) {
  const camino = usePathname(), actual = PAGINAS.find((p) => camino === p.ruta || camino.startsWith(`${p.ruta}/`)), ruta = actual?.ruta ?? camino, [abierto, setAbierto] = useState(false);
  const sesion = useMemo(() => ({ jefe: esJefe(rol), soloLectura, anulacion }), [rol, soloLectura, anulacion]);
  const renglon = { borderRadius: 6, minHeight: 46, color: '#fff', '& .MuiListItemIcon-root': { color: 'inherit', minWidth: 42 }, '&:hover': { bgcolor: 'rgba(255,255,255,.08)' }, '&.Mui-selected, &.Mui-selected:hover': { bgcolor: 'var(--barra-activa)' } };

  const menu = (
    <Box sx={{ bgcolor: 'var(--barra)', color: '#fff', minHeight: '100%', p: 1.5, display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1, pb: 2.5 }}>
        <Box sx={{ bgcolor: '#fff', borderRadius: '12px', p: 0.75, display: 'flex' }}><Box component="img" src="/logo.svg" alt="" sx={{ width: 42, height: 42 }} /></Box>
        <Typography variant="h3" component="span" sx={{ lineHeight: 1.15 }}>Hielo<br />Tía Ana</Typography>
      </Box>
      <List component="nav" aria-label="Secciones" sx={{ display: 'grid', gap: 0.25 }}>
        {PAGINAS.map(({ ruta: r, nombre, Icono }) => (
          <ListItemButton key={r} component={Link} href={r} selected={ruta === r} onClick={() => setAbierto(false)} sx={renglon}>
            <ListItemIcon><Icono /></ListItemIcon><ListItemText primary={nombre} />
          </ListItemButton>
        ))}
      </List>
      <Box sx={{ mt: 'auto', pt: 2 }}>
        <Typography variant="body2" sx={{ px: 2, pb: 1, opacity: 0.8 }}>{usuario} · {rol}</Typography>
        <ListItemButton onClick={salir} sx={renglon}><ListItemIcon><IconoSalir /></ListItemIcon><ListItemText primary="Cerrar sesión" /></ListItemButton>
      </Box>
    </Box>
  );
  const papel = { '& .MuiDrawer-paper': { width: ANCHO, border: 0 } };

  return (
    <Contexto.Provider value={sesion}>
      <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
        <Drawer variant="permanent" sx={{ ...papel, width: ANCHO, flexShrink: 0, display: { xs: 'none', md: 'block' } }}>{menu}</Drawer>
        <Drawer variant="temporary" open={abierto} onClose={() => setAbierto(false)} sx={{ ...papel, display: { xs: 'block', md: 'none' } }}>{menu}</Drawer>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <AppBar position="sticky" color="inherit" elevation={0} sx={{ bgcolor: 'background.default', backgroundImage: 'none', borderBottom: 1, borderColor: 'divider' }}>
            <Toolbar sx={{ gap: 1 }}>
              <IconButton onClick={() => setAbierto(true)} edge="start" aria-label="Abrir menú" sx={{ display: { md: 'none' } }}><IconoMenu /></IconButton>
              <Typography variant="h3" component="h1" noWrap>{actual?.nombre ?? 'Hielo Tía Ana'}</Typography>
            </Toolbar>
          </AppBar>
          <Box component="main" sx={{ maxWidth: 1280, mx: 'auto', px: { xs: 2, md: 4 }, pt: { xs: 2, md: 3 }, pb: { xs: 13, md: 6 }, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}>
            {soloLectura && <Alert severity="info" variant="outlined">Vista de prueba: puedes ver todo, pero no se guarda nada.</Alert>}
            {children}
          </Box>
        </Box>
        <Paper elevation={3} square sx={{ position: 'fixed', inset: 'auto 0 0 0', zIndex: 1100, display: { md: 'none' }, pb: 'env(safe-area-inset-bottom)' }}>
          <BottomNavigation showLabels value={ruta} sx={{ height: 64 }}>
            {PAGINAS.filter((p) => p.abajo).map(({ ruta: r, nombre, Icono }) => (
              <BottomNavigationAction key={r} component={Link} href={r} value={r} label={nombre} icon={<Icono />} sx={{ minWidth: 0, px: 0, '& .MuiBottomNavigationAction-label, & .MuiBottomNavigationAction-label.Mui-selected': { fontSize: 12 } }} />
            ))}
          </BottomNavigation>
        </Paper>
      </Box>
    </Contexto.Provider>
  );
}
