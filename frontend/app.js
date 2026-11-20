const API_URL = "http://localhost:8000/equipos";

const gridEquipos = document.getElementById("grid-equipos");
const contadorEquipos = document.getElementById("contador-equipos");
const formEquipo = document.getElementById("form-equipo");
const mensajeEstado = document.getElementById("mensaje-estado");
const tituloVista = document.getElementById("titulo-vista");
const navButtons = document.querySelectorAll(".nav-btn[data-filter]");
const btnIrFormulario = document.getElementById("btn-ir-formulario");

let filtroActual = "todos";

function formatearPrecio(valor) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(valor);
}

async function actualizarContadorTotal() {
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error("Error al consultar total");
    const todos = await res.json();
    contadorEquipos.textContent = todos.length;
  } catch (error) {
    console.error(error);
  }
}

async function cargarEquipos(filtro = filtroActual) {
  filtroActual = filtro;
  let url = API_URL;

  if (filtro === "vitrina") {
    url = `${API_URL}?en_vitrina=true`;
    tituloVista.textContent = "Equipos en Vitrina";
  } else if (filtro === "bodega") {
    url = `${API_URL}?en_vitrina=false`;
    tituloVista.textContent = "Equipos en Bodega";
  } else {
    tituloVista.textContent = "Inventario General";
  }

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("No se pudieron cargar los equipos");
    const equipos = await res.json();
    renderizarTarjetas(equipos);
    await actualizarContadorTotal();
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

      return `
        <article class="card">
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
  div.textContent = texto;
  return div.innerHTML;
}

formEquipo.addEventListener("submit", async (e) => {
  e.preventDefault();

  const nuevoEquipo = {
    equipo: document.getElementById("equipo").value.trim(),
    especificaciones: document.getElementById("especificaciones").value.trim(),
    precio: Number(document.getElementById("precio").value),
    en_vitrina: document.getElementById("en_vitrina").checked,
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

    formEquipo.reset();
    document.getElementById("en_vitrina").checked = true;
    mensajeEstado.textContent = "Equipo guardado correctamente.";
    await cargarEquipos(filtroActual);
  } catch (error) {
    mensajeEstado.textContent = `Error: ${error.message}`;
  }
});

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

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    navButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    cargarEquipos(btn.dataset.filter);
  });
});

btnIrFormulario.addEventListener("click", () => {
  document.getElementById("equipo").focus();
  document.getElementById("panel-formulario").scrollIntoView({ behavior: "smooth" });
});

cargarEquipos("todos");