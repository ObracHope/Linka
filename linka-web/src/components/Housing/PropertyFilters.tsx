"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import LocationDropdowns, { type LocationValues } from "./LocationDropdowns";

export default function PropertyFilters() {
  const router = useRouter();
  const params = useSearchParams();
  const [city, setCity] = useState(params.get("city") || "");
  const [minPrice, setMinPrice] = useState(params.get("min_price") || "");
  const [maxPrice, setMaxPrice] = useState(params.get("max_price") || "");
  const [bedrooms, setBedrooms] = useState(params.get("bedrooms") || "");
  const [propertyType, setPropertyType] = useState(params.get("property_type") || "");
  const [location, setLocation] = useState<LocationValues>({
    region_id: params.get("region_id") || "",
    district_id: params.get("district_id") || "",
    ward_id: params.get("ward_id") || "",
    street_id: params.get("street_id") || "",
    house_number: params.get("house_number") || "",
  });

  const handleLocationChange = useCallback((values: LocationValues) => {
    setLocation(values);
  }, []);

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    const q = new URLSearchParams();
    if (city) q.set("city", city);
    if (minPrice) q.set("min_price", minPrice);
    if (maxPrice) q.set("max_price", maxPrice);
    if (bedrooms) q.set("bedrooms", bedrooms);
    if (propertyType) q.set("property_type", propertyType);
    if (location.region_id) q.set("region_id", location.region_id);
    if (location.district_id) q.set("district_id", location.district_id);
    if (location.ward_id) q.set("ward_id", location.ward_id);
    if (location.street_id) q.set("street_id", location.street_id);
    if (location.house_number) q.set("house_number", location.house_number);
    router.push(`/properties?${q.toString()}`);
  };

  const clear = () => {
    setCity("");
    setMinPrice("");
    setMaxPrice("");
    setBedrooms("");
    setPropertyType("");
    setLocation({
      region_id: "",
      district_id: "",
      ward_id: "",
      street_id: "",
      house_number: "",
    });
    router.push("/properties");
  };

  return (
    <form onSubmit={apply} className="mt-6 rounded-xl border bg-white p-4 md:p-6">
      <p className="text-sm font-medium text-[#2d3e50]">Tafuta nyumba / apartment kwa eneo</p>
      <div className="mt-4">
        <LocationDropdowns
          onLocationChange={handleLocationChange}
          initialValues={location}
        />
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Mji (mf. Dar es Salaam) — hiari"
          className="rounded-lg border px-3 py-2 text-sm lg:col-span-2"
        />
        <select
          value={propertyType}
          onChange={(e) => setPropertyType(e.target.value)}
          className="rounded-lg border px-3 py-2 text-sm"
        >
          <option value="">Aina yote</option>
          <option value="house">Nyumba</option>
          <option value="apartment">Apartment / Ghorofa</option>
          <option value="studio">Studio</option>
          <option value="villa">Villa</option>
        </select>
        <input
          type="number"
          value={bedrooms}
          onChange={(e) => setBedrooms(e.target.value)}
          placeholder="Vyumba (min)"
          className="rounded-lg border px-3 py-2 text-sm"
        />
        <input
          type="number"
          value={minPrice}
          onChange={(e) => setMinPrice(e.target.value)}
          placeholder="Bei chini (TZS)"
          className="rounded-lg border px-3 py-2 text-sm"
        />
        <input
          type="number"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          placeholder="Bei juu (TZS)"
          className="rounded-lg border px-3 py-2 text-sm"
        />
      </div>
      <div className="mt-4 flex gap-2">
        <button type="submit" className="rounded-lg bg-[#ff6b35] px-5 py-2 text-sm font-medium text-white hover:bg-[#e55a28]">
          Tafuta
        </button>
        <button type="button" onClick={clear} className="rounded-lg border px-5 py-2 text-sm hover:bg-gray-50">
          Futa filters
        </button>
      </div>
    </form>
  );
}
