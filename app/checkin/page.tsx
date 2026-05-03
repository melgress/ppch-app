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
      try {
        const token = params.get("token");
        const userId = localStorage.getItem("ppch_user_id");

        if (!userId) {
            localStorage.setItem("ppch_pending_checkin_token", token || "");
            setMessage("Bitte zuerst Namen eingeben. Weiterleitung...");
            setTimeout(() => router.push("/"), 800);
            return;
          }

        if (!token) {
          setMessage("Kein Token gefunden.");
          return;
        }

        // Session laden
        const { data: session, error: sessionError } = await supabase
          .from("sessions")
          .select("*")
          .eq("token", token)
          .eq("active", true)
          .maybeSingle<SessionRow>();

        if (sessionError) {
          console.error(sessionError);
          setMessage("Fehler beim Laden der Session.");
          return;
        }

        if (!session) {
            setMessage("Session nicht gefunden.");
            return;
          }
          
          if (!session.active) {
            setMessage("Dieser Spielabend ist bereits beendet.");
            return;
          }

        const now = new Date();
        const start = new Date(session.start_time);
        const end = new Date(session.end_time);

        if (now < start || now > end) {
          setMessage("Diese Session ist aktuell nicht gültig.");
          return;
        }

        // Check-in speichern (wichtig: onConflict!)
        const { error: attendanceError } = await supabase
          .from("attendance")
          .upsert(
            {
              user_id: userId,
              session_id: session.id,
            },
            {
              onConflict: "user_id,session_id",
              ignoreDuplicates: true,
            }
          );

        if (attendanceError) {
          console.error("attendanceError:", attendanceError);
          setMessage(
            `Check-in konnte nicht gespeichert werden: ${attendanceError.message}`
          );
          return;
        }

        // Session lokal speichern
        localStorage.setItem("ppch_session_id", session.id);
        localStorage.setItem("ppch_session_token", session.token);

        setMessage("Check-in erfolgreich. Weiterleitung...");

        setTimeout(() => {
          router.push("/tracker");
        }, 800);
      } catch (err) {
        console.error(err);
        setMessage("Unerwarteter Fehler beim Check-in.");
      }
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