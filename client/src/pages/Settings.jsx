import { useState } from "react";
import { Smartphone, Share, PlusSquare } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { Field, TextInput, Button, SegmentedControl } from "../components/Field";
import { useToast } from "../components/Toast";
import { useInstallPrompt } from "../hooks/useInstallPrompt";

export default function Settings() {
  const { workspace, renameWorkspace } = useWorkspace();
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const toast = useToast();
  const { canPrompt, installed, isIos, promptInstall } = useInstallPrompt();
  const [name, setName] = useState(workspace?.name || "");
  const [saving, setSaving] = useState(false);

  async function onInstall() {
    const accepted = await promptInstall();
    if (accepted) toast("App installed", "success");
  }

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

      {!installed && (
        <div className="bg-surface border border-border rounded-2xl p-5 shadow-card">
          <h3 className="font-display font-semibold mb-1.5 flex items-center gap-2">
            <Smartphone size={17} className="text-accent" /> Install the app
          </h3>
          {canPrompt ? (
            <>
              <p className="text-sm text-muted mb-4">
                Add Founder Ledger to your home screen for a full-screen, app-like experience with faster loading.
              </p>
              <Button onClick={onInstall}>Install app</Button>
            </>
          ) : isIos ? (
            <p className="text-sm text-muted leading-relaxed">
              On iPhone/iPad: tap the <Share size={13} className="inline -mt-0.5 mx-0.5" /> Share button in Safari, then{" "}
              <span className="inline-flex items-center gap-1 font-medium text-ink">
                <PlusSquare size={13} /> Add to Home Screen
              </span>
              .
            </p>
          ) : (
            <p className="text-sm text-muted">
              Open this page in Chrome or Edge, then use the browser menu to install it as an app.
            </p>
          )}
        </div>
      )}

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
