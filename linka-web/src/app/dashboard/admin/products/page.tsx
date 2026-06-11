"use client";

import { useEffect, useState } from "react";
import api from "@/services/api";
import AdminLayout from "@/components/Layout/AdminLayout";

type Product = {
  id: string;
  title: string;
  price: number;
  status: string;
  seller_name: string;
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const load = () => {
    api.getAdminProducts().then((res: { data: Product[] }) => setProducts(res.data));
  };

  useEffect(() => { load(); }, []);

  const setStatus = async (id: string, status: string) => {
    setBusy(id);
    try {
      await api.updateProductStatus(id, status);
      load();
    } finally {
      setBusy(null);
    }
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold">Product Moderation</h1>
      <div className="mt-6 space-y-3">
        {products.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
            <div>
              <p className="font-medium">{p.title}</p>
              <p className="text-sm text-[#6c757d]">{p.seller_name} · TZS {Number(p.price).toLocaleString()}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-xs capitalize ${p.status === "active" ? "bg-green-100 text-green-700" : "bg-gray-100"}`}>
                {p.status}
              </span>
              {p.status !== "active" && (
                <button
                  disabled={busy === p.id}
                  onClick={() => setStatus(p.id, "active")}
                  className="rounded bg-green-600 px-3 py-1 text-xs text-white disabled:opacity-50"
                >
                  Approve
                </button>
              )}
              {p.status === "active" && (
                <button
                  disabled={busy === p.id}
                  onClick={() => setStatus(p.id, "suspended")}
                  className="rounded bg-red-600 px-3 py-1 text-xs text-white disabled:opacity-50"
                >
                  Suspend
                </button>
              )}
            </div>
          </div>
        ))}
        {!products.length && <p className="text-[#6c757d]">No products to moderate.</p>}
      </div>
    </AdminLayout>
  );
}
