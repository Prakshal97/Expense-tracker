import { Wallet2 } from "lucide-react";

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="min-h-full flex flex-col lg:flex-row">
      <div className="hidden lg:flex lg:w-[44%] bg-surface2 border-r border-border flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-accent/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 w-72 h-72 rounded-full bg-accent2/10 blur-3xl" />
        <div className="relative flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-accent flex items-center justify-center">
            <Wallet2 size={18} className="text-accentInk" />
          </div>
          <span className="font-display font-semibold text-lg">Founder Ledger</span>
        </div>
        <div className="relative">
          <h1 className="font-display text-[2.6rem] leading-[1.08] font-semibold mb-5">
            Know exactly who put in what, and who's owed what.
          </h1>
          <p className="text-muted text-[15px] leading-relaxed max-w-md">
            A shared capital ledger for co-founders and business partners — contributions, withdrawals and shared
            expenses in one transparent book, with a live exit snapshot whenever you need one.
          </p>
        </div>
        <p className="relative text-xs text-muted">Built for partnerships that want to stay out of a spreadsheet mess.</p>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2.5 mb-10 justify-center">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
              <Wallet2 size={16} className="text-accentInk" />
            </div>
            <span className="font-display font-semibold text-lg">Founder Ledger</span>
          </div>
          <h2 className="font-display text-2xl font-semibold mb-1.5">{title}</h2>
          {subtitle && <p className="text-muted text-sm mb-7">{subtitle}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}
