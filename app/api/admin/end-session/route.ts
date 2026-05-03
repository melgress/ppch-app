import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

export async function POST(req: NextRequest) {
  try {
    const { sessionId } = await req.json();

    if (!sessionId) {
      return NextResponse.json(
        { error: "Keine Session ID." },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("sessions")
      .update({ active: false })
      .eq("id", sessionId);

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("end-session error:", err);
    return NextResponse.json(
      { error: "Server Fehler." },
      { status: 500 }
    );
  }
}