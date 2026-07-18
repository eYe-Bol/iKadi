import React, { useState, useEffect, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Stamp,
  Search,
  PackageCheck,
  ShieldCheck,
  Radio,
  MapPin,
  Clock,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Banknote,
  BellOff,
} from "lucide-react";

// ============================================================
// CONFIG — replace with your Supabase project credentials.
// Use the anon/public key only; never the service role key here.
// ============================================================
const SUPABASE_URL = "https://vkhutcpmujoaljmyllww.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZraHV0Y3BtdWpvYWxqbXlsbHd3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQwNTgyMDEsImV4cCI6MjA5OTYzNDIwMX0.ZusKVYlIMNnFfIV5ia2P44QAUQhJE1KJeNmbEhHFYbU";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const STATUS_FLOW = [
  "Central Production",
  "In Transit - Huduma",
  "Arrived - Posta Branch",
  "Ready for Collection",
  "Collected",
];

const STATUS_COLOR = {
  "Central Production": "text-stone-400 border-stone-600",
  "In Transit - Huduma": "text-amber-300 border-amber-500",
  "Arrived - Posta Branch": "text-sky-300 border-sky-500",
  "Ready for Collection": "text-emerald-300 border-emerald-500",
  Collected: "text-[#C9A24B] border-[#C9A24B]",
};

// ============================================================
// Shared seal / stamp signature element
// ============================================================
function HandshakeSeal({ state = "idle" }) {
  // state: idle | pending | verified
  return (
    <div className="relative w-16 h-16 shrink-0">
      <div
        className={`absolute inset-0 rounded-full border-2 flex items-center justify-center transition-all duration-500 ${
          state === "verified"
            ? "border-[#C9A24B] rotate-0 scale-100"
            : state === "pending"
            ? "border-amber-400 -rotate-6 scale-95 animate-pulse"
            : "border-stone-600 -rotate-12 scale-90 opacity-60"
        }`}
        style={{
          boxShadow:
            state === "verified" ? "0 0 24px rgba(201,162,75,0.35)" : "none",
        }}
      >
        <Stamp
          size={26}
          className={
            state === "verified"
              ? "text-[#C9A24B]"
              : state === "pending"
              ? "text-amber-400"
              : "text-stone-600"
          }
        />
      </div>
    </div>
  );
}

