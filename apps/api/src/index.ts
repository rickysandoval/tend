import { config } from "./config.js";
import { buildServer } from "./server.js";

async function main() {
  const server = await buildServer();

  try {
    await server.listen({ port: config.port, host: config.host });
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
}

main();
