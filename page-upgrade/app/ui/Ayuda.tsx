'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { MEDIDAS } from './ayuda-medidas';

/** Imagen de public/ayuda (ver tests/capturas.mjs), título y texto. */
type Punto = [keyof typeof MEDIDAS, string, string];

const TEMAS: { nombre: string; titulo: string; intro?: string; puntos: Punto[] }[] = [
  { nombre: 'Resumen', titulo: '¿Cómo funciona el resumen?', puntos: [
    ['resumen-inventario', 'Inventario', 'Cuántas bolsas hay de cada tamaño, el total y qué parte de la capacidad está ocupada. También verás lo producido y lo vendido hoy, comparado con ayer.'],
    ['resumen-meta', 'Meta del mes', 'La línea celeste es lo vendido hasta hoy y la recta es el ritmo necesario para llegar a la meta. La punteada muestra cómo cerraría el mes si todo sigue igual.'],
    ['resumen-dias', 'Días de hielo', 'Para cuántos días alcanza lo que hay, según lo que salió por día en las últimas dos semanas. El título dice qué tamaño se agota primero.'],
    ['resumen-flujo', 'Producción y ventas', 'Hacia arriba está lo que entra y hacia abajo lo que sale. Puedes ver solo las bolsas de 3 kg, solo las de 6 kg o ambas, en los últimos 7, 30 o 90 días. Abajo está la existencia al cierre de cada día.'],
    ['resumen-calendario', 'Elegir las fechas', 'Toca el calendario en “Desde” o en “Hasta” para ver el período que quieras. Toca el nombre del mes para escoger otro mes y otro año.'],
    ['resumen-horas', 'Horas de más venta', 'Mientras más oscuro el cuadro, más se vende ese día a esa hora. Es el promedio de las últimas 12 semanas.'],
    ['resumen-tabla', 'Ver los números', 'El botón con rayas de cada gráfica muestra los mismos datos en una tabla. Tócalo otra vez para volver a la gráfica. También puedes tocar la gráfica o deslizar el dedo de lado para ver los números de cada punto.'],
  ] },
  { nombre: 'Registrar', titulo: '¿Cómo se registra un movimiento?', intro: 'Todo se registra en una sola pantalla: producción, ventas y casos especiales.', puntos: [
    ['registrar-vacio', 'Llenar el formulario', 'Nada viene elegido. Escoge el tipo de movimiento, el tamaño de bolsa y la cantidad. La parte que sigue tiene el borde azul, y “Antes de guardar” dice qué falta.'],
    ['registrar-produccion', 'Producción', 'Suma bolsas al inventario. Escribe la cantidad o usa los botones, y revisa cuántas van a quedar antes de guardar.'],
    ['registrar-venta', 'Venta', 'Elige quién compra: “Tienda” si es venta directa, o el distribuidor por su nombre. Cuando todo está completo, el botón dice “Guardar venta”.'],
    ['registrar-especial', 'Caso especial', 'Para bolsas defectuosas, eventos o regalos. Hay que elegir el motivo. Salen del inventario, pero no cuentan como venta.'],
    ['registrar-no-alcanza', 'Si aparece algo en rojo', 'No se puede sacar más de lo que hay, ni registrar más de 1.000 bolsas a la vez. Mientras haya un mensaje en rojo, no se ha guardado.'],
  ] },
  { nombre: 'Movimientos', titulo: '¿Cómo funcionan los movimientos?', puntos: [
    ['movimientos-lista', 'Buscar un movimiento', 'Aquí está todo lo registrado. Puedes filtrar por tipo, tamaño, mes y año, o buscar por fecha, comprador o cantidad. Los anulados salen tachados.'],
    ['movimientos-corregir', 'Corregir', 'Toca el lápiz, escribe los datos correctos y el motivo. El original queda anulado y se crea uno nuevo. Solo pueden hacerlo administración y presidencia.'],
    ['movimientos-anular', 'Anular', 'Toca el círculo con la raya y escribe el motivo. El movimiento deja de contar en el inventario, pero no se borra. También es solo para administración y presidencia.'],
  ] },
  { nombre: 'Reportes', titulo: '¿Cómo funcionan los reportes?', intro: 'Aquí están los meses anteriores y el mes en curso.', puntos: [
    ['reportes-anio', 'Ver los meses de un año', 'Cada tarjeta es un mes: lo que se vendió, su meta (la raya) y si se logró. Abajo está lo vendido cada día. Toca una para abrir su reporte.'],
    ['reportes-mes', 'El reporte de un mes', 'Muestra cómo cerró el mes y lo compara con el anterior. Si el mes está en curso, se compara hasta la misma fecha. Cambia de mes con las listas o las flechas.'],
    ['reportes-compradores', 'Ventas por comprador', 'Lo que compró cada distribuidor y lo que vendió la tienda. Con “Particulares” quedan solo los distribuidores. La raya negra marca el mes anterior.'],
    ['reportes-pdf', 'Descargar en PDF', 'Toca “Descargar PDF” para guardar el reporte en una hoja tamaño carta, lista para enviar o imprimir.'],
  ] },
  { nombre: 'Distribuidores', titulo: '¿Cómo funcionan los distribuidores?', intro: 'En el teléfono, esta sección está en el menú de arriba a la izquierda.', puntos: [
    ['distribuidores-tarjetas', 'Ver a los distribuidores', 'Cada tarjeta muestra cuántas bolsas lleva este mes y si subió o bajó frente a los mismos días del mes anterior. La curva son sus últimas 12 semanas.'],
    ['distribuidores-ficha', 'Ver o cambiar sus datos', 'Toca una tarjeta para abrirla. Si lo desactivas, no recibe ventas nuevas, pero sus ventas anteriores siguen contando.'],
    ['distribuidores-nuevo', 'Añadir un distribuidor', 'Toca “Añadir distribuidor”, llena sus datos y guarda. Los segundos nombre y apellido son opcionales. Solo pueden hacerlo administración y presidencia.'],
  ] },
  { nombre: 'Metas', titulo: '¿Cómo funcionan las metas?', puntos: [
    ['metas-mes', 'La meta de este mes', 'Muestra cuánto se ha vendido y cuánto falta. Si la línea celeste va por debajo de la recta, el ritmo no alcanza.'],
    ['metas-historial', 'Los meses anteriores', 'Cada barra es lo vendido en ese mes y la raya es su meta. Al lado dice si se logró.'],
    ['metas-definir', 'Definir una meta', 'Toca “Definir meta” y escribe las bolsas que se quieren vender. Se renueva sola cada mes con la misma cantidad, hasta que se defina otra. Solo pueden hacerlo administración y presidencia.'],
  ] },
];

