'use client';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { claseDe, fechaLarga, nf, type Movimiento } from '../lib/dominio.ts';
import { IconoAnular, IconoEditar } from './iconos';

const COLOR = { P: 'var(--prod)', V: 'var(--venta)', D: 'var(--especial)', O: 'var(--especial)' };
const Tipo = ({ m }: { m: Movimiento }) => <Chip size="small" label={<><i className="punto" style={{ background: COLOR[claseDe(m.tipo)], width: 9, height: 9, borderRadius: 9 }} />{m.tipo}</>} />;
const cantidad = (m: Movimiento): string => `${claseDe(m.tipo) === 'P' ? '+' : '−'}${nf(m.cantidad)}`;

export interface Acciones { corregir: (m: Movimiento) => void; anular: (m: Movimiento) => void }

export function TablaMovimientos({ filas, acciones, detalle }: { filas: Movimiento[]; acciones?: Acciones; detalle?: boolean }) {
  if (!filas.length) return <Typography sx={{ py: 3 }}>Ningún movimiento coincide con estos filtros.</Typography>;
  const conRegistro = detalle && filas.some((m) => m.registro); // los movimientos del panel anterior no guardaban quién los hizo
  const botones = (m: Movimiento) => m.anulado
    ? <Tooltip title={m.anulado} enterTouchDelay={0}><Chip size="small" icon={<IconoAnular />} label="Anulado" /></Tooltip>
    : acciones && <Box sx={{ whiteSpace: 'nowrap' }}>
        <IconButton aria-label="Corregir movimiento" onClick={() => acciones.corregir(m)}><IconoEditar /></IconButton>
        <IconButton aria-label="Anular movimiento" onClick={() => acciones.anular(m)}><IconoAnular /></IconButton>
      </Box>;
  const tachado = (m: Movimiento) => (m.anulado ? { color: 'text.secondary', textDecoration: 'line-through' } : {});
  return (
    <>
      <TableContainer sx={{ display: { xs: 'none', sm: 'block' } }}>
        <Table>
          <TableHead><TableRow>
            <TableCell>Fecha</TableCell><TableCell>Hora</TableCell><TableCell>Tipo</TableCell><TableCell align="right">Cantidad</TableCell><TableCell>Bolsa</TableCell><TableCell>Comprador</TableCell>
            {conRegistro && <TableCell>Registró</TableCell>}{detalle && <TableCell />}
          </TableRow></TableHead>
          <TableBody>{filas.map((m) => (
            <TableRow key={m.id} hover>
              <TableCell sx={tachado(m)}>{fechaLarga(m.fecha)}</TableCell><TableCell sx={{ whiteSpace: 'nowrap', ...tachado(m) }}>{m.hora}</TableCell><TableCell><Tipo m={m} /></TableCell>
              <TableCell align="right" sx={{ fontWeight: 700, ...tachado(m) }}>{cantidad(m)}</TableCell><TableCell sx={tachado(m)}>{m.peso} kg</TableCell><TableCell sx={tachado(m)}>{m.comprador}</TableCell>
              {conRegistro && <TableCell>{m.registro || '—'}</TableCell>}{detalle && <TableCell align="right" sx={{ py: 0.5 }}>{botones(m)}</TableCell>}
            </TableRow>
          ))}</TableBody>
        </Table>
      </TableContainer>
      <Box sx={{ display: { xs: 'block', sm: 'none' } }}>
        {filas.map((m) => (
          <Box key={m.id} sx={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 0.5, py: 1.25, borderBottom: 1, borderColor: 'divider', alignItems: 'center' }}>
            <Box><Tipo m={m} /></Box><Typography align="right" sx={{ fontWeight: 700, fontSize: 18, ...tachado(m) }}>{cantidad(m)}</Typography>
            <Typography variant="body2" sx={tachado(m)}>{m.comprador}</Typography><Typography variant="body2" align="right" sx={tachado(m)}>{m.peso} kg</Typography>
            <Typography variant="body2" color="text.secondary">{fechaLarga(m.fecha)} {m.hora}</Typography><Box sx={{ textAlign: 'right' }}>{detalle && botones(m)}</Box>
          </Box>
        ))}
      </Box>
    </>
  );
}
