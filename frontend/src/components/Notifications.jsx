import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "../services/api.js/notificationService";

const icon = { SUCCESS: "✓", WARNING: "!", ERROR: "×", INFO: "i" };
const color = {
  SUCCESS: "border-emerald-200 bg-emerald-50 text-emerald-700",
  WARNING: "border-amber-200 bg-amber-50 text-amber-700",
  ERROR: "border-red-200 bg-red-50 text-red-700",
  INFO: "border-blue-200 bg-blue-50 text-blue-700",
};

export default function Notifications() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const result = await getNotifications();
      setItems(result.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, [load]);

  const unread = items.filter((n) => !n.is_read).length;
  const visible = useMemo(
    () => items.filter((n) => filter === "ALL" || (filter === "UNREAD" ? !n.is_read : n.type === filter)),
    [items, filter]
  );

  const read = async (item) => {
    if (!item.is_read) {
      try {
        await markNotificationRead(item.id);
        setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)));
      } catch {
        toast.error("Failed to update notification.");
      }
    }
    if (item.link) {
      if (/^https?:\/\//i.test(item.link)) {
        window.open(item.link, "_blank", "noopener,noreferrer");
      } else {
        navigate(item.link);
      }
    }
  };

  const readAll = async () => {
    try {
      await markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      toast.success("All notifications marked as read.");
    } catch {
      toast.error("Failed to mark notifications as read.");
    }
  };

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500">System updates, shipment alerts, and payment notifications.</p>
        </div>
        <button
          type="button"
          disabled={!unread}
          onClick={readAll}
          className="self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 md:self-auto"
        >
          Mark all as read
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-2xl font-bold tabular-nums text-slate-900">{items.length}</div>
          <div className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Total notifications</div>
        </div>
        <div className="rounded-2xl border border-orange-200 bg-orange-50 p-5">
          <div className="text-2xl font-bold tabular-nums text-orange-600">{unread}</div>
          <div className="mt-1 text-xs font-semibold uppercase tracking-wide text-orange-700">Unread</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-2xl font-bold tabular-nums text-slate-900">
            {items.filter((n) => n.type === "WARNING").length}
          </div>
          <div className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Warnings</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-2xl font-bold tabular-nums text-slate-900">
            {items.filter((n) => n.type === "SUCCESS").length}
          </div>
          <div className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Success updates</div>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-3">
        <button
          type="button"
          onClick={() => setFilter("ALL")}
          className={`shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition ${
            filter === "ALL" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          All
        </button>
        <button
          type="button"
          onClick={() => setFilter("UNREAD")}
          className={`shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition ${
            filter === "UNREAD" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          Unread
        </button>
        {["INFO", "SUCCESS", "WARNING", "ERROR"].map((type) => (
          <button
            type="button"
            key={type}
            onClick={() => setFilter(type)}
            className={`shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition ${
              filter === type ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading notifications...</div>
        ) : visible.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No notifications found.</div>
        ) : (
          visible.map((n) => (
            <button
              type="button"
              key={n.id}
              onClick={() => read(n)}
              className={`flex w-full gap-3 sm:gap-4 border-b border-slate-100 p-4 sm:p-5 text-left transition last:border-b-0 hover:bg-slate-50 ${
                !n.is_read ? "bg-orange-50/40" : ""
              }`}
            >
              <span
                className={`flex h-10 w-10 flex-none items-center justify-center rounded-full border font-bold ${
                  color[n.type] || color.INFO
                }`}
              >
                {icon[n.type] || "i"}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="break-words font-semibold text-slate-800">{n.title}</span>
                  {!n.is_read && <span className="h-2 w-2 shrink-0 rounded-full bg-orange-500" />}
                </span>
                <span className="mt-1 block break-words text-sm text-slate-500">{n.message}</span>
                <span className="mt-2 block text-xs tabular-nums text-slate-400">
                  {n.created_at ? new Date(n.created_at).toLocaleString("en-IN") : ""}
                </span>
              </span>
              <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-400">{n.type}</span>
            </button>
          ))
        )}
      </div>
      </div>
    </div>
  );
}
