"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/services/api";

type Order = {
  id: string;
  order_number: string;
  total_amount: number;
  status: string;
  payment_status: string;
  created_at: string;
};

export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    if (!api.getToken()) {
      router.push("/auth/login");
      return;
    }
    api.getOrders().then((res: { data: Order[] }) => setOrders(res.data || []));
  }, [router]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold text-[#2d3e50]">My Orders</h1>
      <div className="mt-8 space-y-4">
        {orders.map((o) => (
          <div key={o.id} className="rounded-xl border bg-white p-4">
            <div className="flex justify-between">
              <span className="font-medium">{o.order_number}</span>
              <span className="capitalize text-sm">{o.status}</span>
            </div>
            <p className="mt-2 text-[#ff6b35] font-bold">TZS {Number(o.total_amount).toLocaleString()}</p>
            <p className="text-xs text-[#6c757d]">Payment: {o.payment_status} · {new Date(o.created_at).toLocaleDateString()}</p>
          </div>
        ))}
        {!orders.length && <p className="text-center text-[#6c757d]">No orders yet</p>}
      </div>
    </div>
  );
}
