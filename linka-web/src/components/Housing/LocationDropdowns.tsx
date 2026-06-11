"use client";

import { useEffect, useMemo, useState } from "react";
import api from "@/services/api";

export type LocationValues = {
  region_id: string;
  district_id: string;
  ward_id: string;
  street_id: string;
  house_number: string;
  postal_code?: string;
};

type RegionItem = { id: string; name: string; name_sw: string };
type WardItem = RegionItem & { postal_code?: string };
type StreetItem = { id: string; name: string; name_sw: string };

type Props = {
  onLocationChange: (values: LocationValues) => void;
  initialValues?: Partial<LocationValues>;
  showHouseNumber?: boolean;
  streetRequired?: boolean;
};

export default function LocationDropdowns({
  onLocationChange,
  initialValues,
  showHouseNumber = true,
  streetRequired = false,
}: Props) {
  const [regions, setRegions] = useState<RegionItem[]>([]);
  const [districts, setDistricts] = useState<RegionItem[]>([]);
  const [wards, setWards] = useState<WardItem[]>([]);
  const [streets, setStreets] = useState<StreetItem[]>([]);
  const [streetFilter, setStreetFilter] = useState("");

  const [selectedRegion, setSelectedRegion] = useState(initialValues?.region_id || "");
  const [selectedDistrict, setSelectedDistrict] = useState(initialValues?.district_id || "");
  const [selectedWard, setSelectedWard] = useState(initialValues?.ward_id || "");
  const [selectedStreet, setSelectedStreet] = useState(initialValues?.street_id || "");
  const [houseNumber, setHouseNumber] = useState(initialValues?.house_number || "");

  const [loading, setLoading] = useState({ regions: false, districts: false, wards: false, streets: false });

  const selectedWardData = useMemo(
    () => wards.find((w) => w.id === selectedWard),
    [wards, selectedWard]
  );

  const filteredStreets = useMemo(() => {
    const q = streetFilter.trim().toLowerCase();
    if (!q) return streets;
    return streets.filter((s) => s.name_sw.toLowerCase().includes(q) || s.name.toLowerCase().includes(q));
  }, [streets, streetFilter]);

  useEffect(() => {
    (async () => {
      setLoading((p) => ({ ...p, regions: true }));
      try {
        const res = (await api.getRegions()) as { data: RegionItem[] };
        setRegions(res.data || []);
      } finally {
        setLoading((p) => ({ ...p, regions: false }));
      }
    })();
  }, []);

  useEffect(() => {
    if (!selectedRegion) {
      setDistricts([]);
      return;
    }
    (async () => {
      setLoading((p) => ({ ...p, districts: true }));
      try {
        const res = (await api.getDistricts(selectedRegion)) as { data: RegionItem[] };
        setDistricts(res.data || []);
      } finally {
        setLoading((p) => ({ ...p, districts: false }));
      }
    })();
  }, [selectedRegion]);

  useEffect(() => {
    if (!selectedDistrict) {
      setWards([]);
      return;
    }
    (async () => {
      setLoading((p) => ({ ...p, wards: true }));
      try {
        const res = (await api.getWards(selectedDistrict)) as { data: WardItem[] };
        setWards(res.data || []);
      } finally {
        setLoading((p) => ({ ...p, wards: false }));
      }
    })();
  }, [selectedDistrict]);

  useEffect(() => {
    if (!selectedWard) {
      setStreets([]);
      setStreetFilter("");
      return;
    }
    (async () => {
      setLoading((p) => ({ ...p, streets: true }));
      try {
        const res = (await api.getStreets(selectedWard)) as { data: StreetItem[] };
        setStreets(res.data || []);
      } finally {
        setLoading((p) => ({ ...p, streets: false }));
      }
    })();
  }, [selectedWard]);

  useEffect(() => {
    onLocationChange({
      region_id: selectedRegion,
      district_id: selectedDistrict,
      ward_id: selectedWard,
      street_id: selectedStreet,
      house_number: houseNumber,
      postal_code: selectedWardData?.postal_code || "",
    });
  }, [
    selectedRegion,
    selectedDistrict,
    selectedWard,
    selectedStreet,
    houseNumber,
    selectedWardData,
    onLocationChange,
  ]);

  const selectClass = "w-full rounded-lg border px-3 py-2 text-sm";

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <p className="text-xs text-[#6c757d]">
          Eneo la Tanzania — Mkoa → Wilaya → Kata → Mtaa → Nyumba Namba (postcode kutoka{" "}
          <a href="https://www.tanzaniapostcode.com/" target="_blank" rel="noreferrer" className="text-[#ff6b35] hover:underline">
            tanzaniapostcode.com
          </a>
          )
        </p>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-[#2d3e50]">Mkoa *</label>
        <select
          value={selectedRegion}
          onChange={(e) => {
            setSelectedRegion(e.target.value);
            setSelectedDistrict("");
            setSelectedWard("");
            setSelectedStreet("");
          }}
          disabled={loading.regions}
          className={selectClass}
        >
          <option value="">-- Chagua Mkoa --</option>
          {regions.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name_sw}
            </option>
          ))}
        </select>
      </div>

      {selectedRegion && (
        <div>
          <label className="mb-1 block text-xs font-medium text-[#2d3e50]">Wilaya *</label>
          <select
            value={selectedDistrict}
            onChange={(e) => {
              setSelectedDistrict(e.target.value);
              setSelectedWard("");
              setSelectedStreet("");
            }}
            disabled={loading.districts}
            className={selectClass}
          >
            <option value="">-- Chagua Wilaya --</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name_sw}
              </option>
            ))}
          </select>
        </div>
      )}

      {selectedDistrict && (
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-[#2d3e50]">Kata *</label>
          <select
            value={selectedWard}
            onChange={(e) => {
              setSelectedWard(e.target.value);
              setSelectedStreet("");
            }}
            disabled={loading.wards}
            className={selectClass}
          >
            <option value="">-- Chagua Kata --</option>
            {wards.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name_sw}
                {w.postal_code ? ` · Postcode ${w.postal_code}` : ""}
              </option>
            ))}
          </select>
          {selectedWardData?.postal_code && (
            <p className="mt-1 text-xs text-[#6c757d]">
              Postcode ya kata: <strong>{selectedWardData.postal_code}</strong>
            </p>
          )}
        </div>
      )}

      {selectedWard && (
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-[#2d3e50]">
            Mtaa {streetRequired ? "*" : "(si lazima)"}
          </label>
          {streets.length > 8 && (
            <input
              type="text"
              value={streetFilter}
              onChange={(e) => setStreetFilter(e.target.value)}
              placeholder="Chuja mtaa..."
              className={`${selectClass} mb-2`}
            />
          )}
          <select
            value={selectedStreet}
            onChange={(e) => setSelectedStreet(e.target.value)}
            disabled={loading.streets}
            className={selectClass}
          >
            <option value="">-- Chagua Mtaa --</option>
            {filteredStreets.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name_sw}
              </option>
            ))}
          </select>
          {!loading.streets && streets.length === 0 && (
            <p className="mt-1 text-xs text-amber-700">
              Hakuna mitaa iliyosajiliwa kwa kata hii — unaweza kuendelea na nyumba namba tu.
            </p>
          )}
        </div>
      )}

      {showHouseNumber && (
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-[#2d3e50]">
            Nyumba Namba (si lazima)
          </label>
          <input
            type="text"
            value={houseNumber}
            onChange={(e) => setHouseNumber(e.target.value)}
            placeholder="mf. H12, Plot 45, Block A"
            className={selectClass}
          />
        </div>
      )}
    </div>
  );
}
