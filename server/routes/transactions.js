import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { nanoid } from "nanoid";
import { fileURLToPath } from "url";
import db from "../db/index.js";
import { requireAuth, requireMember } from "../middleware/auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsRoot = path.join(__dirname, "..", "uploads");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(uploadsRoot, req.params.workspaceId);
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    cb(null, `${Date.now()}-${nanoid(8)}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error("Receipts must be an image (JPEG, PNG, WebP or GIF)."));
  },
});

const router = Router({ mergeParams: true });

function rowToTx(t) {
  return {
    id: t.id,
    type: t.type,
    memberUserId: t.member_user_id,
    category: t.category,
    amount: t.amount,
    date: t.date,
    note: t.note,
    receiptUrl: t.receipt_path ? `/uploads/${t.workspace_id}/${t.receipt_path}` : null,
    recurring: !!t.recurring,
    createdBy: t.created_by,
    createdAt: t.created_at,
  };
}

router.get("/", requireAuth, requireMember, (req, res) => {
  const rows = db
    .prepare("SELECT * FROM transactions WHERE workspace_id = ? ORDER BY date DESC, created_at DESC")
    .all(req.params.workspaceId);
  res.json({ transactions: rows.map(rowToTx) });
});

router.post("/", requireAuth, requireMember, (req, res, next) => {
  upload.single("receipt")(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    next();
  });
}, (req, res) => {
  const { type, memberUserId, category, amount, date, note, recurring } = req.body;
  const amt = Number(amount);

  if (!["contribution", "withdrawal", "expense"].includes(type)) {
    return res.status(400).json({ error: "Invalid transaction type." });
  }
  if (!amt || amt <= 0) return res.status(400).json({ error: "Enter an amount greater than 0." });
  if (!date) return res.status(400).json({ error: "A date is required." });
  if (type !== "expense" && !memberUserId) {
    return res.status(400).json({ error: "A founder must be selected for a contribution or withdrawal." });
  }

  const id = nanoid();
  db.prepare(
    `INSERT INTO transactions
      (id, workspace_id, type, member_user_id, category, amount, date, note, receipt_path, recurring, created_by, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
  ).run(
    id,
    req.params.workspaceId,
    type,
    type === "expense" ? null : memberUserId,
    type === "expense" ? category || "Other" : null,
    amt,
    date,
    note || null,
    req.file ? req.file.filename : null,
    recurring === "true" || recurring === true ? 1 : 0,
    req.user.id,
    new Date().toISOString()
  );
  const row = db.prepare("SELECT * FROM transactions WHERE id = ?").get(id);
  res.json({ transaction: rowToTx(row) });
});

router.delete("/:txId", requireAuth, requireMember, (req, res) => {
  const row = db
    .prepare("SELECT * FROM transactions WHERE id = ? AND workspace_id = ?")
    .get(req.params.txId, req.params.workspaceId);
  if (!row) return res.status(404).json({ error: "Entry not found." });
  if (row.receipt_path) {
    const filePath = path.join(uploadsRoot, req.params.workspaceId, row.receipt_path);
    fs.unlink(filePath, () => {});
  }
  db.prepare("DELETE FROM transactions WHERE id = ?").run(row.id);
  res.json({ ok: true });
});

export default router;
