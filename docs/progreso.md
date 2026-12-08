# Progreso

## Versión 0.1 (2026-12-08) — mínima
- Socios (nombre, teléfono opcional), con edición y borrado.
- Pagos: fecha, plan (semana/quincena/mes), vencimiento calculado y editable, monto opcional.
- Inicio agrupado: vencidos, vencen pronto (≤ 3 días), sin pagos, al día. Búsqueda por nombre.
- Historial por socio, corregir/borrar pagos.
- Copia de seguridad exportar/importar + aviso cada 7 días. PWA offline.

## Versión 0.2 (2026-12-08)
- Diseño nuevo: tablero claro de mostrador, Archivo condensada, color solo para el estado.
- Comprobante por WhatsApp: al registrar un pago se abre WhatsApp con el mensaje listo (plan, fechas, monto en C$); el encargado toca Enviar. Teléfonos sin «+» se toman como Nicaragua (+505).
- Recordatorio por WhatsApp a vencidos y a quienes vencen pronto (≤ 3 días): botón en el inicio y en la ficha; anota «Ya se le recordó».
- Resumen de ingresos del mes: total cobrado (en el inicio y en su pantalla), desglose por plan, pagos del mes y aviso de pagos sin monto.
- Montos: la coma separa miles ("1,500" = 1500).

## Pendiente de probar
- Exportar/importar en el navegador y en un celular real; instalación y uso sin conexión.

## Ideas para más adelante (a decidir con el dueño)
- Publicarla (GitHub Pages) para instalarla en el celular del encargado.
- Envío 100 % automático solo con WhatsApp Business API + servidor; sincronización en la nube (con riesgos de privacidad).
