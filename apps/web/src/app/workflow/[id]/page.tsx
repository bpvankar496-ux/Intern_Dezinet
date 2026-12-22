"use client";
import { useParams } from "next/navigation";
import Studio from "@/components/Studio";

export default function WorkflowPage() {
  const { id } = useParams<{ id: string }>();
  return <Studio id={id} />;
}
