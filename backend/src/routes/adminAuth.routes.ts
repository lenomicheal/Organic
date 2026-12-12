import { Router } from "express";
import { requireBasicLogin } from "../middleware/adminAuth";

const router = Router();

router.post("/login", requireBasicLogin, (_req, res) => {
  res.json({
    message: "Login successful",
    user: res.locals.admin,
  });
});

export default router;