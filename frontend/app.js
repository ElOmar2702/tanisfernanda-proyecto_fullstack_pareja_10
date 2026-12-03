const API_URL = "https://bytestore-k82g.onrender.com/equipos";
const API_ALIADO_URL = "https://trabajo-articulo-moda.onrender.com/prendas";     
const FALLBACK_IMG = "https://via.placeholder.com/300x180?text=Sin+Imagen";

const gridEquipos = document.getElementById("grid-equipos");
const contadorEquipos = document.getElementById("contador-equipos");
const panelFormulario = document.getElementById("panel-formulario");
const catalogoPanel = document.getElementById("catalogo-panel");
const formEquipo = document.getElementById("form-equipo");
const mensajeEstado = document.getElementById("mensaje-estado");
const tituloVista = document.getElementById("titulo-vista");
const navButtons = document.querySelectorAll(".nav-btn[data-filter]");
const btnIrFormulario = document.getElementById("btn-ir-formulario");
const btnCancelarFormulario = document.getElementById("btn-cancelar-formulario");

let todosLosRegistros = [];
let filtroActual = "todos";

function formatearPrecio(valor) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(valor);
}

function establecerEstadoFormulario(habilitado) {
  const controles = formEquipo.querySelectorAll("input, textarea, button");
  controles.forEach((control) => {
    control.disabled = !habilitado;
  });
}

function ocultarFormularioYMostrarCatalogo(limpiarMensaje = true) {
  formEquipo.reset();
  document.getElementById("en_vitrina").checked = true;
  establecerEstadoFormulario(false);
  panelFormulario.classList.add("oculto");
  catalogoPanel.classList.remove("oculto");
  if (limpiarMensaje) {
    mensajeEstado.textContent = "";
  }
}

function mostrarFormularioYOcultarCatalogo() {
  mensajeEstado.textContent = "";
  catalogoPanel.classList.add("oculto");
  panelFormulario.classList.remove("oculto");
  establecerEstadoFormulario(true);
  document.getElementById("equipo").focus();
}

function filtrarRegistros(registros, filtro) {
  if (filtro === "vitrina") {
    return registros.filter((item) => Boolean(item.en_vitrina) === true);
  }
  if (filtro === "bodega") {
    return registros.filter((item) => Boolean(item.en_vitrina) === false);
  }
  return registros;
}

function actualizarTituloFiltro(filtro) {
  if (filtro === "vitrina") {
    tituloVista.textContent = "Equipos en Vitrina";
  } else if (filtro === "bodega") {
    tituloVista.textContent = "Equipos en Bodega";
  } else {
    tituloVista.textContent = "Inventario General";
  }
}

function aplicarFiltro(filtro = filtroActual) {
  filtroActual = filtro;
  actualizarTituloFiltro(filtro);
  const filtrados = filtrarRegistros(todosLosRegistros, filtro);
  renderizarTarjetas(filtrados);
}

async function cargarEquipos(filtro = filtroActual) {
  filtroActual = filtro;

  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error("No se pudieron cargar los equipos");
    todosLosRegistros = await res.json();
    contadorEquipos.textContent = todosLosRegistros.length;
    aplicarFiltro(filtroActual);
  } catch (error) {
    gridEquipos.innerHTML = `<p>Error conectando con el servidor: ${error.message}</p>`;
  }
}

function renderizarTarjetas(equipos) {
  if (equipos.length === 0) {
    gridEquipos.innerHTML = `<p>No hay equipos registrados en esta vista.</p>`;
    return;
  }

  gridEquipos.innerHTML = equipos
    .map((item) => {
      const badgeClass = item.en_vitrina ? "badge-vitrina" : "badge-bodega";
      const textoEstado = item.en_vitrina ? "En Vitrina" : "Bodega";
      const textoBoton = item.en_vitrina ? "Mover a Bodega" : "Pasar a Vitrina";
      const imgSrc = item.imagen_url && item.imagen_url.trim() ? item.imagen_url.trim() : FALLBACK_IMG;

      return `
        <article class="card">
          <img
            src="${escaparHtml(imgSrc)}"
            alt="${escaparHtml(item.equipo)}"
            class="card-img"
            onerror="this.src='${FALLBACK_IMG}'"
          />
          <div class="card-top">
            <h3 class="card-titulo">${escaparHtml(item.equipo)}</h3>
            <span class="badge ${badgeClass}">${textoEstado}</span>
          </div>
          <p class="card-specs">${escaparHtml(item.especificaciones)}</p>
          <p class="card-precio">${formatearPrecio(item.precio)}</p>
          <div class="card-acciones">
            <button
              type="button"
              class="btn-estado"
              onclick="cambiarEstado('${item.id}', ${!item.en_vitrina})"
            >
              ${textoBoton}
            </button>
            <button
              type="button"
              class="btn-eliminar"
              onclick="eliminarEquipo('${item.id}')"
            >
              Eliminar
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

function escaparHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto ?? "";
  return div.innerHTML;
}

if (formEquipo) {
  formEquipo.addEventListener("submit", async (e) => {
    e.preventDefault();

    const nuevoEquipo = {
      equipo: document.getElementById("equipo").value.trim(),
      especificaciones: document.getElementById("especificaciones").value.trim(),
      precio: Number(document.getElementById("precio").value),
      en_vitrina: document.getElementById("en_vitrina").checked,
      imagen_url: document.getElementById("imagen-url").value.trim(),
    };

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nuevoEquipo),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || "No se pudo guardar el equipo");
      }

      await cargarEquipos(filtroActual);
      ocultarFormularioYMostrarCatalogo(true);
    } catch (error) {
      mensajeEstado.textContent = `Error: ${error.message}`;
    }
  });
}

async function cambiarEstado(id, nuevoEstadoEnVitrina) {
  try {
    const res = await fetch(`${API_URL}/${id}/estado`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ en_vitrina: nuevoEstadoEnVitrina }),
    });
    if (!res.ok) throw new Error("No se pudo actualizar el estado");
    await cargarEquipos(filtroActual);
  } catch (error) {
    console.error(error);
  }
}

async function eliminarEquipo(id) {
  try {
    const res = await fetch(`${API_URL}/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error("No se pudo eliminar el equipo");
    await cargarEquipos(filtroActual);
  } catch (error) {
    console.error(error);
  }
}

if (formEquipo) {
  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      navButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      ocultarFormularioYMostrarCatalogo(true);
      aplicarFiltro(btn.dataset.filter);
    });
  });

  btnIrFormulario.addEventListener("click", () => {
    mostrarFormularioYOcultarCatalogo();
  });

  btnCancelarFormulario.addEventListener("click", () => {
    ocultarFormularioYMostrarCatalogo(true);
  });
}

