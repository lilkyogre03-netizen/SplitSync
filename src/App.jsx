export default function App() {
  return (
    <div className="min-h-screen bg-[#0F0F0E] text-[#EDEDE8] flex flex-col items-center justify-center p-4">
      <main className="w-full max-w-sm rounded-xl border border-[#2C2C29] bg-[#1A1A18] p-6 text-center">
        <h1 className="text-2xl font-bold tracking-tight">SplitSync</h1>
        <p className="mt-2 text-sm text-[#8A8A82]">
          Tailwind CSS berhasil dipasang dengan Vite.
        </p>
        <button
          type="button"
          className="mt-6 w-full h-[52px] rounded-[6px] bg-[#E8572A] font-semibold text-white transition hover:opacity-90 active:scale-[0.98]"
        >
          Mulai Latihan
        </button>
      </main>
    </div>
  )
}
