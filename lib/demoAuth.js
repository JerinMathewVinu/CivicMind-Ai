export const DEMO_USERS = [
  {
    email: "admin@civicsense.com",
    password: "Admin@123",
    fullName: "Municipal Administrator",
    role: "admin",
    id: "dummy-admin-uid",
  },
  {
    email: "worker@civicsense.com",
    password: "Worker@123",
    fullName: "Lead Technician",
    role: "worker",
    id: "dummy-worker-uid",
  },
  {
    email: "helper@civicsense.com",
    password: "Helper@123",
    fullName: "Citizen Inspector",
    role: "helper",
    id: "dummy-helper-uid",
  },
];

export const MOCK_COOKIE_NAMES = [
  "mock_logged_in",
  "mock_role",
  "mock_user_id",
  "mock_user_email",
  "mock_user_name",
  "mock_has_onboarded",
  "mock_user_phone",
];

export function isDemoMode() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("dummy-project");
}

export function findDemoUser(email, password) {
  return DEMO_USERS.find(
    (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
  );
}

export function getDemoUserFromCookies(cookieStore) {
  const isLoggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  if (!isLoggedIn) return null;

  const role = cookieStore.get("mock_role")?.value || "helper";
  const id = cookieStore.get("mock_user_id")?.value || "dummy-helper-uid";
  const email = cookieStore.get("mock_user_email")?.value || "citizen@example.com";
  const fullName = cookieStore.get("mock_user_name")?.value || "Resident Citizen";
  const hasOnboarded = cookieStore.get("mock_has_onboarded")?.value === "true";
  const phone = cookieStore.get("mock_user_phone")?.value || "+91 98765 43210";

  return {
    id,
    role,
    fullName: decodeURIComponent(fullName),
    email: decodeURIComponent(email),
    avatarUrl: null,
    phone: decodeURIComponent(phone),
    hasOnboarded: role === "helper" ? hasOnboarded : true,
  };
}

export const MOCK_WORKERS = [
  {
    id: "dummy-worker-uid",
    zone: "Zone A",
    is_available: true,
    current_lat: 26.7271,
    current_lng: 88.3953,
    last_location_update: new Date().toISOString(),
    active_task_count: 1,
    total_completed: 12,
    profile: {
      full_name: "Lead Technician",
      email: "worker@civicsense.com",
      phone: "+91 98765 43211",
      avatar_url: null,
    },
  },
];
