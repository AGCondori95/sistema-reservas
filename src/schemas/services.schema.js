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

// Query de GET /api/services: todo llega como string; se convierte, se valida y
// se completa con los valores por defecto. Parámetros desconocidos se descartan
const PARAM = "Parámetros inválidos";

const positiveInt = z.coerce
  .number({ error: PARAM })
  .int({ error: PARAM })
  .min(1, { error: PARAM });

export const servicesQuerySchema = z.object({
  category: z
    .string({ error: PARAM })
    .refine((value) => value.trim() !== "", { error: PARAM })
    .optional(),
  // Solo "true" o "false", como el filtro de antes; "si" o "1" son inválidos
  available: z
    .stringbool({
      truthy: ["true"],
      falsy: ["false"],
      case: "sensitive",
      error: PARAM,
    })
    .optional(),
  page: positiveInt.default(1),
  limit: positiveInt.max(50, { error: PARAM }).default(10),
  sortBy: z
    .enum(["_id", "name", "price", "duration", "category"], { error: PARAM })
    .default("_id"),
  order: z.enum(["asc", "desc"], { error: PARAM }).default("asc"),
});
