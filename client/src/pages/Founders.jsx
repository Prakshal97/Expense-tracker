import { useState } from "react";
import { Copy, Check, UserMinus, AlertTriangle } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { money } from "../lib/format";
import { Button, TextInput } from "../components/Field";
import Avatar from "../components/Avatar";
import { useToast } from "../components/Toast";
import { useAuth } from "../context/AuthContext";

export default function Founders() {
  const { workspace, members, calc, updateOwnership, removeMember } = useWorkspace();
  const { user } = useAuth();
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const [edits, setEdits] = useState({});

  function copyCode() {
    navigator.clipboard?.writeText(workspace.inviteCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }).catch(() => toast("Couldn't copy — select and copy manually", "error"));
  }

  async function saveOwnership(id) {
    const val = edits[id];
    if (val === undefined) return;
    try {
      await updateOwnership(id, val === "" ? null : val);
      toast("Ownership updated", "success");
      setEdits((e) => ({ ...e, [id]: undefined }));
    } catch {
      toast("Couldn't update ownership", "error");
    }
  }

  async function onRemove(m) {
    if (!confirm(`Remove ${m.name} from this workspace?`)) return;
    try {
      await removeMember(m.id);
      toast("Founder removed");
    } catch (e) {
      if (e?.response?.data?.needsForce) {
        if (confirm(`${m.name} has logged transactions, which will stay on record. Remove them anyway?`)) {
          await removeMember(m.id, true);
          toast("Founder removed");
        }
      } else {
        toast("Couldn't remove founder", "error");
      }
    }
  }

  return (
    <div className="space-y-6 rise-in max-w-2xl">
      <div>
        <h1 className="font-display text-2xl font-semibold">Founders</h1>
        <p className="text-muted text-sm mt-0.5">Ownership % determines how shared expenses and the exit payout split.</p>
      </div>

      <div className="bg-surface border border-border rounded-2xl p-5 shadow-card">
        <h3 className="font-display font-semibold mb-1.5">Invite a co-founder</h3>
        <p className="text-sm text-muted mb-3">Share this code — they enter it when joining the workspace.</p>
        <div className="flex items-center gap-2">
          <div className="flex-1 font-mono text-lg tracking-[0.3em] bg-surface2 border border-border rounded-lg px-4 py-2.5 text-center">
            {workspace.inviteCode}
          </div>
          <Button variant="secondary" onClick={copyCode}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </div>

      {!calc.ownershipComplete && members.length > 0 && (
        <div className="flex items-start gap-2.5 bg-warn/10 border border-warn/30 text-sm rounded-xl px-4 py-3">
          <AlertTriangle size={16} className="text-warn shrink-0 mt-0.5" />
          <span>
            Ownership currently adds up to <b className="tabular">{calc.ownershipTotal}%</b>. It should total 100% for the exit
            snapshot to be meaningful.
          </span>
        </div>
      )}

      <div className="space-y-3">
        {members.map((m, i) => {
          const row = calc.byMember[m.id];
          const editing = edits[m.id] !== undefined;
          return (
            <div key={m.id} className="bg-surface border border-border rounded-2xl p-4 shadow-card flex items-center gap-3 flex-wrap">
              <Avatar name={m.name} index={i} size={40} />
              <div className="min-w-[140px]">
                <div className="font-semibold text-sm flex items-center gap-1.5">
                  {m.name}
                  {m.id === user?.id && <span className="text-[10px] font-medium text-muted bg-surface2 px-1.5 py-0.5 rounded">You</span>}
                </div>
                <div className="text-xs text-muted">{m.email}</div>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <div className="text-right mr-1">
                  <div className="text-[11px] text-muted">Net capital</div>
                  <div className={`tabular font-mono text-sm font-semibold ${row.netCapital < 0 ? "text-bad" : "text-ink"}`}>
                    {money(row.netCapital)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <TextInput
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={editing ? edits[m.id] : m.ownershipPct ?? ""}
                    onChange={(e) => setEdits((ed) => ({ ...ed, [m.id]: e.target.value }))}
                    placeholder="%"
                    className="w-20 text-center"
                  />
                  {editing && (
                    <Button size="sm" onClick={() => saveOwnership(m.id)}>
                      Save
                    </Button>
                  )}
                </div>
                <button
                  onClick={() => onRemove(m)}
                  className="p-2 rounded-lg text-muted hover:text-bad hover:bg-bad/10 transition-colors"
                  aria-label={`Remove ${m.name}`}
                >
                  <UserMinus size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
