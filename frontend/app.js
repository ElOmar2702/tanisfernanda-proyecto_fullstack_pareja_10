const API_BASE_URL = "https://bytestore-k82g.onrender.com";
const API_ALIADO_URL = "https://trabajo-articulo-moda.onrender.com/prendas";
const ADMIN_PASSWORD = "admin2026";
const FALLBACK_IMG = "https://via.placeholder.com/600x360?text=ByteStore";

const gridEquipos = document.getElementById("grid-equipos");
const contadorEquipos = document.getElementById("contador-equipos");
const formularioEquipo = document.getElementById("form-equipo");
const formularioVenta = document.getElementById("form-venta");
const herramientasAdmin = document.getElementById("herramientas-admin");
const mensajeCatalogo = document.getElementById("mensaje-catalogo");
const mensajeEquipo = document.getElementById("mensaje-equipo");
const mensajeVenta = document.getElementById("mensaje-venta");
const listaVentas = document.getElementById("lista-ventas");
const tituloVista = document.getElementById("titulo-vista");
const selectorEquipoVenta = document.getElementById("dispositivo-id");
const botonesFiltro = document.querySelectorAll(".nav-btn[data-filter]");

let equipos = [];
let filtroActual = "todos";
let modoGestion = false;
let equipoEnEdicion = null;

function formatearPrecio(valor) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(valor);
}

async function solicitarJson(url, opciones = {}) {
  const respuesta = await fetch(url, opciones);
  const contenido = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    const detalle = contenido && contenido.detail;
    const mensaje = Array.isArray(detalle)
      ? detalle.map((error) => error.msg).join(", ")
      : detalle;
    throw new Error(mensaje || `Error HTTP ${respuesta.status}`);
  }
  return contenido;
}

function cambiarModoGestion(habilitado) {
  modoGestion = habilitado;
  herramientasAdmin.classList.toggle("oculto", !habilitado);
  document.getElementById("btn-admin").classList.toggle("oculto", habilitado);
  document.getElementById("btn-cerrar-admin").classList.toggle("oculto", !habilitado);
  formularioEquipo.querySelectorAll("input, textarea, button").forEach((control) => {
    control.disabled = !habilitado;
  });
  formularioVenta.querySelectorAll("input, select, button").forEach((control) => {
    control.disabled = !habilitado;
  });
  if (!habilitado) {
    restablecerFormularioEquipo();
    mensajeEquipo.textContent = "";
    mensajeVenta.textContent = "";
    if (listaVentas) {
      listaVentas.replaceChildren();
    }
  }
  renderizarEquipos();
  if (habilitado) {
    cargarEstadisticas();
    cargarVentasEquipos();
  }
}

function restablecerFormularioEquipo() {
  formularioEquipo.reset();
  document.getElementById("en_vitrina").checked = true;
  equipoEnEdicion = null;
  document.getElementById("titulo-form-equipo").textContent = "Crear equipo";
  document.getElementById("btn-guardar-equipo").textContent = "Guardar equipo";
}

function equiposFiltrados() {
  if (filtroActual === "disponibles") {
    return equipos.filter((equipo) => equipo.en_vitrina === true);
  }
  if (filtroActual === "agotados") {
    return equipos.filter((equipo) => equipo.en_vitrina === false);
  }
  return equipos;
}

function actualizarTitulo() {
  const titulos = {
    todos: "Catálogo ByteStore",
    disponibles: "Equipos Disponibles",
    agotados: "Equipos Agotados",
  };
  tituloVista.textContent = titulos[filtroActual];
}

