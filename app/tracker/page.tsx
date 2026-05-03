"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function TrackerPage() {
  const router = useRouter();

  const [userName, setUserName] = useState("");
  const [status, setStatus] = useState("Prüfe Session...");
  const [sessionReady, setSessionReady] = useState(false);
  const [loadingType, setLoadingType] = useState<
    "schwimmer" | "gewinner" | null
  >(null);

  useEffect(() => {
    async function init() {
      const userId = localStorage.getItem("ppch_user_id");
      const storedUserName = localStorage.getItem("ppch_user_name");
      const sessionId = localStorage.getItem("ppch_session_id");

      if (!userId || !storedUserName || !sessionId) {
        router.replace("/");
        return;
      }

      setUserName(storedUserName);

      try {
        const res = await fetch("/api/session-status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });

        const data = await res.json();

        if (!data.active) {
          localStorage.removeItem("ppch_session_id");
          localStorage.removeItem("ppch_session_token");
          setStatus("Dieser Spielabend ist beendet.");
          setTimeout(() => router.replace("/"), 1200);
          return;
        }

        setSessionReady(true);
        setStatus("");
      } catch (err) {
        console.error(err);
        setStatus("Fehler beim Prüfen der Session.");
      }
    }

    init();
  }, [router]);

  async function sendEvent(type: "schwimmer" | "gewinner") {
    if (!sessionReady) {
      setStatus("Keine gültige Session.");
      return;
    }

    const userId = localStorage.getItem("ppch_user_id");
    const sessionId = localStorage.getItem("ppch_session_id");

    try {
      setLoadingType(type);
      setStatus("Speichere...");

      const res = await fetch("/api/record", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, sessionId, type }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (
          data.error === "Ungültige Session." ||
          data.error === "Session ist nicht aktiv." ||
          data.error === "Kein gültiger Check-in für diese Session."
        ) {
          localStorage.removeItem("ppch_session_id");
          localStorage.removeItem("ppch_session_token");
          setSessionReady(false);
          setStatus("Bitte QR-Code erneut scannen.");
          setTimeout(() => router.replace("/"), 1200);
          return;
        }

        setStatus(data.error || "Fehler beim Speichern.");
        return;
      }

      setStatus(
        type === "schwimmer"
          ? "Schwimmer gespeichert 🏊"
          : "Gewinner gespeichert 🏆"
      );
    } catch (err) {
      console.error(err);
      setStatus("Unerwarteter Fehler.");
    } finally {
      setLoadingType(null);
    }
  }

  function handleSwitchUser() {
    localStorage.removeItem("ppch_user_id");
    localStorage.removeItem("ppch_user_name");
    router.push("/");
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#1f5f32] text-white">
      {/* Court texture */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.08),transparent_35%),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[length:100%_100%,18px_18px,18px_18px]" />

      {/* Middle line */}
      <div className="absolute left-1/2 top-0 h-full w-3 -translate-x-1/2 bg-white/95 shadow-lg" />

      {/* Net */}
      <div className="absolute left-0 right-0 top-[14%] h-20 border-y-4 border-white bg-black/20">
        <div className="h-full bg-[linear-gradient(90deg,rgba(255,255,255,0.85)_1px,transparent_1px),linear-gradient(rgba(255,255,255,0.85)_1px,transparent_1px)] bg-[length:18px_18px]" />
      </div>

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between p-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-white/70">
            PPCH Runde
          </p>
          <p className="text-lg font-bold">{userName}</p>
        </div>

        <button
          onClick={handleSwitchUser}
          className="rounded-xl border border-white/60 bg-white/10 px-3 py-2 text-sm backdrop-blur"
        >
          Wechseln
        </button>
      </div>

      {/* Content */}
      <div className="relative z-10 grid min-h-[calc(100vh-88px)] grid-cols-2">
        {/* Schwimmer */}
        <section className="flex flex-col items-center justify-end px-3 pb-16">
          <div className="mb-10 flex flex-col items-center">
            <div className="mb-5 text-8xl">🤿</div>
            <div className="rounded-full bg-white/90 px-5 py-2 text-sm font-bold text-[#1f5f32] shadow">
              Schwimmer
            </div>
          </div>

          <button
            onClick={() => sendEvent("schwimmer")}
            disabled={!sessionReady || loadingType !== null}
            className="w-full rounded-[24px] bg-red-500 px-4 py-6 text-2xl font-black text-white shadow-[0_8px_0_#9f1f1f] transition active:translate-y-1 active:shadow-[0_4px_0_#9f1f1f] disabled:opacity-50"
          >
            {loadingType === "schwimmer" ? "..." : "Schwimmer"}
          </button>
        </section>

        {/* Gewinner */}
        <section className="flex flex-col items-center justify-end px-3 pb-16">
          <div className="mb-10 flex flex-col items-center">
            <div className="mb-5 text-8xl">🏅</div>
            <div className="rounded-full bg-white/90 px-5 py-2 text-sm font-bold text-[#1f5f32] shadow">
              Gewinner
            </div>
          </div>

          <button
            onClick={() => sendEvent("gewinner")}
            disabled={!sessionReady || loadingType !== null}
            className="w-full rounded-[24px] bg-yellow-400 px-4 py-6 text-2xl font-black text-white shadow-[0_8px_0_#c37a00] transition active:translate-y-1 active:shadow-[0_4px_0_#c37a00] disabled:opacity-50"
          >
            {loadingType === "gewinner" ? "..." : "Winner"}
          </button>
        </section>
      </div>

      {/* Status */}
      {status ? (
        <div className="absolute bottom-4 left-4 right-4 z-20 rounded-2xl bg-black/50 px-4 py-3 text-center text-sm backdrop-blur">
          {status}
        </div>
      ) : null}
    </main>
  );
}