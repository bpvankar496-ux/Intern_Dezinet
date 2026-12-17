import Link from "next/link";

export default function NotFound() {
  return (
    <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }}>
      <h1 style={{ fontSize: 32 }}>Coming Soon</h1>
      <p>This page is the next step of our project.</p>
      <Link href="/" style={{ textDecoration: "underline" }}>Back to Home</Link>
    </main>
  );
}