function crearTarjetaEquipo(equipo) {
  const tarjeta = document.createElement("article");
  tarjeta.className = "card";

  const imagen = document.createElement("img");
  imagen.className = "card-img";
  imagen.alt = equipo.equipo;
  imagen.src = equipo.imagen_url || FALLBACK_IMG;
  imagen.addEventListener("error", () => {
    imagen.src = FALLBACK_IMG;
  }, { once: true });

  const encabezado = document.createElement("div");
  encabezado.className = "card-top";
  const titulo = document.createElement("h2");
  titulo.className = "card-titulo";
  titulo.textContent = equipo.equipo;
  const estado = document.createElement("span");
  estado.className = `badge ${equipo.en_vitrina ? "badge-vitrina" : "badge-bodega"}`;
  estado.textContent = equipo.en_vitrina ? "Disponible" : "Agotado";
  encabezado.append(titulo, estado);

  const especificaciones = document.createElement("p");
  especificaciones.className = "card-specs";
  especificaciones.textContent = equipo.especificaciones;
  const precio = document.createElement("p");
  precio.className = "card-precio";
  precio.textContent = formatearPrecio(equipo.precio);

  tarjeta.append(imagen, encabezado, especificaciones, precio);
  if (modoGestion) {
    const acciones = document.createElement("div");
    acciones.className = "card-acciones";
    acciones.append(
      crearBotonAccion("Editar", "editar", equipo.id, "btn-estado"),
      crearBotonAccion(
        equipo.en_vitrina ? "Marcar agotado" : "Marcar disponible",
        "estado",
        equipo.id,
        "btn-estado",
      ),
      crearBotonAccion("Eliminar", "eliminar", equipo.id, "btn-eliminar"),
    );
    tarjeta.appendChild(acciones);
  }
  return tarjeta;
}

function crearBotonAccion(texto, accion, id, clase) {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = clase;
  boton.dataset.action = accion;
  boton.dataset.id = id;
  boton.textContent = texto;
  return boton;
}

function renderizarEquipos() {
  const filtrados = equiposFiltrados();
  gridEquipos.replaceChildren();
  contadorEquipos.textContent = String(equipos.length);
  if (filtrados.length === 0) {
    const vacio = document.createElement("p");
    vacio.className = "empty-state";
    vacio.textContent = "No hay equipos registrados en esta categoría.";
    gridEquipos.appendChild(vacio);
    return;
  }
  filtrados.forEach((equipo) => gridEquipos.appendChild(crearTarjetaEquipo(equipo)));
}

function actualizarSelectorVentas() {
  selectorEquipoVenta.replaceChildren();
  const opcionInicial = document.createElement("option");
  opcionInicial.value = "";
  opcionInicial.textContent = "Selecciona un equipo";
  selectorEquipoVenta.appendChild(opcionInicial);
  equipos.forEach((equipo) => {
    const opcion = document.createElement("option");
    opcion.value = equipo.id;
    opcion.textContent = `${equipo.equipo}${equipo.en_vitrina ? "" : " (Agotado)"}`;
    selectorEquipoVenta.appendChild(opcion);
  });
}

async function cargarEquipos() {
  mensajeCatalogo.textContent = "Cargando catálogo...";
  try {
    equipos = await solicitarJson(`${API_BASE_URL}/equipos`);
    mensajeCatalogo.textContent = "";
    actualizarSelectorVentas();
    actualizarTitulo();
    renderizarEquipos();
  } catch (error) {
    mensajeCatalogo.textContent = `No fue posible cargar el catálogo: ${error.message}`;
    gridEquipos.replaceChildren();
  }
}

async function cargarEstadisticas() {
  try {
    const stats = await solicitarJson(`${API_BASE_URL}/estadisticas`);
    document.getElementById("stat-catalogo").textContent = stats.total_catalogo;
    document.getElementById("stat-disponibles").textContent = stats.activos_disponibles;
    document.getElementById("stat-agotados").textContent = stats.inactivos_agotados;
    document.getElementById("stat-operaciones").textContent = stats.total_operaciones;
  } catch (error) {
    mensajeEquipo.textContent = `No fue posible cargar los indicadores: ${error.message}`;
  }
}

