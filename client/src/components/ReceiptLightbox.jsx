import { X, ExternalLink } from "lucide-react";
import { fileUrl } from "../lib/api";

export default function ReceiptLightbox({ url, onClose }) {
  if (!url) return null;
  const isPdf = /\.pdf($|\?)/i.test(url);
  const src = fileUrl(url);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <button className="absolute top-5 right-5 text-white/80 hover:text-white p-2" onClick={onClose} aria-label="Close">
        <X size={22} />
      </button>
      {isPdf ? (
        <div
          className="bg-surface rounded-xl shadow-card rise-in p-6 flex flex-col items-center gap-4 max-w-xs text-center"
          onClick={(e) => e.stopPropagation()}
        >
          <p className="text-sm text-muted">This attachment is a PDF and can't be previewed here.</p>
          <a
            href={src}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 bg-accent text-accentInk px-4 py-2 rounded-lg text-sm font-semibold"
          >
            <ExternalLink size={14} /> Open PDF
          </a>
        </div>
      ) : (
        <img src={src} alt="Attachment" className="max-w-full max-h-full rounded-xl shadow-card rise-in" onClick={(e) => e.stopPropagation()} />
      )}
    </div>
  );
}
