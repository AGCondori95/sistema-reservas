// Escucha services:updated y reescribe la tabla o las listas de la vista
const socket = io();

// textContent y no innerHTML: un nombre con HTML se muestra como texto
const createElement = (tag, text) => {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
};

// Mismo formato que services.handlebars
const renderTable = (tbody, services) => {
  const rows = services.map((service) => {
    const row = document.createElement("tr");
    row.append(
      createElement("td", service.name),
      createElement("td", service.description),
      createElement("td", `${service.duration} min`),
      createElement("td", `$${service.price}`),
      createElement("td", service.category),
      createElement("td", service.available ? "Sí" : "No"),
    );
    return row;
  });
  if (rows.length === 0) {
    const cell = createElement("td", "No hay servicios");
    cell.colSpan = 6;
    const row = document.createElement("tr");
    row.append(cell);
    rows.push(row);
  }
  tbody.replaceChildren(...rows);
};

// Mismo formato que availability.handlebars
const renderList = (list, services) => {
  const items = services.map((service) =>
    createElement(
      "li",
      `${service.name} (${service.category}): ${service.duration} min, $${service.price}`,
    ),
  );
  list.replaceChildren(
    ...(items.length > 0 ? items : [createElement("li", "Ninguno")]),
  );
};

socket.on("services:updated", (services) => {
  // Cada vista tiene solo algunos de estos elementos: los que faltan se saltean
  const table = document.getElementById("services");
  const available = document.getElementById("available");
  const unavailable = document.getElementById("unavailable");
  if (table) renderTable(table, services);
  if (available) {
    renderList(
      available,
      services.filter((service) => service.available),
    );
  }
  if (unavailable) {
    renderList(
      unavailable,
      services.filter((service) => !service.available),
    );
  }
});