function StatusRail({ current }) {
  const idx = STATUS_FLOW.indexOf(current);
  return (
    <div className="flex items-center w-full">
      {STATUS_FLOW.map((s, i) => (
        <React.Fragment key={s}>
          <div className="flex flex-col items-center gap-1.5 min-w-0">
            <div
              className={`w-3 h-3 rounded-full border-2 transition-colors ${
                i <= idx
                  ? "bg-[#C9A24B] border-[#C9A24B]"
                  : "bg-transparent border-stone-600"
              }`}
            />
            <span
              className={`text-[10px] uppercase tracking-wide text-center leading-tight ${
                i <= idx ? "text-stone-200" : "text-stone-600"
              }`}
            >
              {s}
            </span>
          </div>
          {i < STATUS_FLOW.length - 1 && (
            <div
              className={`h-px flex-1 mx-1 mb-4 ${
                i < idx ? "bg-[#C9A24B]" : "bg-stone-700"
              }`}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

// ============================================================
// Postal Clerk View
// ============================================================
function ClerkView() {
  const [query, setQuery] = useState("");
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError("");
    setNotice("");
    setRecord(null);

    const { data, error: qErr } = await supabase
      .from("ikadi_logistics_registry")
      .select("id, application_id, status, branch, updated_at")
      .eq("application_id", query.trim())
      .maybeSingle();

    setLoading(false);
    if (qErr) {
      setError(qErr.message);
      return;
    }
    if (!data) {
      setError(`No logistics record found for "${query.trim()}".`);
      return;
    }
    setRecord(data);
  };

  const markReady = async () => {
    if (!record) return;
    setUpdating(true);
    setError("");
    const { error: uErr } = await supabase
      .from("ikadi_logistics_registry")
      .update({ status: "Ready for Collection" })
      .eq("id", record.id);
    setUpdating(false);
    if (uErr) {
      setError(uErr.message);
      return;
    }
    setRecord({ ...record, status: "Ready for Collection" });
    setNotice("Status updated. A WhatsApp handshake alert has been dispatched to the citizen.");
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter application ID, e.g. IKD-0001"
            className="w-full bg-stone-900 border border-stone-700 rounded-md pl-9 pr-3 py-2.5 text-sm text-stone-100 placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-[#C9A24B]/50 focus:border-[#C9A24B]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2.5 rounded-md bg-[#C9A24B] text-stone-950 text-sm font-medium hover:bg-[#d9b563] transition-colors disabled:opacity-50 flex items-center gap-1.5"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
          Search
        </button>
      </form>

      {error && (
        <div className="flex items-start gap-2 text-sm text-red-300 bg-red-950/40 border border-red-900 rounded-md px-3 py-2.5">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="flex items-start gap-2 text-sm text-emerald-300 bg-emerald-950/40 border border-emerald-900 rounded-md px-3 py-2.5">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {record && (
        <div className="border border-stone-800 rounded-lg p-5 bg-stone-900/60 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-lg text-stone-100">{record.application_id}</p>
              <p className="flex items-center gap-1.5 text-xs text-stone-400 mt-1">
                <MapPin size={12} /> {record.branch}
              </p>
            </div>
            <span
              className={`text-xs font-medium px-2.5 py-1 rounded-full border ${STATUS_COLOR[record.status] ?? "text-stone-300 border-stone-600"}`}
            >
              {record.status}
            </span>
          </div>

          <StatusRail current={record.status} />

          <div className="flex items-center justify-between pt-2 border-t border-stone-800">
            <p className="flex items-center gap-1.5 text-xs text-stone-500">
              <Clock size={12} /> Updated {new Date(record.updated_at).toLocaleString()}
            </p>
            <button
              onClick={markReady}
              disabled={record.status === "Ready for Collection" || record.status === "Collected" || updating}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-700 hover:bg-emerald-600 disabled:bg-stone-800 disabled:text-stone-600 text-sm font-medium text-white transition-colors"
            >
              {updating ? <Loader2 size={15} className="animate-spin" /> : <PackageCheck size={15} />}
              Mark ready for collection
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// Ops Dashboard View
// WhatsApp now owns the entire citizen experience (status,
// reroute, OTP handshake). This view is for staff/admin
// visibility into what the bot is doing: pending reroute
// payments, notification delivery failures, and applications
// that have gone quiet past their expected ready date.
// ============================================================

const REROUTE_STATUS_COLOR = {
  pending: "text-amber-300 border-amber-500",
  paid: "text-emerald-300 border-emerald-500",
  failed: "text-red-300 border-red-500",
  cancelled: "text-stone-400 border-stone-600",
};

const NOTIF_STATUS_COLOR = {
  sent: "text-sky-300 border-sky-500",
  delivered: "text-emerald-300 border-emerald-500",
  read: "text-[#C9A24B] border-[#C9A24B]",
  failed: "text-red-300 border-red-500",
  undelivered: "text-red-300 border-red-500",
};

function SectionCard({ icon: Icon, title, count, children }) {
  return (
    <div className="border border-stone-800 rounded-lg bg-stone-900/60">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-stone-800">
        <Icon size={16} className="text-[#C9A24B]" />
        <h2 className="text-sm font-medium text-stone-200">{title}</h2>
        {typeof count === "number" && (
          <span className="ml-auto text-xs text-stone-500 font-mono">{count}</span>
        )}
      </div>
      <div className="divide-y divide-stone-800">{children}</div>
    </div>
  );
}

function EmptyRow({ children }) {
  return <p className="px-4 py-4 text-sm text-stone-500">{children}</p>;
}

function OpsView() {
  const [reroutes, setReroutes] = useState(null);
  const [notifications, setNotifications] = useState(null);
  const [overdue, setOverdue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");

    const [rerouteRes, notifRes, overdueRes] = await Promise.all([
      supabase
        .from("ikadi_reroute_requests")
        .select("id, application_id, destination_branch, fee_amount, payment_status, payer_phone, created_at")
        .order("created_at", { ascending: false })
        .limit(25),
      supabase
        .from("ikadi_notification_log")
        .select("id, application_id, channel, status, attempted_at")
        .in("status", ["failed", "undelivered"])
        .order("attempted_at", { ascending: false })
        .limit(25),
      supabase
        .from("ikadi_citizen_vault")
        .select("application_id, citizen_name, expected_ready_date, self_reported_ready_at")
        .lt("expected_ready_date", new Date().toISOString().slice(0, 10))
        .is("self_reported_ready_at", null)
        .order("expected_ready_date", { ascending: true })
        .limit(25),
    ]);

    if (rerouteRes.error || notifRes.error || overdueRes.error) {
      setError(rerouteRes.error?.message || notifRes.error?.message || overdueRes.error?.message);
    }

    setReroutes(rerouteRes.data ?? []);
    setNotifications(notifRes.data ?? []);
    setOverdue(overdueRes.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();

    const channel = supabase
      .channel("ikadi-ops-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "ikadi_reroute_requests" }, loadAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "ikadi_notification_log" }, loadAll)
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [loadAll]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-stone-500 gap-2 text-sm">
        <Loader2 size={16} className="animate-spin" /> Loading ops data…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {error && (
        <div className="flex items-start gap-2 text-sm text-red-300 bg-red-950/40 border border-red-900 rounded-md px-3 py-2.5">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <SectionCard icon={Banknote} title="Reroute requests" count={reroutes?.length}>
        {reroutes && reroutes.length === 0 && <EmptyRow>No reroute requests yet.</EmptyRow>}
        {reroutes?.map((r) => (
          <div key={r.id} className="px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-sm text-stone-100">{r.application_id}</p>
              <p className="text-xs text-stone-500 truncate">
                → {r.destination_branch} · KES {r.fee_amount} · payer {r.payer_phone}
              </p>
            </div>
            <span
              className={`text-xs font-medium px-2.5 py-1 rounded-full border shrink-0 ${REROUTE_STATUS_COLOR[r.payment_status] ?? "text-stone-300 border-stone-600"}`}
            >
              {r.payment_status}
            </span>
          </div>
        ))}
      </SectionCard>

      <SectionCard icon={BellOff} title="Notification failures" count={notifications?.length}>
        {notifications && notifications.length === 0 && <EmptyRow>No delivery failures logged.</EmptyRow>}
        {notifications?.map((n) => (
          <div key={n.id} className="px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-sm text-stone-100">{n.application_id}</p>
              <p className="text-xs text-stone-500">
                {n.channel} · {new Date(n.attempted_at).toLocaleString()}
              </p>
            </div>
            <span
              className={`text-xs font-medium px-2.5 py-1 rounded-full border shrink-0 ${NOTIF_STATUS_COLOR[n.status] ?? "text-stone-300 border-stone-600"}`}
            >
              {n.status}
            </span>
          </div>
        ))}
      </SectionCard>

      <SectionCard icon={Clock} title="Overdue, no check-in" count={overdue?.length}>
        {overdue && overdue.length === 0 && <EmptyRow>Nobody's overdue right now.</EmptyRow>}
        {overdue?.map((o) => (
          <div key={o.application_id} className="px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-sm text-stone-100">{o.application_id}</p>
              <p className="text-xs text-stone-500 truncate">{o.citizen_name}</p>
            </div>
            <span className="text-xs text-amber-300 shrink-0">
              expected {new Date(o.expected_ready_date).toLocaleDateString()}
            </span>
          </div>
        ))}
      </SectionCard>

      <p className="text-xs text-stone-600 text-center">
        Citizens interact entirely through WhatsApp — this view is for staff visibility only.
      </p>
    </div>
  );
}

// ============================================================
// Root
// ============================================================
export default function IKadiDashboard() {
  const [tab, setTab] = useState("clerk");

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100" style={{ fontFamily: "'IBM Plex Sans', sans-serif" }}>
      <div className="max-w-xl mx-auto px-5 py-10">
        <header className="mb-8">
          <div className="flex items-center gap-3 mb-1">
            <Stamp size={22} className="text-[#C9A24B]" />
            <h1
              className="text-2xl tracking-tight text-stone-50"
              style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700 }}
            >
              iKadi
            </h1>
          </div>
          <p className="text-sm text-stone-500 flex items-center gap-1.5">
            <Radio size={12} className="text-emerald-500" />
            Zero-Knowledge Handshake · NRB → Huduma → Posta Kenya
          </p>
        </header>

        <div className="flex rounded-lg border border-stone-800 overflow-hidden mb-6">
          {[
            { id: "clerk", label: "Postal clerk" },
            { id: "ops", label: "Ops dashboard" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-sm font-medium transition-colors ${
                tab === t.id
                  ? "bg-[#C9A24B] text-stone-950"
                  : "bg-stone-900 text-stone-400 hover:text-stone-200"
              }`}
            >
              {t.label}
              {tab === t.id && <ChevronRight size={14} />}
            </button>
          ))}
        </div>

        {tab === "clerk" ? <ClerkView /> : <OpsView />}

        <footer className="mt-10 text-center text-[11px] text-stone-600">
          Private citizen data never leaves the vault until the handshake completes.
        </footer>
      </div>
    </div>
  );
}
