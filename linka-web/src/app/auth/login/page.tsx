"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/services/api";
import { DEMO_LOGIN } from "@/lib/demo";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await api.login(identifier, password) as {
        data: { access_token: string; user?: { id: string; full_name?: string; role?: string } };
      };
      api.setToken(res.data.access_token);
      if (res.data.user) api.setUser(res.data.user);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
      <h1 className="text-3xl font-bold text-[#2d3e50]">Sign in to LINKA</h1>
      <p className="mt-2 text-sm text-[#6c757d]">
        New here? <Link href="/auth/register" className="text-[#ff6b35] hover:underline">Create an account</Link>
      </p>
      <p className="mt-3 rounded-lg bg-orange-50 px-3 py-2 text-xs text-[#6c757d]">
        Demo: {DEMO_LOGIN.phone} / {DEMO_LOGIN.password}
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        <div>
          <label className="block text-sm font-medium">Phone or email</label>
          <input
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-[#ff6b35]"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-[#ff6b35]"
            required
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setIdentifier(DEMO_LOGIN.phone);
            setPassword(DEMO_LOGIN.password);
          }}
          className="w-full rounded-lg border border-[#ff6b35] py-2 text-sm text-[#ff6b35] hover:bg-orange-50"
        >
          Use demo credentials
        </button>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-[#ff6b35] py-3 font-semibold text-white hover:bg-[#e55a28] disabled:opacity-50"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </div>
  );
}
