import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, Users } from "lucide-react";
import { Field, TextInput, Button, SegmentedControl } from "../components/Field";
import { api, errMsg } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export default function Onboarding() {
  const nav = useNavigate();
  const { refreshMe, user } = useAuth();
  const [mode, setMode] = useState("create");
  const [name, setName] = useState("");
  const [ownership, setOwnership] = useState("");
  const [code, setCode] = useState("");
  const [joinOwnership, setJoinOwnership] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onCreate(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/workspaces", { name: name.trim(), ownershipPct: ownership || null });
      await refreshMe();
      nav(`/w/${data.id}`);
    } catch (e2) {
      setError(errMsg(e2, "Couldn't create the workspace."));
    } finally {
      setLoading(false);
    }
  }

  async function onJoin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/workspaces/join", { inviteCode: code.trim(), ownershipPct: joinOwnership || null });
      await refreshMe();
      nav(`/w/${data.id}`);
    } catch (e2) {
      setError(errMsg(e2, "Couldn't join that workspace."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-full flex items-center justify-center p-6 bg-bg">
      <div className="w-full max-w-md rise-in">
        <h1 className="font-display text-2xl font-semibold mb-1.5">
          {user ? `Hey ${user.name.split(" ")[0]}, let's set up your business` : "Set up your business"}
        </h1>
        <p className="text-muted text-sm mb-6">Start a new ledger, or join one a co-founder already created.</p>

        <SegmentedControl
          className="mb-6 w-full"
          value={mode}
          onChange={setMode}
          options={[
            { value: "create", label: "Start new" },
            { value: "join", label: "Join with code" },
          ]}
        />

        {mode === "create" ? (
          <form onSubmit={onCreate} className="bg-surface border border-border rounded-2xl p-6 shadow-card">
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center mb-4">
              <Building2 size={18} className="text-accent" />
            </div>
            <Field label="Business name">
              <TextInput value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Harborline Foods" />
            </Field>
            <Field label="Your ownership %" hint="You can set this later, or once your co-founder joins.">
              <TextInput
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={ownership}
                onChange={(e) => setOwnership(e.target.value)}
                placeholder="e.g. 50"
              />
            </Field>
            {error && <p className="text-bad text-sm mb-4">{error}</p>}
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? "Creating…" : "Create workspace"}
            </Button>
          </form>
        ) : (
          <form onSubmit={onJoin} className="bg-surface border border-border rounded-2xl p-6 shadow-card">
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center mb-4">
              <Users size={18} className="text-accent" />
            </div>
            <Field label="Invite code" hint="Ask your co-founder for the 7-character code from their Founders tab.">
              <TextInput
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                required
                maxLength={7}
                placeholder="e.g. SYFC74U"
                className="tracking-widest font-mono uppercase"
              />
            </Field>
            <Field label="Your ownership %">
              <TextInput
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={joinOwnership}
                onChange={(e) => setJoinOwnership(e.target.value)}
                placeholder="e.g. 50"
              />
            </Field>
            {error && <p className="text-bad text-sm mb-4">{error}</p>}
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? "Joining…" : "Join workspace"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
