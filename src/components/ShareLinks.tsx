"use client";
import { useState, useSyncExternalStore } from "react";

const never = () => () => {};

export function ShareLinks({ title }: { title: string }) {
  const [message, setMessage] = useState("");
  const canShare = useSyncExternalStore(never, () => typeof navigator.share === "function", () => false);
  const url = () => window.location.origin + window.location.pathname;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      setMessage("Link copied");
      setTimeout(() => setMessage(""), 2500);
    } catch {
      setMessage(url());
    }
  }
  async function share() {
    try {
      await navigator.share({ title, text: `${title}. You are probably not the only person who does that.`, url: url() });
    } catch (e) {
      if ((e as Error).name !== "AbortError") await copy();
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-x-6 text-small">
      <button type="button" onClick={copy} className="link min-h-11">Copy link</button>
      {canShare && <button type="button" onClick={share} className="link min-h-11">Share</button>}
      <span role="status" className="break-all text-ink-soft">{message}</span>
    </div>
  );
}
