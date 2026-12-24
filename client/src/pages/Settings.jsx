import { useState } from "react";
import { useWorkspace } from "../context/WorkspaceContext";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { Field, TextInput, Button, SegmentedControl } from "../components/Field";
import { useToast } from "../components/Toast";

export default function Settings() {
  const { workspace, renameWorkspace } = useWorkspace();
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const toast = useToast();
  const [name, setName] = useState(workspace?.name || "");
  const [saving, setSaving] = useState(false);

  async function onSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await renameWorkspace(name);
      toast("Workspace updated", "success");
    } catch {
      toast("Couldn't update workspace", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 rise-in max-w-xl">
      <h1 className="font-display text-2xl font-semibold">Settings</h1>

      <form onSubmit={onSave} className="bg-surface border border-border rounded-2xl p-5 shadow-card">
        <h3 className="font-display font-semibold mb-4">Workspace</h3>
        <Field label="Business name">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Button type="submit" disabled={saving || name.trim() === workspace?.name}>
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </form>

      <div className="bg-surface border border-border rounded-2xl p-5 shadow-card">
        <h3 className="font-display font-semibold mb-4">Appearance</h3>
        <Field label="Theme">
          <SegmentedControl
            value={theme}
            onChange={(v) => v !== theme && toggle()}
            options={[
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
            ]}
          />
        </Field>
      </div>

      <div className="bg-surface border border-border rounded-2xl p-5 shadow-card">
        <h3 className="font-display font-semibold mb-4">Account</h3>
        <p className="text-sm text-muted">
          Signed in as <b className="text-ink">{user?.name}</b> ({user?.email})
        </p>
      </div>
    </div>
  );
}