async function eliminarVentaEquipo(id) {
  if (!window.confirm("¿Deseas eliminar este registro de venta?")) return;
  try {
    await solicitarJson(`${API_BASE_URL}/ventas_equipos/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    mensajeVenta.textContent = "Operación eliminada correctamente.";
    await cargarEstadisticas();
    await cargarVentasEquipos();
  } catch (error) {
    mensajeVenta.textContent = `No fue posible eliminar la operación: ${error.message}`;
  }
}

async function cargarVentasEquipos() {
  if (!listaVentas) return;
  try {
    const ventas = await solicitarJson(`${API_BASE_URL}/ventas_equipos`);
    listaVentas.replaceChildren();
    if (!Array.isArray(ventas) || ventas.length === 0) {
      const vacio = document.createElement("p");
      vacio.className = "empty-state";
      vacio.textContent = "No hay ventas registradas aún.";
      listaVentas.appendChild(vacio);
      return;
    }
    ventas.forEach((venta) => {
      const item = document.createElement("article");
      item.className = "venta-item";
      const equipo = equipos.find((eq) => eq.id === venta.dispositivo_id);
      const nombreEquipo = equipo ? equipo.equipo : venta.dispositivo_id;
      const titulo = document.createElement("strong");
      titulo.textContent = `${nombreEquipo} — ${venta.comprador}`;
      const detalle = document.createElement("span");
      detalle.textContent = `Garantía: ${venta.garantia_meses} meses`;
      const botonEliminar = document.createElement("button");
      botonEliminar.type = "button";
      botonEliminar.className = "btn-eliminar";
      botonEliminar.dataset.ventaId = venta.id;
      botonEliminar.textContent = "Eliminar";
      item.append(titulo, detalle, botonEliminar);
      listaVentas.appendChild(item);
    });
  } catch (error) {
    mensajeVenta.textContent = `No fue posible cargar las ventas: ${error.message}`;
  }
}

function cargarEquipoEnFormulario(id) {
  const equipo = equipos.find((registro) => registro.id === id);
  if (!equipo) return;
  equipoEnEdicion = id;
  document.getElementById("equipo").value = equipo.equipo;
  document.getElementById("especificaciones").value = equipo.especificaciones;
  document.getElementById("precio").value = equipo.precio;
  document.getElementById("imagen-url").value = equipo.imagen_url;
  document.getElementById("en_vitrina").checked = equipo.en_vitrina;
  document.getElementById("titulo-form-equipo").textContent = "Editar equipo";
  document.getElementById("btn-guardar-equipo").textContent = "Guardar cambios";
  herramientasAdmin.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function cambiarEstadoEquipo(id, disponible) {
  try {
    await solicitarJson(`${API_BASE_URL}/equipos/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ en_vitrina: disponible }),
    });
    await cargarEquipos();
    await cargarEstadisticas();
  } catch (error) {
    mensajeCatalogo.textContent = `No fue posible actualizar el equipo: ${error.message}`;
  }
}

