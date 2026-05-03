"use client";

import { useState } from "react";
import QRCode from "react-qr-code";

type SessionResponse = {
  id: string;
  token: string;
  start_time: string;
  end_time: string;
  active: boolean;
};

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [creating, setCreating] = useState(false);
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState("");

  const [session, setSession] = useState<SessionResponse | null>(null);
  const [checkinUrl, setCheckinUrl] = useState("");
  const [reused, setReused] = useState(false);

  async function login() {
    setError("");

    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ password }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Login fehlgeschlagen.");
      return;
    }

    setIsLoggedIn(true);
    setPassword("");
  }

  async function logout() {
    await fetch("/api/admin/logout", {
      method: "POST",
    });

    setIsLoggedIn(false);
    setSession(null);
    setCheckinUrl("");
    setError("");
  }

  async function createSession() {
    setCreating(true);
    setError("");

    try {
      const res = await fetch("/api/admin/create-session", {
        method: "POST",
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Fehler beim Erstellen der Session.");
        return;
      }

      setSession(data.session);
      setCheckinUrl(data.checkinUrl);
      setReused(Boolean(data.reused));
    } catch (err) {
      console.error(err);
      setError("Unerwarteter Fehler beim Erstellen.");
    } finally {
      setCreating(false);
    }
  }

  async function endSession() {
    if (!session) return;

    setEnding(true);
    setError("");

    try {
      const res = await fetch("/api/admin/end-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sessionId: session.id }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Session konnte nicht beendet werden.");
        return;
      }

      setSession({ ...session, active: false });
      setCheckinUrl("");
      setReused(false);
    } catch (err) {
      console.error(err);
      setError("Unerwarteter Fehler beim Beenden.");
    } finally {
      setEnding(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(checkinUrl);
    } catch {
      setError("Link konnte nicht kopiert werden.");
    }
  }

  if (!isLoggedIn) {
    return (
      <main className="min-h-screen bg-neutral-100 p-6">
        <div className="mx-auto max-w-md rounded-2xl bg-white p-6 shadow-sm">
          <h1 className="text-3xl font-bold mb-2">PPCH Admin</h1>
          <p className="text-gray-600 mb-6">Admin-Code eingeben.</p>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Admin-Code"
            className="w-full rounded-2xl border px-4 py-3"
          />

          <button
            onClick={login}
            className="mt-4 w-full rounded-2xl bg-black px-4 py-3 font-semibold text-white"
          >
            Einloggen
          </button>

          {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-neutral-100 p-6">
      <div className="mx-auto max-w-2xl rounded-2xl bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-2">PPCH Admin</h1>
            <p className="text-gray-600">
              Starte den Spielabend und zeige den QR-Code vor Ort.
            </p>
          </div>

          <button onClick={logout} className="rounded-xl border px-4 py-2">
            Logout
          </button>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={createSession}
            disabled={creating || ending}
            className="rounded-xl bg-black px-5 py-3 text-white disabled:opacity-50"
          >
            {creating ? "Erstelle Session..." : "Spielabend starten"}
          </button>

          {session?.active ? (
            <button
              onClick={endSession}
              disabled={creating || ending}
              className="rounded-xl border border-red-300 px-5 py-3 text-red-600 disabled:opacity-50"
            >
              {ending ? "Beende..." : "Spielabend beenden"}
            </button>
          ) : null}
        </div>

        {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}

        {session && !session.active ? (
          <p className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            Spielabend wurde beendet.
          </p>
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

            <div className="flex flex-col items-center gap-4 rounded-xl border bg-white p-6">
              <QRCode value={checkinUrl} size={220} />

              <p className="break-all text-center text-sm text-gray-600">
                {checkinUrl}
              </p>

              <button onClick={copyLink} className="rounded-lg border px-4 py-2">
                Link kopieren
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}