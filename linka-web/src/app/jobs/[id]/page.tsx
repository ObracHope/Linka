"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/services/api";

type Job = {
  id: string;
  title: string;
  description: string;
  requirements?: string;
  job_type?: string;
  location?: string;
  salary_min?: number;
  salary_max?: number;
  employer_name?: string;
};

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [coverLetter, setCoverLetter] = useState("");
  const [cvUrl, setCvUrl] = useState("");
  const [cvName, setCvName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.getJob(id).then((res: { data: Job }) => setJob(res.data)).catch(() => setJob(null));
  }, [id]);

  const handleCv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!api.getToken()) {
      router.push("/auth/login");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const res = await api.uploadFile(file, "cv");
      setCvUrl(res.data.url);
      setCvName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "CV upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cvUrl) {
      setError("Please upload your CV (PDF)");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await api.applyForJob(id, { cv_url: cvUrl, cover_letter: coverLetter });
      setMessage("Application submitted successfully!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Application failed");
    } finally {
      setLoading(false);
    }
  };

  if (!job) {
    return <div className="p-10 text-center">Loading job...</div>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/jobs" className="text-sm text-[#ff6b35] hover:underline">← All jobs</Link>
      <h1 className="mt-4 text-3xl font-bold text-[#2d3e50]">{job.title}</h1>
      <p className="mt-2 text-[#6c757d]">
        {job.employer_name} · {job.location} · {job.job_type?.replace("_", " ")}
      </p>
      {(job.salary_min || job.salary_max) && (
        <p className="mt-2 font-bold text-[#ff6b35]">
          TZS {Number(job.salary_min || 0).toLocaleString()} – {Number(job.salary_max || 0).toLocaleString()}
        </p>
      )}

      <div className="mt-8 rounded-xl border bg-white p-6">
        <h2 className="font-semibold">Description</h2>
        <p className="mt-2 whitespace-pre-wrap text-sm text-[#6c757d]">{job.description}</p>
        {job.requirements && (
          <>
            <h2 className="mt-6 font-semibold">Requirements</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm text-[#6c757d]">{job.requirements}</p>
          </>
        )}
      </div>

      <form onSubmit={handleApply} className="mt-8 space-y-4 rounded-xl border bg-white p-6">
        <h2 className="text-lg font-semibold">Apply for this job</h2>
        {error && <p className="rounded bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        {message && <p className="rounded bg-green-50 p-3 text-sm text-green-700">{message}</p>}

        <div>
          <label className="block text-sm font-medium">CV (PDF)</label>
          <input
            type="file"
            accept="application/pdf"
            onChange={handleCv}
            disabled={uploading}
            className="mt-1 w-full text-sm"
          />
          {uploading && <p className="mt-1 text-sm text-[#6c757d]">Uploading CV...</p>}
          {cvName && <p className="mt-1 text-sm text-green-700">✓ {cvName}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium">Cover letter (optional)</label>
          <textarea
            value={coverLetter}
            onChange={(e) => setCoverLetter(e.target.value)}
            className="mt-1 w-full rounded-lg border px-4 py-2"
            rows={4}
          />
        </div>

        <button
          type="submit"
          disabled={loading || uploading}
          className="w-full rounded-lg bg-[#ff6b35] py-3 font-semibold text-white disabled:opacity-50"
        >
          {loading ? "Submitting..." : "Submit Application"}
        </button>
      </form>
    </div>
  );
}
