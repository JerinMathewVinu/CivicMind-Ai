import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST() {
  const cookieStore = await cookies();
  const cookiesToClear = [
    "mock_logged_in",
    "mock_role",
    "mock_user_id",
    "mock_user_email",
    "mock_user_name",
    "mock_has_onboarded",
    "mock_user_phone",
  ];

  for (const name of cookiesToClear) {
    cookieStore.set(name, "", { path: "/", maxAge: 0 });
  }

  return NextResponse.json({ success: true });
}
