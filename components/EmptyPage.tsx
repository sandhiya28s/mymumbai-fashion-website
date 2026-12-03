export default function EmptyPage({ title }: { title: string }) {
  return (
    <section className="mx-auto min-h-[45vh] max-w-7xl px-4 py-16">
      <h1 className="font-serif text-4xl font-bold text-[var(--maroon)]">{title}</h1>
      <h2 className="mt-5 font-serif text-2xl text-[var(--charcoal)]">{title}</h2>
    </section>
  );
}
