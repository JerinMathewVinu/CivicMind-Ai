import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isDemoMode, findDemoUser } from "@/lib/demoAuth";

export async function POST(request) {
  if (!isDemoMode()) {
    return NextResponse.json({ error: "Sandbox login is not enabled" }, { status: 400 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { email, password, role: expectedRole } = body;
  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
  }

  const user = findDemoUser(email, password);
  if (!user) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  if (expectedRole && user.role !== expectedRole) {
    return NextResponse.json(
      { error: `This account is not authorized for ${expectedRole} access` },
      { status: 403 }
    );
  }

  const cookieStore = await cookies();
  cookieStore.set("mock_logged_in", "true", { path: "/" });
  cookieStore.set("mock_role", user.role, { path: "/" });
  cookieStore.set("mock_user_id", user.id, { path: "/" });
  cookieStore.set("mock_user_email", encodeURIComponent(user.email), { path: "/" });
  cookieStore.set("mock_user_name", encodeURIComponent(user.fullName), { path: "/" });
  cookieStore.set(
    "mock_has_onboarded",
    user.role === "helper" ? "false" : "true",
    { path: "/" }
  );

  return NextResponse.json({
    id: user.id,
    role: user.role,
    fullName: user.fullName,
    email: user.email,
    hasOnboarded: user.role !== "helper",
  });
}
