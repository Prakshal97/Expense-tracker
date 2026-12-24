import { Router } from "express";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import { get, all, run } from "../db/index.js";
import { signToken, requireAuth } from "../middleware/auth.js";
import { ah } from "../lib/asyncHandler.js";

const router = Router();

function publicUser(u) {
  return { id: u.id, name: u.name, email: u.email };
}

router.post(
  "/signup",
  ah(async (req, res) => {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
      return res.status(400).json({ error: "Name, email and a password of at least 6 characters are required." });
    }
    const cleanEmail = email.toLowerCase().trim();
    const existing = await get("SELECT id FROM users WHERE email = ?", [cleanEmail]);
    if (existing) return res.status(409).json({ error: "An account with that email already exists." });

    const id = nanoid();
    const hash = bcrypt.hashSync(password, 10);
    await run("INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?,?,?,?,?)", [
      id,
      name.trim(),
      cleanEmail,
      hash,
      new Date().toISOString(),
    ]);
    const user = await get("SELECT * FROM users WHERE id = ?", [id]);
    res.json({ token: signToken(id), user: publicUser(user) });
  })
);

router.post(
  "/login",
  ah(async (req, res) => {
    const { email, password } = req.body;
    const user = await get("SELECT * FROM users WHERE email = ?", [(email || "").toLowerCase().trim()]);
    if (!user || !bcrypt.compareSync(password || "", user.password_hash)) {
      return res.status(401).json({ error: "Incorrect email or password." });
    }
    res.json({ token: signToken(user.id), user: publicUser(user) });
  })
);

router.get(
  "/me",
  requireAuth,
  ah(async (req, res) => {
    const workspaces = await all(
      `SELECT w.id, w.name, w.invite_code as inviteCode, m.ownership_pct as ownershipPct
       FROM workspaces w JOIN memberships m ON m.workspace_id = w.id
       WHERE m.user_id = ? ORDER BY w.created_at ASC`,
      [req.user.id]
    );
    res.json({ user: req.user, workspaces });
  })
);

export default router;
