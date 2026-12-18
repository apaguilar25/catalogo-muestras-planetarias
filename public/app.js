/**
 * Cliente web del Catálogo de Muestras Planetarias.
 * Soporta operaciones CRUD completas tanto contra la API REST (/api/samples)
 * como contra la API GraphQL (/graphql) mediante un selector de protocolo.
 */

const REST_BASE_URL = "/api/samples";
const GRAPHQL_URL = "/graphql";
const MAX_TITLE_LENGTH = 80;
const MAX_DESCRIPTION_LENGTH = 300;

/** Mapeo bidireccional de estados: valor de dominio (REST) <-> clave enum (GraphQL). */
const STATUS_TO_GQL = {
  Quarantined: "QUARANTINED",
  Scanning: "SCANNING",
  Cataloged: "CATALOGED",
  Decommissioned: "DECOMMISSIONED",
};

const GQL_TO_STATUS = Object.fromEntries(
  Object.entries(STATUS_TO_GQL).map(([label, gqlKey]) => [gqlKey, label]),
);

/** Mapeo bidireccional de propiedades: valor de dominio (REST) <-> clave enum (GraphQL). */
const PROPERTY_TO_GQL = {
  Radioactive: "RADIOACTIVE",
  Organic: "ORGANIC",
  Crystalline: "CRYSTALLINE",
  Volatile: "VOLATILE",
};

const GQL_TO_PROPERTY = Object.fromEntries(
  Object.entries(PROPERTY_TO_GQL).map(([label, gqlKey]) => [gqlKey, label]),
);

/** Mapeo bidireccional de sectores: valor de dominio (REST) <-> clave enum (GraphQL). */
const SECTOR_TO_GQL = {
  "Cráter Norte": "NORTH_CRATER",
  "Subsuelo Alpha": "ALPHA_SUBSOIL",
  "Zona Abisal": "ABYSSAL_ZONE",
};

const GQL_TO_SECTOR = Object.fromEntries(
  Object.entries(SECTOR_TO_GQL).map(([label, gqlKey]) => [gqlKey, label]),
);

/** Estado en memoria de la interfaz. */
const appState = {
  protocol: "rest",
  samples: [],
  editingId: null,
  activeSearchId: "",
  columnCount: 1,
};

/** Referencias a los elementos del DOM. */
const dom = {
  protocolSelect: document.getElementById("protocol-select"),
  protocolBadge: document.getElementById("protocol-badge"),
  statusBanner: document.getElementById("status-banner"),
  formHeading: document.getElementById("form-heading"),
  editingBadge: document.getElementById("editing-badge"),
  sampleForm: document.getElementById("sample-form"),
  sampleIdInput: document.getElementById("sample-id"),
  titleInput: document.getElementById("sample-title"),
  descriptionInput: document.getElementById("sample-description"),
  statusSelect: document.getElementById("sample-status"),
  sectorSelect: document.getElementById("sample-sector"),
  dateInput: document.getElementById("sample-date"),
  submitBtn: document.getElementById("submit-btn"),
  cancelEditBtn: document.getElementById("cancel-edit-btn"),
  reloadBtn: document.getElementById("reload-btn"),
  samplesCount: document.getElementById("samples-count"),
  samplesList: document.getElementById("samples-list"),
  searchIdForm: document.getElementById("search-id-form"),
  searchIdInput: document.getElementById("search-id-input"),
  clearSearchBtn: document.getElementById("clear-search-btn"),
  filterSector: document.getElementById("filter-sector"),
  filterStatus: document.getElementById("filter-status"),
  confirmModal: document.getElementById("confirm-modal"),
  confirmTitle: document.getElementById("confirm-title"),
  confirmMessage: document.getElementById("confirm-message"),
  confirmCancelBtn: document.getElementById("confirm-cancel-btn"),
  confirmAcceptBtn: document.getElementById("confirm-accept-btn"),
  titleCounter: document.getElementById("title-counter"),
  descriptionCounter: document.getElementById("description-counter"),
};

/**
 * Normaliza una muestra devuelta por REST o GraphQL al formato de etiquetas del dominio.
 * @param {object} rawSample Muestra cruda recibida desde el servidor.
 * @returns {object} Muestra normalizada para la interfaz.
 */
function normalizeSample(rawSample) {
  return {
    id: rawSample.id,
    title: rawSample.title,
    description: rawSample.description,
    status: GQL_TO_STATUS[rawSample.status] ?? rawSample.status,
    properties: (rawSample.properties ?? []).map((prop) => GQL_TO_PROPERTY[prop] ?? prop),
    collectionDate: rawSample.collectionDate,
    sector: GQL_TO_SECTOR[rawSample.sector] ?? rawSample.sector,
  };
}

