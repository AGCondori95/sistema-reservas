import * as messagesService from "../services/messages.service.js";

export const getMessages = async (req, res) => {
  const messages = await messagesService.getMessages();
  res.status(200).json(messages);
};

export const createMessage = async (req, res) => {
  // El service arma el mensaje campo por campo: un id en el body se ignora.
  // Si la validación falla, lanza un error con status 400 que responde app.js
  const message = await messagesService.createMessage(req.body);
  res.status(201).json(message);
};
