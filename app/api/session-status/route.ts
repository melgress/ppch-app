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
      return NextResponse.json({ active: false });
    }

    const { data, error } = await supabase
      .from("sessions")
      .select("id, active, start_time, end_time")
      .eq("id", sessionId)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ active: false });
    }

    const now = new Date();
    const start = new Date(data.start_time);
    const end = new Date(data.end_time);

    const active = Boolean(data.active) && now >= start && now <= end;

    return NextResponse.json({ active });
  } catch {
    return NextResponse.json({ active: false });
  }
}