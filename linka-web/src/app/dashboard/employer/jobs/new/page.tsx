"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/services/api";

export default function NewJobPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [requirements, setRequirements] = useState("");
  const [location, setLocation] = useState("Dar es Salaam");
  const [jobType, setJobType] = useState("full_time");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!api.getToken()) {
      router.push("/auth/login");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await api.createJob({
        title,
        description,
        requirements,
        location,
        job_type: jobType,
        salary_min: salaryMin ? parseFloat(salaryMin) : undefined,
        salary_max: salaryMax ? parseFloat(salaryMax) : undefined,
      });
      router.push("/jobs");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to post job");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/jobs" className="text-sm text-[#ff6b35] hover:underline">← Jobs</Link>
      <h1 className="mt-4 text-3xl font-bold">Post a Job</h1>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        {error && <p className="rounded bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Job title" className="w-full rounded-lg border px-4 py-2" required />
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" className="w-full rounded-lg border px-4 py-2" rows={5} required />
        <textarea value={requirements} onChange={(e) => setRequirements(e.target.value)} placeholder="Requirements" className="w-full rounded-lg border px-4 py-2" rows={3} />
        <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" className="w-full rounded-lg border px-4 py-2" />
        <select value={jobType} onChange={(e) => setJobType(e.target.value)} className="w-full rounded-lg border px-4 py-2">
          <option value="full_time">Full time</option>
          <option value="part_time">Part time</option>
          <option value="contract">Contract</option>
          <option value="internship">Internship</option>
          <option value="remote">Remote</option>
        </select>
        <div className="grid gap-4 sm:grid-cols-2">
          <input type="number" value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} placeholder="Salary min (TZS)" className="rounded-lg border px-4 py-2" />
          <input type="number" value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} placeholder="Salary max (TZS)" className="rounded-lg border px-4 py-2" />
        </div>
        <button type="submit" disabled={loading} className="w-full rounded-lg bg-[#ff6b35] py-3 font-semibold text-white disabled:opacity-50">
          {loading ? "Posting..." : "Post Job"}
        </button>
      </form>
    </div>
  );
}
