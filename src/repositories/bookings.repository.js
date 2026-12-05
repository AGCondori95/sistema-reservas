import bookingsDao from "../dao/bookings.dao.js";

// Delega en el DAO sin reglas: cambiar de persistencia solo cambia el DAO que recibe
class BookingsRepository {
  #dao;

  constructor(dao) {
    this.#dao = dao;
  }

  create(data) {
    return this.#dao.create(data);
  }

  getById(id) {
    return this.#dao.getById(id);
  }

  getByIdPopulated(id) {
    return this.#dao.getByIdPopulated(id);
  }

  update(id, data) {
    return this.#dao.update(id, data);
  }
}

export default new BookingsRepository(bookingsDao);
