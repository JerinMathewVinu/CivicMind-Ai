import db from "@/lib/sqlite";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { email, password } = body;
  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
  }

  const user = db.prepare("SELECT * FROM profiles WHERE email = ?").get(email);
  if (!user || user.password !== password) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const cookieStore = await cookies();
  cookieStore.set("mock_logged_in", "true", { path: "/" });
  cookieStore.set("mock_role", user.role, { path: "/" });
  cookieStore.set("mock_user_id", user.id, { path: "/" });
  cookieStore.set("mock_user_email", encodeURIComponent(user.email), { path: "/" });
  cookieStore.set("mock_user_name", encodeURIComponent(user.full_name || ""), { path: "/" });
  cookieStore.set(
    "mock_has_onboarded",
    user.role === "helper" ? (user.has_onboarded === 1 ? "true" : "false") : "true",
    { path: "/" }
  );
  cookieStore.set("mock_user_phone", encodeURIComponent(user.phone || ""), { path: "/" });

  const returnedUser = {
    id: user.id,
    role: user.role,
    fullName: user.full_name,
    email: user.email,
    hasOnboarded: user.role !== "helper" || user.has_onboarded === 1,
  };

  return NextResponse.json({
    user: returnedUser,
    session: { user: returnedUser },
  });
}
