"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function HomePage() {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const router = useRouter();

  async function handleContinue() {
    setError("");

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Bitte gib deinen Namen ein.");
      return;
    }

    try {
      setLoading(true);

      // User laden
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

      // Falls neu → erstellen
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

      // 👉 User speichern
      localStorage.setItem("ppch_user_id", user.id);
      localStorage.setItem("ppch_user_name", user.name);

      // 🔥 WICHTIG: pending checkin prüfen
      const pendingToken = localStorage.getItem("ppch_pending_checkin_token");

      if (pendingToken) {
        localStorage.removeItem("ppch_pending_checkin_token");
        router.push(`/checkin?token=${pendingToken}`);
        return;
      }

      // 👉 Fallback: bestehende Session nutzen
      const sessionId = localStorage.getItem("ppch_session_id");

      if (sessionId) {
        router.push("/tracker");
      } else {
        setError("Bitte scanne zuerst den QR-Code für den Spielabend.");
      }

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

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Dein Name"
          className="w-full rounded-lg border px-4 py-3 mb-3"
        />

        <button
          onClick={handleContinue}
          disabled={loading}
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