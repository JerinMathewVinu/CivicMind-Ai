import { NextResponse } from "next/server";

export async function updateSession(request) {
  const supabaseResponse = NextResponse.next({ request });

  // Check login cookies
  const loggedIn = request.cookies.get("mock_logged_in")?.value === "true";
  const userId = request.cookies.get("mock_user_id")?.value;

  const user = loggedIn && userId ? { id: userId } : null;

  // Protected routes gate
  const protectedPaths = ["/helper", "/admin", "/worker"];
  const isProtected = protectedPaths.some((p) =>
    request.nextUrl.pathname.startsWith(p)
  );

  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
