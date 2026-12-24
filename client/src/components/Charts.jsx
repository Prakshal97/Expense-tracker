import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from "recharts";
import { shortMoney, money, fmtDate, avatarColor } from "../lib/format";

export function CashFlowChart({ transactions }) {
  const sorted = [...transactions].sort((a, b) => a.date.localeCompare(b.date));
  let running = 0;
  const points = sorted.map((t) => {
    if (t.type === "contribution" || t.type === "payment") running += t.amount;
    else running -= t.amount;
    return { date: t.date, cash: Math.round(running * 100) / 100 };
  });
  const byDate = [];
  points.forEach((p) => {
    const last = byDate[byDate.length - 1];
    if (last && last.date === p.date) last.cash = p.cash;
    else byDate.push({ ...p });
  });
  if (byDate.length === 0) byDate.push({ date: fmtDateShort(new Date()), cash: 0 });

  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={byDate} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="cashFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-accent)" stopOpacity={0.35} />
            <stop offset="100%" stopColor="var(--chart-accent)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 5" />
        <XAxis
          dataKey="date"
          tickFormatter={(d) => fmtDate(d, { month: "short", day: "numeric" })}
          tick={{ fontSize: 11, fill: "var(--chart-text)" }}
          axisLine={false}
          tickLine={false}
          minTickGap={30}
        />
        <YAxis
          tickFormatter={(v) => shortMoney(v)}
          tick={{ fontSize: 11, fill: "var(--chart-text)" }}
          axisLine={false}
          tickLine={false}
          width={50}
        />
        <Tooltip
          formatter={(v) => [money(v), "Cash position"]}
          labelFormatter={(d) => fmtDate(d)}
          contentStyle={{
            background: "var(--chart-tooltip-bg)",
            border: "1px solid var(--chart-grid)",
            borderRadius: 10,
            fontSize: 12.5,
          }}
        />
        <Area type="monotone" dataKey="cash" stroke="var(--chart-accent)" strokeWidth={2.25} fill="url(#cashFill)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function fmtDateShort(d) {
  return d.toISOString().slice(0, 10);
}

export function CategoryDonut({ byCategory }) {
  const entries = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, v]) => s + v, 0);
  if (!entries.length) return null;
  const data = entries.map(([name, value]) => ({ name, value }));

  return (
    <div className="flex items-center gap-5">
      <ResponsiveContainer width={120} height={120} className="shrink-0">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={38} outerRadius={56} paddingAngle={2} strokeWidth={0}>
            {data.map((_, i) => (
              <Cell key={i} fill={avatarColor(i)} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="flex-1 min-w-0 space-y-1.5">
        {entries.slice(0, 6).map(([name, value], i) => (
          <div key={name} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ background: avatarColor(i) }} />
              <span className="truncate text-ink">{name}</span>
            </span>
            <span className="tabular text-muted shrink-0">{Math.round((value / total) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
