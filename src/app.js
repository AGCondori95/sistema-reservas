// Primero la config: si falta una variable de entorno, la app termina acá
import { config } from "./config/env.config.js";
import ServiceManager from "./managers/ServiceManager.js";

// URL relativa a este archivo: funciona sin importar desde dónde se corra node
const manager = new ServiceManager(
  new URL("./data/services.json", import.meta.url),
);

console.log(`Entorno: ${config.nodeEnv}\n`);

console.log("--- getServices ---");
console.log(await manager.getServices());

console.log("\n--- getServiceById(1) ---");
console.log(await manager.getServiceById(1));

console.log("\n--- getServiceById(99) (no existe) ---");
console.log(await manager.getServiceById(99));

console.log(
  "\n--- addService (trae un id que se ignora, price 0 y available false) ---",
);
const created = await manager.addService({
  id: 999,
  name: "Consulta inicial",
  description: "Primera consulta de evaluación",
  duration: 20,
  price: 0,
  category: "General",
  available: false,
});
console.log(created);

console.log("\n--- addService incompleto ---");
try {
  await manager.addService({ name: "Incompleto" });
} catch (error) {
  console.log(`Error: ${error.message}`);
}

console.log(`\n--- updateService(${created.id}) (intenta cambiar el id) ---`);
console.log(
  await manager.updateService(created.id, {
    id: 500,
    price: 1500,
    available: true,
  }),
);

console.log("\n--- updateService(99) (no existe) ---");
console.log(await manager.updateService(99, { price: 1 }));

console.log(`\n--- deleteService(${created.id}) ---`);
console.log(await manager.deleteService(created.id));

console.log("\n--- deleteService(99) (no existe) ---");
console.log(await manager.deleteService(99));

console.log("\n--- getServices final ---");
console.log(await manager.getServices());
