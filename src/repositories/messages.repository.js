import messagesDao from "../dao/messages.dao.js";

// Delega en el DAO sin reglas: cambiar de persistencia solo cambia el DAO que recibe
class MessagesRepository {
  #dao;

  constructor(dao) {
    this.#dao = dao;
  }

  getAll() {
    return this.#dao.getAll();
  }

  create(data) {
    return this.#dao.create(data);
  }
}

export default new MessagesRepository(messagesDao);
