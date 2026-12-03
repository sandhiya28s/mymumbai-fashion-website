"use client";

export default function ShopError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 text-center" role="alert">
      <h1 className="font-serif text-3xl font-bold text-[var(--maroon)]">The shop could not load</h1>
      <p className="mt-3 text-[var(--charcoal)]/75">Please try again. If the problem continues, contact our showroom.</p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-6 min-h-11 rounded bg-[var(--maroon)] px-6 font-medium text-white"
      >
        Try again
      </button>
    </section>
  );
}
