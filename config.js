/*
 * config.js — CONFIGURACIÓN POR CLIENTE
 * ------------------------------------------------------------
 * Para clonar la demo para un negocio nuevo, edita SOLO este archivo.
 * No hace falta tocar index.html, styles.css ni app.js.
 */
window.CONFIG = {
  // Nombre que aparece en la web y en el panel
  NOMBRE_NEGOCIO: "Bella Luna Studio — Salón y Barbería",

  // WhatsApp del negocio, formato internacional SIN espacios, +, guiones ni paréntesis.
  // México: 52 + 10 dígitos. Este número es FICTICIO: reemplázalo por el del cliente.
  WHATSAPP_NUMERO: "525500000000",

  ZONA: "Iztacalco, CDMX",

  HORARIO: "Lunes a sábado de 10:00 a 20:00 · Domingo de 10:00 a 15:00",

  // Moneda para mostrar precios
  MONEDA: "MXN",

  // true = muestra la etiqueta "Demo — datos de ejemplo" y precios marcados como demo.
  // Para un cliente real con datos reales, cámbialo a false.
  ES_DEMO: true,

  // Servicios: nombre y precio (número, sin signo $)
  SERVICIOS: [
    { nombre: "Corte dama", precio: 250 },
    { nombre: "Corte caballero", precio: 180 },
    { nombre: "Tinte / balayage", precio: 850 },
    { nombre: "Gelish", precio: 300 },
    { nombre: "Pestañas", precio: 550 },
    { nombre: "Maquillaje", precio: 600 }
  ],

  // Mensaje que la clienta o el cliente envía al negocio por WhatsApp.
  // Variables disponibles: {negocio} {nombre} {servicio} {fecha} {hora} {mensaje}
  MENSAJE_WHATSAPP:
    "Hola {negocio}, soy {nombre}. Quiero pedir una cita para {servicio} el {fecha} a las {hora}. {mensaje}",

  // Mensaje genérico del botón principal "Pedir cita por WhatsApp" (sin formulario)
  MENSAJE_WHATSAPP_GENERICO:
    "Hola {negocio}, quiero pedir una cita. ¿Qué horarios tienen disponibles?",

  // Mensaje que el negocio envía desde el panel para confirmar la cita.
  MENSAJE_CONFIRMACION:
    "Hola {nombre}, te escribimos de {negocio}. Recibimos tu pedido de cita para {servicio} el {fecha} a las {hora}. ¿Te confirmamos ese horario?"
};
