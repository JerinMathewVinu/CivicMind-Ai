import db from "@/lib/sqlite";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDemoUserFromCookies } from "@/lib/demoAuth";

export const dynamic = "force-dynamic";

export async function GET() {
  const isDemo = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("dummy-project");

  if (isDemo) {
    const cookieStore = await cookies();
    const demoUser = getDemoUserFromCookies(cookieStore);
    if (!demoUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(demoUser);
  }

  const cookieStore = await cookies();
  const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  if (!loggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = cookieStore.get("mock_user_id")?.value;
  const email = cookieStore.get("mock_user_email")?.value ? decodeURIComponent(cookieStore.get("mock_user_email").value) : "";
  const name = cookieStore.get("mock_user_name")?.value ? decodeURIComponent(cookieStore.get("mock_user_name").value) : "";

  const user = {
    id: userId,
    email,
    user_metadata: { full_name: name }
  };

  let profile = db.prepare("SELECT * FROM profiles WHERE id = ?").get(user.id);

  if (!profile) {
    const emailProfile = db.prepare("SELECT * FROM profiles WHERE email = ?").get(user.email);

    if (emailProfile) {
      db.prepare("UPDATE profiles SET id = ? WHERE id = ?").run(user.id, emailProfile.id);
      profile = db.prepare("SELECT * FROM profiles WHERE id = ?").get(user.id);
    } else {
      db.prepare(`
        INSERT INTO profiles (id, email, full_name, role, has_onboarded, password)
        VALUES (?, ?, ?, 'helper', 0, '1234567890')
      `).run(user.id, user.email, user.user_metadata?.full_name || user.email?.split("@")[0]);
      profile = db.prepare("SELECT * FROM profiles WHERE id = ?").get(user.id);
    }
  }

  return NextResponse.json({
    id:           profile.id,
    role:         profile.role,
    fullName:     profile.full_name,
    email:        profile.email,
    avatarUrl:    profile.avatar_url,
    phone:        profile.phone,
    hasOnboarded: profile.has_onboarded === 1,
  });
}

export async function PATCH(request) {
  let body;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const isDemo = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("dummy-project");

  if (isDemo) {
    const cookieStore = await cookies();
    const demoUser = getDemoUserFromCookies(cookieStore);
    if (!demoUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let mockOnboarded = demoUser.hasOnboarded;
    let customName = demoUser.fullName;
    let customPhone = demoUser.phone;

    if ("has_onboarded" in body) {
      mockOnboarded = body.has_onboarded;
      cookieStore.set("mock_has_onboarded", mockOnboarded ? "true" : "false", { path: "/" });
    }
    if ("full_name" in body) {
      customName = body.full_name;
      cookieStore.set("mock_user_name", encodeURIComponent(customName), { path: "/" });
    }
    if ("phone" in body) {
      customPhone = body.phone;
      cookieStore.set("mock_user_phone", encodeURIComponent(customPhone), { path: "/" });
    }

    return NextResponse.json({
      id: demoUser.id,
      role: demoUser.role,
      fullName: customName,
      email: demoUser.email,
      phone: customPhone,
      hasOnboarded: mockOnboarded,
    });
  }

  const cookieStore = await cookies();
  const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  if (!loggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = cookieStore.get("mock_user_id")?.value;
  const email = cookieStore.get("mock_user_email")?.value ? decodeURIComponent(cookieStore.get("mock_user_email").value) : "";
  const name = cookieStore.get("mock_user_name")?.value ? decodeURIComponent(cookieStore.get("mock_user_name").value) : "";

  const user = {
    id: userId,
    email,
    user_metadata: { full_name: name }
  };

  const allowed = ["has_onboarded", "full_name", "phone", "avatar_url"];
  const update = {};
  for (const key of allowed) {
    if (key in body) update[key] = body[key];
  }

  if (!Object.keys(update).length) {
    return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
  }

  const keys = Object.keys(update);
  const setClause = keys.map(k => {
    if (k === "has_onboarded") return "has_onboarded = ?";
    return `${k} = ?`;
  }).join(", ");

  const values = keys.map(k => {
    if (k === "has_onboarded") return update[k] ? 1 : 0;
    return update[k];
  });
  values.push(user.id);

  db.prepare(`UPDATE profiles SET ${setClause} WHERE id = ?`).run(...values);
  const data = db.prepare("SELECT * FROM profiles WHERE id = ?").get(user.id);

  // Update browser cookies too so client getSession() is in sync!
  if ("has_onboarded" in body) {
    cookieStore.set("mock_has_onboarded", body.has_onboarded ? "true" : "false", { path: "/" });
  }
  if ("full_name" in body) {
    cookieStore.set("mock_user_name", encodeURIComponent(body.full_name), { path: "/" });
  }
  if ("phone" in body) {
    cookieStore.set("mock_user_phone", encodeURIComponent(body.phone), { path: "/" });
  }

  return NextResponse.json({
    id:           data.id,
    role:         data.role,
    fullName:     data.full_name,
    email:        data.email,
    hasOnboarded: data.has_onboarded === 1,
  });
}
