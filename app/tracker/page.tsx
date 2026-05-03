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

      if (!userId || !storedUserName) {
        router.replace("/");
        return;
      }

      if (!sessionId) {
        router.replace("/");
        return;
      }

      setUserName(storedUserName);

      try {
        const res = await fetch("/api/session-status", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ sessionId }),
        });

        const data = await res.json();

        if (!data.active) {
          localStorage.removeItem("ppch_session_id");
          localStorage.removeItem("ppch_session_token");

          setSessionReady(false);
          setStatus("Dieser Spielabend ist beendet.");

          setTimeout(() => {
            router.replace("/");
          }, 1200);

          return;
        }

        setSessionReady(true);
        setStatus("");
      } catch (err) {
        console.error(err);
        setSessionReady(false);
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

    if (!userId || !sessionId) {
      setStatus("Keine gültige Session.");
      return;
    }

    try {
      setLoadingType(type);
      setStatus("Speichere...");

      const res = await fetch("/api/record", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId, sessionId, type }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (
          data.error === "Ungültige Session." ||
          data.error === "Session ist nicht aktiv."
        ) {
          localStorage.removeItem("ppch_session_id");
          localStorage.removeItem("ppch_session_token");

          setSessionReady(false);
          setStatus("Session ist beendet. Bitte neuen QR-Code scannen.");

          setTimeout(() => router.replace("/"), 1200);
          return;
        }

        if (data.error === "Kein gültiger Check-in für diese Session.") {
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

  function handleLogout() {
    localStorage.removeItem("ppch_user_id");
    localStorage.removeItem("ppch_user_name");

    router.push("/");
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-neutral-100">
      <div className="w-full max-w-md rounded-2xl border bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold">PPCH Tracker</h1>
            <p className="text-sm text-gray-600">
              Eingeloggt als: <strong>{userName}</strong>
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="rounded-lg border px-3 py-2 text-sm"
          >
            Wechseln
          </button>
        </div>

        <div className="space-y-4">
          <button
            onClick={() => sendEvent("schwimmer")}
            disabled={!sessionReady || loadingType !== null}
            className="w-full rounded-xl bg-red-500 text-white py-4 text-xl font-semibold disabled:opacity-50"
          >
            {loadingType === "schwimmer" ? "Speichert..." : "Schwimmer"}
          </button>

          <button
            onClick={() => sendEvent("gewinner")}
            disabled={!sessionReady || loadingType !== null}
            className="w-full rounded-xl bg-yellow-400 text-black py-4 text-xl font-semibold disabled:opacity-50"
          >
            {loadingType === "gewinner" ? "Speichert..." : "Gewinner"}
          </button>
        </div>

        <div className="mt-6 min-h-[24px] text-center">
          {status ? <p className="text-sm text-gray-700">{status}</p> : null}
        </div>
      </div>
    </main>
  );
}