"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

type Room = {
  id: string;
  room_number: string;
  room_type: string;
  name: string;
  price_per_month: number;
  capacity: number;
  current_occupancy: number;
  is_available: boolean;
  has_private_bathroom?: boolean;
  size_sqm?: number;
};

type HostelData = {
  hostel: {
    id: string;
    name: string;
    description?: string;
    address: string;
    contact_phone?: string;
    rating: number;
    total_reviews: number;
    amenities: Record<string, boolean>;
    rules?: string;
  };
  rooms: Room[];
};

export default function HostelDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<HostelData | null>(null);

  useEffect(() => {
    const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";
    fetch(`${base}/hostels/${id}`)
      .then((r) => r.json())
      .then((json) => setData(json.data))
      .catch(() => setData(null));
  }, [id]);

  if (!data) {
    return <div className="p-10 text-center text-[#6c757d]">Loading hostel...</div>;
  }

  const { hostel, rooms } = data;
  const amenityList = Object.entries(hostel.amenities || {})
    .filter(([, v]) => v)
    .map(([k]) => k.replace(/_/g, " "));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/hostels" className="text-sm text-[#ff6b35]">← Back to hostels</Link>
      <h1 className="mt-4 text-3xl font-bold text-[#2d3e50]">{hostel.name}</h1>
      <p className="text-[#6c757d]">
        ★ {hostel.rating} ({hostel.total_reviews} reviews) · {hostel.address}
      </p>
      {amenityList.length > 0 && (
        <p className="mt-2 text-sm">Amenities: {amenityList.join(", ")}</p>
      )}

      <div className="mt-8 rounded-xl border bg-white">
        <div className="border-b px-6 py-4 font-semibold">ROOMS AVAILABLE</div>
        {rooms.map((room) => {
          const bedsLeft = room.capacity - room.current_occupancy;
          const isShared = room.room_type.startsWith("shared");
          return (
            <Link
              key={room.id}
              href={`/hostels/${id}/rooms/${room.id}`}
              className="flex items-center justify-between border-b px-6 py-4 last:border-b-0 hover:bg-gray-50"
            >
              <div>
                <p className="font-medium">
                  ROOM {room.room_number} — {room.name}
                </p>
                <p className="text-sm font-bold text-[#ff6b35]">
                  TZS {room.price_per_month.toLocaleString()}/month
                  {isShared ? " per bed" : ""}
                </p>
                <p className="text-xs text-[#6c757d]">
                  {room.has_private_bathroom ? "Private bathroom" : "Shared bathroom"}
                  {room.size_sqm ? ` · ${room.size_sqm}m²` : ""}
                </p>
                {isShared && (
                  <p className="text-xs text-[#6c757d]">
                    {bedsLeft} bed{bedsLeft !== 1 ? "s" : ""} available out of {room.capacity}
                  </p>
                )}
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                room.is_available ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
              }`}>
                {room.is_available ? (isShared ? `${bedsLeft} left` : "Available") : "Booked"}
              </span>
            </Link>
          );
        })}
      </div>

      {hostel.rules && (
        <div className="mt-6 rounded-xl border bg-white p-6">
          <p className="font-medium">Rules</p>
          <p className="mt-1 text-sm text-[#6c757d]">{hostel.rules}</p>
        </div>
      )}

      {hostel.contact_phone && (
        <p className="mt-4 text-sm">Contact: {hostel.contact_phone}</p>
      )}
    </div>
  );
}
