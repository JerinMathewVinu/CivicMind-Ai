import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isDemoMode, MOCK_COOKIE_NAMES } from "@/lib/demoAuth";

export async function POST() {
  if (!isDemoMode()) {
    return NextResponse.json({ error: "Demo logout is not enabled" }, { status: 400 });
  }

  const cookieStore = await cookies();
  for (const name of MOCK_COOKIE_NAMES) {
    cookieStore.set(name, "", { path: "/", maxAge: 0 });
  }

  return NextResponse.json({ success: true });
}
