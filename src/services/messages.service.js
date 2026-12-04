import messagesRepository from "../repositories/messages.repository.js";

const REQUIRED_FIELDS = ["user", "message"];

const isText = (value) => typeof value === "string" && value.trim() !== "";

// Error con status: el middleware de app.js lo responde con ese status y su mensaje
const httpError = (status, message) =>
  Object.assign(new Error(message), { status });

export const getMessages = () => messagesRepository.getAll();

export const createMessage = async (messageData) => {
  const invalid = REQUIRED_FIELDS.filter(
    (field) => !isText(messageData?.[field]),
  );
  if (invalid.length > 0) {
    throw httpError(400, `Campos faltantes o inválidos: ${invalid.join(", ")}`);
  }

  // Se arma el objeto campo por campo: cualquier otro campo del body se ignora
  const { user, message } = messageData;
  return messagesRepository.create({ user, message });
};
