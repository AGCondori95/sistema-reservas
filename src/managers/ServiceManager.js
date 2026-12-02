import fs from "node:fs/promises";

// Un chequeo por campo; los usan addService y updateService
const isText = (value) => typeof value === "string" && value.trim() !== "";
const isAmount = (value) => Number.isFinite(value) && value >= 0;

const FIELD_CHECKS = {
  name: isText,
  description: isText,
  duration: isAmount,
  price: isAmount,
  category: isText,
  available: (value) => typeof value === "boolean",
};

// Derivado de FIELD_CHECKS para no mantener dos listas de campos
export const REQUIRED_FIELDS = Object.keys(FIELD_CHECKS);

// Error de validación: el middleware de app.js lo responde con 400 y su mensaje
const validationError = (message) =>
  Object.assign(new Error(message), { status: 400 });

export default class ServiceManager {
  #path;

  constructor(path) {
    this.#path = path;
  }

  async #readFile() {
    try {
      const content = await fs.readFile(this.#path, "utf8");
      return JSON.parse(content);
    } catch (error) {
      // Si el archivo todavía no existe, arrancamos sin servicios
      if (error.code === "ENOENT") return [];
      // JSON corrupto u otro error: no lo tapamos para no pisar datos al escribir
      throw error;
    }
  }

  // shortcut: dos escrituras simultáneas pueden pisarse; resolver si hay carga concurrente real
  async #writeFile(services) {
    await fs.writeFile(this.#path, JSON.stringify(services, null, 2) + "\n");
  }

  async getServices({ category, available } = {}) {
    let services = await this.#readFile();

    // Los filtros vienen de la query de la URL: siempre llegan como strings
    if (category !== undefined) {
      // Sin distinguir mayúsculas: ?category=estética coincide con "Estética"
      const wanted = String(category).toLowerCase();
      // String(): category puede venir null o número desde POST/PUT
      services = services.filter(
        (service) => String(service.category).toLowerCase() === wanted,
      );
    }
    if (available !== undefined) {
      const wanted = available === "true";
      services = services.filter((service) => service.available === wanted);
    }
    return services;
  }

  async getServiceById(id) {
    const services = await this.#readFile();
    return services.find((service) => service.id === id) ?? null;
  }

  async addService(serviceData) {
    // === undefined y no por falsy: available: false y price: 0 son valores válidos
    const missing = REQUIRED_FIELDS.filter(
      (field) => serviceData?.[field] === undefined,
    );
    if (missing.length > 0) {
      throw validationError(
        `Faltan campos obligatorios: ${missing.join(", ")}`,
      );
    }
    // Number.isFinite no convierte: "30" o "abc" en duration/price son inválidos
    const invalid = REQUIRED_FIELDS.filter(
      (field) => !FIELD_CHECKS[field](serviceData[field]),
    );
    if (invalid.length > 0) {
      throw validationError(`Campos con tipo inválido: ${invalid.join(", ")}`);
    }

    const services = await this.#readFile();
    const id =
      services.length > 0
        ? Math.max(...services.map((service) => service.id)) + 1
        : 1;

    // Se arma el objeto campo por campo: un id que venga en serviceData se ignora
    const { name, description, duration, price, category, available } =
      serviceData;
    const newService = {
      id,
      name,
      description,
      duration,
      price,
      category,
      available,
    };

    services.push(newService);
    await this.#writeFile(services);
    return newService;
  }

  async updateService(id, updatedData) {
    // Solo se validan los campos que vienen: PUT es una actualización parcial
    const invalid = REQUIRED_FIELDS.filter(
      (field) =>
        updatedData?.[field] !== undefined &&
        !FIELD_CHECKS[field](updatedData[field]),
    );
    if (invalid.length > 0) {
      throw validationError(`Campos con tipo inválido: ${invalid.join(", ")}`);
    }
    const services = await this.#readFile();
    const service = services.find((service) => service.id === id);
    if (!service) return null;

    // Solo se copian los campos conocidos: el id nunca se toca
    for (const field of REQUIRED_FIELDS) {
      if (updatedData?.[field] !== undefined) {
        service[field] = updatedData[field];
      }
    }

    await this.#writeFile(services);
    return service;
  }

  async deleteService(id) {
    const services = await this.#readFile();
    const index = services.findIndex((service) => service.id === id);
    if (index === -1) return null;

    const [deleted] = services.splice(index, 1);
    await this.#writeFile(services);
    return deleted;
  }
}
