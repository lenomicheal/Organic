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
  server.listen(port, () => {
    console.log(`API running at http://localhost:${port}`);
  });
}

startServer().catch(console.error);