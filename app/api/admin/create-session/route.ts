import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";
import { isAdmin } from "@/lib/admin";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

export async function POST() {
    if (!(await isAdmin())) {
        return NextResponse.json(
          { error: "Nicht autorisiert." },
          { status: 401 }
        );
    }
  try {
    // const now = new Date();

    // const start = new Date(now);
    // start.setHours(18, 0, 0, 0);

    // const end = new Date(now);
    // end.setHours(22, 0, 0, 0);

    const now = new Date();

const start = new Date(now.getTime() - 10 * 60 * 1000);
const end = new Date(now.getTime() + 4 * 60 * 60 * 1000);

    const { data: existingSession, error: existingError } = await supabase
      .from("sessions")
      .select("id, token, start_time, end_time, active")
      .eq("active", true)
      .lte("start_time", end.toISOString())
      .gte("end_time", start.toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingError) {
      return NextResponse.json(
        { error: existingError.message },
        { status: 500 }
      );
    }

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    if (existingSession) {
      return NextResponse.json({
        ok: true,
        session: existingSession,
        checkinUrl: `${baseUrl}/checkin?token=${existingSession.token}`,
        reused: true,
      });
    }

    const token = crypto.randomBytes(16).toString("hex");

    const { data: newSession, error: insertError } = await supabase
      .from("sessions")
      .insert({
        token,
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        active: true,
      })
      .select("id, token, start_time, end_time, active")
      .single();

    if (insertError) {
      return NextResponse.json(
        { error: insertError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      session: newSession,
      checkinUrl: `${baseUrl}/checkin?token=${token}`,
      reused: false,
    });
  } catch (err) {
    console.error(err);

    return NextResponse.json(
      { error: "Session konnte nicht erstellt werden." },
      { status: 500 }
    );
  }
}