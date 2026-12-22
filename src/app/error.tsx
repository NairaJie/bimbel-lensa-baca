"use client";

import { useEffect } from "react";
import LumaErrorCard from "@/components/LumaErrorCard";

export default function ErrorPage({
  error,
  retry,
  reset,
}: {
  error: unknown;
  retry?: () => void;
  reset?: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <LumaErrorCard
      lencana="Ups, ada gangguan"
      judul="Maaf ya, halamannya lagi bermasalah..."
      onCobaLagi={() => (retry ?? reset)?.()}
    />
  );
}
