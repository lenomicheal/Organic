import { Router } from "express";
import { sign } from "jsonwebtoken";
import { requireBasicLogin } from "../middleware/adminAuth";

const router = Router();

// Admin login route
router.post("/login", requireBasicLogin, (_req, res) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is missing from .env");
  }

  const admin = res.locals.admin;
  const token = sign(
    { role: admin.role, username: admin.username },
    secret,
    {
      subject: String(admin.id),
      expiresIn: "8h",
      algorithm: "HS256",
    }
  );

  res.json({
    message: "Login successful",
    user: admin,
    token,
  });
});

// Retrieve the current admin session
router.get("/session", requireBasicLogin, (_req, res) => {
  res.json({ user: res.locals.admin });
});

export default router;