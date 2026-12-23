'use client';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';

export default function ErrorPanel() {
  return (
    <Alert severity="error" action={<Button color="inherit" onClick={() => window.location.reload()}>Reintentar</Button>}>
      No se pudieron leer los datos. Lo que ya estaba guardado sigue ahí.
    </Alert>
  );
}
