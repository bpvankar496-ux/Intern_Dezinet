"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { clearSession, getUser } from "@/lib/auth";

export default function NavBar() {
  const [user, setUser] = useState<string | null>(null);
  useEffect(() => setUser(getUser()), []);
  return (
    <nav className="flex items-center gap-6 border-b px-6 py-3">
      <span className="font-bold">AI Workflow Engine</span>
      <Link href="/dashboard" className="hover:underline">Dashboard</Link>
      <Link href="/workflows" className="hover:underline">My Workflows</Link>
      <span className="flex-1" />
      {user && <span className="text-sm opacity-70">{user}</span>}
      {user && <button className="text-sm underline" onClick={() => { clearSession(); window.location.href = "/login"; }}>Log out</button>}
    </nav>
  );
}
