"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/services/api";

function VerifyOtpForm() {
  const router = useRouter();
  const params = useSearchParams();
  const phone = params.get("phone") || "";
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await api.verifyOtp(phone, code) as {
        data: { access_token: string; user?: { id: string; full_name?: string; role?: string } };
      };
      api.setToken(res.data.access_token);
      if (res.data.user) api.setUser(res.data.user);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl font-bold text-[#2d3e50]">Verify your phone</h1>
      <p className="mt-2 text-sm text-[#6c757d]">Enter the 6-digit code sent to {phone}</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        <input
          type="text"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          className="w-full rounded-lg border px-4 py-3 text-center text-2xl tracking-widest"
          placeholder="000000"
          required
        />
        <button
          type="submit"
          disabled={loading || code.length !== 6}
          className="w-full rounded-lg bg-[#ff6b35] py-3 font-semibold text-white hover:bg-[#e55a28] disabled:opacity-50"
        >
          {loading ? "Verifying..." : "Verify"}
        </button>
      </form>
    </div>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading...</div>}>
      <VerifyOtpForm />
    </Suspense>
  );
}
