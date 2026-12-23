'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState, type FormEvent } from 'react';
import { enviar } from './enviar';

export function Entrar({ destino, vencida }: { destino: string; vencida: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setCargando(true);
    const mal = await enviar('/api/login', { usuario: f.get('usuario'), clave: f.get('clave') });
    if (mal === null) window.location.href = destino;
    else { setError(mal); setCargando(false); }
  }

  return (
    <Box sx={{ minHeight: '100dvh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gridTemplateRows: { xs: 'auto 1fr', md: '1fr' } }}>
      <Box sx={{ bgcolor: 'var(--barra)', display: 'grid', placeItems: 'center', p: 4 }}>
        <Box sx={{ bgcolor: '#fff', borderRadius: '50%', width: { xs: 140, md: 300 }, aspectRatio: '1', display: 'grid', placeItems: 'center' }}>
          <Box component="img" src="/logo.svg" alt="" sx={{ width: '70%' }} />
        </Box>
      </Box>
      <Box sx={{ display: 'grid', placeItems: { xs: 'start center', md: 'center' }, p: { xs: 3, md: 6 } }}>
        <Stack component="form" onSubmit={entrar} spacing={2.5} sx={{ width: '100%', maxWidth: 400 }}>
          <Box>
            <Typography variant="h1">Hielo Tía Ana</Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>Entra con tu usuario del sistema.</Typography>
          </Box>
          {error ? <Alert severity="error">{error}</Alert> : vencida && <Alert severity="info">Entra para continuar. Vuelves a la pantalla donde estabas.</Alert>}
          <TextField name="usuario" label="Usuario" autoComplete="username" required fullWidth />
          <TextField name="clave" label="Contraseña" type="password" autoComplete="current-password" required fullWidth />
          <Button type="submit" variant="contained" size="large" disabled={cargando}>{cargando ? 'Entrando…' : 'Entrar'}</Button>
        </Stack>
      </Box>
    </Box>
  );
}
