"use client";
import Script from "next/script";
import { useRef } from "react";
import { gql } from "@/lib/graphql-client";
import { setSession } from "@/lib/auth";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const QUERY = `mutation ($c: String!) { loginWithGoogle(credential: $c) { token username } }`;

export default function GoogleButton({ onDone, onError }: { onDone: () => void; onError: (m: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  if (!CLIENT_ID) return null;

  const signIn = async ({ credential }: { credential: string }) => {
    try {
      const { loginWithGoogle: r } = await gql<any>(QUERY, { c: credential });
      setSession(r.token, r.username);
      onDone();
    } catch (e: any) { onError(e.message); }
  };

  const render = () => {
    const id = (window as any).google.accounts.id;
    id.initialize({ client_id: CLIENT_ID, callback: signIn });
    id.renderButton(box.current, { theme: "outline", size: "large", width: 300 });
  };

  return (
    <>
      <Script src="https://accounts.google.com/gsi/client" onReady={render} />
      <div ref={box} className="flex justify-center" />
    </>
  );
}
