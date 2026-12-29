"use client";
import { useEffect } from "react";
export function Seen({ id }: { id: number }) {
  useEffect(() => {
    const old = document.cookie.match(/(?:^|; )seen=([\d.]*)/)?.[1].split(".") ?? [];
    document.cookie = `seen=${[id, ...old.filter((x) => x && x !== String(id))].slice(0, 8).join(".")}; path=/; max-age=2592000; samesite=lax`;
  }, [id]);
  return null;
}
