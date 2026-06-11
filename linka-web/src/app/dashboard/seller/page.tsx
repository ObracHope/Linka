"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api from "@/services/api";

type Dashboard = {
  stats: {
    active_listings: number;
    total_orders: number;
    total_revenue: number;
    completed_orders: number;
    rating: number;
    total_reviews: number;
  };
  recent_orders: { id: string; order_number: string; total_amount: number; status: string; buyer_name: string }[];
  products: { id: string; title: string; price: number; views: number; status: string }[];
};

export default function SellerDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!api.getToken()) {
      router.push("/auth/login");
      return;
    }
    api
      .getSellerDashboard<{ data: Dashboard }>()
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message));
  }, [router]);

  if (error) return <div className="p-10 text-center text-red-600">{error}</div>;
  if (!data) return <div className="p-10 text-center">Loading dashboard...</div>;

  const { stats, recent_orders, products } = data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-[#2d3e50]">Seller Dashboard</h1>
        <Link href="/dashboard/landlord" className="text-sm text-[#ff6b35] hover:underline">
          Hostel management →
        </Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Active Listings", value: stats.active_listings },
          { label: "Total Orders", value: stats.total_orders },
          { label: "Revenue (TZS)", value: stats.total_revenue.toLocaleString() },
          { label: "Rating", value: `★ ${stats.rating} (${stats.total_reviews})` },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border bg-white p-6">
            <p className="text-sm text-[#6c757d]">{s.label}</p>
            <p className="mt-2 text-2xl font-bold">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="text-xl font-semibold">Recent Orders</h2>
          <div className="mt-4 overflow-hidden rounded-xl border">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="p-3 text-left">Order</th>
                  <th className="p-3 text-left">Buyer</th>
                  <th className="p-3 text-left">Amount</th>
                  <th className="p-3 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {recent_orders.map((o) => (
                  <tr key={o.id} className="border-t">
                    <td className="p-3">{o.order_number}</td>
                    <td className="p-3">{o.buyer_name}</td>
                    <td className="p-3">{Number(o.total_amount).toLocaleString()}</td>
                    <td className="p-3 capitalize">{o.status}</td>
                  </tr>
                ))}
                {!recent_orders.length && (
                  <tr><td colSpan={4} className="p-6 text-center text-[#6c757d]">No orders yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">My Listings</h2>
            <Link href="/dashboard/seller/products/new" className="text-sm text-[#ff6b35] hover:underline">Add product</Link>
          </div>
          <div className="mt-4 space-y-2">
            {products.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-lg border bg-white p-4">
                <div>
                  <p className="font-medium">{p.title}</p>
                  <p className="text-sm text-[#6c757d]">{p.views} views · {p.status}</p>
                </div>
                <p className="font-bold text-[#ff6b35]">{Number(p.price).toLocaleString()}</p>
              </div>
            ))}
            {!products.length && (
              <p className="rounded-lg border border-dashed p-6 text-center text-[#6c757d]">No listings yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
