import type { Request, Response, NextFunction } from "express";

export type DemoRole = "admin" | "staff";

function getRole(username: string, password: string): DemoRole | null {
  if (
    username === process.env.ADMIN_USERNAME &&
    password === process.env.ADMIN_PASSWORD
  ) {
    return "admin";
  }

  if (
    username === process.env.STAFF_USERNAME &&
    password === process.env.STAFF_PASSWORD
  ) {
    return "staff";
  }

  return null;
}

export function requireBasicLogin(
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
    const role = getRole(username, password);

    if (!role) {
      return res.status(401).json({ message: "Incorrect username or password" });
    }

    res.locals.admin = { username, role };
    next();
  } catch {
    return res.status(401).json({ message: "Invalid login" });
  }
}

export function allowRoles(...roles: DemoRole[]) {
  return (_req: Request, res: Response, next: NextFunction) => {
    if (!roles.includes(res.locals.admin?.role)) {
      return res.status(403).json({ message: "You do not have permission" });
    }

    next();
  };
}