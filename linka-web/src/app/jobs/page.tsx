import Link from "next/link";

async function getJobs() {
  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";
  try {
    const res = await fetch(`${base}/jobs`, { next: { revalidate: 60 } });
    const json = await res.json();
    return json.data?.jobs || [];
  } catch {
    return [];
  }
}

export default async function JobsPage() {
  const jobs = await getJobs();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#2d3e50]">Jobs & Internships</h1>
          <p className="mt-2 text-[#6c757d]">Find your next opportunity across Tanzania.</p>
        </div>
        <Link href="/dashboard/employer/jobs/new" className="rounded-lg bg-[#ff6b35] px-4 py-2 text-sm font-medium text-white hover:bg-[#e55a28]">
          Post a job
        </Link>
      </div>

      {jobs.length === 0 ? (
        <div className="mt-12 rounded-xl border border-dashed p-12 text-center text-[#6c757d]">
          No jobs posted yet. Employers can post from the dashboard.
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {jobs.map((job: { id: string; title: string; location?: string; job_type?: string; salary_min?: number; salary_max?: number; employer_name?: string }) => (
            <Link
              key={job.id}
              href={`/jobs/${job.id}`}
              className="block rounded-xl border bg-white p-6 transition hover:border-[#ff6b35]"
            >
              <h3 className="text-lg font-semibold">{job.title}</h3>
              <p className="mt-1 text-sm text-[#6c757d]">
                {job.employer_name} · {job.location || "Tanzania"} · {job.job_type?.replace("_", " ")}
              </p>
              {(job.salary_min || job.salary_max) && (
                <p className="mt-2 text-[#ff6b35]">
                  TZS {Number(job.salary_min || 0).toLocaleString()} – {Number(job.salary_max || 0).toLocaleString()}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
