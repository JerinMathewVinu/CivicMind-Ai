import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbDir = path.resolve(__dirname, "../database");

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, "civicmind.db");
const db = new Database(dbPath);

// Enable foreign key constraints
db.pragma("foreign_keys = ON");

// Initialize Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY,
    full_name TEXT,
    email TEXT UNIQUE,
    phone TEXT,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'helper',
    has_onboarded INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    password TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS workers (
    id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
    zone TEXT,
    type TEXT,
    is_available INTEGER NOT NULL DEFAULT 1,
    current_lat REAL,
    current_lng REAL,
    last_location_update TEXT,
    active_task_count INTEGER NOT NULL DEFAULT 0,
    total_completed INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    reporter_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    voice_url TEXT,
    lat REAL,
    lng REAL,
    address TEXT,
    category TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    priority TEXT NOT NULL DEFAULT 'medium',
    upvotes INTEGER NOT NULL DEFAULT 0,
    ai_category TEXT,
    ai_priority TEXT,
    ai_confidence REAL,
    ai_summary TEXT,
    ai_suggested_action TEXT,
    yolo_detections TEXT,
    nlp_category TEXT,
    nlp_confidence REAL,
    xgb_priority_score REAL,
    severity_score REAL,
    duplicate_score REAL,
    duplicate_of TEXT REFERENCES reports(id),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    report_id TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    worker_id TEXT NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
    assigned_by TEXT REFERENCES profiles(id),
    status TEXT NOT NULL DEFAULT 'assigned',
    before_image TEXT,
    after_image TEXT,
    notes TEXT,
    assigned_at TEXT DEFAULT CURRENT_TIMESTAMP,
    started_at TEXT,
    completed_at TEXT
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT,
    type TEXT,
    is_read INTEGER NOT NULL DEFAULT 0,
    metadata TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS alerts (
    id TEXT PRIMARY KEY,
    report_id TEXT REFERENCES reports(id) ON DELETE CASCADE,
    severity TEXT,
    message TEXT,
    acknowledged INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS model_feedback (
    id TEXT PRIMARY KEY,
    report_id TEXT REFERENCES reports(id) ON DELETE SET NULL,
    predicted_priority TEXT,
    actual_priority_after_review TEXT,
    officer_id TEXT REFERENCES profiles(id),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS announcements (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    message TEXT,
    type TEXT,
    created_by TEXT REFERENCES profiles(id),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS inspections (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    zone TEXT,
    frequency TEXT,
    status TEXT,
    inspector TEXT,
    last_inspected TEXT,
    next_due TEXT,
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS asset_history (
    id TEXT PRIMARY KEY,
    asset_name TEXT NOT NULL,
    zone TEXT,
    repair_type TEXT,
    cost REAL,
    technician TEXT,
    repaired_at TEXT
  );

  CREATE TABLE IF NOT EXISTS recurring_tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    zone TEXT,
    frequency TEXT,
    status TEXT,
    description TEXT,
    last_run TEXT,
    next_run TEXT
  );

  CREATE TABLE IF NOT EXISTS departments (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    enabled INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS worker_departments (
    worker_id TEXT REFERENCES workers(id) ON DELETE CASCADE,
    department_id TEXT REFERENCES departments(id) ON DELETE CASCADE,
    PRIMARY KEY (worker_id, department_id)
  );

  CREATE TABLE IF NOT EXISTS category_mappings (
    category TEXT PRIMARY KEY,
    department_id TEXT REFERENCES departments(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS assignment_history (
    id TEXT PRIMARY KEY,
    report_id TEXT REFERENCES reports(id) ON DELETE CASCADE,
    worker_id TEXT REFERENCES workers(id) ON DELETE CASCADE,
    status TEXT NOT NULL,
    notes TEXT,
    changed_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
    changed_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS worker_performance (
    worker_id TEXT PRIMARY KEY REFERENCES workers(id) ON DELETE CASCADE,
    avg_resolution_time REAL DEFAULT 0.0,
    rating REAL DEFAULT 5.0,
    completed_count INTEGER DEFAULT 0
  );
`);

try { db.exec("ALTER TABLE workers ADD COLUMN type TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE workers ADD COLUMN employee_id TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE workers ADD COLUMN role TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE workers ADD COLUMN availability_status TEXT DEFAULT 'Available'"); } catch (e) {}
try { db.exec("ALTER TABLE reports ADD COLUMN department_id TEXT"); } catch (e) {}

// Helper to seed data if empty
const countProfiles = db.prepare("SELECT COUNT(*) as count FROM profiles").get();
if (countProfiles.count === 0) {
  console.log("🌱 Database is empty. Seeding bootstrap data...");

  // 1. Seed profiles
  const users = [
    { id: "dummy-admin-uid", email: "admin", fullName: "Municipal Administrator", role: "admin", password: "1234567890", hasOnboarded: 1 },
    { id: "dummy-worker-uid", email: "worker@civicsense.com", fullName: "Lead Technician", role: "worker", password: "Worker@123", hasOnboarded: 1 },
    { id: "dummy-helper-uid", email: "helper@civicsense.com", fullName: "Citizen Inspector", role: "helper", password: "Helper@123", hasOnboarded: 0 },
  ];

  const insertProfile = db.prepare(`
    INSERT OR IGNORE INTO profiles (id, email, full_name, role, password, has_onboarded)
    VALUES (@id, @email, @fullName, @role, @password, @hasOnboarded)
  `);

  for (const user of users) {
    insertProfile.run(user);
  }

  // 2. Seed worker extended record
  db.prepare(`
    INSERT OR IGNORE INTO workers (id, zone, is_available, active_task_count, total_completed)
    VALUES ('dummy-worker-uid', 'Zone A', 1, 1, 12)
  `).run();

  // 3. Seed reports
  const reports = [
    {
      id: "dummy-r1",
      title: "Large Pothole near Junction",
      description: "Deep pothole causing vehicle damage. Need immediate patching.",
      category: "pothole",
      status: "pending",
      priority: "high",
      lat: 26.7271,
      lng: 88.3953,
      reporter_id: "dummy-helper-uid",
      image_url: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?w=400&q=80",
      created_at: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      id: "dummy-r2",
      title: "Overflowing Garbage Bin",
      description: "Trash not collected for 3 days. Foul smell and stray dogs gathered.",
      category: "garbage",
      status: "in_progress",
      priority: "medium",
      lat: 26.7290,
      lng: 88.3980,
      reporter_id: "dummy-helper-uid",
      image_url: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=400&q=80",
      created_at: new Date(Date.now() - 14400000).toISOString(),
    },
    {
      id: "dummy-r3",
      title: "Broken LED Streetlight",
      description: "Entire street segment is pitch dark, making it unsafe after 7 PM.",
      category: "streetlight",
      status: "resolved",
      priority: "low",
      lat: 26.7250,
      lng: 88.3910,
      reporter_id: "dummy-helper-uid",
      image_url: "https://images.unsplash.com/photo-1509024644558-2f56ce76c490?w=400&q=80",
      created_at: new Date(Date.now() - 86400000).toISOString(),
    },
  ];

  const insertReport = db.prepare(`
    INSERT OR IGNORE INTO reports (id, title, description, category, status, priority, lat, lng, reporter_id, image_url, created_at)
    VALUES (@id, @title, @description, @category, @status, @priority, @lat, @lng, @reporter_id, @image_url, @created_at)
  `);

  for (const r of reports) {
    insertReport.run(r);
  }

  // 4. Seed tasks
  db.prepare(`
    INSERT OR IGNORE INTO tasks (id, worker_id, report_id, status, assigned_at)
    VALUES ('dummy-t1', 'dummy-worker-uid', 'dummy-r1', 'assigned', '${new Date(Date.now() - 7200000).toISOString()}')
  `).run();
  db.prepare(`
    INSERT OR IGNORE INTO tasks (id, worker_id, report_id, status, assigned_at, started_at)
    VALUES ('dummy-t2', 'dummy-worker-uid', 'dummy-r2', 'in_progress', '${new Date(Date.now() - 86400000).toISOString()}', '${new Date(Date.now() - 3600000).toISOString()}')
  `).run();

  // 5. Seed announcements
  const announcements = [
    {
      id: "dummy-a1",
      title: "New Reporting Feature Live",
      message: "Citizens can now attach voice notes to their reports for clearer communication.",
      type: "feature",
      created_by: "dummy-admin-uid",
      created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: "dummy-a2",
      title: "Monsoon Drain Cleaning Drive",
      message: "All Zone B drains will be cleared between April 20–25. Expect minor disruptions.",
      type: "alert",
      created_by: "dummy-admin-uid",
      created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
    },
    {
      id: "dummy-a3",
      title: "Q1 Resolution Rate: 87%",
      message: "Great work by our field teams. 87% of reported issues resolved within 48 hours.",
      type: "update",
      created_by: "dummy-admin-uid",
      created_at: new Date(Date.now() - 86400000 * 10).toISOString(),
    },
  ];

  const insertAnnouncement = db.prepare(`
    INSERT OR IGNORE INTO announcements (id, title, message, type, created_by, created_at)
    VALUES (@id, @title, @message, @type, @created_by, @created_at)
  `);

  for (const a of announcements) {
    insertAnnouncement.run(a);
  }

  // 6. Seed maintenance inspections, asset_history, recurring_tasks
  const now = Date.now();
  const inspections = [
    { id: "insp-1", title: "Zone A Drainage System Check", zone: "Zone A", frequency: "monthly", status: "overdue", inspector: "Rajan M.", last_inspected: new Date(now - 86400000 * 45).toISOString(), next_due: new Date(now - 86400000 * 15).toISOString(), notes: "Blockage observed near junction 3" },
    { id: "insp-2", title: "Streetlight Grid Inspection – Zone B", zone: "Zone B", frequency: "quarterly", status: "due_soon", inspector: "Seema K.", last_inspected: new Date(now - 86400000 * 80).toISOString(), next_due: new Date(now + 86400000 * 5).toISOString(), notes: null },
    { id: "insp-3", title: "Pothole Patching Audit", zone: "Zone C", frequency: "weekly", status: "completed", inspector: "Lead Technician", last_inspected: new Date(now - 86400000 * 2).toISOString(), next_due: new Date(now + 86400000 * 5).toISOString(), notes: "All major potholes patched" },
    { id: "insp-4", title: "Garbage Bin Sanitation – Zone D", zone: "Zone D", frequency: "weekly", status: "pending", inspector: "Unassigned", last_inspected: null, next_due: new Date(now + 86400000 * 2).toISOString(), notes: null },
  ];
  const insertInspection = db.prepare(`
    INSERT OR IGNORE INTO inspections (id, title, zone, frequency, status, inspector, last_inspected, next_due, notes)
    VALUES (@id, @title, @zone, @frequency, @status, @inspector, @last_inspected, @next_due, @notes)
  `);
  for (const i of inspections) {
    insertInspection.run(i);
  }

  const assetHistory = [
    { id: "ah-1", asset_name: "Pump Station 3", zone: "Zone A", repair_type: "Motor Replacement", cost: 42500, technician: "Rajan M.", repaired_at: new Date(now - 86400000 * 8).toISOString() },
    { id: "ah-2", asset_name: "LED Streetlight #42", zone: "Zone B", repair_type: "Ballast Repair", cost: 3800, technician: "Seema K.", repaired_at: new Date(now - 86400000 * 15).toISOString() },
    { id: "ah-3", asset_name: "Road Roller RL-07", zone: "Zone C", repair_type: "Tyre Change", cost: 12000, technician: "Arvind P.", repaired_at: new Date(now - 86400000 * 22).toISOString() },
    { id: "ah-4", asset_name: "Garbage Compactor GC-02", zone: "Zone D", repair_type: "Hydraulic Seal Fix", cost: 9500, technician: "Lead Technician", repaired_at: new Date(now - 86400000 * 30).toISOString() },
  ];
  const insertAssetHistory = db.prepare(`
    INSERT OR IGNORE INTO asset_history (id, asset_name, zone, repair_type, cost, technician, repaired_at)
    VALUES (@id, @asset_name, @zone, @repair_type, @cost, @technician, @repaired_at)
  `);
  for (const ah of assetHistory) {
    insertAssetHistory.run(ah);
  }

  const recurringTasks = [
    { id: "rt-1", title: "Weekly Street Sweeping – Zone A", zone: "Zone A", frequency: "weekly", status: "active", description: "Mechanical sweeping of all main roads", last_run: new Date(now - 86400000 * 2).toISOString(), next_run: new Date(now + 86400000 * 5).toISOString() },
    { id: "rt-2", title: "Monthly Drain Flushing", zone: "Zone B", frequency: "monthly", status: "active", description: "High-pressure flush of all storm drains", last_run: new Date(now - 86400000 * 12).toISOString(), next_run: new Date(now + 86400000 * 18).toISOString() },
    { id: "rt-3", title: "Quarterly Streetlight Test", zone: "All Zones", frequency: "quarterly", status: "paused", description: "Night-time functional test of all LEDs", last_run: new Date(now - 86400000 * 60).toISOString(), next_run: new Date(now + 86400000 * 30).toISOString() },
  ];
  const insertRecurringTask = db.prepare(`
    INSERT OR IGNORE INTO recurring_tasks (id, title, zone, frequency, status, description, last_run, next_run)
    VALUES (@id, @title, @zone, @frequency, @status, @description, @last_run, @next_run)
  `);
  for (const rt of recurringTasks) {
    insertRecurringTask.run(rt);
  }

  console.log("🌱 Database seeded successfully!");
}

// Seed departments and category mappings independently
try {
  console.log("🌱 Syncing departments and category mappings to match new requirements...");
  
  // Create tables if not exists
  db.exec(`
    CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      enabled INTEGER DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS category_mappings (
      category TEXT PRIMARY KEY,
      department_id TEXT REFERENCES departments(id) ON DELETE SET NULL
    );
  `);

  // Clear existing mappings
  db.prepare("DELETE FROM category_mappings").run();

  // Migrate/clean up existing references in other tables before deleting departments
  try {
    db.prepare("DELETE FROM worker_departments WHERE department_id NOT IN ('dept-pwd', 'dept-sanitation', 'dept-general')").run();
  } catch(e){}
  try {
    db.prepare("UPDATE reports SET department_id = 'dept-general' WHERE department_id NOT IN ('dept-pwd', 'dept-sanitation', 'dept-general')").run();
  } catch(e){}

  // Delete only OTHER old departments, NOT the 3 required ones, to prevent cascade deleting worker mappings
  db.prepare("DELETE FROM departments WHERE id NOT IN ('dept-pwd', 'dept-sanitation', 'dept-general')").run();

  // Insert exactly the 3 requested departments using INSERT OR REPLACE (so we don't trigger cascade delete on workers)
  const depts = [
    { id: "dept-pwd", name: "PWD worker", description: "Potholes, Road Damage, Damaged Footpath, Illegal Parking, Damaged Sign" },
    { id: "dept-sanitation", name: "sanitaion worker", description: "Garbage Dump, Domestic Trash" },
    { id: "dept-general", name: "general worker", description: "Vandalism, Graffiti, Concrete Damage, Other Issues" }
  ];
  const insertDept = db.prepare(`
    INSERT INTO departments (id, name, description, enabled)
    VALUES (?, ?, ?, 1)
    ON CONFLICT(id) DO UPDATE SET name=excluded.name, description=excluded.description
  `);
  for (const d of depts) {
    insertDept.run(d.id, d.name, d.description);
  }

  // Seed category mappings
  const mappings = [
    { category: "pothole", deptId: "dept-pwd" },
    { category: "damaged_road", deptId: "dept-pwd" },
    { category: "damaged_footpath", deptId: "dept-pwd" },
    { category: "illegal_parking", deptId: "dept-pwd" },
    { category: "damaged_sign", deptId: "dept-pwd" },
    
    { category: "garbage", deptId: "dept-sanitation" },
    { category: "garbage_dump", deptId: "dept-sanitation" },
    { category: "illegal_dumping", deptId: "dept-sanitation" },
    { category: "domestic_trash", deptId: "dept-sanitation" },
    
    { category: "vandalism", deptId: "dept-general" },
    { category: "graffiti", deptId: "dept-general" },
    { category: "other", deptId: "dept-general" },
    { category: "concrete_damage", deptId: "dept-general" }
  ];
  const insertMapping = db.prepare("INSERT OR REPLACE INTO category_mappings (category, department_id) VALUES (?, ?)");
  for (const m of mappings) {
    insertMapping.run(m.category, m.deptId);
  }

  // Assign existing workers to their appropriate departments
  try {
    const workerAssignments = [
      { workerId: "dummy-worker-uid", deptId: "dept-sanitation" },
      { workerId: "c047be42-6b0c-4c74-b9c3-8d74d76ac201", deptId: "dept-general" },
      { workerId: "c713c732-3b87-4d8f-b91d-b3d638d3a38f", deptId: "dept-general" },
      { workerId: "26b06ad7-8cdf-4427-9ce0-77d141944e5e", deptId: "dept-general" },
      { workerId: "688dea15-7a95-436b-adac-e8342298aca5", deptId: "dept-sanitation" },
      { workerId: "6170b84b-995f-4739-bb7f-137a2be3856d", deptId: "dept-pwd" },
      { workerId: "bb4e88b0-6cf5-4ed3-9184-2f8ba57b7a65", deptId: "dept-pwd" }
    ];
    const insertWD = db.prepare("INSERT OR IGNORE INTO worker_departments (worker_id, department_id) VALUES (?, ?)");
    for (const wa of workerAssignments) {
      insertWD.run(wa.workerId, wa.deptId);
    }
    // Set them all to Available to reset any stuck test states
    db.prepare("UPDATE workers SET availability_status = 'Available', is_available = 1").run();
  } catch(e){
    console.error("Failed to map workers to departments:", e.message);
  }

  console.log("🌱 Departments and category mappings synced successfully!");
} catch (e) {
  console.error("Failed to seed departments:", e.message);
}

export default db;
