import jwt from "jsonwebtoken";
import db from "../db/index.js";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";

export function signToken(userId) {
  return jwt.sign({ uid: userId }, JWT_SECRET, { expiresIn: "30d" });
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Not signed in." });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db.prepare("SELECT id, name, email FROM users WHERE id = ?").get(payload.uid);
    if (!user) return res.status(401).json({ error: "Session no longer valid." });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: "Session expired. Please sign in again." });
  }
}

// Confirms req.user belongs to the workspace in req.params.workspaceId, attaches req.membership
export function requireMember(req, res, next) {
  const membership = db
    .prepare("SELECT * FROM memberships WHERE workspace_id = ? AND user_id = ?")
    .get(req.params.workspaceId, req.user.id);
  if (!membership) return res.status(403).json({ error: "You're not a member of this workspace." });
  req.membership = membership;
  next();
}
