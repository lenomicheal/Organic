import type { Request, Response, NextFunction } from "express";
import { compare } from "bcryptjs";
import { AdminUser, type AdminRole } from "../models/adminuser";

export async function verifyAdminCredentials(username: string, password: string) {
  const user = await AdminUser.findOne({ where: { username } });

  if (!user || !(await compare(password, user.passwordHash))) {
    return null;
  }

  return {
    id: user.id,
    username: user.username,
    role: user.role,
  };
}

export async function requireBasicLogin(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;

  if (!header?.startsWith("Basic ")) {
    return res.status(401).json({ message: "Login required" });
  }

  try {
    const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
    const separator = decoded.indexOf(":");

    if (separator < 0) {
      return res.status(401).json({ message: "Invalid login" });
    }

    const username = decoded.slice(0, separator);
    const password = decoded.slice(separator + 1);
    const admin = await verifyAdminCredentials(username, password);

    if (!admin) {
      return res.status(401).json({ message: "Incorrect username or password" });
    }

    res.locals.admin = admin;

    next();
  } catch (error) {
    next(error);
  }
}

export function allowRoles(...roles: AdminRole[]) {
  return (_req: Request, res: Response, next: NextFunction) => {
    if (!roles.includes(res.locals.admin?.role)) {
      return res.status(403).json({ message: "You do not have permission" });
    }

    next();
  };
}