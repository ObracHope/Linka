"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import api from "@/services/api";
import LocationDropdowns, { type LocationValues } from "./LocationDropdowns";

type HostelResult = {
  id: string;
  name: string;
  location?: { full_address?: string; house_number?: string };
  availability_status?: string;
  available_rooms?: number;
  price_range?: { min: number; max: number };
  rating?: number;
  total_reviews?: number;
};

export default function HostelSearchView({ initialHostels }: { initialHostels: HostelResult[] }) {
  const urlParams = useSearchParams();
  const [hostels, setHostels] = useState<HostelResult[]>(initialHostels);
  const [location, setLocation] = useState<LocationValues>({
    region_id: urlParams.get("region_id") || "",
    district_id: urlParams.get("district_id") || "",
    ward_id: urlParams.get("ward_id") || "",
    street_id: urlParams.get("street_id") || "",
    house_number: urlParams.get("house_number") || "",
  });
  const [searchQuery, setSearchQuery] = useState(urlParams.get("q") || "");
  const [availableOnly, setAvailableOnly] = useState(true);
  const [loading, setLoading] = useState(false);
  const [filtersLabel, setFiltersLabel] = useState<string | null>(null);

  const handleLocationChange = useCallback((values: LocationValues) => {
    setLocation(values);
  }, []);

  const handleSearch = useCallback(async () => {
    setLoading(true);
    try {
      const hasLocation = Object.values(location).some(Boolean);
      const hasQuery = searchQuery.trim().length > 0;

      if (hasLocation || hasQuery || availableOnly) {
        const params: Record<string, string> = {};
        if (location.region_id) params.region_id = location.region_id;
        if (location.district_id) params.district_id = location.district_id;
        if (location.ward_id) params.ward_id = location.ward_id;
        if (location.street_id) params.street_id = location.street_id;
        if (location.house_number) params.house_number = location.house_number;
        if (searchQuery.trim()) params.q = searchQuery.trim();
        if (availableOnly) params.available_only = "true";

        const res = (await api.searchHostels(params)) as {
          data: HostelResult[];
          meta?: { filters_applied?: Record<string, string | null> };
        };
        setHostels(res.data || []);
        const f = res.meta?.filters_applied;
        if (f) {
          const parts = [f.street, f.ward, f.district, f.region].filter(Boolean);
          setFiltersLabel(parts.length ? parts.join(", ") : null);
        }
      } else {
        const res = (await api.getHostels()) as { data?: { hostels?: HostelResult[] } };
        setHostels(res.data?.hostels || []);
        setFiltersLabel(null);
      }
    } catch {
      setHostels([]);
    } finally {
      setLoading(false);
    }
  }, [location, searchQuery, availableOnly]);

  const didAutoSearch = useRef(false);
  useEffect(() => {
    if (didAutoSearch.current) return;
    const hasUrlFilters = ["region_id", "district_id", "ward_id", "street_id", "q", "house_number"].some(
      (k) => urlParams.get(k)
    );
    if (hasUrlFilters) {
      didAutoSearch.current = true;
      handleSearch();
    }
  }, [urlParams, handleSearch]);

  const statusBadge = (status?: string) => {
    if (status === "AVAILABLE") return <span className="text-green-600">🟢 Vyumba vinapatikana</span>;
    if (status === "LIMITED") return <span className="text-yellow-600">🟡 Nafasi chache</span>;
    if (status === "FULL") return <span className="text-red-600">🔴 Imeshajaa</span>;
    return null;
  };

  return (
    <>
      <div className="mt-6 rounded-xl border bg-white p-4 md:p-6">
        <p className="text-sm font-medium text-[#2d3e50]">📍 Tafuta Hostel kwa eneo</p>
        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Jina la hostel, alama ya karibu..."
            className="flex-1 rounded-lg border px-3 py-2 text-sm"
          />
        </div>
        <div className="mt-4">
          <LocationDropdowns onLocationChange={handleLocationChange} initialValues={location} />
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => setAvailableOnly(e.target.checked)}
          />
          Onyesha hostels zenye vyumba vinavyopatikana tu
        </label>
        <button
          type="button"
          onClick={handleSearch}
          disabled={loading}
          className="mt-4 w-full rounded-lg bg-[#ff6b35] py-2.5 text-sm font-medium text-white hover:bg-[#e55a28] disabled:opacity-60"
        >
          {loading ? "Inatafuta..." : "🔍 Tafuta Hostels"}
        </button>
      </div>

      {filtersLabel && (
        <p className="mt-4 text-sm text-[#6c757d]">Matokeo katika: {filtersLabel}</p>
      )}

      {hostels.length === 0 ? (
        <div className="mt-12 rounded-xl border border-dashed p-12 text-center text-[#6c757d]">
          Hakuna hostels zinazolingana. Jaribu eneo lingine au ondoa filters.
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {hostels.map((h) => (
            <Link
              key={h.id}
              href={`/hostels/${h.id}`}
              className="rounded-xl border bg-white p-6 shadow-sm transition hover:shadow-md"
            >
              <h3 className="text-lg font-semibold">{h.name}</h3>
              <p className="mt-1 text-sm text-[#6c757d]">
                📍 {h.location?.full_address || "—"}
                {h.location?.house_number ? `, ${h.location.house_number}` : ""}
              </p>
              {h.price_range?.min != null && (
                <p className="mt-3 text-sm text-[#ff6b35]">
                  TZS {h.price_range.min.toLocaleString()}
                  {h.price_range.max != null && h.price_range.max !== h.price_range.min
                    ? ` – ${h.price_range.max.toLocaleString()}`
                    : ""}
                  /mwezi
                </p>
              )}
              <div className="mt-2 flex flex-wrap gap-3 text-xs">
                {h.rating ? <span>★ {h.rating} ({h.total_reviews || 0})</span> : null}
                {statusBadge(h.availability_status)}
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
