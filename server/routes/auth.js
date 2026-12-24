import { Router } from "express";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import db from "../db/index.js";
import { signToken, requireAuth } from "../middleware/auth.js";

const router = Router();

function publicUser(u) {
  return { id: u.id, name: u.name, email: u.email };
}

router.post("/signup", (req, res) => {
  const { name, email, password } = req.body;
  if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
    return res.status(400).json({ error: "Name, email and a password of at least 6 characters are required." });
  }
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email.toLowerCase().trim());
  if (existing) return res.status(409).json({ error: "An account with that email already exists." });

  const id = nanoid();
  const hash = bcrypt.hashSync(password, 10);
  db.prepare("INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?,?,?,?,?)").run(
    id,
    name.trim(),
    email.toLowerCase().trim(),
    hash,
    new Date().toISOString()
  );
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  res.json({ token: signToken(id), user: publicUser(user) });
});

router.post("/login", (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get((email || "").toLowerCase().trim());
  if (!user || !bcrypt.compareSync(password || "", user.password_hash)) {
    return res.status(401).json({ error: "Incorrect email or password." });
  }
  res.json({ token: signToken(user.id), user: publicUser(user) });
});

router.get("/me", requireAuth, (req, res) => {
  const workspaces = db
    .prepare(
      `SELECT w.id, w.name, w.invite_code as inviteCode, m.ownership_pct as ownershipPct
       FROM workspaces w JOIN memberships m ON m.workspace_id = w.id
       WHERE m.user_id = ? ORDER BY w.created_at ASC`
    )
    .all(req.user.id);
  res.json({ user: req.user, workspaces });
});

export default router;
