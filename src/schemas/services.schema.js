import { z } from "zod";

const MISSING = "Faltan campos obligatorios";
const INVALID = "Campos con tipo inválido";

// Campo ausente o con otro tipo; los chequeos de valor (vacío, negativo) son INVALID
const error = (issue) => (issue.input === undefined ? MISSING : INVALID);

const text = z
  .string({ error })
  .refine((value) => value.trim() !== "", { error: INVALID });
const amount = z.number({ error }).min(0, { error: INVALID });

// Campos desconocidos (un id, por ejemplo) se descartan
export const createServiceSchema = z.object({
  name: text,
  description: text,
  duration: amount,
  price: amount,
  category: text,
  available: z.boolean({ error }),
});

// PUT es parcial: solo se validan los campos que vienen
export const updateServiceSchema = createServiceSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    error: "El body no tiene campos para actualizar",
  });
