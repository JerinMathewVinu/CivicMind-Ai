function getCookie(name) {
  if (typeof document === "undefined") return null;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return decodeURIComponent(parts.pop().split(";").shift());
  return null;
}

const authListeners = new Set();

function notifyAuthChange(event, session) {
  for (const listener of authListeners) {
    try {
      listener(event, session);
    } catch (e) {
      console.error("Error in auth listener:", e);
    }
  }
}

export function createClient() {
  return {
    auth: {
      async getUser() {
        if (typeof document === "undefined") return { data: { user: null }, error: null };
        const id = getCookie("mock_user_id");
        const email = getCookie("mock_user_email");
        const name = getCookie("mock_user_name");
        const role = getCookie("mock_role");
        const hasOnboarded = getCookie("mock_has_onboarded") === "true";
        
        if (!id) return { data: { user: null }, error: new Error("No active session") };
        
        const user = {
          id,
          email,
          role,
          fullName: name,
          hasOnboarded,
          user_metadata: { full_name: name }
        };
        return { data: { user }, error: null };
      },
      async getSession() {
        const { data: { user } } = await this.getUser();
        return { data: { session: user ? { user } : null }, error: null };
      },
      async signInWithPassword({ email, password }) {
        try {
          const res = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Login failed");
          
          notifyAuthChange("SIGNED_IN", data.session || { user: data.user });
          
          return { data: { user: data.user, session: data.session }, error: null };
        } catch (e) {
          return { data: null, error: e };
        }
      },
      async signUp({ email, password, options }) {
        try {
          const res = await fetch("/api/auth/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email,
              password,
              fullName: options?.data?.full_name || email.split("@")[0]
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Signup failed");
          
          notifyAuthChange("SIGNED_IN", data.session || { user: data.user });
          
          return { data: { user: data.user, session: data.session }, error: null };
        } catch (e) {
          return { data: null, error: e };
        }
      },
      async signOut() {
        try {
          await fetch("/api/auth/logout", { method: "POST" });
          
          notifyAuthChange("SIGNED_OUT", null);
          
          return { error: null };
        } catch (e) {
          return { error: e };
        }
      },
      onAuthStateChange(callback) {
        authListeners.add(callback);
        return {
          data: {
            subscription: {
              unsubscribe() {
                authListeners.delete(callback);
              }
            }
          }
        };
      }
    },
    storage: {
      from(bucket) {
        return {
          async upload(fileName, file, options) {
            try {
              const formData = new FormData();
              formData.append("file", file, fileName);
              formData.append("fileName", fileName);
              formData.append("bucket", bucket);
              
              const res = await fetch("/api/storage/upload", {
                method: "POST",
                body: formData,
              });
              const data = await res.json();
              if (!res.ok) throw new Error(data.error || "Upload failed");
              return { data: { path: data.path }, error: null };
            } catch (e) {
              return { data: null, error: e };
            }
          },
          getPublicUrl(fileName) {
            // Next.js static asset folder mappings mapping: public/uploads -> /uploads
            return {
              data: {
                publicUrl: `/uploads/${fileName}`
              }
            };
          }
        };
      }
    },
    channel(name) {
      return {
        on(event, filter, callback) {
          return this;
        },
        subscribe() {
          return this;
        }
      };
    },
    removeChannel(channel) {
      return this;
    },
    from(table) {
      const chain = {
        update(data) { return this; },
        eq(col, val) { return this; },
        then(onfulfilled) {
          if (onfulfilled) onfulfilled({ data: null, error: null });
          return Promise.resolve({ data: null, error: null });
        }
      };
      return chain;
    }
  };
}
export const supabase = createClient();
