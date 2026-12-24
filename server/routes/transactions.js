import { Router } from "express";
import multer from "multer";
import { nanoid } from "nanoid";
import { get, all, run } from "../db/index.js";
import { requireAuth, requireMember } from "../middleware/auth.js";
import { ah } from "../lib/asyncHandler.js";
import { uploadReceipt, deleteReceipt, cloudinaryConfigured } from "../lib/cloudinary.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype) || file.mimetype === "application/pdf") cb(null, true);
    else cb(new Error("Attachments must be an image (JPEG, PNG, WebP, GIF) or a PDF."));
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
    receiptUrl: t.receipt_url || null,
    receiptResourceType: t.receipt_resource_type || "image",
    clientName: t.client_name || null,
    invoiceNumber: t.invoice_number || null,
    recurring: !!t.recurring,
    createdBy: t.created_by,
    createdAt: t.created_at,
  };
}

router.get(
  "/",
  requireAuth,
  requireMember,
  ah(async (req, res) => {
    const rows = await all("SELECT * FROM transactions WHERE workspace_id = ? ORDER BY date DESC, created_at DESC", [
      req.params.workspaceId,
    ]);
    res.json({ transactions: rows.map(rowToTx) });
  })
);

router.post(
  "/",
  requireAuth,
  requireMember,
  (req, res, next) => {
    upload.single("receipt")(req, res, (err) => {
      if (err) return res.status(400).json({ error: err.message });
      next();
    });
  },
  ah(async (req, res) => {
    const { type, memberUserId, category, amount, date, note, recurring, clientName, invoiceNumber } = req.body;
    const amt = Number(amount);
    const unattributed = type === "expense" || type === "payment";

    if (!["contribution", "withdrawal", "expense", "payment"].includes(type)) {
      return res.status(400).json({ error: "Invalid transaction type." });
    }
    if (!amt || amt <= 0) return res.status(400).json({ error: "Enter an amount greater than 0." });
    if (!date) return res.status(400).json({ error: "A date is required." });
    if (!unattributed && !memberUserId) {
      return res.status(400).json({ error: "A founder must be selected for a contribution or withdrawal." });
    }
    if (type === "payment" && !String(clientName || "").trim()) {
      return res.status(400).json({ error: "Enter who the payment was received from." });
    }
    if (req.file && !cloudinaryConfigured) {
      return res.status(500).json({ error: "File uploads aren't configured on the server yet (missing Cloudinary keys)." });
    }

    let receiptUrl = null;
    let receiptPublicId = null;
    let receiptResourceType = "image";
    if (req.file) {
      try {
        const result = await uploadReceipt(req.file.buffer, req.params.workspaceId);
        receiptUrl = result.secure_url;
        receiptPublicId = result.public_id;
        receiptResourceType = result.resource_type || "image";
      } catch (uploadErr) {
        console.error("Cloudinary upload failed:", uploadErr);
        return res.status(502).json({ error: `Couldn't upload the attachment: ${uploadErr?.message || "upload service error"}` });
      }
    }

    const id = nanoid();
    await run(
      `INSERT INTO transactions
        (id, workspace_id, type, member_user_id, category, amount, date, note, receipt_url, receipt_public_id, receipt_resource_type, client_name, invoice_number, recurring, created_by, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        id,
        req.params.workspaceId,
        type,
        unattributed ? null : memberUserId,
        type === "expense" ? category || "Other" : null,
        amt,
        date,
        note || null,
        receiptUrl,
        receiptPublicId,
        receiptResourceType,
        type === "payment" ? clientName.trim() : null,
        type === "payment" ? invoiceNumber || null : null,
        recurring === "true" || recurring === true ? 1 : 0,
        req.user.id,
        new Date().toISOString(),
      ]
    );
    const row = await get("SELECT * FROM transactions WHERE id = ?", [id]);
    res.json({ transaction: rowToTx(row) });
  })
);

router.delete(
  "/:txId",
  requireAuth,
  requireMember,
  ah(async (req, res) => {
    const row = await get("SELECT * FROM transactions WHERE id = ? AND workspace_id = ?", [
      req.params.txId,
      req.params.workspaceId,
    ]);
    if (!row) return res.status(404).json({ error: "Entry not found." });
    if (row.receipt_public_id) await deleteReceipt(row.receipt_public_id, row.receipt_resource_type || "image");
    await run("DELETE FROM transactions WHERE id = ?", [row.id]);
    res.json({ ok: true });
  })
);

export default router;
