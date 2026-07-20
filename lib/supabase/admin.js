import db from "@/lib/sqlite";
import { QueryBuilder } from "./builder";
import crypto from "crypto";

export function createAdminClient() {
  return {
    auth: {
      admin: {
        async createUser({ email, password, email_confirm, user_metadata }) {
          try {
            const existing = db.prepare("SELECT * FROM profiles WHERE email = ?").get(email);
            if (existing) {
              return { data: null, error: new Error("User already exists") };
            }
            
            const newId = crypto.randomUUID();
            const fullName = user_metadata?.full_name || email.split("@")[0];
            
            // Insert user profile with the password
            db.prepare(`
              INSERT INTO profiles (id, email, full_name, password, role)
              VALUES (?, ?, ?, ?, 'worker')
            `).run(newId, email.toLowerCase(), fullName, password);
            
            return {
              data: {
                user: { id: newId, email, user_metadata }
              },
              error: null
            };
          } catch (e) {
            return { data: null, error: e };
          }
        }
      }
    },
    from(table) {
      return new QueryBuilder(db, table);
    }
  };
}
export default createAdminClient;
