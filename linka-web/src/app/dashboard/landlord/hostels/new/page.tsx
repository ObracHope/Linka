"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCallback, useState } from "react";
import api from "@/services/api";
import LocationDropdowns, { type LocationValues } from "@/components/Housing/LocationDropdowns";

export default function NewHostelPage() {
  const router = useRouter();
  const [location, setLocation] = useState<LocationValues>({
    region_id: "",
    district_id: "",
    ward_id: "",
    street_id: "",
    house_number: "",
  });
  const [form, setForm] = useState({
    name: "",
    description: "",
    address: "",
    latitude: -6.7924,
    longitude: 39.2083,
    contact_phone: "",
    nearest_landmark: "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleLocationChange = useCallback((v: LocationValues) => setLocation(v), []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!location.region_id || !location.district_id || !location.ward_id) {
      setError("Chagua angalau Mkoa, Wilaya na Kata");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api.createHostel({
        ...form,
        ...location,
        city: "",
        area: "",
      });
      router.push("/dashboard/landlord");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Imeshindikana");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/dashboard/landlord" className="text-sm text-[#ff6b35] hover:underline">
        ← Rudi dashboard
      </Link>
      <h1 className="mt-4 text-2xl font-bold text-[#2d3e50]">Ongeza Hostel Mpya</h1>

      <form onSubmit={submit} className="mt-6 space-y-4 rounded-xl border bg-white p-6">
        <div>
          <label className="text-sm font-medium">Jina la Hostel *</label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-sm font-medium">Maelezo</label>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
            rows={3}
          />
        </div>

        <div className="border-t pt-4">
          <p className="text-sm font-semibold text-[#2d3e50]">📍 Eneo (Tanzania)</p>
          <div className="mt-3">
            <LocationDropdowns onLocationChange={handleLocationChange} />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium">Anwani ya ziada *</label>
          <input
            required
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="mf. Karibu na soko, barabara kuu..."
            className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-sm font-medium">Alama ya karibu</label>
          <input
            value={form.nearest_landmark}
            onChange={(e) => setForm({ ...form, nearest_landmark: e.target.value })}
            className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-sm font-medium">Simu</label>
          <input
            value={form.contact_phone}
            onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
            className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-lg bg-[#ff6b35] py-2.5 text-sm font-medium text-white disabled:opacity-60"
        >
          {saving ? "Inahifadhi..." : "Hifadhi Hostel"}
        </button>
      </form>
    </div>
  );
}
