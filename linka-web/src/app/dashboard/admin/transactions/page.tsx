"use client";

import { useEffect, useState } from "react";
import api from "@/services/api";
import AdminLayout from "@/components/Layout/AdminLayout";

type Transaction = {
  id: string;
  amount: number;
  provider: string;
  status: string;
  transaction_id?: string;
  order_number?: string;
  user_name?: string;
  created_at: string;
};

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    api.getAdminTransactions().then((res: { data: { transactions: Transaction[] } }) => {
      setTransactions(res.data.transactions);
    });
  }, []);

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold">Transactions</h1>
      <div className="mt-6 overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-3 text-left">Date</th>
              <th className="p-3 text-left">Order</th>
              <th className="p-3 text-left">User</th>
              <th className="p-3 text-left">Provider</th>
              <th className="p-3 text-left">Amount</th>
              <th className="p-3 text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.id} className="border-t">
                <td className="p-3">{new Date(t.created_at).toLocaleString()}</td>
                <td className="p-3">{t.order_number || "—"}</td>
                <td className="p-3">{t.user_name || "—"}</td>
                <td className="p-3 uppercase">{t.provider}</td>
                <td className="p-3">{Number(t.amount).toLocaleString()}</td>
                <td className="p-3 capitalize">{t.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
