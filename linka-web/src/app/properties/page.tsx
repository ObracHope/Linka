import Link from "next/link";
import { Suspense } from "react";
import PropertyFilters from "@/components/Housing/PropertyFilters";

type SearchParams = {
  city?: string;
  min_price?: string;
  max_price?: string;
  bedrooms?: string;
  property_type?: string;
  region_id?: string;
  district_id?: string;
  ward_id?: string;
  street_id?: string;
  house_number?: string;
};

async function getProperties(filters: SearchParams) {
  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";
  const q = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v) q.set(k, v);
  });
  const query = q.toString();
  try {
    const res = await fetch(`${base}/properties${query ? `?${query}` : ""}`, { next: { revalidate: 60 } });
    const json = await res.json();
    return json.data?.properties || [];
  } catch {
    return [];
  }
}

const typeLabels: Record<string, string> = {
  house: "Nyumba",
  apartment: "Apartment",
  studio: "Studio",
  villa: "Villa",
};

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const filters = await searchParams;
  const properties = await getProperties(filters);
  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#2d3e50]">Nyumba za Kupanga</h1>
          <p className="mt-2 text-[#6c757d]">
            Nyumba, apartment, studio — kila tangazo ni unit moja (si hostel).
          </p>
        </div>
        <Link href="/hostels" className="text-sm font-medium text-[#ff6b35] hover:underline">
          Unatafuta hostel? →
        </Link>
      </div>

      <Suspense fallback={<div className="mt-6 h-24 animate-pulse rounded-xl bg-gray-100" />}>
        <PropertyFilters />
      </Suspense>

      {hasFilters && (
        <p className="mt-4 text-sm text-[#6c757d]">
          Matokeo {properties.length} —{" "}
          {filters.city && `mji: ${filters.city}`}
          {filters.property_type && ` · aina: ${typeLabels[filters.property_type] || filters.property_type}`}
        </p>
      )}

      {properties.length === 0 ? (
        <div className="mt-12 rounded-xl border border-dashed p-12 text-center text-[#6c757d]">
          {hasFilters
            ? "Hakuna nyumba zinazolingana na utafutaji wako. Jaribu filters nyingine."
            : "Bado hakuna nyumba zilizowekwa. Endesha seed au ongeza kama landlord."}
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {properties.map((p: {
            id: string;
            title: string;
            type: string;
            price_per_month: number;
            bedrooms?: number;
            bathrooms?: number;
            size_sqm?: number;
            is_furnished?: boolean;
            status: string;
            location?: { address: string; city?: string; area?: string };
          }) => (
            <Link
              key={p.id}
              href={`/properties/${p.id}`}
              className="rounded-xl border bg-white p-6 shadow-sm transition hover:shadow-md"
            >
              <span className="text-xs uppercase tracking-wide text-[#6c757d]">
                {typeLabels[p.type] || p.type}
              </span>
              <h3 className="mt-1 text-lg font-semibold">{p.title}</h3>
              <p className="mt-1 text-sm text-[#6c757d]">
                {p.location?.area ? `${p.location.area}, ` : ""}
                {p.location?.address || p.location?.city}
              </p>
              <p className="mt-3 font-bold text-[#ff6b35]">
                TZS {Number(p.price_per_month).toLocaleString()}/mwezi
              </p>
              <div className="mt-2 flex flex-wrap gap-3 text-xs text-[#6c757d]">
                {p.bedrooms != null && <span>{p.bedrooms} vyumba</span>}
                {p.bathrooms != null && <span>{p.bathrooms} bafu</span>}
                {p.size_sqm != null && <span>{p.size_sqm}m²</span>}
                {p.is_furnished && <span>Imefuliwa</span>}
              </div>
              <span
                className={`mt-3 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                  p.status === "available" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
                }`}
              >
                {p.status === "available" ? "Inapatikana" : p.status}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
