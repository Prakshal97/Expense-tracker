import { TrendingUp, TrendingDown, Receipt, Wallet, AlertTriangle } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { money, fmtDate } from "../lib/format";
import { fileUrl } from "../lib/api";
import { CashFlowChart, CategoryDonut } from "../components/Charts";
import Avatar from "../components/Avatar";
import EmptyState from "../components/EmptyState";

export default function Dashboard() {
  const { workspace, members, transactions, calc, loading } = useWorkspace();

  if (loading) return <PageSkeleton />;

  const recent = transactions.slice(0, 6);

  return (
    <div className="space-y-6 rise-in">
      <div>
        <h1 className="font-display text-2xl font-semibold">{workspace?.name}</h1>
        <p className="text-muted text-sm mt-0.5">Here's where things stand right now.</p>
      </div>

      {!calc.ownershipComplete && members.length > 0 && (
        <div className="flex items-start gap-2.5 bg-warn/10 border border-warn/30 text-sm rounded-xl px-4 py-3">
          <AlertTriangle size={16} className="text-warn shrink-0 mt-0.5" />
          <span>
            Ownership adds up to <b className="tabular">{calc.ownershipTotal}%</b>, not 100%. Set it under{" "}
            <span className="font-medium">Founders</span> so the exit snapshot is accurate.
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatTile label="Cash in account" value={money(calc.cashRemaining)} tone={calc.cashRemaining < 0 ? "bad" : "accent"} big />
        <StatTile label="Client payments" value={money(calc.totalPayments)} tone="good" icon={Wallet} />
        <StatTile label="Total contributed" value={money(calc.totalContributed)} tone="good" icon={TrendingUp} />
        <StatTile label="Total withdrawn" value={money(calc.totalWithdrawn)} tone="bad" icon={TrendingDown} />
        <StatTile label="Total expenses" value={money(calc.totalExpenses)} tone="warn" icon={Receipt} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-surface border border-border rounded-2xl p-5 shadow-card">
          <h3 className="font-display font-semibold mb-3">Cash position over time</h3>
          {transactions.length ? <CashFlowChart transactions={transactions} /> : <EmptyState compact text="No transactions yet." />}
        </div>
        <div className="bg-surface border border-border rounded-2xl p-5 shadow-card">
          <h3 className="font-display font-semibold mb-4">Expenses by category</h3>
          {Object.keys(calc.byCategory).length ? (
            <CategoryDonut byCategory={calc.byCategory} />
          ) : (
            <EmptyState compact text="No expenses logged yet." />
          )}
        </div>
      </div>

      {Object.keys(calc.byClient).length > 0 && (
        <div className="bg-surface border border-border rounded-2xl p-5 shadow-card">
          <h3 className="font-display font-semibold mb-4">Revenue by client</h3>
          <CategoryDonut byCategory={calc.byClient} />
        </div>
      )}

      <div>
        <h3 className="font-display font-semibold mb-3">Capital position by founder</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {members.map((m, i) => {
            const row = calc.byMember[m.id];
            const maxVal = Math.max(1, calc.totalContributed, calc.totalWithdrawn);
            return (
              <div key={m.id} className="bg-surface border border-border rounded-2xl p-5 shadow-card">
                <div className="flex items-center gap-2.5 mb-4">
                  <Avatar name={m.name} index={i} />
                  <div>
                    <div className="font-semibold text-sm">{m.name}</div>
                    <div className="text-xs text-muted">{m.ownershipPct != null ? `${m.ownershipPct}% ownership` : "Ownership not set"}</div>
                  </div>
                </div>
                <BarRow label="Contributed" value={row.contributed} max={maxVal} color="var(--chart-accent)" />
                <BarRow label="Withdrawn" value={row.withdrawn} max={maxVal} color="rgb(var(--bad))" />
                <div className="flex items-center justify-between pt-3 mt-1 border-t border-dashed border-border">
                  <span className="text-xs text-muted">Net capital position</span>
                  <span className={`tabular font-mono font-semibold ${row.netCapital < 0 ? "text-bad" : "text-ink"}`}>
                    {money(row.netCapital)}
                  </span>
                </div>
              </div>
            );
          })}
          {members.length === 0 && <EmptyState text="Add your co-founders to start tracking capital positions." />}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display font-semibold">Recent activity</h3>
        </div>
        <div className="bg-surface border border-border rounded-2xl divide-y divide-border shadow-card overflow-hidden">
          {recent.length === 0 && <EmptyState text="Nothing logged yet — tap Add entry to get started." />}
          {recent.map((t) => (
            <ActivityRow key={t.id} t={t} members={members} />
          ))}
        </div>
      </div>
    </div>
  );
}

function StatTile({ label, value, tone, icon: Icon, big }) {
  const toneClass = { accent: "text-accent", good: "text-good", bad: "text-bad", warn: "text-warn" }[tone] || "text-ink";
  return (
    <div className="bg-surface border border-border rounded-2xl p-4 shadow-card">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-muted">{label}</span>
        {Icon && <Icon size={14} className={toneClass} />}
      </div>
      <div className={`tabular font-mono font-semibold ${big ? "text-xl" : "text-lg"} ${toneClass}`}>{value}</div>
    </div>
  );
}

function BarRow({ label, value, max, color }) {
  return (
    <div className="mb-3">
      <div className="flex items-center justify-between text-xs text-muted mb-1">
        <span>{label}</span>
        <span className="tabular">{money(value)}</span>
      </div>
      <div className="h-1.5 rounded-full bg-surface2 overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: color }} />
      </div>
    </div>
  );
}

function ActivityRow({ t, members }) {
  const who =
    t.type === "expense"
      ? t.category
      : t.type === "payment"
      ? t.clientName
      : members.find((m) => m.id === t.memberUserId)?.name || "Removed founder";
  const sign = t.type === "contribution" || t.type === "payment" ? "+" : "\u2212";
  const color =
    t.type === "contribution" || t.type === "payment" ? "text-good" : t.type === "withdrawal" ? "text-bad" : "text-warn";
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      {t.receiptUrl && !/\.pdf($|\?)/i.test(t.receiptUrl) ? (
        <img src={fileUrl(t.receiptUrl)} alt="" className="w-9 h-9 rounded-lg object-cover border border-border shrink-0" />
      ) : (
        <div className="w-9 h-9 rounded-lg bg-surface2 flex items-center justify-center shrink-0 text-muted">
          <Receipt size={15} />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate">{t.note || who}</div>
        <div className="text-xs text-muted">
          {who} • {fmtDate(t.date)}
        </div>
      </div>
      <div className={`tabular font-mono text-sm font-semibold shrink-0 ${color}`}>
        {sign} {money(t.amount)}
      </div>
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-7 w-48 bg-surface2 rounded-lg" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-24 bg-surface2 rounded-2xl" />
        ))}
      </div>
      <div className="h-64 bg-surface2 rounded-2xl" />
    </div>
  );
}
