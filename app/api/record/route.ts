import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const { userId, sessionId, type } = body as {
      userId?: string;
      sessionId?: string;
      type?: "schwimmer" | "gewinner";
    };

    if (!userId || !sessionId || !type) {
      return NextResponse.json(
        { error: "Fehlende Daten." },
        { status: 400 }
      );
    }

    if (!["schwimmer", "gewinner"].includes(type)) {
      return NextResponse.json(
        { error: "Ungültiger Typ." },
        { status: 400 }
      );
    }

    // Session laden
    const { data: session, error: sessionError } = await supabase
      .from("sessions")
      .select("id, start_time, end_time, active")
      .eq("id", sessionId)
      .maybeSingle();

    if (sessionError || !session || !session.active) {
      return NextResponse.json(
        { error: "Ungültige Session." },
        { status: 400 }
      );
    }

    const now = new Date();
    const start = new Date(session.start_time);
    const end = new Date(session.end_time);

    if (now < start || now > end) {
      return NextResponse.json(
        { error: "Session ist nicht aktiv." },
        { status: 400 }
      );
    }

    // Prüfen ob Nutzer eingecheckt ist
    const { data: attendance, error: attendanceError } = await supabase
      .from("attendance")
      .select("id")
      .eq("user_id", userId)
      .eq("session_id", sessionId)
      .maybeSingle();

    if (attendanceError) {
      return NextResponse.json(
        { error: attendanceError.message },
        { status: 500 }
      );
    }

    if (!attendance) {
      return NextResponse.json(
        { error: "Kein gültiger Check-in für diese Session." },
        { status: 403 }
      );
    }

    // Cooldown prüfen
    const { data: lastEvent, error: lastEventError } = await supabase
      .from("events")
      .select("created_at")
      .eq("user_id", userId)
      .eq("session_id", sessionId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (lastEventError) {
      return NextResponse.json(
        { error: lastEventError.message },
        { status: 500 }
      );
    }

    if (lastEvent) {
      const last = new Date(lastEvent.created_at).getTime();
      const diffMs = now.getTime() - last;
      const cooldownMs = 3 * 60 * 1000;

      if (diffMs < cooldownMs) {
        const remaining = Math.ceil((cooldownMs - diffMs) / 1000);
        return NextResponse.json(
          { error: `Cooldown aktiv. Bitte ${remaining}s warten.` },
          { status: 429 }
        );
      }
    }

    // Event speichern
    const { error: insertError } = await supabase.from("events").insert({
      user_id: userId,
      session_id: sessionId,
      type,
    });

    if (insertError) {
      return NextResponse.json(
        { error: insertError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });

  } catch (err) {
    console.error(err);

    return NextResponse.json(
      { error: "Unerwarteter Fehler." },
      { status: 500 }
    );
  }
}