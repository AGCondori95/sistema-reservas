import Message from "../models/message.model.js";

// Solo consulta la colección: las validaciones viven en el service
class MessagesDao {
  async getAll() {
    return Message.find().lean();
  }

  async create(data) {
    const message = await Message.create(data);
    return message.toObject();
  }
}

export default new MessagesDao();
