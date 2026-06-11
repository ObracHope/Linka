"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import api from "@/services/api";
import { DEMO_PHONE } from "@/lib/demo";

type RoomDetail = {
  id: string;
  room_number: string;
  name: string;
  room_type: string;
  price_per_month: number;
  deposit_amount?: number;
  capacity: number;
  current_occupancy: number;
  is_available: boolean;
};

export default function RoomBookingPage() {
  const { id: hostelId, roomId } = useParams<{ id: string; roomId: string }>();
  const router = useRouter();
  const [room, setRoom] = useState<RoomDetail | null>(null);
  const [checkIn, setCheckIn] = useState("2026-07-01");
  const [checkOut, setCheckOut] = useState("2026-12-31");
  const [beds, setBeds] = useState(1);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";
    fetch(`${base}/hostels/${hostelId}`)
      .then((r) => r.json())
      .then((json) => {
        const found = json.data?.rooms?.find((r: RoomDetail) => r.id === roomId);
        setRoom(found || null);
      });
  }, [hostelId, roomId]);

  if (!room) {
    return <div className="p-10 text-center">Loading room...</div>;
  }

  const isShared = room.room_type.startsWith("shared");
  const months = Math.max(1, Math.ceil(
    (new Date(checkOut).getTime() - new Date(checkIn).getTime()) / (30 * 86400000)
  ));
  const totalRent = room.price_per_month * beds * months;
  const deposit = (room.deposit_amount || room.price_per_month) * beds;

  const handleBook = async () => {
    setLoading(true);
    setMessage("");
    try {
      const res = await api.createHostelBooking({
        room_id: roomId,
        check_in: checkIn,
        check_out: checkOut,
        number_of_beds: beds,
        tenant_phone: DEMO_PHONE,
      }) as { data: { booking_number: string; total_upfront: number } };
      setMessage(`Booked! ${res.data.booking_number} — Upfront TZS ${res.data.total_upfront.toLocaleString()}`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Login required to book");
      router.push("/auth/login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <Link href={`/hostels/${hostelId}`} className="text-sm text-[#ff6b35]">← Back</Link>
      <h1 className="mt-4 text-2xl font-bold">Room {room.room_number} — {room.name}</h1>
      <p className="font-bold text-[#ff6b35]">TZS {room.price_per_month.toLocaleString()}/month{isShared ? " per bed" : ""}</p>

      <div className="mt-6 space-y-4 rounded-xl border bg-white p-6">
        <div>
          <label className="text-sm">Check-in</label>
          <input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="mt-1 w-full rounded border px-3 py-2" />
        </div>
        <div>
          <label className="text-sm">Check-out</label>
          <input type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="mt-1 w-full rounded border px-3 py-2" />
        </div>
        {isShared && (
          <div>
            <label className="text-sm">Number of beds</label>
            <input type="number" min={1} max={room.capacity - room.current_occupancy} value={beds} onChange={(e) => setBeds(Number(e.target.value))} className="mt-1 w-full rounded border px-3 py-2" />
          </div>
        )}

        <div className="border-t pt-4 text-sm">
          <p>{months} months × TZS {room.price_per_month.toLocaleString()} = TZS {totalRent.toLocaleString()}</p>
          <p>Deposit = TZS {deposit.toLocaleString()}</p>
          <p className="font-bold">TOTAL UPFRONT = TZS {(totalRent + deposit).toLocaleString()}</p>
        </div>

        {message && <p className="text-sm">{message}</p>}

        <button
          onClick={handleBook}
          disabled={loading || !room.is_available}
          className="w-full rounded-lg bg-[#ff6b35] py-3 font-semibold text-white disabled:opacity-50"
        >
          {loading ? "Booking..." : "BOOK THIS ROOM"}
        </button>
      </div>
    </div>
  );
}
