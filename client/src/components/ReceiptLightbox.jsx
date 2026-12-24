import { X } from "lucide-react";
import { fileUrl } from "../lib/api";

export default function ReceiptLightbox({ url, onClose }) {
  if (!url) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <button className="absolute top-5 right-5 text-white/80 hover:text-white p-2" onClick={onClose} aria-label="Close">
        <X size={22} />
      </button>
      <img
        src={fileUrl(url)}
        alt="Receipt"
        className="max-w-full max-h-full rounded-xl shadow-card rise-in"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
}
