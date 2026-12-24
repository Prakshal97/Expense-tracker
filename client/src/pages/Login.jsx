import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "./AuthLayout";
import { Field, TextInput, Button } from "../components/Field";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await login(form.email.trim(), form.password);
    setLoading(false);
    if (res.ok) nav("/");
    else setError(res.error);
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to your founder workspace.">
      <form onSubmit={onSubmit}>
        <Field label="Email">
          <TextInput
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="you@company.com"
          />
        </Field>
        <Field label="Password">
          <TextInput
            type="password"
            required
            autoComplete="current-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="••••••••"
          />
        </Field>
        {error && <p className="text-bad text-sm mb-4">{error}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <p className="text-sm text-muted mt-6 text-center">
        New here?{" "}
        <Link to="/signup" className="text-accent font-medium hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
