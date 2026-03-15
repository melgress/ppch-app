"use client";

import { useState } from "react";
import QRCode from "react-qr-code";

type SessionResponse = {
  token: string;
  start_time: string;
  end_time: string;
  active: boolean;
};

export default function AdminPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [session, setSession] = useState<SessionResponse | null>(null);
  const [checkinUrl, setCheckinUrl] = useState("");
  const [reused, setReused] = useState(false);

  async function createSession() {
    setLoading(true);
    setError("");

    const res = await fetch("/api/admin/create-session", {
      method: "POST",
    });

    const data = await res.json();

    setLoading(false);

    if (!res.ok) {
      setError(data.error || "Fehler beim Erstellen der Session.");
      return;
    }

    setSession(data.session);
    setCheckinUrl(data.checkinUrl);
    setReused(Boolean(data.reused));
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(checkinUrl);
    } catch {
      setError("Link konnte nicht kopiert werden.");
    }
  }

  return (
    <main className="min-h-screen p-6">
      <div className="mx-auto max-w-2xl rounded-2xl border p-6 shadow-sm">
        <h1 className="text-3xl font-bold mb-2">PPCH Admin</h1>
        <p className="text-gray-600 mb-6">
          Starte den Spielabend und zeige den QR-Code vor Ort.
        </p>

        <button
          onClick={createSession}
          disabled={loading}
          className="rounded-xl bg-black px-5 py-3 text-white disabled:opacity-50"
        >
          {loading ? "Erstelle Session..." : "Spielabend starten"}
        </button>

        {error ? (
          <p className="mt-4 text-sm text-red-600">{error}</p>
        ) : null}

        {session && checkinUrl ? (
          <div className="mt-8 space-y-6">
            <div className="rounded-xl border p-4">
              <p className="text-sm text-gray-500 mb-2">
                {reused
                  ? "Vorhandene aktive Session verwendet"
                  : "Neue Session erstellt"}
              </p>

              <p className="mb-2">
                <strong>Token:</strong> {session.token}
              </p>

              <p className="mb-2">
                <strong>Start:</strong>{" "}
                {new Date(session.start_time).toLocaleString("de-DE")}
              </p>

              <p>
                <strong>Ende:</strong>{" "}
                {new Date(session.end_time).toLocaleString("de-DE")}
              </p>
            </div>

            <div className="rounded-xl border p-6 flex flex-col items-center gap-4 bg-white">
              <QRCode value={checkinUrl} size={220} />
              <p className="text-sm text-center text-gray-600 break-all">
                {checkinUrl}
              </p>
              <button
                onClick={copyLink}
                className="rounded-lg border px-4 py-2"
              >
                Link kopieren
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}