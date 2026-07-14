export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-center py-32 px-16">
        <h1 className="text-4xl font-semibold tracking-tight">SlotFlow</h1>
        <p className="mt-4 text-lg text-[#99A1AF]">
          Multi-tenant booking and scheduling platform.
        </p>
        <div className="mt-8 flex gap-4">
          <a
            href="/login"
            className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white"
          >
            Sign In
          </a>
          <a
            href="/signup"
            className="rounded-lg border border-[#E5E7EB] px-4 py-2 text-sm font-medium text-[#101828]"
          >
            Get Started
          </a>
        </div>
      </main>
    </div>
  );
}
