"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

type SessionRow = {
  id: string;
  token: string;
  start_time: string;
  end_time: string;
  active: boolean;
};

export default function CheckinPage() {
  const params = useSearchParams();
  const router = useRouter();
  const [message, setMessage] = useState("Check-in wird geprüft...");

  useEffect(() => {
    async function run() {
      const token = params.get("token");
      const userId = localStorage.getItem("ppch_user_id");

      if (!userId) {
        setMessage("Kein Nutzer gefunden. Bitte zuerst Namen eingeben.");
        return;
      }

      if (!token) {
        setMessage("Kein Token gefunden.");
        return;
      }

      const { data, error } = await supabase
        .from("sessions")
        .select("*")
        .eq("token", token)
        .eq("active", true)
        .maybeSingle<SessionRow>();

      if (error || !data) {
        setMessage("Session nicht gefunden.");
        return;
      }

      const now = new Date();
      const start = new Date(data.start_time);
      const end = new Date(data.end_time);

      if (now < start || now > end) {
        setMessage("Diese Session ist aktuell nicht gültig.");
        return;
      }

      localStorage.setItem("ppch_session_id", data.id);
      localStorage.setItem("ppch_session_token", data.token);

      setMessage("Check-in erfolgreich. Weiterleitung...");
      setTimeout(() => router.push("/tracker"), 800);
    }

    run();
  }, [params, router]);

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="rounded-2xl border p-6 shadow-sm">
        <p>{message}</p>
      </div>
    </main>
  );
}