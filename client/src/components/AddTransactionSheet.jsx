import { useRef, useState } from "react";
import { Camera, Receipt, X } from "lucide-react";
import Sheet from "./Sheet";
import { Field, TextInput, Select, Button, SegmentedControl } from "./Field";
import { useWorkspace, EXPENSE_CATEGORIES } from "../context/WorkspaceContext";
import { useToast } from "./Toast";
import { todayISO } from "../lib/format";

const TYPES = [
  { value: "contribution", label: "Contribution" },
  { value: "withdrawal", label: "Withdrawal" },
  { value: "expense", label: "Expense" },
];

export default function AddTransactionSheet({ open, onClose, defaultType }) {
  const { members, addTransaction } = useWorkspace();
  const toast = useToast();
  const fileRef = useRef(null);

  const [type, setType] = useState(defaultType || "contribution");
  const [memberUserId, setMemberUserId] = useState(members[0]?.id || "");
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [recurring, setRecurring] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function reset() {
    setType(defaultType || "contribution");
    setMemberUserId(members[0]?.id || "");
    setCategory(EXPENSE_CATEGORIES[0]);
    setAmount("");
    setDate(todayISO());
    setNote("");
    setRecurring(false);
    setReceipt(null);
    setPreview(null);
    setError("");
  }

  function close() {
    reset();
    onClose();
  }

  function onFile(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setReceipt(f);
    setPreview(URL.createObjectURL(f));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    if (!amount || Number(amount) <= 0) return setError("Enter an amount greater than 0.");
    if (type !== "expense" && !memberUserId) return setError("Select who this is for.");
    setSaving(true);
    try {
      await addTransaction({
        type,
        memberUserId: type === "expense" ? undefined : memberUserId,
        category: type === "expense" ? category : undefined,
        amount,
        date,
        note,
        recurring,
        receipt: receipt || undefined,
      });
      toast("Entry added", "success");
      close();
    } catch (e2) {
      setError(e2?.response?.data?.error || "Couldn't save that entry.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet open={open} onClose={close} title="Log a transaction">
      <form onSubmit={onSubmit}>
        <Field label="Type">
          <SegmentedControl options={TYPES} value={type} onChange={setType} className="w-full" />
        </Field>

        {type !== "expense" ? (
          <Field label="Founder">
            <Select value={memberUserId} onChange={(e) => setMemberUserId(e.target.value)} required>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          </Field>
        ) : (
          <Field label="Category">
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Amount (₹)">
            <TextInput
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              required
            />
          </Field>
          <Field label="Date">
            <TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </Field>
        </div>

        <Field label="Note">
          <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. March office rent" />
        </Field>

        {type === "expense" && (
          <label className="flex items-center gap-2 mb-4 text-sm text-muted cursor-pointer select-none">
            <input
              type="checkbox"
              checked={recurring}
              onChange={(e) => setRecurring(e.target.checked)}
              className="w-4 h-4 rounded accent-accent"
            />
            This is a recurring expense (rent, salaries, subscriptions…)
          </label>
        )}

        <Field label="Receipt (optional)">
          {preview ? (
            <div className="relative inline-block">
              <img src={preview} alt="Receipt preview" className="w-28 h-28 object-cover rounded-lg border border-border" />
              <button
                type="button"
                onClick={() => {
                  setReceipt(null);
                  setPreview(null);
                }}
                className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-bad text-white flex items-center justify-center shadow-soft"
                aria-label="Remove receipt"
              >
                <X size={13} />
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex-1 flex flex-col items-center justify-center gap-1.5 border border-dashed border-border rounded-lg py-4 text-muted hover:border-accent hover:text-accent transition-colors"
              >
                <Receipt size={18} />
                <span className="text-xs font-medium">Upload photo</span>
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.setAttribute("capture", "environment") || fileRef.current?.click()}
                className="flex-1 flex flex-col items-center justify-center gap-1.5 border border-dashed border-border rounded-lg py-4 text-muted hover:border-accent hover:text-accent transition-colors sm:hidden"
              >
                <Camera size={18} />
                <span className="text-xs font-medium">Take photo</span>
              </button>
            </div>
          )}
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
        </Field>

        {error && <p className="text-bad text-sm mb-3">{error}</p>}

        <Button type="submit" size="lg" className="w-full" disabled={saving}>
          {saving ? "Saving…" : "Add entry"}
        </Button>
      </form>
    </Sheet>
  );
}
