import { CheckCircle2, AlertCircle } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { money } from "../lib/format";
import Avatar from "../components/Avatar";
import EmptyState from "../components/EmptyState";

export default function ExitSnapshot() {
  const { members, calc } = useWorkspace();

  const diff = Math.round((calc.exitTotalPayout - calc.cashRemaining) * 100) / 100;
  const consistent = Math.abs(diff) < 1 && calc.ownershipComplete;

  return (
    <div className="space-y-5 rise-in">
      <div>
        <h1 className="font-display text-2xl font-semibold">Exit snapshot</h1>
        <p className="text-muted text-sm mt-1 max-w-2xl leading-relaxed">
          If you split the business today, here's a reasonable starting point. Each founder's suggested payout is{" "}
          <b>
            (what they contributed − what they withdrew) + their ownership share of (client payments received − total
            expenses)
          </b>
          . This is one defensible method, not legal or tax advice — confirm the real split with your partnership
          agreement and an accountant.
        </p>
      </div>

      {members.length === 0 ? (
        <EmptyState text="Add founders to see an exit snapshot." />
      ) : (
        <>
          <div className="bg-surface border border-border rounded-2xl shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted uppercase tracking-wide">
                    <th className="px-4 py-3 font-medium">Founder</th>
                    <th className="px-4 py-3 font-medium text-right">Ownership</th>
                    <th className="px-4 py-3 font-medium text-right">Contributed</th>
                    <th className="px-4 py-3 font-medium text-right">Withdrawn</th>
                    <th className="px-4 py-3 font-medium text-right">Net capital</th>
                    <th className="px-4 py-3 font-medium text-right">Revenue share</th>
                    <th className="px-4 py-3 font-medium text-right">Expense share</th>
                    <th className="px-4 py-3 font-medium text-right">Suggested payout</th>
                  </tr>
                </thead>
                <tbody>
                  {calc.exitRows.map((row, i) => (
                    <tr key={row.member.id} className="border-b border-border last:border-0">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={row.member.name} index={i} size={28} />
                          <span className="font-medium">{row.member.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right tabular">{row.ownership != null ? `${row.ownership}%` : "—"}</td>
                      <td className="px-4 py-3 text-right tabular">{money(row.contributed)}</td>
                      <td className="px-4 py-3 text-right tabular">{money(row.withdrawn)}</td>
                      <td className="px-4 py-3 text-right tabular">{money(row.netCapital)}</td>
                      <td className="px-4 py-3 text-right tabular text-good">
                        {row.paymentShare != null ? `+${money(row.paymentShare)}` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right tabular text-muted">
                        {row.expenseShare != null ? `\u2212${money(row.expenseShare)}` : "—"}
                      </td>
                      <td
                        className={`px-4 py-3 text-right tabular font-mono font-semibold ${
                          row.payout == null ? "text-muted" : row.payout < 0 ? "text-bad" : "text-good"
                        }`}
                      >
                        {row.payout != null ? money(row.payout) : "set ownership %"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-surface2 font-semibold">
                    <td className="px-4 py-3">Total</td>
                    <td className="px-4 py-3" />
                    <td className="px-4 py-3 text-right tabular">{money(calc.totalContributed)}</td>
                    <td className="px-4 py-3 text-right tabular">{money(calc.totalWithdrawn)}</td>
                    <td className="px-4 py-3 text-right tabular">{money(calc.totalContributed - calc.totalWithdrawn)}</td>
                    <td className="px-4 py-3 text-right tabular">{`+${money(calc.totalPayments)}`}</td>
                    <td className="px-4 py-3 text-right tabular">{`\u2212${money(calc.totalExpenses)}`}</td>
                    <td className="px-4 py-3 text-right tabular font-mono">{money(calc.exitTotalPayout)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div
            className={`flex items-start gap-2.5 text-sm rounded-xl px-4 py-3 border ${
              consistent ? "bg-good/10 border-good/30" : "bg-warn/10 border-warn/30"
            }`}
          >
            {consistent ? (
              <CheckCircle2 size={16} className="text-good shrink-0 mt-0.5" />
            ) : (
              <AlertCircle size={16} className="text-warn shrink-0 mt-0.5" />
            )}
            {consistent ? (
              <span>
                Suggested payouts total <b className="tabular">{money(calc.exitTotalPayout)}</b>, matching the cash
                remaining in the account.
              </span>
            ) : !calc.ownershipComplete ? (
              <span>Set every founder's ownership % on the Founders tab to get an accurate snapshot.</span>
            ) : (
              <span>
                Suggested payouts total <b className="tabular">{money(calc.exitTotalPayout)}</b> vs.{" "}
                <b className="tabular">{money(calc.cashRemaining)}</b> cash in the account — a difference of{" "}
                <b className="tabular">{money(diff)}</b>.
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
