import db from "@/lib/sqlite";
import { QueryBuilder } from "./builder";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return {
    auth: {
      async getUser() {
        const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
        if (!loggedIn) {
          return { data: { user: null }, error: new Error("No active session found") };
        }
        
        const userId = cookieStore.get("mock_user_id")?.value;
        const email = cookieStore.get("mock_user_email")?.value;
        const name = cookieStore.get("mock_user_name")?.value;
        
        if (!userId) {
          return { data: { user: null }, error: new Error("Session invalid") };
        }
        
        const user = {
          id: userId,
          email: email ? decodeURIComponent(email) : "",
          user_metadata: { full_name: name ? decodeURIComponent(name) : "" }
        };
        return { data: { user }, error: null };
      },
      async getSession() {
        const { data: { user } } = await this.getUser();
        return { data: { session: user ? { user } : null }, error: null };
      }
    },
    from(table) {
      return new QueryBuilder(db, table);
    }
  };
}
export const supabase = null;
export default createClient;
