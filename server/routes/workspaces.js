import { Router } from "express";
import { nanoid, customAlphabet } from "nanoid";
import db from "../db/index.js";
import { requireAuth, requireMember } from "../middleware/auth.js";

const inviteCode = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 7);
const router = Router();

function membersOf(workspaceId) {
  return db
    .prepare(
      `SELECT u.id, u.name, u.email, m.ownership_pct as ownershipPct, m.color_index as colorIndex, m.joined_at as joinedAt
       FROM memberships m JOIN users u ON u.id = m.user_id
       WHERE m.workspace_id = ? ORDER BY m.joined_at ASC`
    )
    .all(workspaceId);
}

router.post("/", requireAuth, (req, res) => {
  const { name, ownershipPct } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: "Give your workspace a name." });

  const id = nanoid();
  const now = new Date().toISOString();
  const code = inviteCode();

  const tx = db.transaction(() => {
    db.prepare("INSERT INTO workspaces (id, name, invite_code, created_by, created_at) VALUES (?,?,?,?,?)").run(
      id,
      name.trim(),
      code,
      req.user.id,
      now
    );
    db.prepare(
      "INSERT INTO memberships (id, workspace_id, user_id, ownership_pct, color_index, joined_at) VALUES (?,?,?,?,?,?)"
    ).run(nanoid(), id, req.user.id, ownershipPct ?? null, 0, now);
  });
  tx();

  res.json({ id, name: name.trim(), inviteCode: code, members: membersOf(id) });
});

router.post("/join", requireAuth, (req, res) => {
  const { inviteCode: code, ownershipPct } = req.body;
  const workspace = db.prepare("SELECT * FROM workspaces WHERE invite_code = ?").get((code || "").toUpperCase().trim());
  if (!workspace) return res.status(404).json({ error: "No workspace found with that invite code." });

  const already = db
    .prepare("SELECT 1 FROM memberships WHERE workspace_id = ? AND user_id = ?")
    .get(workspace.id, req.user.id);
  if (already) return res.status(409).json({ error: "You're already a member of this workspace." });

  const count = db.prepare("SELECT COUNT(*) as n FROM memberships WHERE workspace_id = ?").get(workspace.id).n;
  db.prepare(
    "INSERT INTO memberships (id, workspace_id, user_id, ownership_pct, color_index, joined_at) VALUES (?,?,?,?,?,?)"
  ).run(nanoid(), workspace.id, req.user.id, ownershipPct ?? null, count % 8, new Date().toISOString());

  res.json({ id: workspace.id, name: workspace.name, inviteCode: workspace.invite_code, members: membersOf(workspace.id) });
});

router.get("/:workspaceId", requireAuth, requireMember, (req, res) => {
  const workspace = db.prepare("SELECT * FROM workspaces WHERE id = ?").get(req.params.workspaceId);
  res.json({
    id: workspace.id,
    name: workspace.name,
    inviteCode: workspace.invite_code,
    members: membersOf(workspace.id),
  });
});

router.patch("/:workspaceId", requireAuth, requireMember, (req, res) => {
  const { name } = req.body;
  if (name?.trim()) {
    db.prepare("UPDATE workspaces SET name = ? WHERE id = ?").run(name.trim(), req.params.workspaceId);
  }
  const workspace = db.prepare("SELECT * FROM workspaces WHERE id = ?").get(req.params.workspaceId);
  res.json({ id: workspace.id, name: workspace.name, inviteCode: workspace.invite_code });
});

router.patch("/:workspaceId/members/:userId", requireAuth, requireMember, (req, res) => {
  const { ownershipPct } = req.body;
  const target = db
    .prepare("SELECT * FROM memberships WHERE workspace_id = ? AND user_id = ?")
    .get(req.params.workspaceId, req.params.userId);
  if (!target) return res.status(404).json({ error: "That member isn't in this workspace." });

  db.prepare("UPDATE memberships SET ownership_pct = ? WHERE id = ?").run(
    ownershipPct === "" || ownershipPct == null ? null : Number(ownershipPct),
    target.id
  );
  res.json({ members: membersOf(req.params.workspaceId) });
});

router.delete("/:workspaceId/members/:userId", requireAuth, requireMember, (req, res) => {
  const hasTx = db
    .prepare("SELECT 1 FROM transactions WHERE workspace_id = ? AND member_user_id = ? LIMIT 1")
    .get(req.params.workspaceId, req.params.userId);
  if (hasTx && req.query.force !== "1") {
    return res.status(409).json({ error: "This founder has logged transactions. Remove anyway?", needsForce: true });
  }
  db.prepare("DELETE FROM memberships WHERE workspace_id = ? AND user_id = ?").run(
    req.params.workspaceId,
    req.params.userId
  );
  res.json({ members: membersOf(req.params.workspaceId) });
});

export default router;
