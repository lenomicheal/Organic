import type { Request, Response, NextFunction } from "express";
import { compare } from "bcryptjs";
import { verify } from "jsonwebtoken";
import { AdminUser, type AdminRole } from "../models/AdminUser";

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

export interface AdminSession {
  id: number;
  username: string;
  role: AdminRole;
}

export function verifyAdminToken(token: string): AdminSession | null {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is missing from .env");
  }

  try {
    const payload = verify(token, secret, { algorithms: ["HS256"] });
    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      typeof payload.username !== "string" ||
      (payload.role !== "admin" && payload.role !== "staff")
    ) {
      return null;
    }

    const id = Number(payload.sub);
    if (!Number.isInteger(id) || id <= 0) return null;

    return { id, username: payload.username, role: payload.role };
  } catch {
    return null;
  }
}

export async function requireBasicLogin(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;

  if (!header?.startsWith("Basic ")) {
    if (!header?.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Login required" });
    }

    const admin = verifyAdminToken(header.slice(7));
    if (!admin) {
      return res.status(401).json({ message: "Invalid or expired session" });
    }
    res.locals.admin = admin;
    return next();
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