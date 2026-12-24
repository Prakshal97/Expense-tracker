import { useMemo, useState } from "react";
import { Receipt, FileText, Trash2, Repeat, Search } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { money, fmtDate } from "../lib/format";
import { fileUrl } from "../lib/api";
import { SegmentedControl, TextInput } from "../components/Field";
import EmptyState from "../components/EmptyState";
import ReceiptLightbox from "../components/ReceiptLightbox";
import { useToast } from "../components/Toast";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "contribution", label: "Contributions" },
  { value: "withdrawal", label: "Withdrawals" },
  { value: "expense", label: "Expenses" },
  { value: "payment", label: "Payments" },
];

export default function Transactions() {
  const { transactions, members, deleteTransaction, loading } = useWorkspace();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [lightbox, setLightbox] = useState(null);
  const toast = useToast();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      if (filter !== "all" && t.type !== filter) return false;
      if (!q) return true;
      const who = t.type === "expense" ? t.category : t.type === "payment" ? t.clientName : members.find((m) => m.id === t.memberUserId)?.name;
      return (t.note || "").toLowerCase().includes(q) || (who || "").toLowerCase().includes(q);
    });
  }, [transactions, filter, search, members]);

  const grouped = useMemo(() => {
    const groups = {};
    filtered.forEach((t) => {
      groups[t.date] = groups[t.date] || [];
      groups[t.date].push(t);
    });
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  async function onDelete(id) {
    if (!confirm("Delete this entry? This can't be undone.")) return;
    try {
      await deleteTransaction(id);
      toast("Entry deleted");
    } catch {
      toast("Couldn't delete that entry", "error");
    }
  }

  if (loading) return null;

  return (
    <div className="space-y-5 rise-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display text-2xl font-semibold">Transactions</h1>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <SegmentedControl options={FILTERS} value={filter} onChange={setFilter} />
        <div className="relative flex-1 max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <TextInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search notes…" className="pl-9" />
        </div>
      </div>

      {grouped.length === 0 && <EmptyState text="No transactions match. Try a different filter or search term." />}

      <div className="space-y-5">
        {grouped.map(([date, items]) => (
          <div key={date}>
            <div className="text-xs font-semibold text-muted uppercase tracking-wide mb-2">{fmtDate(date)}</div>
            <div className="bg-surface border border-border rounded-2xl divide-y divide-border shadow-card overflow-hidden">
              {items.map((t) => (
                <Row key={t.id} t={t} members={members} onDelete={() => onDelete(t.id)} onView={() => setLightbox(t.receiptUrl)} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <ReceiptLightbox url={lightbox} onClose={() => setLightbox(null)} />
    </div>
  );
}

function Row({ t, members, onDelete, onView }) {
  const who =
    t.type === "expense"
      ? t.category
      : t.type === "payment"
      ? t.clientName + (t.invoiceNumber ? ` \u00b7 ${t.invoiceNumber}` : "")
      : members.find((m) => m.id === t.memberUserId)?.name || "Removed founder";
  const sign = t.type === "contribution" || t.type === "payment" ? "+" : "\u2212";
  const pillClass =
    t.type === "contribution" || t.type === "payment"
      ? "bg-good/10 text-good"
      : t.type === "withdrawal"
      ? "bg-bad/10 text-bad"
      : "bg-warn/10 text-warn";
  const amtClass =
    t.type === "contribution" || t.type === "payment" ? "text-good" : t.type === "withdrawal" ? "text-bad" : "text-warn";
  const isPdf = t.receiptResourceType === "raw" || /\.pdf($|\?)/i.test(t.receiptUrl || "");

  return (
    <div className="flex items-center gap-3 px-4 py-3 group">
      {t.receiptUrl ? (
        <button onClick={onView} className="shrink-0">
          {isPdf ? (
            <div className="w-10 h-10 rounded-lg bg-surface2 border border-border flex items-center justify-center text-muted">
              <FileText size={16} />
            </div>
          ) : (
            <img src={fileUrl(t.receiptUrl)} alt="Attachment" className="w-10 h-10 rounded-lg object-cover border border-border" />
          )}
        </button>
      ) : (
        <div className="w-10 h-10 rounded-lg bg-surface2 flex items-center justify-center shrink-0 text-muted">
          <Receipt size={16} />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className={`text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded ${pillClass}`}>{t.type}</span>
          {t.recurring ? <Repeat size={12} className="text-muted" /> : null}
        </div>
        <div className="text-sm font-medium truncate mt-0.5">{t.note || who}</div>
        <div className="text-xs text-muted truncate">{who}</div>
      </div>
      <div className={`tabular font-mono text-sm font-semibold shrink-0 ${amtClass}`}>
        {sign} {money(t.amount)}
      </div>
      <button
        onClick={onDelete}
        className="shrink-0 p-2 rounded-lg text-muted hover:text-bad hover:bg-bad/10 transition-colors opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
        aria-label="Delete entry"
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}
