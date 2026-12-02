import fs from "node:fs/promises";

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

  async getServices() {
    return this.#readFile();
  }

  async getServiceById(id) {
    const services = await this.#readFile();
    return services.find((service) => service.id === id) ?? null;
  }
}
