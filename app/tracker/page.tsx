"use client";

import { useState } from "react";

export default function TrackerPage() {
  const [status, setStatus] = useState("");
  const userName =
    typeof window !== "undefined"
      ? localStorage.getItem("ppch_user_name")
      : "";

  async function sendEvent(type: "schwimmer" | "gewinner") {
    const userId = localStorage.getItem("ppch_user_id");
    const sessionId = localStorage.getItem("ppch_session_id");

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
      setStatus(data.error || "Fehler");
      return;
    }

    setStatus(`Gespeichert: ${type}`);
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border p-6 shadow-sm">
        <h1 className="text-2xl font-bold mb-2">PPCH Tracker</h1>
        <p className="mb-6 text-gray-600">
          Eingeloggt als: <strong>{userName}</strong>
        </p>

        <div className="space-y-4">
          <button
            onClick={() => sendEvent("schwimmer")}
            className="w-full rounded-xl bg-red-500 text-white py-4 text-xl font-semibold"
          >
            Schwimmer
          </button>

          <button
            onClick={() => sendEvent("gewinner")}
            className="w-full rounded-xl bg-yellow-400 text-black py-4 text-xl font-semibold"
          >
            Gewinner
          </button>
        </div>

        {status ? <p className="mt-4 text-sm">{status}</p> : null}
      </div>
    </main>
  );
}