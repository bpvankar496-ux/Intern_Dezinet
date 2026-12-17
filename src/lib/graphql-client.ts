import { clearSession, getToken } from "./auth";

const URL = process.env.NEXT_PUBLIC_GRAPHQL_URL ?? "http://localhost:4000/";

export async function gql<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const token = getToken();
  const res = await fetch(URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  const err = json.errors?.[0];
  if (err) {
    // an expired/missing session on a protected call sends the user to the login page
    if (err.extensions?.code === "UNAUTHENTICATED" && /log in/i.test(err.message) && typeof window !== "undefined") {
      clearSession();
      window.location.href = "/login?next=" + encodeURIComponent(window.location.pathname);
    }
    throw new Error(err.message);
  }
  return json.data as T;
}
