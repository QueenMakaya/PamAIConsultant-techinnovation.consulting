"use client"

import { useState } from "react"

export default function Login({ members, configError }: { members: string[]; configError: string }) {
  const [name, setName] = useState(members[0] ?? "")
  const [code, setCode] = useState("")
  const [error, setError] = useState(configError)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError("")
    const res = await fetch("/api/canvas/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, code }),
    })
    const data = await res.json().catch(() => ({}))
    if (data.ok) window.location.reload()
    else {
      setError(data.error || "Sign-in failed.")
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6">
      <div className="mb-8">
        <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-[#0F3D3E] text-xl font-semibold text-white">FC</div>
        <h1 className="text-3xl font-semibold tracking-tight">Family Canvas</h1>
        <p className="mt-2 text-[#5B6B6C]">Our money, in one picture.</p>
      </div>
      <form onSubmit={submit} className="space-y-4">
        {members.length > 1 && (
          <div className="grid grid-cols-2 gap-2">
            {members.map((m) => (
              <button
                type="button"
                key={m}
                onClick={() => setName(m)}
                className={`rounded-xl border px-3 py-3 text-sm font-medium ${
                  name === m ? "border-[#0F3D3E] bg-[#0F3D3E] text-white" : "border-[#D9D5CC] bg-white"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        )}
        <label className="block">
          <span className="text-sm text-[#5B6B6C]">Personal code</span>
          <input
            type="password"
            autoComplete="current-password"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#D9D5CC] bg-white px-4 py-3 text-base outline-none focus:border-[#0F3D3E]"
          />
        </label>
        {error && <p className="text-sm text-[#B42318]">{error}</p>}
        <button
          disabled={busy || !code || !name}
          className="w-full rounded-xl bg-[#0F3D3E] py-3 font-medium text-white disabled:opacity-50"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  )
}