/**
 * Convierte un payload de formulario al formato de variables enum esperado por GraphQL.
 * @param {object} payload Datos de la muestra en valores de dominio.
 * @returns {object} Input compatible con CreateSampleInput / UpdateSampleInput.
 */
function toGraphQLInput(payload) {
  return {
    title: payload.title,
    description: payload.description,
    status: STATUS_TO_GQL[payload.status] ?? payload.status,
    properties: payload.properties.map((prop) => PROPERTY_TO_GQL[prop] ?? prop),
    collectionDate: payload.collectionDate,
    sector: SECTOR_TO_GQL[payload.sector] ?? payload.sector,
  };
}

/**
 * Extrae un mensaje legible de una respuesta HTTP con error.
 * @param {Response} response Respuesta fetch fallida.
 * @returns {Promise<string>} Mensaje descriptivo del error.
 */
async function extractRestError(response) {
  try {
    const body = await response.json();
    if (Array.isArray(body.message)) {
      return body.message.join(" | ");
    }
    return body.message || body.error || `Error HTTP ${response.status}`;
  } catch {
    return `Error HTTP ${response.status}`;
  }
}

/**
 * Ejecuta una consulta o mutación contra el endpoint GraphQL.
 * @param {string} query Documento GraphQL (query o mutation).
 * @param {object} [variables={}] Variables de la operación.
 * @returns {Promise<object>} Campo `data` de la respuesta GraphQL.
 */
async function executeGraphQL(query, variables = {}) {
  const response = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });

  const payload = await response.json();
  if (!response.ok || (Array.isArray(payload.errors) && payload.errors.length > 0)) {
    const firstError = payload.errors?.[0];
    const nestedMessages = firstError?.extensions?.originalError?.message;
    const detail = Array.isArray(nestedMessages)
      ? nestedMessages.join(" | ")
      : firstError?.message || `Error GraphQL (${response.status})`;
    throw new Error(detail);
  }

  return payload.data;
}

