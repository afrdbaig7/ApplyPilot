"use client";

export default function WorkspaceError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="work-shell">
      <section className="work-card">
        <h1>Something went wrong in your workspace</h1>
        <p>Your saved data is safe. Try reloading this view or return to the homepage.</p>
        <button type="button" onClick={() => reset()}>
          Try again
        </button>{" "}
        <a href="/">Go home</a>
      </section>
    </main>
  );
}