function Imagen({ archivo, alt }: { archivo: keyof typeof MEDIDAS; alt: string }) {
  const [ancho, alto] = MEDIDAS[archivo];
  return (
    <picture>
      <source media="(prefers-color-scheme: dark)" srcSet={`/ayuda/${archivo}-oscuro.webp`} />
      <Box component="img" src={`/ayuda/${archivo}.webp`} alt={alt} width={ancho} height={alto} loading="lazy" sx={{ display: 'block', width: '100%', maxWidth: ancho, height: 'auto', borderRadius: '8px', border: 1, borderColor: 'divider', mx: 'auto' }} />
    </picture>
  );
}

export function Ayuda() {
  const [i, setI] = useState(0), t = TEMAS[i];
  return (
    <>
      <Box role="group" aria-label="Secciones de la ayuda" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {TEMAS.map((x, k) => <Button key={x.nombre} variant={k === i ? 'contained' : 'outlined'} aria-pressed={k === i} onClick={() => setI(k)} sx={{ px: 1.75 }}>{x.nombre}</Button>)}
      </Box>
      <Card key={t.nombre}><CardContent>
        <Typography variant="h2">{t.titulo}</Typography>
        {t.intro && <Typography color="text.secondary" sx={{ mt: 0.75 }}>{t.intro}</Typography>}
        {t.puntos.map(([archivo, titulo, texto], k) => (
          <Box key={archivo} component="section" sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 400px' }, gap: { xs: 2, md: 5 }, py: 3, ...(k ? { borderTop: 1, borderColor: 'divider' } : {}) }}>
            <Box><Typography variant="h3" sx={{ mb: 0.75 }}>{titulo}</Typography><Typography sx={{ maxWidth: '60ch' }}>{texto}</Typography></Box>
            <Imagen archivo={archivo} alt={`Pantalla de ejemplo: ${titulo}`} />
          </Box>
        ))}
      </CardContent></Card>
    </>
  );
}
