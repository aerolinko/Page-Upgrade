'use client';

import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';

const TEMAS: [string, string[]][] = [
  ['Resumen', ['Arriba está lo urgente: avisos, cuántas bolsas hay de cada tamaño y lo producido y vendido hoy.', 'Los días de hielo salen de dividir lo que hay entre lo que salió por día en las últimas dos semanas.', 'En la gráfica de la meta, la línea recta es el ritmo necesario y la punteada es cómo cerraría el mes si todo sigue igual.', 'En el recuadro azul “Resultados de…” eliges el mes y el año que quieres ver, o tocas “Mes pasado”. El botón con rayas muestra cualquier gráfica como tabla.']],
  ['Registrar', ['Elige producción, venta o caso especial, el tamaño de bolsa y la cantidad (hasta 1.000 por registro).', 'En una venta, elige “Tienda” para venta directa o busca al distribuidor por su nombre.', 'Antes de guardar ves cuántas bolsas van a quedar. Si no alcanzan, no se puede guardar.', 'Si aparece un mensaje en rojo, no se guardó.']],
  ['Movimientos', ['Aquí está todo lo registrado. Puedes filtrar por tipo, tamaño, mes o año (juntos o por separado), y buscar un comprador, una fecha o una cantidad.', 'Administración y presidencia pueden corregir o anular. Siempre se pide un motivo, y el original queda tachado a la vista.']],
  ['Distribuidores', ['Cada tarjeta muestra cuánto lleva este mes y si subió o bajó frente a los mismos días del mes anterior.', 'Toca una tarjeta para ver o cambiar sus datos. Un distribuidor inactivo no recibe ventas nuevas, pero su historia sigue contando.']],
  ['Metas', ['La meta de ventas se renueva sola cada mes con la misma cantidad, hasta que se defina otra.', 'Cuenta como lograda solo con lo vendido en ese mes y ese año.']],
];

export function Ayuda() {
  return TEMAS.map(([t, l]) => (
    <Card key={t}><CardContent>
      <Typography variant="h3" component="h2" gutterBottom>{t}</Typography>
      {l.map((x) => <Typography key={x} sx={{ maxWidth: '70ch', mb: 1 }}>{x}</Typography>)}
    </CardContent></Card>
  ));
}