/** Cliente HTTP para la API REST (/api/samples). */
const restClient = {
  /** Obtiene todas las muestras vía GET /api/samples. */
  async getAllSamples() {
    const response = await fetch(REST_BASE_URL);
    if (!response.ok) throw new Error(await extractRestError(response));
    const samples = await response.json();
    return samples.map(normalizeSample);
  },

  /** Obtiene una muestra por ID vía GET /api/samples/:id. */
  async getSampleById(sampleId) {
    const response = await fetch(`${REST_BASE_URL}/${encodeURIComponent(sampleId)}`);
    if (!response.ok) throw new Error(await extractRestError(response));
    return normalizeSample(await response.json());
  },

  /** Crea una muestra vía POST /api/samples. */
  async createSample(payload) {
    const response = await fetch(REST_BASE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(await extractRestError(response));
    return normalizeSample(await response.json());
  },

  /** Reemplaza una muestra existente vía PUT /api/samples/:id. */
  async updateSample(sampleId, payload) {
    const response = await fetch(`${REST_BASE_URL}/${encodeURIComponent(sampleId)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(await extractRestError(response));
    return normalizeSample(await response.json());
  },

  /** Elimina una muestra vía DELETE /api/samples/:id. */
  async deleteSample(sampleId) {
    const response = await fetch(`${REST_BASE_URL}/${encodeURIComponent(sampleId)}`, {
      method: "DELETE",
    });
    if (!response.ok) throw new Error(await extractRestError(response));
  },
};

const SAMPLE_FIELDS = `
  id
  title
  description
  status
  properties
  collectionDate
  sector
`;

/** Cliente para la API GraphQL (/graphql). */
const graphqlClient = {
  /** Obtiene todas las muestras mediante la query `samples`. */
  async getAllSamples() {
    const data = await executeGraphQL(`
      query GetAllSamples {
        samples {
          ${SAMPLE_FIELDS}
        }
      }
    `);
    return data.samples.map(normalizeSample);
  },

  /** Obtiene una muestra por ID mediante la query `sample`. */
  async getSampleById(sampleId) {
    const data = await executeGraphQL(
      `
        query GetSampleById($id: ID!) {
          sample(id: $id) {
            ${SAMPLE_FIELDS}
          }
        }
      `,
      { id: sampleId },
    );
    return normalizeSample(data.sample);
  },

  /** Crea una muestra mediante la mutación `createSample`. */
  async createSample(payload) {
    const data = await executeGraphQL(
      `
        mutation CreateSample($input: CreateSampleInput!) {
          createSample(input: $input) {
            ${SAMPLE_FIELDS}
          }
        }
      `,
      { input: toGraphQLInput(payload) },
    );
    return normalizeSample(data.createSample);
  },

  /** Actualiza una muestra mediante la mutación `updateSample`. */
  async updateSample(sampleId, payload) {
    const data = await executeGraphQL(
      `
        mutation UpdateSample($id: ID!, $input: UpdateSampleInput!) {
          updateSample(id: $id, input: $input) {
            ${SAMPLE_FIELDS}
          }
        }
      `,
      { id: sampleId, input: toGraphQLInput(payload) },
    );
    return normalizeSample(data.updateSample);
  },

  /** Elimina una muestra mediante la mutación `deleteSample`. */
  async deleteSample(sampleId) {
    await executeGraphQL(
      `
        mutation DeleteSample($id: ID!) {
          deleteSample(id: $id)
        }
      `,
      { id: sampleId },
    );
  },
};

/**
 * Devuelve el cliente de API según el protocolo seleccionado en la interfaz.
 * @returns {typeof restClient} Cliente activo (REST o GraphQL).
 */
function getActiveClient() {
  return appState.protocol === "graphql" ? graphqlClient : restClient;
}

/**
 * Devuelve la etiqueta legible del protocolo activo para mensajes de estado.
 * @returns {string} Nombre del protocolo activo.
 */
function getProtocolLabel() {
  return appState.protocol === "graphql" ? "GraphQL" : "REST";
}

/**
 * Muestra una notificación temporal en el banner superior.
 * @param {string} message Texto a mostrar.
 * @param {"success"|"error"|"info"} [type="info"] Tipo visual del mensaje.
 */
function showBanner(message, type = "info") {
  dom.statusBanner.textContent = message;
  dom.statusBanner.className = `status-banner status-banner--${type}`;
  dom.statusBanner.hidden = false;
}

/**
 * Actualiza los contadores visuales de caracteres para título y descripción.
 */
function updateCharCounters() {
  const titleLen = dom.titleInput.value.length;
  const descLen = dom.descriptionInput.value.length;

  dom.titleCounter.textContent = `${titleLen} / ${MAX_TITLE_LENGTH}`;
  dom.titleCounter.classList.toggle("char-counter--limit", titleLen >= MAX_TITLE_LENGTH);

  dom.descriptionCounter.textContent = `${descLen} / ${MAX_DESCRIPTION_LENGTH}`;
  dom.descriptionCounter.classList.toggle("char-counter--limit", descLen >= MAX_DESCRIPTION_LENGTH);
}

/**
 * Abre el modal de confirmación integrado en la interfaz y espera la respuesta del usuario.
 * @param {object} options Configuración del diálogo.
 * @param {string} options.title Título del modal.
 * @param {string} options.message Texto descriptivo de la acción.
 * @param {string} [options.confirmLabel="Confirmar"] Texto del botón de confirmación.
 * @returns {Promise<boolean>} `true` si el usuario confirma, `false` si cancela.
 */
function askConfirmation({ title, message, confirmLabel = "Confirmar" }) {
  return new Promise((resolve) => {
    dom.confirmTitle.textContent = title;
    dom.confirmMessage.textContent = message;
    dom.confirmAcceptBtn.textContent = confirmLabel;

    let settled = false;
    const finish = (accepted) => {
      if (settled) return;
      settled = true;
      dom.confirmAcceptBtn.removeEventListener("click", onAccept);
      dom.confirmCancelBtn.removeEventListener("click", onCancel);
      dom.confirmModal.removeEventListener("cancel", onCancel);
      dom.confirmModal.removeEventListener("click", onBackdropClick);
      if (dom.confirmModal.open) {
        dom.confirmModal.close();
      }
      resolve(accepted);
    };

    const onAccept = () => finish(true);
    const onCancel = (event) => {
      event.preventDefault();
      finish(false);
    };
    const onBackdropClick = (event) => {
      if (event.target === dom.confirmModal) {
        finish(false);
      }
    };

    dom.confirmAcceptBtn.addEventListener("click", onAccept);
    dom.confirmCancelBtn.addEventListener("click", onCancel);
    dom.confirmModal.addEventListener("cancel", onCancel);
    dom.confirmModal.addEventListener("click", onBackdropClick);

    dom.confirmModal.showModal();
    dom.confirmCancelBtn.focus();
  });
}

/**
 * Convierte una fecha ISO a formato compatible con `input[type="datetime-local"]`.
 * @param {string} isoDate Fecha en formato ISO 8601.
 * @returns {string} Cadena `YYYY-MM-DDTHH:mm` en hora local.
 */
function toDateTimeLocalValue(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Formatea una fecha ISO para visualización legible en las tarjetas.
 * @param {string} isoDate Fecha en formato ISO 8601.
 * @returns {string} Fecha formateada.
 */
function formatDisplayDate(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleString("es-VE", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/**
 * Construye el elemento DOM de una tarjeta de muestra evitando inyección HTML.
 * @param {object} sample Muestra normalizada.
 * @returns {HTMLElement} Tarjeta lista para insertar en el contenedor.
 */
function buildSampleCard(sample) {
  const card = document.createElement("article");
  card.className = "sample-card";
  card.dataset.sampleId = sample.id;

  const top = document.createElement("div");
  top.className = "sample-card__top";

  const headingGroup = document.createElement("div");
  const idSpan = document.createElement("span");
  idSpan.className = "sample-card__id";
  idSpan.textContent = `ID: ${sample.id}`;

  const titleEl = document.createElement("h3");
  titleEl.className = "sample-card__title";
  titleEl.textContent = sample.title;
  headingGroup.append(idSpan, titleEl);

  const statusChip = document.createElement("span");
  statusChip.className = `status-chip status-chip--${sample.status.toLowerCase()}`;
  statusChip.textContent = sample.status;

  top.append(headingGroup, statusChip);

  const desc = document.createElement("p");
  desc.className = "sample-card__desc";
  desc.textContent = sample.description;

  const meta = document.createElement("div");
  meta.className = "sample-card__meta";

  const sectorLine = document.createElement("span");
  sectorLine.textContent = `Sector: ${sample.sector}`;

  const dateLine = document.createElement("span");
  dateLine.textContent = `Recolección: ${formatDisplayDate(sample.collectionDate)}`;
  meta.append(sectorLine, dateLine);

  const propsList = document.createElement("div");
  propsList.className = "props-list";
    if (sample.properties.length === 0) {
    const noneChip = document.createElement("span");
    noneChip.className = "prop-chip";
    noneChip.textContent = "Sin propiedades";
    propsList.append(noneChip);
  } else {
    propsList.append(
      ...sample.properties.map((prop) => {
        const chip = document.createElement("span");
        chip.className = "prop-chip";
        chip.textContent = prop;
        return chip;
      }),
    );
  }

  const actions = document.createElement("div");
  actions.className = "sample-card__actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "btn btn--secondary btn--sm";
  editBtn.dataset.action = "edit";
  editBtn.textContent = "Editar";

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn btn--danger btn--sm";
  deleteBtn.dataset.action = "delete";
  deleteBtn.textContent = "Eliminar";

  actions.append(editBtn, deleteBtn);

  card.append(top, desc, meta, propsList, actions);
  return card;
}

/**
 * Calcula cuántas columnas caben en el catálogo según el ancho disponible.
 * @returns {number} Cantidad de columnas (mínimo 1).
 */
function getCatalogColumnCount() {
  const containerWidth = dom.samplesList.clientWidth;
  if (!containerWidth) return 1;
  const minCardWidth = 280;
  const gap = 17;
  return Math.max(1, Math.floor((containerWidth + gap) / (minCardWidth + gap)));
}

/**
 * Filtra y renderiza la lista actual de muestras en el DOM.
 */
function renderSamples() {
  const statusFilter = dom.filterStatus.value;
  const sectorFilter = dom.filterSector.value;

  const filteredSamples = appState.samples.filter((sample) => {
    const matchesStatus = !statusFilter || sample.status === statusFilter;
    const matchesSector = !sectorFilter || sample.sector === sectorFilter;
    return matchesStatus && matchesSector;
  });

  dom.samplesList.replaceChildren();

  if (filteredSamples.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No se encontraron muestras con los criterios actuales.";
    dom.samplesList.append(empty);
  } else {
        const columnCount = getCatalogColumnCount();
    appState.columnCount = columnCount;

    const columns = Array.from({ length: columnCount }, () => {
      const column = document.createElement("div");
      column.className = "samples-column";
      return column;
    });

    filteredSamples.reduce((acum, current, index, array) => {
      acum[index % columnCount].append(buildSampleCard(current));
      return acum;
    }, columns);

    dom.samplesList.append(...columns);
  }

  const suffix = appState.activeSearchId ? ` (búsqueda por ID: ${appState.activeSearchId})` : "";
  dom.samplesCount.textContent = `Mostrando ${filteredSamples.length} de ${appState.samples.length} registros vía ${getProtocolLabel()}${suffix}`;
}

/**
 * Carga todas las muestras usando el protocolo activo.
 */
async function loadAllSamples() {
  try {
    appState.activeSearchId = "";
    dom.searchIdInput.value = "";
    dom.clearSearchBtn.hidden = true;
    appState.samples = await getActiveClient().getAllSamples();
    renderSamples();
  } catch (error) {
    showBanner(`Error al cargar muestras (${getProtocolLabel()}): ${error.message}`, "error");
  }
}

/**
 * Reinicia el formulario al modo de creación de una nueva muestra.
 */
function resetForm() {
  appState.editingId = null;
  dom.sampleForm.reset();
  dom.sampleIdInput.value = "";
  dom.dateInput.value = toDateTimeLocalValue(new Date().toISOString());
  dom.formHeading.textContent = "Registrar nueva muestra";
  dom.submitBtn.textContent = "Guardar muestra";
  dom.editingBadge.hidden = true;
  dom.cancelEditBtn.hidden = true;
  updateCharCounters();
}

/**
 * Rellena el formulario con los datos de una muestra para editarla.
 * @param {object} sample Muestra seleccionada para edición.
 */
function populateFormForEdit(sample) {
  appState.editingId = sample.id;
  dom.sampleIdInput.value = sample.id;
  dom.titleInput.value = sample.title;
  dom.descriptionInput.value = sample.description;
  dom.statusSelect.value = sample.status;
  dom.sectorSelect.value = sample.sector;
  dom.dateInput.value = toDateTimeLocalValue(sample.collectionDate);

  const checkboxes = dom.sampleForm.querySelectorAll('input[name="properties"]');
  Array.from(checkboxes).map((checkbox) => {
    checkbox.checked = sample.properties.includes(checkbox.value);
    return checkbox;
  });

  dom.formHeading.textContent = `Editar muestra (${sample.id})`;
  dom.submitBtn.textContent = "Guardar cambios";
  dom.editingBadge.hidden = false;
  dom.cancelEditBtn.hidden = false;
  dom.titleInput.focus();
  updateCharCounters();
}

/**
 * Recolecta y valida los campos del formulario antes de enviarlos al servidor.
 * @returns {object|null} Payload listo para REST/GraphQL o null si faltan campos obligatorios.
 */
function buildPayloadFromForm() {
  const title = dom.titleInput.value.trim();
  const description = dom.descriptionInput.value.trim();
  const status = dom.statusSelect.value;
  const sector = dom.sectorSelect.value;
  const rawDate = dom.dateInput.value;

  if (!title || !description || !rawDate) {
    showBanner("Completa título, descripción y fecha de recolección.", "error");
    return null;
  }

  if (title.length > MAX_TITLE_LENGTH) {
    showBanner(`El título no puede superar los ${MAX_TITLE_LENGTH} caracteres.`, "error");
    return null;
  }

  if (description.length > MAX_DESCRIPTION_LENGTH) {
    showBanner(`La descripción no puede superar los ${MAX_DESCRIPTION_LENGTH} caracteres.`, "error");
    return null;
  }

  const parsedDate = new Date(rawDate);
  if (Number.isNaN(parsedDate.getTime())) {
    showBanner("La fecha de recolección ingresada no es válida.", "error");
    return null;
  }

  const selectedProperties = Array.from(
    dom.sampleForm.querySelectorAll('input[name="properties"]:checked'),
  ).map((checkbox) => checkbox.value);

  return {
    title,
    description,
    status,
    properties: selectedProperties,
    collectionDate: parsedDate.toISOString(),
    sector,
  };
}

/**
 * Maneja el envío del formulario para crear o actualizar una muestra.
 * @param {SubmitEvent} event Evento de envío del formulario.
 */
async function handleFormSubmit(event) {
  event.preventDefault();
  const payload = buildPayloadFromForm();
  if (!payload) return;

  try {
    if (appState.editingId) {
      await getActiveClient().updateSample(appState.editingId, payload);
      showBanner(`Muestra actualizada correctamente vía ${getProtocolLabel()}.`, "success");
    } else {
      const created = await getActiveClient().createSample(payload);
      showBanner(`Muestra "${created.title}" creada vía ${getProtocolLabel()}.`, "success");
    }
    resetForm();
    await loadAllSamples();
  } catch (error) {
    showBanner(`No se pudo guardar (${getProtocolLabel()}): ${error.message}`, "error");
  }
}

/**
 * Maneja el cambio entre API REST y API GraphQL.
 */
async function handleProtocolChange() {
  appState.protocol = dom.protocolSelect.value;
  const isGraphQL = appState.protocol === "graphql";
  dom.protocolBadge.textContent = isGraphQL ? "GraphQL activo" : "REST activo";
  dom.protocolBadge.className = `protocol-badge protocol-badge--${appState.protocol}`;
  showBanner(`Protocolo cambiado a ${getProtocolLabel()}. Recargando catálogo...`, "info");
  await loadAllSamples();
}

/**
 * Consulta una muestra específica por ID usando el endpoint o query correspondiente.
 * @param {SubmitEvent} event Evento de envío del buscador por ID.
 */
async function handleSearchById(event) {
  event.preventDefault();
  const sampleId = dom.searchIdInput.value.trim();
  if (!sampleId) {
    await loadAllSamples();
    return;
  }

  try {
    const sample = await getActiveClient().getSampleById(sampleId);
    appState.activeSearchId = sampleId;
    appState.samples = [sample];
    dom.clearSearchBtn.hidden = false;
    renderSamples();
    showBanner(`Muestra "${sample.id}" consultada vía ${getProtocolLabel()}.`, "success");
  } catch (error) {
    showBanner(`Consulta por ID fallida (${getProtocolLabel()}): ${error.message}`, "error");
  }
}

/**
 * Maneja los clics de editar y eliminar en las tarjetas mediante delegación de eventos.
 * @param {MouseEvent} event Evento de clic dentro del grid de muestras.
 */
async function handleCatalogClick(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const card = button.closest(".sample-card");
  const sampleId = card?.dataset.sampleId;
  if (!sampleId) return;

  const action = button.dataset.action;

  if (action === "edit") {
    try {
      const latestSample = await getActiveClient().getSampleById(sampleId);
      populateFormForEdit(latestSample);
      showBanner(`Editando muestra ${sampleId} (cargada vía ${getProtocolLabel()}).`, "info");
    } catch (error) {
      showBanner(`No se pudo cargar la muestra para editar: ${error.message}`, "error");
    }
    return;
  }

  if (action === "delete") {
    const targetSample = appState.samples.filter((item) => item.id === sampleId)[0];
    const sampleLabel = targetSample ? `"${targetSample.title}" (${sampleId})` : `"${sampleId}"`;
    const confirmed = await askConfirmation({
      title: "Eliminar muestra del catálogo",
      message: `¿Deseas eliminar la muestra ${sampleLabel}? Esta acción no se puede deshacer.`,
      confirmLabel: "Eliminar muestra",
    });
    if (!confirmed) return;

    try {
      await getActiveClient().deleteSample(sampleId);
      if (appState.editingId === sampleId) {
        resetForm();
      }
      showBanner(`Muestra "${sampleId}" eliminada vía ${getProtocolLabel()}.`, "success");
      await loadAllSamples();
    } catch (error) {
      showBanner(`No se pudo eliminar (${getProtocolLabel()}): ${error.message}`, "error");
    }
  }
}

/**
 * Registra todos los listeners de eventos e inicializa el catálogo al cargar la página.
 */
function initApp() {
  dom.protocolSelect.addEventListener("change", handleProtocolChange);
  dom.sampleForm.addEventListener("submit", handleFormSubmit);
  dom.cancelEditBtn.addEventListener("click", resetForm);
  dom.reloadBtn.addEventListener("click", loadAllSamples);
  dom.searchIdForm.addEventListener("submit", handleSearchById);
  dom.clearSearchBtn.addEventListener("click", loadAllSamples);
  dom.filterStatus.addEventListener("change", renderSamples);
  dom.filterSector.addEventListener("change", renderSamples);
  dom.samplesList.addEventListener("click", handleCatalogClick);
  dom.titleInput.addEventListener("input", updateCharCounters);
  dom.descriptionInput.addEventListener("input", updateCharCounters);
  window.addEventListener("resize", () => {
    if (getCatalogColumnCount() !== appState.columnCount) {
      renderSamples();
    }
  });

  resetForm();
  void loadAllSamples();
}

document.addEventListener("DOMContentLoaded", initApp);