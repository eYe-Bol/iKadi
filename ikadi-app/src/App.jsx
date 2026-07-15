import React, { useState, useEffect, useCallback, useRef } from "react";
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
// Citizen Collection View
// ============================================================
function CitizenView() {
  const [appId, setAppId] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [record, setRecord] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");
  const inputsRef = useRef([]);
  const channelRef = useRef(null);

  const loadRecord = useCallback(async (id) => {
    setError("");
    const { data, error: qErr } = await supabase
      .from("ikadi_logistics_registry")
      .select("application_id, status, branch, updated_at")
      .eq("application_id", id)
      .maybeSingle();
    if (qErr || !data) {
      setError("No record found for that application ID.");
      setRecord(null);
      return;
    }
    setRecord(data);
    setVerified(data.status === "Collected");
  }, []);

  // Realtime subscription on the located application
  useEffect(() => {
    if (!record?.application_id) return;

    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    const channel = supabase
      .channel(`ikadi-status-${record.application_id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "ikadi_logistics_registry",
          filter: `application_id=eq.${record.application_id}`,
        },
        (payload) => {
          setRecord((prev) => ({ ...prev, status: payload.new.status, updated_at: payload.new.updated_at }));
          if (payload.new.status === "Collected") setVerified(true);
        },
      )
      .subscribe();

    channelRef.current = channel;
    return () => supabase.removeChannel(channel);
  }, [record?.application_id]);

  const handleFind = async (e) => {
    e.preventDefault();
    if (!appId.trim()) return;
    await loadRecord(appId.trim());
  };

  const handleOtpChange = (i, val) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...otp];
    next[i] = val;
    setOtp(next);
    if (val && i < 5) inputsRef.current[i + 1]?.focus();
  };

  const handleOtpKeyDown = (i, e) => {
    if (e.key === "Backspace" && !otp[i] && i > 0) inputsRef.current[i - 1]?.focus();
  };

  const handleVerify = async () => {
    const code = otp.join("");
    if (code.length !== 6) {
      setError("Enter the full 6-digit code sent on WhatsApp.");
      return;
    }
    setVerifying(true);
    setError("");
    const { data, error: rpcErr } = await supabase.rpc("verify_ikadi_handshake", {
      p_application_id: record.application_id,
      p_otp: code,
    });
    setVerifying(false);
    if (rpcErr) {
      setError(rpcErr.message);
      return;
    }
    if (!data) {
      setError("That code didn't match, or it's expired. Ask the branch to resend.");
      return;
    }
    setVerified(true);
    setRecord((prev) => ({ ...prev, status: "Collected" }));
  };

  return (
    <div className="space-y-6">
      {!record && (
        <form onSubmit={handleFind} className="flex gap-2">
          <input
            value={appId}
            onChange={(e) => setAppId(e.target.value)}
            placeholder="Your application ID, e.g. IKD-0001"
            className="flex-1 bg-stone-900 border border-stone-700 rounded-md px-3 py-2.5 text-sm text-stone-100 placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-[#C9A24B]/50 focus:border-[#C9A24B]"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-md bg-[#C9A24B] text-stone-950 text-sm font-medium hover:bg-[#d9b563] transition-colors"
          >
            Continue
          </button>
        </form>
      )}

      {error && (
        <div className="flex items-start gap-2 text-sm text-red-300 bg-red-950/40 border border-red-900 rounded-md px-3 py-2.5">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {record && (
        <div className="border border-stone-800 rounded-lg p-6 bg-stone-900/60 space-y-6">
          <div className="flex items-center gap-4">
            <HandshakeSeal state={verified ? "verified" : "pending"} />
            <div>
              <p className="font-mono text-stone-100">{record.application_id}</p>
              <p className="flex items-center gap-1.5 text-xs text-stone-400 mt-0.5">
                <MapPin size={12} /> {record.branch}
              </p>
            </div>
            <span
              className={`ml-auto text-xs font-medium px-2.5 py-1 rounded-full border ${STATUS_COLOR[record.status] ?? "text-stone-300 border-stone-600"}`}
            >
              {record.status}
            </span>
          </div>

          <StatusRail current={record.status} />

          {verified ? (
            <div className="flex items-center gap-2 text-emerald-300 bg-emerald-950/40 border border-emerald-900 rounded-md px-4 py-3 text-sm">
              <ShieldCheck size={18} />
              Handshake complete — your ID has been marked collected.
            </div>
          ) : record.status === "Ready for Collection" ? (
            <div className="space-y-3">
              <p className="text-sm text-stone-400">
                Enter the 6-digit code sent to your WhatsApp to complete the secure handshake.
              </p>
              <div className="flex gap-2 justify-center">
                {otp.map((d, i) => (
                  <input
                    key={i}
                    ref={(el) => (inputsRef.current[i] = el)}
                    value={d}
                    onChange={(e) => handleOtpChange(i, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(i, e)}
                    inputMode="numeric"
                    maxLength={1}
                    className="w-11 h-13 py-2.5 text-center font-mono text-lg bg-stone-950 border border-stone-700 rounded-md text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#C9A24B]/50 focus:border-[#C9A24B]"
                  />
                ))}
              </div>
              <button
                onClick={handleVerify}
                disabled={verifying}
                className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md bg-[#C9A24B] text-stone-950 text-sm font-medium hover:bg-[#d9b563] transition-colors disabled:opacity-50"
              >
                {verifying ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
                Verify handshake
              </button>
            </div>
          ) : (
            <p className="text-sm text-stone-500">
              Your ID isn't ready for collection yet. This screen will update automatically once it arrives at the
              branch.
            </p>
          )}
        </div>
      )}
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
            { id: "citizen", label: "Citizen collection" },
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

        {tab === "clerk" ? <ClerkView /> : <CitizenView />}

        <footer className="mt-10 text-center text-[11px] text-stone-600">
          Private citizen data never leaves the vault until the handshake completes.
        </footer>
      </div>
    </div>
  );
}
