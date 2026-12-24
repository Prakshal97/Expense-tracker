import { Inbox } from "lucide-react";

export default function EmptyState({ text, compact }) {
  return (
    <div className={`flex flex-col items-center justify-center text-center ${compact ? "py-6" : "py-12 px-6"}`}>
      <Inbox size={compact ? 22 : 28} className="text-muted mb-2.5" />
      <p className="text-sm text-muted max-w-xs">{text}</p>
    </div>
  );
}
