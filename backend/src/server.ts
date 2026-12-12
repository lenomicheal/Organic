import "dotenv/config";
import app from "./app";
import { sequelize } from "./config/database";


const port = Number(process.env.PORT);

async function startServer() {
  await sequelize.authenticate();
  console.log("Connected to PostgreSQL");

  app.listen(port, () => {
    console.log(`API running at http://localhost:${port}`);
  });
}

startServer().catch(console.error);