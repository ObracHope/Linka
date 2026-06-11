"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api from "@/services/api";

type Room = {
  id: string;
  room_number: string;
  name: string;
  room_type: string;
  price_per_month: number;
  capacity: number;
  current_occupancy: number;
  is_available: boolean;
  hostel_name?: string;
};

export default function LandlordDashboardPage() {
  const router = useRouter();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!api.getToken()) {
      router.push("/auth/login");
      return;
    }
    api.request<{ data: { rooms: Room[] } }>("/hostel/my-rooms")
      .then((res) => setRooms(res.data.rooms))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load"));
  }, []);

  const totalRooms = rooms.length;
  const occupied = rooms.reduce((s, r) => s + r.current_occupancy, 0);
  const monthlyRent = rooms.reduce((s, r) => s + r.price_per_month * r.current_occupancy, 0);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[#2d3e50]">Hostel Management</h1>
        <div className="flex gap-3 text-sm">
          <Link href="/dashboard/landlord/hostels/new" className="rounded-lg bg-[#ff6b35] px-3 py-1.5 text-white">
            + Hostel
          </Link>
          <Link href="/dashboard/landlord/properties/new" className="rounded-lg border px-3 py-1.5 text-[#ff6b35]">
            + Nyumba
          </Link>
          <Link href="/hostels" className="text-[#ff6b35] hover:underline">View listings</Link>
        </div>
      </div>

      {error && <p className="mt-4 text-red-600">{error}</p>}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-4 text-center">
          <p className="text-2xl font-bold">{totalRooms}</p>
          <p className="text-sm text-[#6c757d]">Total Rooms</p>
        </div>
        <div className="rounded-xl border bg-white p-4 text-center">
          <p className="text-2xl font-bold">{occupied}</p>
          <p className="text-sm text-[#6c757d]">Occupied Beds</p>
        </div>
        <div className="rounded-xl border bg-white p-4 text-center">
          <p className="text-2xl font-bold">TZS {monthlyRent.toLocaleString()}</p>
          <p className="text-sm text-[#6c757d]">Monthly Rent</p>
        </div>
      </div>

      <div className="mt-8 overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-gray-50">
            <tr>
              <th className="px-4 py-3">Hostel</th>
              <th className="px-4 py-3">Room #</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Occupancy</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {rooms.map((r) => (
              <tr key={r.id} className="border-b">
                <td className="px-4 py-3">{r.hostel_name}</td>
                <td className="px-4 py-3">{r.room_number}</td>
                <td className="px-4 py-3">{r.room_type}</td>
                <td className="px-4 py-3">{r.price_per_month.toLocaleString()}</td>
                <td className="px-4 py-3">{r.current_occupancy}/{r.capacity}</td>
                <td className="px-4 py-3">
                  <span className={r.is_available ? "text-green-600" : "text-red-600"}>
                    {r.is_available ? "Available" : "Full"}
                  </span>
                </td>
              </tr>
            ))}
            {!rooms.length && !error && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#6c757d]">
                  No rooms yet. Create a hostel via API to get started.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
