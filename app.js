/*
 * app.js — Lógica de la demo Mostrodev Captación
 * Vista pública (formulario de cita) + Panel Admin (seguimiento de leads).
 * Todo se guarda en localStorage. No hay servidor ni APIs externas.
 * Los datos del negocio se leen de config.js (window.CONFIG).
 */
(function () {
  "use strict";

  var CFG = window.CONFIG || {};
  // Propuesta personalizada para un negocio (ver clientes/). Activa la guía y el panel sin contraseña.
  var PROPUESTA = CFG.PROPUESTA === true;
  var SUFIJO = CFG.SLUG ? "_" + CFG.SLUG : "";
  var STORAGE_KEY = "mostrodev_captacion_leads_v1" + SUFIJO; // cada negocio guarda sus propios datos
  var SESSION_KEY = "mostrodev_captacion_admin_demo";
  var GUIA_KEY = "mostrodev_captacion_guia" + SUFIJO;
  var ESTADOS = ["Nuevo", "Pendiente", "Contactado", "Convertido", "Perdido"];
  var ORIGENES = ["Web", "WhatsApp", "Instagram"];
  var HORAS_ALERTA = 24;
  var SERVICIOS = Array.isArray(CFG.SERVICIOS) ? CFG.SERVICIOS : [];
  var NEGOCIO = CFG.NOMBRE_NEGOCIO || "Mi negocio";

  /* ---------------------------------------------------------- utilidades */

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function uid() {
    return "L" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  // Fecha local en formato AAAA-MM-DD
  function isoLocal(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }

  function tienePrecio(n) { return n !== null && n !== undefined && n !== "" && !isNaN(Number(n)); }

  function precio(n) {
    if (!tienePrecio(n)) return "Precio a consultar";
    return "$" + Number(n).toLocaleString("es-MX") + (CFG.MONEDA ? " " + CFG.MONEDA : "");
  }

  var MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  var DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

  // "2026-11-28" -> "sáb 28 nov"
  function fechaCorta(iso) {
    if (!iso) return "";
    var p = iso.split("-");
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    if (isNaN(d)) return iso;
    return DIAS[d.getDay()] + " " + d.getDate() + " " + MESES[d.getMonth()];
  }

  // ISO completo -> "25 nov 2026, 14:05"
  function fechaHora(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return "";
    return d.getDate() + " " + MESES[d.getMonth()] + " " + d.getFullYear() + ", " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  function haceCuanto(iso) {
    var min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (min < 1) return "hace un momento";
    if (min < 60) return "hace " + min + " min";
    var h = Math.floor(min / 60);
    if (h < 24) return "hace " + h + " h";
    var d = Math.floor(h / 24);
    return "hace " + d + (d === 1 ? " día" : " días");
  }

  function soloDigitos(s) { return String(s || "").replace(/\D/g, ""); }

  // Convierte un teléfono mexicano a formato wa.me (52 + 10 dígitos)
  function telWa(tel) {
    var d = soloDigitos(tel);
    if (d.length === 10) return "52" + d;
    if (d.length === 12 && d.indexOf("52") === 0) return d;
    if (d.length === 13 && d.indexOf("521") === 0) return "52" + d.slice(3);
    return d;
  }

  // "5500000001" -> "55 0000 0001"
  function telBonito(tel) {
    var d = soloDigitos(tel);
    if (d.length === 12 && d.indexOf("52") === 0) d = d.slice(2);
    if (d.length === 10) return d.slice(0, 2) + " " + d.slice(2, 6) + " " + d.slice(6);
    return tel;
  }

  function plantilla(txt, lead) {
    lead = lead || {};
    return String(txt || "")
      .replace(/\{negocio\}/g, NEGOCIO)
      .replace(/\{nombre\}/g, lead.nombre || "")
      .replace(/\{servicio\}/g, lead.servicio || "")
      .replace(/\{fecha\}/g, fechaCorta(lead.fecha))
      .replace(/\{hora\}/g, lead.hora || "")
      .replace(/\{mensaje\}/g, lead.mensaje || "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function waLink(numero, texto) {
    return "https://wa.me/" + soloDigitos(numero) + "?text=" + encodeURIComponent(texto);
  }

  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg;
    t.classList.add("toast--on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove("toast--on"); }, 2600);
  }

  /* ---------------------------------------------------------- datos */

  // 8 leads de ejemplo. Todos ficticios. Las fechas se calculan
  // relativas al momento de carga para que la demo siempre se vea actual.
  function leadsEjemplo() {
    var ahora = Date.now();
    var H = 3600000;
    function creado(horas) { return new Date(ahora - horas * H).toISOString(); }
    function dia(offset) { var d = new Date(); d.setDate(d.getDate() + offset); return isoLocal(d); }
    function srv(i) { return (SERVICIOS[i % Math.max(SERVICIOS.length, 1)] || {}).nombre || "Servicio"; }

    function min(t) { return t ? t.charAt(0).toLowerCase() + t.slice(1) : t; }

    return [
      { id: uid(), nombre: "Daniela Ruiz (ejemplo)", telefono: "5500000001", servicio: srv(2), fecha: dia(3), hora: "11:00",
        mensaje: "Hola, ¿qué precio tiene " + min(srv(2)) + "? Quisiera ir el sábado.", origen: "Instagram", estado: "Nuevo", creado_en: creado(30), notas: "" },
      { id: uid(), nombre: "Jorge Medina (ejemplo)", telefono: "5500000002", servicio: srv(1), fecha: dia(1), hora: "18:30",
        mensaje: "¿Tienen lugar para " + min(srv(1)) + "? De preferencia en la tarde.", origen: "Web", estado: "Nuevo", creado_en: creado(2), notas: "" },
      { id: uid(), nombre: "Sofía Herrera (ejemplo)", telefono: "5500000003", servicio: srv(4), fecha: dia(4), hora: "12:00",
        mensaje: "Quiero agendar para el fin de semana, tengo un evento.", origen: "WhatsApp", estado: "Pendiente", creado_en: creado(20), notas: "Pidió precio antes de confirmar." },
      { id: uid(), nombre: "Luis Ortega (ejemplo)", telefono: "5500000004", servicio: srv(1), fecha: dia(2), hora: "10:30",
        mensaje: "¿Tienen lugar el jueves temprano?", origen: "Web", estado: "Contactado", creado_en: creado(28), notas: "Le ofrecimos 10:30, esperando respuesta." },
      { id: uid(), nombre: "Mariana Castillo (ejemplo)", telefono: "5500000005", servicio: srv(3), fecha: dia(2), hora: "16:00",
        mensaje: "¿Cuánto tiempo tarda? Voy con el tiempo justo.", origen: "Instagram", estado: "Contactado", creado_en: creado(50), notas: "" },
      { id: uid(), nombre: "Andrea Flores (ejemplo)", telefono: "5500000006", servicio: srv(5), fecha: dia(5), hora: "09:30",
        mensaje: "Somos dos personas, ¿nos pueden atender a la misma hora?", origen: "WhatsApp", estado: "Convertido", creado_en: creado(72), notas: "Confirmado para las dos." },
      { id: uid(), nombre: "Ricardo Gómez (ejemplo)", telefono: "5500000007", servicio: srv(0), fecha: dia(-1), hora: "17:00",
        mensaje: "Es para mi hijo de 10 años, ¿también atienden niños?", origen: "Web", estado: "Convertido", creado_en: creado(96), notas: "Vino y quedó contento. Cliente frecuente." },
      { id: uid(), nombre: "Paola Vega (ejemplo)", telefono: "5500000008", servicio: srv(2), fecha: dia(-3), hora: "13:00",
        mensaje: "¿Me pueden atender hoy mismo?", origen: "Instagram", estado: "Perdido", creado_en: creado(140), notas: "Respondimos tarde, ya había ido a otro lado." }
    ];
  }

  function cargar() {
    var raw = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { /* almacenamiento bloqueado */ }
    if (raw) {
      try {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      } catch (e) { /* datos corruptos: se recargan ejemplos */ }
    }
    var ej = leadsEjemplo();
    guardar(ej);
    return ej;
  }

  function guardar(lista) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(lista)); }
    catch (e) { toast("No se pudo guardar en este navegador."); }
  }

  var leads = cargar();

  function crearLead(datos, origen) {
    var lead = {
      id: uid(),
      nombre: datos.nombre,
      telefono: soloDigitos(datos.telefono),
      servicio: datos.servicio,
      fecha: datos.fecha,
      hora: datos.hora,
      mensaje: datos.mensaje || "",
      origen: ORIGENES.indexOf(origen) >= 0 ? origen : "Web",
      estado: "Nuevo",
      creado_en: new Date().toISOString(),
      notas: ""
    };
    leads = cargar();
    leads.push(lead);
    guardar(leads);
    return lead;
  }

  function actualizarLead(id, cambios) {
    leads = cargar();
    for (var i = 0; i < leads.length; i++) {
      if (leads[i].id === id) {
        for (var k in cambios) leads[i][k] = cambios[k];
        break;
      }
    }
    guardar(leads);
  }

  function sinRespuesta(lead) {
    return lead.estado === "Nuevo" && (Date.now() - new Date(lead.creado_en).getTime()) > HORAS_ALERTA * 3600000;
  }

  /* ---------------------------------------------------------- textos desde config */

  function pintarConfig() {
    $all("[data-negocio]").forEach(function (el) { el.textContent = NEGOCIO; });
    $all("[data-zona]").forEach(function (el) { el.textContent = CFG.ZONA || ""; });
    $all("[data-horario]").forEach(function (el) { el.textContent = CFG.HORARIO || ""; });
    $all("[data-moneda]").forEach(function (el) { el.textContent = CFG.MONEDA || ""; });
    if (CFG.ES_DEMO === false) $all("[data-solo-demo]").forEach(function (el) { el.hidden = true; });
    $all("[data-etiqueta]").forEach(function (el) { el.textContent = CFG.ETIQUETA_DEMO || "Demo — datos de ejemplo"; });
    $("#hero-horario").hidden = !CFG.HORARIO;
    var conPrecio = SERVICIOS.some(function (s) { return tienePrecio(s.precio); });
    var nota = CFG.NOTA_PRECIOS != null ? CFG.NOTA_PRECIOS
      : (CFG.ES_DEMO === false ? "" : (conPrecio ? "Precios de ejemplo en " + (CFG.MONEDA || "MXN") + "." : "Precios a confirmar con el negocio."));
    $("#nota-precios").textContent = nota;
    $("#nota-precios").hidden = !nota;
    document.title = "Reserva tu cita · " + NEGOCIO;

    if (PROPUESTA) {
      $("#bienvenida").hidden = false;
      $("#cta-propuesta").hidden = false;
      $("#tab-admin").textContent = "Mi panel";
      $("#btn-salir").hidden = true;
      var aviso = plantilla(CFG.AVISO_PROPUESTA || "Propuesta preparada por Mostrodev para {negocio}. No es su sitio oficial.");
      $all("[data-aviso-propuesta]").forEach(function (el) { el.textContent = aviso; el.hidden = false; });
      var cta = waLink(CFG.WHATSAPP_NUMERO, plantilla(CFG.MENSAJE_INTERES || "Hola, vi la demo que Mostrodev preparó para {negocio} y me interesa."));
      $all("[data-cta-mostrodev]").forEach(function (el) { el.href = cta; });
    }

    $("#lista-servicios").innerHTML = SERVICIOS.map(function (s) {
      return '<li class="servicio"><span class="servicio__nombre">' + esc(s.nombre) + '</span>' +
        '<span class="servicio__precio">' + esc(precio(s.precio)) + '</span></li>';
    }).join("");

    $("#f-servicio").innerHTML = '<option value="">Elige un servicio</option>' + SERVICIOS.map(function (s) {
      return '<option value="' + esc(s.nombre) + '">' + esc(s.nombre) + (tienePrecio(s.precio) ? ' — ' + esc(precio(s.precio)) : '') + '</option>';
    }).join("");

    $("#btn-wa-hero").href = waLink(CFG.WHATSAPP_NUMERO, plantilla(CFG.MENSAJE_WHATSAPP_GENERICO || "Hola {negocio}, quiero pedir una cita."));

    $("#f-fecha").min = isoLocal(new Date());
  }

  /* ---------------------------------------------------------- formulario público */

  var form = $("#form-cita");
  var origenEnvio = "Web";

  $all("button[data-origen]", form).forEach(function (b) {
    b.addEventListener("click", function () { origenEnvio = b.getAttribute("data-origen"); });
  });

  function validar(d) {
    var e = {};
    if (!d.nombre || d.nombre.length < 2) e.nombre = "Escribe tu nombre.";
    var tel = soloDigitos(d.telefono);
    if (!tel) e.telefono = "Escribe tu número de WhatsApp.";
    else if (!(tel.length === 10 || (tel.length === 12 && tel.indexOf("52") === 0))) e.telefono = "El número debe tener 10 dígitos, ej. 55 1234 5678.";
    if (!d.servicio) e.servicio = "Elige un servicio.";
    if (!d.fecha) e.fecha = "Elige una fecha.";
    else if (d.fecha < isoLocal(new Date())) e.fecha = "La fecha no puede ser anterior a hoy.";
    if (!d.hora) e.hora = "Elige una hora.";
    return e;
  }

  function mostrarErrores(e) {
    $all("[data-error]", form).forEach(function (p) {
      var k = p.getAttribute("data-error");
      p.textContent = e[k] || "";
      var input = form.elements[k];
      if (input) input.setAttribute("aria-invalid", e[k] ? "true" : "false");
    });
    var n = Object.keys(e).length;
    $("#form-error-general").textContent = n ? "Revisa los campos marcados para enviar tu pedido." : "";
  }

  // Limpia el error de un campo cuando la persona lo corrige
  ["nombre", "telefono", "servicio", "fecha", "hora"].forEach(function (k) {
    var el = form.elements[k];
    el.addEventListener(el.tagName === "SELECT" || el.type === "date" || el.type === "time" ? "change" : "input", function () {
      var p = $('[data-error="' + k + '"]', form);
      if (p.textContent) { p.textContent = ""; el.setAttribute("aria-invalid", "false"); }
    });
  });

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (ev.submitter && ev.submitter.getAttribute("data-origen")) origenEnvio = ev.submitter.getAttribute("data-origen");
    var d = {
      nombre: form.elements.nombre.value.trim(),
      telefono: form.elements.telefono.value.trim(),
      servicio: form.elements.servicio.value,
      fecha: form.elements.fecha.value,
      hora: form.elements.hora.value,
      mensaje: form.elements.mensaje.value.trim()
    };
    var errores = validar(d);
    mostrarErrores(errores);
    if (Object.keys(errores).length) {
      var primero = form.elements[Object.keys(errores)[0]];
      if (primero) primero.focus();
      return;
    }

    var lead = crearLead(d, origenEnvio);
    var url = waLink(CFG.WHATSAPP_NUMERO, plantilla(CFG.MENSAJE_WHATSAPP, lead));

    $("#exito-detalle").textContent = lead.servicio + " · " + fechaCorta(lead.fecha) + " a las " + lead.hora;
    $("#btn-wa-exito").href = url;
    form.hidden = true;
    var ok = $("#form-exito");
    ok.hidden = false;
    ok.focus();
    ok.scrollIntoView({ behavior: "smooth", block: "start" });

    if (origenEnvio === "WhatsApp") window.open(url, "_blank", "noopener");
    origenEnvio = "Web";
    if (PROPUESTA) { guardarGuia({ paso: 2, leadId: lead.id }); renderGuia(); }
  });

  $("#btn-otra-cita").addEventListener("click", function () {
    form.reset();
    mostrarErrores({});
    $("#form-exito").hidden = true;
    form.hidden = false;
    form.elements.nombre.focus();
  });

  /* ---------------------------------------------------------- navegación */

  function enAdmin() { return location.hash === "#admin"; }

  function sesionActiva() {
    if (PROPUESTA || CFG.SIN_LOGIN === true) return true;
    try { return sessionStorage.getItem(SESSION_KEY) === "1"; } catch (e) { return false; }
  }

  function router() {
    var admin = enAdmin();
    $("#vista-publica").hidden = admin;
    $("#vista-admin").hidden = !admin;
    $all(".tab").forEach(function (t) {
      t.classList.toggle("tab--on", (t.getAttribute("data-nav") === "admin") === admin);
    });
    if (admin) {
      var ok = sesionActiva();
      $("#admin-login").hidden = ok;
      $("#admin-panel").hidden = !ok;
      if (ok) renderPanel();
      window.scrollTo(0, 0);
      if (PROPUESTA && leerGuia().paso === 2) guardarGuia({ paso: 3 });
    }
    renderGuia();
  }

  window.addEventListener("hashchange", router);
  // Si el panel está abierto en otra pestaña, se actualiza al volver
  window.addEventListener("storage", function (e) { if (e.key === STORAGE_KEY && enAdmin()) renderPanel(); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && enAdmin() && sesionActiva()) renderPanel(); });

  /* ---------------------------------------------------------- acceso demo */

  $("#form-login").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var u = $("#l-usuario").value.trim().toLowerCase();
    var c = $("#l-clave").value;
    if (u === "admin" && c === "demo") {
      try { sessionStorage.setItem(SESSION_KEY, "1"); } catch (e) { /* sin sessionStorage */ }
      $("#login-error").textContent = "";
      $("#l-clave").value = "";
      router();
      if (!sesionActiva()) { $("#admin-login").hidden = true; $("#admin-panel").hidden = false; renderPanel(); }
    } else {
      $("#login-error").textContent = "Usuario o contraseña incorrectos. Para la demo: admin / demo.";
    }
  });

  $("#btn-salir").addEventListener("click", function () {
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* nada */ }
    location.hash = "#inicio";
  });

  /* ---------------------------------------------------------- panel */

  var filtroEstado = $("#filtro-estado");
  var filtroServicio = $("#filtro-servicio");
  var buscar = $("#buscar");

  filtroEstado.innerHTML = '<option value="">Todos los estados</option>' +
    '<option value="__alerta">Sin respuesta +24 h</option>' +
    ESTADOS.map(function (e) { return '<option value="' + e + '">' + e + "</option>"; }).join("");

  function opcionesServicio() {
    var nombres = SERVICIOS.map(function (s) { return s.nombre; });
    leads.forEach(function (l) { if (l.servicio && nombres.indexOf(l.servicio) < 0) nombres.push(l.servicio); });
    var actual = filtroServicio.value;
    filtroServicio.innerHTML = '<option value="">Todos los servicios</option>' +
      nombres.map(function (n) { return '<option value="' + esc(n) + '">' + esc(n) + "</option>"; }).join("");
    filtroServicio.value = actual;
  }

  function normal(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }

  function filtrados() {
    var q = normal(buscar.value.trim());
    var qDig = soloDigitos(buscar.value);
    var est = filtroEstado.value;
    var srv = filtroServicio.value;
    return leads.filter(function (l) {
      if (est === "__alerta") { if (!sinRespuesta(l)) return false; }
      else if (est && l.estado !== est) return false;
      if (srv && l.servicio !== srv) return false;
      if (q) {
        var enTexto = normal(l.nombre).indexOf(q) >= 0 || normal(l.mensaje).indexOf(q) >= 0;
        var enTel = qDig.length >= 3 && soloDigitos(l.telefono).indexOf(qDig) >= 0;
        if (!enTexto && !enTel) return false;
      }
      return true;
    }).sort(function (a, b) { return new Date(b.creado_en) - new Date(a.creado_en); });
  }

  function renderKpis() {
    var total = leads.length;
    var nuevos = leads.filter(function (l) { return l.estado === "Nuevo"; }).length;
    var conv = leads.filter(function (l) { return l.estado === "Convertido"; }).length;
    $("#kpi-total").textContent = total;
    $("#kpi-nuevos").textContent = nuevos;
    $("#kpi-convertidos").textContent = conv;
    $("#kpi-conversion").textContent = (total ? Math.round((conv / total) * 100) : 0) + "%";

    var alertas = leads.filter(sinRespuesta).length;
    var box = $("#alerta-resumen");
    box.hidden = alertas === 0;
    box.innerHTML = alertas ? '<strong>' + alertas + (alertas === 1 ? " pedido lleva" : " pedidos llevan") +
      ' más de 24 h sin respuesta.</strong> Sin un registro, este mensaje se habría perdido en el chat.' +
      ' <button type="button" class="link" id="ver-alertas">Ver</button>' : "";
    var ver = $("#ver-alertas");
    if (ver) ver.addEventListener("click", function () { filtroEstado.value = "__alerta"; renderLista(); });
  }

  function tarjeta(l) {
    var alerta = sinRespuesta(l);
    var estadoOpts = ESTADOS.map(function (e) {
      return '<option value="' + e + '"' + (e === l.estado ? " selected" : "") + ">" + e + "</option>";
    }).join("");
    var wa = waLink(telWa(l.telefono), plantilla(CFG.MENSAJE_CONFIRMACION, l));

    var tuyo = PROPUESTA && leerGuia().leadId === l.id;
    return '<li class="lead' + (alerta ? " lead--alerta" : "") + (tuyo ? " lead--tuyo" : "") + '" data-id="' + esc(l.id) + '" data-estado="' + esc(l.estado) + '">' +
      '<div class="lead__top">' +
        '<div class="lead__quien">' +
          '<p class="lead__nombre">' + esc(l.nombre) + '</p>' +
          '<p class="lead__tel">' + esc(telBonito(l.telefono)) + '</p>' +
        '</div>' +
        '<span class="estado estado--' + esc(normal(l.estado)) + '">' + esc(l.estado) + '</span>' +
      '</div>' +
      (tuyo ? '<p class="lead__tuyo">★ Tu pedido de prueba</p>' : "") +
      (alerta ? '<p class="lead__alerta">⚠ Sin respuesta +24 h</p>' : "") +
      '<dl class="lead__datos">' +
        '<div><dt>Servicio</dt><dd>' + esc(l.servicio) + '</dd></div>' +
        '<div><dt>Cita pedida</dt><dd>' + esc(fechaCorta(l.fecha)) + ' · ' + esc(l.hora) + '</dd></div>' +
        '<div><dt>Origen</dt><dd><span class="origen origen--' + esc(normal(l.origen)) + '">' + esc(l.origen) + '</span></dd></div>' +
        '<div><dt>Recibido</dt><dd title="' + esc(fechaHora(l.creado_en)) + '">' + esc(fechaHora(l.creado_en)) + ' <span class="muted">(' + esc(haceCuanto(l.creado_en)) + ')</span></dd></div>' +
      '</dl>' +
      (l.mensaje ? '<p class="lead__msg">“' + esc(l.mensaje.length > 90 ? l.mensaje.slice(0, 90) + "…" : l.mensaje) + '”</p>' : "") +
      '<div class="lead__acciones">' +
        '<label class="lead__estado"><span>Estado</span><select data-accion="estado" aria-label="Cambiar estado de ' + esc(l.nombre) + '">' + estadoOpts + '</select></label>' +
        '<a class="btn btn--wa btn--sm" data-accion="wa" href="' + esc(wa) + '" target="_blank" rel="noopener">WhatsApp</a>' +
        '<button type="button" class="btn btn--outline btn--sm" data-accion="ver">Ver mensaje</button>' +
      '</div>' +
      '<label class="lead__notas"><span>Notas</span>' +
        '<textarea data-accion="notas" rows="2" placeholder="Ej. Prefiere la tarde, ya se le cotizó">' + esc(l.notas) + '</textarea>' +
        '<span class="guardado" aria-live="polite"></span>' +
      '</label>' +
    '</li>';
  }

  function renderLista() {
    var lista = filtrados();
    $("#lista-leads").innerHTML = lista.map(tarjeta).join("");
    $("#sin-resultados").hidden = lista.length > 0;
    $("#conteo").textContent = lista.length === leads.length
      ? "Mostrando " + lista.length + (lista.length === 1 ? " pedido" : " pedidos")
      : "Mostrando " + lista.length + " de " + leads.length;
  }

  function renderPanel() {
    leads = cargar();
    opcionesServicio();
    renderKpis();
    renderLista();
  }

  buscar.addEventListener("input", renderLista);
  filtroEstado.addEventListener("change", renderLista);
  filtroServicio.addEventListener("change", renderLista);

  function leadDe(el) {
    var li = el.closest(".lead");
    if (!li) return null;
    var id = li.getAttribute("data-id");
    for (var i = 0; i < leads.length; i++) if (leads[i].id === id) return leads[i];
    return null;
  }

  var listaEl = $("#lista-leads");

  listaEl.addEventListener("change", function (ev) {
    var t = ev.target;
    if (t.getAttribute("data-accion") !== "estado") return;
    var l = leadDe(t);
    if (!l) return;
    actualizarLead(l.id, { estado: t.value });
    toast(l.nombre + ": " + t.value);
    if (PROPUESTA && t.value === "Convertido" && leerGuia().leadId === l.id) { guardarGuia({ paso: 4 }); renderGuia(); }
    renderKpis();
    renderLista();
  });

  // Al tocar WhatsApp en un lead Nuevo, se sugiere pasarlo a Contactado
  listaEl.addEventListener("click", function (ev) {
    var t = ev.target.closest("[data-accion]");
    if (!t) return;
    var l = leadDe(t);
    if (!l) return;
    var accion = t.getAttribute("data-accion");
    if (accion === "ver") abrirMensaje(l);
    if (accion === "wa" && (l.estado === "Nuevo" || l.estado === "Pendiente")) {
      actualizarLead(l.id, { estado: "Contactado" });
      toast(l.nombre + " pasó a Contactado");
      setTimeout(function () { renderKpis(); renderLista(); }, 50);
    }
  });

  var notaTimers = {};
  listaEl.addEventListener("input", function (ev) {
    var t = ev.target;
    if (t.getAttribute("data-accion") !== "notas") return;
    var l = leadDe(t);
    if (!l) return;
    var aviso = t.parentNode.querySelector(".guardado");
    aviso.textContent = "Guardando…";
    clearTimeout(notaTimers[l.id]);
    var valor = t.value;
    notaTimers[l.id] = setTimeout(function () {
      actualizarLead(l.id, { notas: valor });
      l.notas = valor;
      aviso.textContent = "Guardado";
    }, 400);
  });

  function abrirMensaje(l) {
    $("#dlg-titulo").textContent = l.nombre;
    $("#dlg-datos").innerHTML =
      "<div><dt>Teléfono</dt><dd>" + esc(telBonito(l.telefono)) + "</dd></div>" +
      "<div><dt>Servicio</dt><dd>" + esc(l.servicio) + "</dd></div>" +
      "<div><dt>Cita pedida</dt><dd>" + esc(fechaCorta(l.fecha)) + " · " + esc(l.hora) + "</dd></div>" +
      "<div><dt>Origen</dt><dd>" + esc(l.origen) + "</dd></div>" +
      "<div><dt>Recibido</dt><dd>" + esc(fechaHora(l.creado_en)) + "</dd></div>";
    $("#dlg-texto").textContent = l.mensaje ? l.mensaje : "(La persona no dejó mensaje.)";
    var dlg = $("#dlg-mensaje");
    if (dlg.showModal) dlg.showModal(); else alert(l.nombre + "\n\n" + (l.mensaje || "(sin mensaje)"));
  }

  /* ---------------------------------------------------------- CSV */

  function csvCampo(v) {
    var s = String(v == null ? "" : v);
    // Evita que Excel interprete el texto como fórmula
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  $("#btn-csv").addEventListener("click", function () {
    var lista = filtrados();
    var cols = ["id", "nombre", "telefono", "servicio", "fecha", "hora", "mensaje", "origen", "estado", "creado_en", "notas"];
    var titulos = ["ID", "Nombre", "Teléfono", "Servicio", "Fecha cita", "Hora cita", "Mensaje", "Origen", "Estado", "Creado en", "Notas"];
    var filas = [titulos.map(csvCampo).join(",")];
    lista.forEach(function (l) {
      filas.push(cols.map(function (c) {
        if (c === "creado_en") return csvCampo(fechaHora(l.creado_en));
        if (c === "telefono") return csvCampo(telBonito(l.telefono));
        return csvCampo(l[c]);
      }).join(","));
    });
    // BOM UTF-8 para que Excel muestre bien acentos y la ñ
    var blob = new Blob(["﻿" + filas.join("\r\n")], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "leads-" + (CFG.SLUG ? CFG.SLUG + "-" : "") + isoLocal(new Date()) + ".csv";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast("CSV descargado: " + lista.length + (lista.length === 1 ? " pedido" : " pedidos"));
  });

  /* ---------------------------------------------------------- restablecer */

  function restablecer() {
    leads = leadsEjemplo();
    guardar(leads);
    buscar.value = "";
    filtroEstado.value = "";
    filtroServicio.value = "";
    if (PROPUESTA) guardarGuia({ paso: 1, leadId: null });
    renderPanel();
    renderGuia();
    toast("Demo restablecida: 8 pedidos de ejemplo");
  }

  $("#btn-reset").addEventListener("click", function () {
    var dlg = $("#dlg-reset");
    dlg.returnValue = "";
    if (dlg.showModal) dlg.showModal();
    else if (confirm("¿Restablecer la demo? Se borran los pedidos actuales.")) restablecer();
  });
  $("#dlg-reset").addEventListener("close", function () {
    if (this.returnValue === "confirmar") restablecer();
  });

  /* ---------------------------------------------------------- guía de 3 pasos (propuestas) */

  function leerGuia() {
    try { return JSON.parse(localStorage.getItem(GUIA_KEY)) || { paso: 1, leadId: null }; }
    catch (e) { return { paso: 1, leadId: null }; }
  }

  function guardarGuia(cambios) {
    var g = leerGuia();
    for (var k in cambios) g[k] = cambios[k];
    try { localStorage.setItem(GUIA_KEY, JSON.stringify(g)); } catch (e) { /* sin almacenamiento */ }
    return g;
  }

  function renderGuia() {
    var caja = $("#guia");
    if (!PROPUESTA) { caja.hidden = true; return; }
    var g = leerGuia();
    var admin = enAdmin();
    var btn = $("#guia-btn");
    var paso, texto, etiqueta, href, nueva = false;

    if (g.paso >= 4) {
      paso = "¡Listo!"; texto = "Ese cliente quedó registrado de principio a fin. Así no se pierde ninguno.";
      etiqueta = "Quiero esto"; href = waLink(CFG.WHATSAPP_NUMERO, plantilla(CFG.MENSAJE_INTERES || "Hola, vi la demo que Mostrodev preparó para {negocio} y me interesa.")); nueva = true;
    } else if (g.paso === 3 || (g.paso === 2 && admin)) {
      paso = "Paso 3 de 3"; texto = admin ? "Toca WhatsApp en tu pedido para responder y luego cámbialo a Convertido." : "Mira cómo te llegó el pedido en tu panel.";
      etiqueta = admin ? "Ver mi pedido" : "Ver mi panel"; href = admin ? "#mi-pedido" : "#admin";
    } else if (g.paso === 2) {
      paso = "Paso 2 de 3"; texto = "¡Pedido enviado! Ahora mira cómo te llegó.";
      etiqueta = "Ver mi panel"; href = "#admin";
    } else {
      paso = "Paso 1 de 3"; texto = "Pide una cita como si fueras un cliente.";
      etiqueta = admin ? "Ir al formulario" : "Pedir cita"; href = admin ? "#cita" : "#cita";
    }

    $("#guia-paso").textContent = paso;
    $("#guia-texto").textContent = texto;
    btn.textContent = etiqueta;
    btn.href = href;
    if (nueva) { btn.target = "_blank"; btn.rel = "noopener"; btn.className = "btn btn--wa btn--sm guia__btn"; }
    else { btn.removeAttribute("target"); btn.className = "btn btn--primary btn--sm guia__btn"; }
    caja.hidden = false;
    document.body.classList.add("con-guia");
  }

  $("#guia-btn").addEventListener("click", function (ev) {
    var href = this.getAttribute("href");
    if (href === "#mi-pedido") {
      ev.preventDefault();
      var el = $(".lead--tuyo");
      if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); el.classList.add("lead--pulso"); setTimeout(function () { el.classList.remove("lead--pulso"); }, 1600); }
    } else if (href === "#cita" && enAdmin()) {
      ev.preventDefault();
      location.hash = "#inicio";
      setTimeout(function () { var c = $("#cita"); if (c) c.scrollIntoView({ behavior: "smooth" }); }, 60);
    }
  });

  /* ---------------------------------------------------------- inicio */

  pintarConfig();
  router();

  // Expuesto solo para pruebas automáticas
  window.__demo = { STORAGE_KEY: STORAGE_KEY, telWa: telWa, sinRespuesta: sinRespuesta };
})();
