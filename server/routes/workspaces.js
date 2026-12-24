import { Router } from "express";
import { nanoid, customAlphabet } from "nanoid";
import { get, all, run, tx } from "../db/index.js";
import { requireAuth, requireMember } from "../middleware/auth.js";
import { ah } from "../lib/asyncHandler.js";

const inviteCode = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 7);
const router = Router();

async function membersOf(workspaceId) {
  return all(
    `SELECT u.id, u.name, u.email, m.ownership_pct as ownershipPct, m.color_index as colorIndex, m.joined_at as joinedAt
     FROM memberships m JOIN users u ON u.id = m.user_id
     WHERE m.workspace_id = ? ORDER BY m.joined_at ASC`,
    [workspaceId]
  );
}

router.post(
  "/",
  requireAuth,
  ah(async (req, res) => {
    const { name, ownershipPct } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: "Give your workspace a name." });

    const id = nanoid();
    const now = new Date().toISOString();
    const code = inviteCode();

    await tx([
      {
        sql: "INSERT INTO workspaces (id, name, invite_code, created_by, created_at) VALUES (?,?,?,?,?)",
        args: [id, name.trim(), code, req.user.id, now],
      },
      {
        sql: "INSERT INTO memberships (id, workspace_id, user_id, ownership_pct, color_index, joined_at) VALUES (?,?,?,?,?,?)",
        args: [nanoid(), id, req.user.id, ownershipPct ?? null, 0, now],
      },
    ]);

    res.json({ id, name: name.trim(), inviteCode: code, members: await membersOf(id) });
  })
);

router.post(
  "/join",
  requireAuth,
  ah(async (req, res) => {
    const { inviteCode: code, ownershipPct } = req.body;
    const workspace = await get("SELECT * FROM workspaces WHERE invite_code = ?", [(code || "").toUpperCase().trim()]);
    if (!workspace) return res.status(404).json({ error: "No workspace found with that invite code." });

    const already = await get("SELECT 1 FROM memberships WHERE workspace_id = ? AND user_id = ?", [
      workspace.id,
      req.user.id,
    ]);
    if (already) return res.status(409).json({ error: "You're already a member of this workspace." });

    const countRow = await get("SELECT COUNT(*) as n FROM memberships WHERE workspace_id = ?", [workspace.id]);
    await run(
      "INSERT INTO memberships (id, workspace_id, user_id, ownership_pct, color_index, joined_at) VALUES (?,?,?,?,?,?)",
      [nanoid(), workspace.id, req.user.id, ownershipPct ?? null, Number(countRow.n) % 8, new Date().toISOString()]
    );

    res.json({ id: workspace.id, name: workspace.name, inviteCode: workspace.invite_code, members: await membersOf(workspace.id) });
  })
);

router.get(
  "/:workspaceId",
  requireAuth,
  requireMember,
  ah(async (req, res) => {
    const workspace = await get("SELECT * FROM workspaces WHERE id = ?", [req.params.workspaceId]);
    res.json({
      id: workspace.id,
      name: workspace.name,
      inviteCode: workspace.invite_code,
      members: await membersOf(workspace.id),
    });
  })
);

router.patch(
  "/:workspaceId",
  requireAuth,
  requireMember,
  ah(async (req, res) => {
    const { name } = req.body;
    if (name?.trim()) {
      await run("UPDATE workspaces SET name = ? WHERE id = ?", [name.trim(), req.params.workspaceId]);
    }
    const workspace = await get("SELECT * FROM workspaces WHERE id = ?", [req.params.workspaceId]);
    res.json({ id: workspace.id, name: workspace.name, inviteCode: workspace.invite_code });
  })
);

router.patch(
  "/:workspaceId/members/:userId",
  requireAuth,
  requireMember,
  ah(async (req, res) => {
    const { ownershipPct } = req.body;
    const target = await get("SELECT * FROM memberships WHERE workspace_id = ? AND user_id = ?", [
      req.params.workspaceId,
      req.params.userId,
    ]);
    if (!target) return res.status(404).json({ error: "That member isn't in this workspace." });

    await run("UPDATE memberships SET ownership_pct = ? WHERE id = ?", [
      ownershipPct === "" || ownershipPct == null ? null : Number(ownershipPct),
      target.id,
    ]);
    res.json({ members: await membersOf(req.params.workspaceId) });
  })
);

router.delete(
  "/:workspaceId/members/:userId",
  requireAuth,
  requireMember,
  ah(async (req, res) => {
    const hasTx = await get("SELECT 1 FROM transactions WHERE workspace_id = ? AND member_user_id = ? LIMIT 1", [
      req.params.workspaceId,
      req.params.userId,
    ]);
    if (hasTx && req.query.force !== "1") {
      return res.status(409).json({ error: "This founder has logged transactions. Remove anyway?", needsForce: true });
    }
    await run("DELETE FROM memberships WHERE workspace_id = ? AND user_id = ?", [req.params.workspaceId, req.params.userId]);
    res.json({ members: await membersOf(req.params.workspaceId) });
  })
);

export default router;
