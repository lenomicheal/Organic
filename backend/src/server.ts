import "dotenv/config";
import { createServer } from "node:http";
import app from "./app";
import { sequelize } from "./config/database";
import { initializeRealtime } from "./realtime";

const port = Number(process.env.PORT);

async function startServer() {
  await sequelize.authenticate();
  console.log("Connected to PostgreSQL");

  const server = createServer(app);
  initializeRealtime(server);
  server.listen(port, "0.0.0.0", () => {
    console.log(`API listening on 0.0.0.0:${port}`);
  });
}

startServer().catch(console.error);