async function eliminarEquipo(id) {
  if (!window.confirm("¿Deseas eliminar este equipo del catálogo?")) return;
  try {
    await solicitarJson(`${API_BASE_URL}/equipos/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await cargarEquipos();
    await cargarEstadisticas();
  } catch (error) {
    mensajeCatalogo.textContent = `No fue posible eliminar el equipo: ${error.message}`;
  }
}

async function cargarServiciosAliados() {
  const contenedor = document.getElementById("contenedor-aliados");
  const estado = document.getElementById("estado-aliados");
  if (!contenedor || !estado) return;
  estado.textContent = "Consultando servicios de Estilo Urbano...";
  contenedor.replaceChildren();

  try {
    const respuesta = await solicitarJson(API_ALIADO_URL);
    const registros = Array.isArray(respuesta) ? respuesta : respuesta.value;
    if (!Array.isArray(registros)) {
      throw new Error("La respuesta externa no contiene una lista de servicios");
    }
    if (registros.length === 0) {
      estado.textContent = "El equipo aliado no tiene servicios publicados actualmente.";
      return;
    }

    registros.forEach((registro) => {
      const tarjeta = document.createElement("article");
      tarjeta.className = "card tarjeta-aliada";
      const etiqueta = document.createElement("span");
      etiqueta.className = "etiqueta-origen";
      etiqueta.textContent = "Aliado Externo";

      const imagen = document.createElement("img");
      imagen.className = "card-img";
      imagen.alt = registro.prenda || registro.nombre || "Servicio de Estilo Urbano";
      imagen.src = FALLBACK_IMG;
      if (typeof registro.imagen_url === "string") {
        try {
          const url = new URL(registro.imagen_url);
          if (url.protocol === "https:") imagen.src = url.href;
        } catch {
          imagen.src = FALLBACK_IMG;
        }
      }
      imagen.addEventListener("error", () => {
        imagen.src = FALLBACK_IMG;
      }, { once: true });

      const titulo = document.createElement("h3");
      titulo.className = "card-titulo";
      titulo.textContent = registro.prenda || registro.nombre || registro.producto || "Servicio aliado";
      const detalle = document.createElement("p");
      detalle.className = "card-specs";
      detalle.textContent = registro.descripcion || (registro.talla ? `Talla: ${registro.talla}` : "Servicio recomendado");
      tarjeta.append(etiqueta, imagen, titulo, detalle);
      if (registro.precio !== undefined && Number.isFinite(Number(registro.precio))) {
        const precio = document.createElement("p");
        precio.className = "card-precio";
        precio.textContent = formatearPrecio(Number(registro.precio));
        tarjeta.appendChild(precio);
      }
      contenedor.appendChild(tarjeta);
    });
    estado.textContent = "";
  } catch (error) {
    estado.textContent = `No fue posible cargar servicios aliados: ${error.message}`;
  }
}

if (gridEquipos) {
  botonesFiltro.forEach((boton) => {
    boton.addEventListener("click", () => {
      botonesFiltro.forEach((item) => item.classList.remove("active"));
      boton.classList.add("active");
      filtroActual = boton.dataset.filter;
      actualizarTitulo();
      renderizarEquipos();
    });
  });

  document.getElementById("btn-admin").addEventListener("click", () => {
    const clave = window.prompt("Ingresa la clave administrativa:");
    if (clave === ADMIN_PASSWORD) {
      cambiarModoGestion(true);
    } else if (clave !== null) {
      window.alert("Clave incorrecta.");
    }
  });

  document.getElementById("btn-cerrar-admin").addEventListener("click", () => {
    cambiarModoGestion(false);
  });

  document.getElementById("btn-cancelar-formulario").addEventListener("click", () => {
    restablecerFormularioEquipo();
    mensajeEquipo.textContent = "";
  });

  formularioEquipo.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const datos = {
      equipo: document.getElementById("equipo").value.trim(),
      especificaciones: document.getElementById("especificaciones").value.trim(),
      precio: Number(document.getElementById("precio").value),
      imagen_url: document.getElementById("imagen-url").value.trim(),
      en_vitrina: document.getElementById("en_vitrina").checked,
    };
    const editando = equipoEnEdicion !== null;
    const url = editando
      ? `${API_BASE_URL}/equipos/${encodeURIComponent(equipoEnEdicion)}`
      : `${API_BASE_URL}/equipos`;
    mensajeEquipo.textContent = editando ? "Actualizando equipo..." : "Guardando equipo...";
    try {
      await solicitarJson(url, {
        method: editando ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      restablecerFormularioEquipo();
      mensajeEquipo.textContent = editando ? "Equipo actualizado." : "Equipo creado.";
      await cargarEquipos();
      await cargarEstadisticas();
    } catch (error) {
      mensajeEquipo.textContent = `No fue posible guardar el equipo: ${error.message}`;
    }
  });

  formularioVenta.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const datos = {
      dispositivo_id: selectorEquipoVenta.value,
      comprador: document.getElementById("comprador").value.trim(),
      garantia_meses: Number(document.getElementById("garantia-meses").value),
    };
    mensajeVenta.textContent = "Registrando operación...";
    try {
      await solicitarJson(`${API_BASE_URL}/ventas_equipos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      formularioVenta.reset();
      mensajeVenta.textContent = "Operación registrada correctamente.";
      await cargarEstadisticas();
      await cargarVentasEquipos();
    } catch (error) {
      mensajeVenta.textContent = `No fue posible registrar la operación: ${error.message}`;
    }
  });

  if (listaVentas) {
    listaVentas.addEventListener("click", (evento) => {
      const boton = evento.target.closest("button[data-venta-id]");
      if (!boton || !modoGestion) return;
      eliminarVentaEquipo(boton.dataset.ventaId);
    });
  }

  gridEquipos.addEventListener("click", (evento) => {
    const boton = evento.target.closest("button[data-action]");
    if (!boton || !modoGestion) return;
    const { action, id } = boton.dataset;
    if (action === "editar") cargarEquipoEnFormulario(id);
    if (action === "eliminar") eliminarEquipo(id);
    if (action === "estado") {
      const equipo = equipos.find((registro) => registro.id === id);
      if (equipo) cambiarEstadoEquipo(id, !equipo.en_vitrina);
    }
  });

  document.getElementById("btn-recargar-aliados").addEventListener("click", cargarServiciosAliados);
  cambiarModoGestion(false);
  cargarEquipos();
} else {
  const btnRecargarAliados = document.getElementById("btn-recargar-aliados");
  if (btnRecargarAliados) {
    btnRecargarAliados.addEventListener("click", cargarServiciosAliados);
  }
}

cargarServiciosAliados();