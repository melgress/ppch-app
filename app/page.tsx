"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function HomePage() {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const router = useRouter();

  useEffect(() => {
    async function checkLocalSession() {
      const sessionId = localStorage.getItem("ppch_session_id");

      if (!sessionId) {
        setInfo("Aktuell läuft kein Spielabend.");
        setCheckingSession(false);
        return;
      }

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
          setInfo("Aktuell läuft kein Spielabend.");
        }
      } catch (err) {
        console.error(err);
        setInfo("Session konnte nicht geprüft werden.");
      } finally {
        setCheckingSession(false);
      }
    }

    checkLocalSession();
  }, []);

  async function handleContinue() {
    setError("");

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Bitte gib deinen Namen ein.");
      return;
    }

    try {
      setLoading(true);

      const { data: existingUser, error: fetchError } = await supabase
        .from("users")
        .select("id, name")
        .eq("name", trimmedName)
        .maybeSingle();

      if (fetchError) {
        setError(fetchError.message);
        return;
      }

      let user = existingUser;

      if (!user) {
        const { data: newUser, error: insertError } = await supabase
          .from("users")
          .insert({ name: trimmedName })
          .select("id, name")
          .single();

        if (insertError) {
          setError(insertError.message);
          return;
        }

        user = newUser;
      }

      localStorage.setItem("ppch_user_id", user.id);
      localStorage.setItem("ppch_user_name", user.name);

      const pendingToken = localStorage.getItem("ppch_pending_checkin_token");

      if (pendingToken) {
        localStorage.removeItem("ppch_pending_checkin_token");
        router.push(`/checkin?token=${pendingToken}`);
        return;
      }

      const sessionId = localStorage.getItem("ppch_session_id");

      if (!sessionId) {
        setError("Bitte scanne zuerst den QR-Code für den Spielabend.");
        return;
      }

      const statusRes = await fetch("/api/session-status", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sessionId }),
      });

      const statusData = await statusRes.json();

      if (!statusData.active) {
        localStorage.removeItem("ppch_session_id");
        localStorage.removeItem("ppch_session_token");
        setError("Aktuell läuft kein Spielabend. Bitte scanne einen gültigen QR-Code.");
        return;
      }

      router.push("/tracker");
    } catch (err) {
      console.error(err);
      setError("Unerwarteter Fehler.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-neutral-100">
      <div className="w-full max-w-md rounded-2xl border bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold mb-2">PPCH Runde</h1>

        <p className="text-sm text-gray-600 mb-4">
          Gib deinen Namen ein, um fortzufahren.
        </p>

        {checkingSession ? (
          <p className="text-gray-500 text-sm mb-3">Prüfe Session...</p>
        ) : info && !error ? (
          <p className="text-blue-600 text-sm mb-3">{info}</p>
        ) : null}

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Dein Name"
          className="w-full rounded-lg border px-4 py-3 mb-3"
        />

        <button
          onClick={handleContinue}
          disabled={loading || checkingSession}
          className="w-full rounded-lg bg-black text-white py-3 disabled:opacity-50"
        >
          {loading ? "Lädt..." : "Weiter"}
        </button>

        {error ? (
          <p className="text-red-600 text-sm mt-3">{error}</p>
        ) : null}
      </div>
    </main>
  );
}