"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import api from "@/services/api";
import { DEMO_PHONE } from "@/lib/demo";

type Property = {
  id: string;
  title: string;
  type: string;
  description?: string;
  price_per_month: number;
  deposit_required: number;
  bedrooms?: number;
  bathrooms?: number;
  size_sqm?: number;
  is_furnished?: boolean;
  has_parking?: boolean;
  has_security?: boolean;
  location?: { address: string };
  status: string;
  landlord?: { name: string; phone: string };
};

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [property, setProperty] = useState<Property | null>(null);
  const [checkIn, setCheckIn] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.getProperty(id).then((res: { data: Property }) => setProperty(res.data)).catch(() => setProperty(null));
  }, [id]);

  if (!property) {
    return <div className="p-10 text-center text-[#6c757d]">Loading property...</div>;
  }

  const handleBook = async () => {
    setLoading(true);
    setMessage("");
    try {
      const res = await api.bookProperty(id, {
        check_in: checkIn,
        minimum_stay: 6,
        tenant_phone: DEMO_PHONE,
      }) as { data: { total_upfront: number }; message: string };
      setMessage(`Booking submitted. Upfront: TZS ${res.data.total_upfront.toLocaleString()}`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Booking failed — please log in first");
      if (String(err).includes("log")) router.push("/auth/login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold text-[#2d3e50]">{property.title}</h1>
      <p className="mt-1 text-[#6c757d]">{property.location?.address}</p>

      <div className="mt-6 rounded-xl border bg-white p-6">
        <p className="text-2xl font-bold text-[#ff6b35]">
          TZS {property.price_per_month.toLocaleString()}/month
        </p>
        <p className="text-sm text-[#6c757d]">
          Deposit: TZS {property.deposit_required.toLocaleString()}
        </p>

        <ul className="mt-4 space-y-1 text-sm">
          {property.bedrooms != null && <li>{property.bedrooms} Bedrooms, {property.bathrooms} Bathrooms</li>}
          {property.size_sqm != null && <li>{property.size_sqm} square meters</li>}
          {property.is_furnished && <li>Fully furnished</li>}
          {property.has_parking && <li>Parking available</li>}
          {property.has_security && <li>24/7 Security</li>}
        </ul>

        {property.description && (
          <p className="mt-4 text-sm text-[#6c757d]">{property.description}</p>
        )}

        {property.landlord && (
          <div className="mt-4 border-t pt-4 text-sm">
            <p className="font-medium">Landlord: {property.landlord.name}</p>
            <p className="text-[#6c757d]">Contact: {property.landlord.phone}</p>
          </div>
        )}
      </div>

      {property.status === "available" && (
        <div className="mt-6 rounded-xl border bg-white p-6">
          <h2 className="font-semibold">Book this property</h2>
          <label className="mt-3 block text-sm">Check-in date</label>
          <input
            type="date"
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
            className="mt-1 w-full rounded-lg border px-4 py-2"
          />
          {message && <p className="mt-3 text-sm text-[#2d3e50]">{message}</p>}
          <button
            onClick={handleBook}
            disabled={loading || !checkIn}
            className="mt-4 w-full rounded-lg bg-[#ff6b35] py-3 font-semibold text-white disabled:opacity-50"
          >
            {loading ? "Submitting..." : "BOOK NOW"}
          </button>
        </div>
      )}
    </div>
  );
}
