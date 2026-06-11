"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import LocationDropdowns, { type LocationValues } from "./LocationDropdowns";

type HousingType = "hostels" | "properties";

export default function HousingSearchForm({
  defaultType = "hostels",
  compact = false,
}: {
  defaultType?: HousingType;
  compact?: boolean;
}) {
  const router = useRouter();
  const [type, setType] = useState<HousingType>(defaultType);
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState<LocationValues>({
    region_id: "",
    district_id: "",
    ward_id: "",
    street_id: "",
    house_number: "",
  });

  const handleLocationChange = useCallback((values: LocationValues) => {
    setLocation(values);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (location.region_id) params.set("region_id", location.region_id);
    if (location.district_id) params.set("district_id", location.district_id);
    if (location.ward_id) params.set("ward_id", location.ward_id);
    if (location.street_id) params.set("street_id", location.street_id);
    if (location.house_number) params.set("house_number", location.house_number);
    const path = type === "hostels" ? "/hostels" : "/properties";
    router.push(`${path}?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSearch}
      className={compact ? "space-y-4" : "rounded-xl border bg-white p-4 shadow-sm md:p-6"}
    >
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setType("hostels")}
          className={`rounded-full px-4 py-1.5 text-sm font-medium ${
            type === "hostels" ? "bg-[#ff6b35] text-white" : "bg-gray-100 text-[#2d3e50]"
          }`}
        >
          🛏️ Hostels
        </button>
        <button
          type="button"
          onClick={() => setType("properties")}
          className={`rounded-full px-4 py-1.5 text-sm font-medium ${
            type === "properties" ? "bg-[#ff6b35] text-white" : "bg-gray-100 text-[#2d3e50]"
          }`}
        >
          🏠 Nyumba Kupanga
        </button>
      </div>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Jina, eneo, alama ya karibu, postcode..."
        className="w-full rounded-lg border px-3 py-2.5 text-sm"
      />

      <LocationDropdowns onLocationChange={handleLocationChange} streetRequired={false} />

      <button
        type="submit"
        className="w-full rounded-lg bg-[#ff6b35] py-2.5 text-sm font-semibold text-white hover:bg-[#e55a28]"
      >
        🔍 Tafuta {type === "hostels" ? "Hostels" : "Nyumba"}
      </button>
    </form>
  );
}
