"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { clearSession, getUser } from "@/lib/auth";

export default function NavBar() {
  // reads the saved user in the browser; the server renders it as logged out
  const user = useSyncExternalStore(() => () => {}, getUser, () => null);
  return (
    <nav className="sticky top-0 z-20 flex flex-wrap items-center gap-x-3 gap-y-2 sm:gap-6 border-b bg-[#f5f1e8]/85 px-3 py-3 backdrop-blur sm:px-6">
      <Link href="/" className="flex items-center gap-2 font-bold">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-green-600 text-sm text-white">⛓</span>
        <span className="hidden sm:inline">AI Workflow Engine</span>
      </Link>
      <Link href="/dashboard" className="text-sm text-stone-600 hover:text-stone-900">Dashboard</Link>
      <Link href="/workflows" className="text-sm text-stone-600 hover:text-stone-900">My Workflows</Link>
      <span className="flex-1" />
      {user && (
        <span className="flex items-center gap-2 rounded-full border bg-white px-3 py-1 text-sm">
          <i className="grid h-5 w-5 place-items-center rounded-full bg-green-100 text-xs font-semibold not-italic text-green-700">{user[0]?.toUpperCase()}</i>
          <span className="hidden sm:inline">{user}</span>
        </span>
      )}
      {user && (
        <button className="rounded-lg border bg-white px-3 py-1 text-sm hover:bg-stone-50" onClick={() => { clearSession(); window.location.href = "/"; }}>
          Log out
        </button>
      )}
    </nav>
  );
}