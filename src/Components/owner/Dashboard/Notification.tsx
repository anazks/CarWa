import { Bell, CalendarPlus, CalendarX, IndianRupee } from "lucide-react";
import { Panel } from "../../ui/Feedback";

const notifications = [
  { id: 1, message: "New booking received", time: "5 min ago", icon: CalendarPlus, tone: "bg-brand-50 text-brand-600" },
  { id: 2, message: "Booking cancelled by customer", time: "1 hr ago", icon: CalendarX, tone: "bg-red-50 text-red-600" },
  { id: 3, message: "Payment received", time: "3 hrs ago", icon: IndianRupee, tone: "bg-emerald-50 text-emerald-600" },
];

export default function Notifications() {
  return (
    <Panel title="Notifications" icon={<Bell />}>
      <ul className="-my-2 divide-y divide-slate-100">
        {notifications.map(({ id, message, time, icon: Icon, tone }) => (
          <li key={id} className="flex items-center gap-3 py-3">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone}`}>
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">{message}</p>
              <p className="text-xs text-slate-400">{time}</p>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
