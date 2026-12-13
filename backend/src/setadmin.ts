import "dotenv/config";
import { hash } from "bcryptjs";
import { sequelize } from "./config/database";
import { AdminUser, type AdminRole } from "./models/AdminUser";

async function createUser(
  username: string | undefined,
  password: string | undefined,
  role: AdminRole
) {
  if (!username || !password) {
    throw new Error(`Missing seed credentials for ${role}`);
  }

  const passwordHash = await hash(password, 12);

  await AdminUser.findOrCreate({
    where: { username },
    defaults: { username, passwordHash, role },
  });
}

async function seed() {
  await sequelize.authenticate();

  await createUser(
    process.env.ADMIN_USERNAME,
    process.env.ADMIN_PASSWORD,
    "admin"
  );

  await createUser(
    process.env.STAFF_USERNAME,
    process.env.STAFF_PASSWORD,
    "staff"
  );

  console.log("Admin and staff users created or already exist.");
}

seed()
  .catch(console.error)
  .finally(() => sequelize.close());