import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

const data = [
  { day: "Mon", earnings: 4000 },
  { day: "Tue", earnings: 3000 },
  { day: "Wed", earnings: 5000 },
  { day: "Thu", earnings: 4000 },
  { day: "Fri", earnings: 6000 },
  { day: "Sat", earnings: 7000 },
];

const inr = (v: number) => `₹${v.toLocaleString("en-IN")}`;

export default function EarningsChart() {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <defs>
          <linearGradient id="earnFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#154f92" stopOpacity={0.25} />
            <stop offset="100%" stopColor="#154f92" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="0" />
        <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 12 }} dy={8} />
        <YAxis axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 12 }} tickFormatter={(v) => `₹${v / 1000}k`} width={48} />
        <Tooltip
          cursor={{ stroke: "#94a3b8", strokeDasharray: "4 4" }}
          formatter={(v) => [inr(Number(v)), "Earnings"]}
          contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", boxShadow: "0 8px 24px -8px rgba(15,23,42,.2)", fontSize: 13 }}
        />
        <Area type="monotone" dataKey="earnings" stroke="#154f92" strokeWidth={2.5} fill="url(#earnFill)" activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
