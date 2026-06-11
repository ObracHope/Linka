import Link from "next/link";
import { Suspense } from "react";
import HostelSearchView from "@/components/Housing/HostelSearchView";

async function getHostels() {
  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";
  try {
    const res = await fetch(`${base}/hostels`, { next: { revalidate: 60 } });
    const json = await res.json();
    return json.data?.hostels || [];
  } catch {
    return [];
  }
}

export default async function HostelsPage() {
  const hostels = await getHostels();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#2d3e50]">Hostels Nearby</h1>
          <p className="mt-2 text-[#6c757d]">
            Tafuta kwa Mkoa → Wilaya → Kata → Mtaa → Nyumba Namba
          </p>
        </div>
        <Link href="/properties" className="text-sm font-medium text-[#ff6b35] hover:underline">
          Rent a house/apartment →
        </Link>
      </div>

      <Suspense fallback={<div className="mt-6 h-40 animate-pulse rounded-xl bg-gray-100" />}>
        <HostelSearchView initialHostels={hostels} />
      </Suspense>
    </div>
  );
}