async function cargarServiciosAliados() {
  const contenedorAliados = document.getElementById("contenedor-aliados");
  const estadoAliados = document.getElementById("estado-aliados");

  if (!contenedorAliados || !estadoAliados) return;

  estadoAliados.style.display = "block";
  estadoAliados.textContent = "Consultando productos del servidor aliado...";
  contenedorAliados.innerHTML = "";

  try {
    const respuesta = await fetch(API_ALIADO_URL);
    if (!respuesta.ok) {
      throw new Error(`El servidor aliado respondió con estado HTTP ${respuesta.status}`);
    }

    const respuestaAliado = await respuesta.json();
    const productos = Array.isArray(respuestaAliado)
      ? respuestaAliado
      : respuestaAliado.value;
    if (!Array.isArray(productos)) {
      throw new Error("La respuesta del servidor aliado no contiene una lista de productos");
    }

    if (productos.length === 0) {
      estadoAliados.textContent = "El servicio aliado está en línea, pero aún no tiene productos publicados.";
      return;
    }

    estadoAliados.style.display = "none";
    productos.forEach((item) => {
      const titulo = item.prenda || "Producto Aliado";
      const detalle = item.talla ? `Talla: ${item.talla}` : "Disponible en red";

      const tarjeta = document.createElement("article");
      tarjeta.className = "card tarjeta-aliada";
      const etiqueta = document.createElement("span");
      etiqueta.className = "etiqueta-origen";
      etiqueta.textContent = "Aliado Externo";

      const imagen = document.createElement("img");
      imagen.className = "card-img";
      imagen.alt = titulo;
      imagen.src = FALLBACK_IMG;
      if (typeof item.imagen_url === "string") {
        try {
          const urlImagen = new URL(item.imagen_url);
          if (urlImagen.protocol === "https:" || urlImagen.protocol === "http:") {
            imagen.src = urlImagen.href;
          }
        } catch {
          imagen.src = FALLBACK_IMG;
        }
      }
      imagen.addEventListener("error", () => {
        imagen.src = FALLBACK_IMG;
      }, { once: true });

      const cuerpo = document.createElement("div");
      cuerpo.className = "card-body";

      const encabezado = document.createElement("h3");
      encabezado.textContent = titulo;
      cuerpo.appendChild(encabezado);

      const descripcion = document.createElement("p");
      descripcion.textContent = detalle;
      cuerpo.appendChild(descripcion);

      const precio = Number(item.precio);
      if (item.precio !== null && item.precio !== undefined && item.precio !== "" && Number.isFinite(precio)) {
        const textoPrecio = document.createElement("p");
        textoPrecio.className = "precio";
        const etiquetaPrecio = document.createElement("strong");
        etiquetaPrecio.textContent = "Valor: ";
        textoPrecio.append(etiquetaPrecio, document.createTextNode(formatearPrecio(precio)));
        cuerpo.appendChild(textoPrecio);
      }

      tarjeta.append(etiqueta, imagen, cuerpo);

      contenedorAliados.appendChild(tarjeta);
    });
  } catch (error) {
    console.error("Error de interoperabilidad con API aliada:", error);
    estadoAliados.style.display = "block";
    estadoAliados.textContent = `No fue posible cargar los productos aliados en este momento. Detalle técnico: ${
      error instanceof Error ? error.message : String(error)
    }`;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  if (formEquipo) {
    ocultarFormularioYMostrarCatalogo(true);
    cargarEquipos("todos");
  }

  cargarServiciosAliados();

  const btnRecargarAliados = document.getElementById("btn-recargar-aliados");
  if (btnRecargarAliados) {
    btnRecargarAliados.addEventListener("click", cargarServiciosAliados);
  }
});