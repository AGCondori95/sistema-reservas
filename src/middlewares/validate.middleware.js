// Error con status: el middleware de errores de app.js lo responde con ese status y su mensaje
const httpError = (status, message) =>
  Object.assign(new Error(message), { status });

// Body ausente (Express 5 deja undefined), array o texto: se valida como {}
const isObject = (value) =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// Arma "texto: campo1, campo2" con los textos que define cada esquema
const buildMessage = (issues, input) => {
  // Un refine del objeto entero (path vacío) ya trae su mensaje completo
  const root = issues.find((issue) => issue.path.length === 0);
  if (root) return root.message;
  // Lo que falta tiene prioridad sobre el tipo inválido, como antes de Zod
  const first =
    issues.find((issue) => input[issue.path[0]] === undefined) ?? issues[0];
  const fields = issues
    .filter((issue) => issue.message === first.message)
    .map((issue) => issue.path[0]);
  return `${first.message}: ${[...new Set(fields)].join(", ")}`;
};

// Valida req[source] ("body", "query" o "params") antes de llegar al controller
export const validate =
  (schema, source = "body") =>
  (req, res, next) => {
    const input = isObject(req[source]) ? req[source] : {};
    const result = schema.safeParse(input);
    if (!result.success) {
      throw httpError(400, buildMessage(result.error.issues, input));
    }
    // Express 5: req.query es un getter de solo lectura; una propiedad propia lo
    // tapa y el controller recibe los datos ya convertidos y sin campos extra
    Object.defineProperty(req, source, {
      value: result.data,
      writable: true,
      configurable: true,
      enumerable: true,
    });
    next();
  };
