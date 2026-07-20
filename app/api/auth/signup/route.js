import db from "@/lib/sqlite";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { email, password, fullName } = body;
  if (!email || !password || !fullName) {
    return NextResponse.json({ error: "All fields are required" }, { status: 400 });
  }

  // Check if user exists
  const existing = db.prepare("SELECT * FROM profiles WHERE email = ?").get(email);
  if (existing) {
    return NextResponse.json({ error: "User already exists with this email" }, { status: 400 });
  }

  const newId = crypto.randomUUID();

  // Insert into profiles
  db.prepare(`
    INSERT INTO profiles (id, email, full_name, role, password, has_onboarded)
    VALUES (?, ?, ?, 'helper', ?, 0)
  `).run(newId, email.toLowerCase(), fullName, password);

  const cookieStore = await cookies();
  cookieStore.set("mock_logged_in", "true", { path: "/" });
  cookieStore.set("mock_role", "helper", { path: "/" });
  cookieStore.set("mock_user_id", newId, { path: "/" });
  cookieStore.set("mock_user_email", encodeURIComponent(email.toLowerCase()), { path: "/" });
  cookieStore.set("mock_user_name", encodeURIComponent(fullName), { path: "/" });
  cookieStore.set("mock_has_onboarded", "false", { path: "/" });
  cookieStore.set("mock_user_phone", "", { path: "/" });

  const returnedUser = {
    id: newId,
    role: "helper",
    fullName: fullName,
    email: email.toLowerCase(),
    hasOnboarded: false,
  };

  return NextResponse.json({
    user: returnedUser,
    session: { user: returnedUser },
  });
}
