"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="shell max-w-xl">
      <h1 className="font-bubble text-3xl">This page didn’t load</h1>
      <p className="my-4">Check your connection, then try again.</p>
      <button type="button" className="btn" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
