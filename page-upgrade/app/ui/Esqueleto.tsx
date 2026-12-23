'use client';

import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';

/** Reserva el espacio de cada bloque mientras llega, para que la página no salte. */
export function Esqueleto() {
  return (
    <Box aria-busy="true" aria-label="Cargando" sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' } }}>
      {[150, 150, 330, 330].map((h, i) => <Skeleton key={i} variant="rounded" height={h} />)}
      <Skeleton variant="rounded" height={460} sx={{ gridColumn: '1 / -1' }} />
    </Box>
  );
}
