import servicesDao from "../dao/services.dao.js";

// Delega en el DAO sin reglas: cambiar de persistencia solo cambia el DAO que recibe
class ServicesRepository {
  #dao;

  constructor(dao) {
    this.#dao = dao;
  }

  getAll() {
    return this.#dao.getAll();
  }

  getPage(query) {
    return this.#dao.getPage(query);
  }

  getById(id) {
    return this.#dao.getById(id);
  }

  create(data) {
    return this.#dao.create(data);
  }

  update(id, data) {
    return this.#dao.update(id, data);
  }

  delete(id) {
    return this.#dao.delete(id);
  }
}

export default new ServicesRepository(servicesDao);
