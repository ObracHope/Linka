"use client";

import { useEffect, useState } from "react";
import api from "@/services/api";
import AdminLayout from "@/components/Layout/AdminLayout";

type AdminDashboard = {
  kpis: {
    total_users: number;
    total_orders: number;
    gmv: number;
    successful_payments: number;
    payment_volume: number;
    active_listings: number;
  };
  users_by_role: { role: string; count: string }[];
  revenue_by_month: { month: string; revenue: string }[];
  recent_transactions: {
    id: string;
    amount: number;
    provider: string;
    status: string;
    order_number?: string;
    user_name?: string;
    created_at: string;
  }[];
};

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .getAdminDashboard<{ data: AdminDashboard }>()
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <AdminLayout><p className="text-red-600">{error}</p></AdminLayout>;
  if (!data) return <AdminLayout><p>Loading...</p></AdminLayout>;

  const { kpis, users_by_role, recent_transactions } = data;

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-[#2d3e50]">Platform Overview</h1>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[
          { label: "Total Users", value: kpis.total_users },
          { label: "GMV (TZS)", value: Number(kpis.gmv).toLocaleString() },
          { label: "Paid Orders", value: kpis.total_orders },
          { label: "Successful Payments", value: kpis.successful_payments },
          { label: "Payment Volume", value: Number(kpis.payment_volume).toLocaleString() },
          { label: "Active Listings", value: kpis.active_listings },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-[#6c757d]">{k.label}</p>
            <p className="mt-2 text-2xl font-bold">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="text-lg font-semibold">Users by Role</h2>
          <ul className="mt-4 space-y-2">
            {users_by_role.map((r) => (
              <li key={r.role} className="flex justify-between rounded-lg border bg-white px-4 py-2">
                <span className="capitalize">{r.role}</span>
                <span className="font-medium">{r.count}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-lg font-semibold">Recent Transactions</h2>
          <div className="mt-4 overflow-hidden rounded-xl border">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="p-2 text-left">Order</th>
                  <th className="p-2 text-left">User</th>
                  <th className="p-2 text-left">Amount</th>
                  <th className="p-2 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {recent_transactions.map((t) => (
                  <tr key={t.id} className="border-t">
                    <td className="p-2">{t.order_number || "—"}</td>
                    <td className="p-2">{t.user_name || "—"}</td>
                    <td className="p-2">{Number(t.amount).toLocaleString()}</td>
                    <td className="p-2 capitalize">{t.status}</td>
                  </tr>
                ))}
                {!recent_transactions.length && (
                  <tr><td colSpan={4} className="p-4 text-center text-[#6c757d]">No transactions yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
