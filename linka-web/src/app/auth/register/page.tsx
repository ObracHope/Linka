"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/services/api";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    phone: "",
    email: "",
    full_name: "",
    password: "",
    role: "buyer",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api.register(form);
      router.push(`/auth/verify-otp?phone=${encodeURIComponent(form.phone)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl font-bold text-[#2d3e50]">Create your LINKA account</h1>
      <p className="mt-2 text-sm text-[#6c757d]">
        Already have an account? <Link href="/auth/login" className="text-[#ff6b35] hover:underline">Sign in</Link>
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        {(["full_name", "phone", "email", "password"] as const).map((field) => (
          <div key={field}>
            <label className="block text-sm font-medium capitalize">{field.replace("_", " ")}</label>
            <input
              type={field === "password" ? "password" : field === "email" ? "email" : "text"}
              value={form[field]}
              onChange={(e) => setForm({ ...form, [field]: e.target.value })}
              className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-[#ff6b35]"
              required={field !== "email"}
            />
          </div>
        ))}
        <div>
          <label className="block text-sm font-medium">I am a</label>
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2"
          >
            <option value="buyer">Buyer</option>
            <option value="seller">Seller</option>
            <option value="landlord">Landlord</option>
            <option value="employer">Employer</option>
            <option value="freelancer">Freelancer</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-[#ff6b35] py-3 font-semibold text-white hover:bg-[#e55a28] disabled:opacity-50"
        >
          {loading ? "Creating account..." : "Register"}
        </button>
      </form>
    </div>
  );
}
