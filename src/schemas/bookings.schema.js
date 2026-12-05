import { z } from "zod";

// Un solo texto para faltantes e inválidos: el mismo mensaje de antes de Zod
const INVALID = "Campos faltantes o inválidos";

const text = z
  .string({ error: INVALID })
  .refine((value) => value.trim() !== "", { error: INVALID });

// id y services del body se descartan: los servicios se agregan por su ruta
export const createBookingSchema = z.object({
  clientName: text,
  clientEmail: text,
  date: text,
  time: text,
  // Opcional: si no viene, el service pone "pending"
  status: text.optional(),
});

// Formato de ObjectId sin importar mongoose: el esquema no depende de la persistencia
const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, { error: "Parámetros inválidos" });

export const bookingServiceParamsSchema = z.object({
  bid: objectId,
  sid: objectId,
});
