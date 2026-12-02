import fs from "node:fs/promises";

// Solo lee y escribe el archivo: las validaciones viven en el service
class ServicesDao {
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

  async getAll() {
    return this.#readFile();
  }

  async getById(id) {
    const services = await this.#readFile();
    return services.find((service) => service.id === id) ?? null;
  }

  async create(data) {
    const services = await this.#readFile();
    const id =
      services.length > 0
        ? Math.max(...services.map((service) => service.id)) + 1
        : 1;

    // El id va primero para que salga primero en el JSON
    const newService = { id, ...data };

    services.push(newService);
    await this.#writeFile(services);
    return newService;
  }

  async update(id, data) {
    const services = await this.#readFile();
    const service = services.find((service) => service.id === id);
    if (!service) return null;

    // Copia todo lo que llega: el service decide qué campos se pasan
    Object.assign(service, data);

    await this.#writeFile(services);
    return service;
  }

  async delete(id) {
    const services = await this.#readFile();
    const index = services.findIndex((service) => service.id === id);
    if (index === -1) return null;

    const [deleted] = services.splice(index, 1);
    await this.#writeFile(services);
    return deleted;
  }
}

// URL relativa a este archivo: funciona sin importar desde dónde se corra node
export default new ServicesDao(
  new URL("../data/services.json", import.meta.url),
);
