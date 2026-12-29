"use client";
import { useEffect } from "react";
export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="wrap pt-10 md:pt-20" role="alert">
      <h1 className="text-display">The drawer is stuck.</h1>
      <p className="mt-7 max-w-[44ch] text-lead">The archive could not be reached. The habits are safe. Please try again in a moment.</p>
      <button type="button" onClick={() => window.location.reload()} className="button mt-9">Try again</button>
    </div>
  );
}
