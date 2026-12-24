export function Field({ label, children, hint, className = "" }) {
  return (
    <div className={`mb-4 ${className}`}>
      {label && <label className="block text-xs font-medium text-muted mb-1.5">{label}</label>}
      {children}
      {hint && <p className="text-xs text-muted mt-1.5">{hint}</p>}
    </div>
  );
}

export function TextInput(props) {
  return (
    <input
      {...props}
      className={`w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-accent ${props.className || ""}`}
    />
  );
}

export function Select(props) {
  return (
    <select
      {...props}
      className={`w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-ink transition-colors focus:border-accent ${props.className || ""}`}
    >
      {props.children}
    </select>
  );
}

export function Button({ variant = "primary", size = "md", className = "", ...props }) {
  const base = "inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none";
  const sizes = { sm: "text-xs px-3 py-1.5", md: "text-sm px-4 py-2.5", lg: "text-[15px] px-5 py-3" };
  const variants = {
    primary: "bg-accent text-accentInk hover:brightness-110 shadow-soft",
    secondary: "bg-surface2 text-ink border border-border hover:border-accent/50",
    ghost: "text-muted hover:text-ink hover:bg-surface2",
    danger: "bg-bad text-white hover:brightness-110",
    outline: "border border-border text-ink hover:border-accent/50",
  };
  return <button className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} {...props} />;
}

export function SegmentedControl({ options, value, onChange, className = "" }) {
  return (
    <div className={`flex flex-wrap rounded-lg border border-border overflow-hidden bg-surface ${className}`}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`flex-1 min-w-fit whitespace-nowrap px-3 py-2 text-sm font-medium transition-colors border-r border-b border-border last:border-r-0 ${
            value === opt.value ? "bg-accent text-accentInk" : "text-muted hover:text-ink"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
