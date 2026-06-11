"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/services/api";
import { getStoredUser, type LinkaUser } from "@/lib/auth";

const nav = [
  { href: "/search", label: "Tafuta Makazi" },
  { href: "/products", label: "Marketplace" },
  { href: "/properties", label: "Nyumba Kupanga" },
  { href: "/hostels", label: "Hostels" },
  { href: "/jobs", label: "Jobs" },
];

export default function Header() {
  const router = useRouter();
  const [user, setUser] = useState<LinkaUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = api.getToken();
    const stored = getStoredUser();
    if (token && stored) {
      setUser(stored);
      setReady(true);
      return;
    }
    if (token) {
      api.getProfile()
        .then((res: { data: LinkaUser }) => {
          setUser(res.data);
          api.setUser(res.data);
        })
        .catch(() => api.setToken(null))
        .finally(() => setReady(true));
    } else {
      setReady(true);
    }
  }, []);

  const logout = () => {
    api.setToken(null);
    setUser(null);
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 md:px-6">
        <Link href="/" className="text-2xl font-bold text-[#ff6b35]" style={{ fontFamily: "var(--font-poppins)" }}>
          LINKA
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-[#2d3e50] lg:flex">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="hover:text-[#ff6b35]">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link href="/cart" className="rounded-full px-3 py-2 text-sm hover:bg-gray-100">
            Cart
          </Link>
          {ready && user ? (
            <>
              <Link href="/orders" className="hidden text-sm hover:text-[#ff6b35] sm:inline">
                Orders
              </Link>
              <Link href="/dashboard/seller" className="hidden text-sm hover:text-[#ff6b35] md:inline">
                Sell
              </Link>
              {user.role === "admin" && (
                <Link href="/dashboard/admin" className="hidden text-sm hover:text-[#ff6b35] md:inline">
                  Admin
                </Link>
              )}
              <button
                type="button"
                onClick={logout}
                className="rounded-full border px-4 py-2 text-sm hover:bg-gray-50"
              >
                {user.full_name?.split(" ")[0] || "Account"}
              </button>
            </>
          ) : (
            <Link
              href="/auth/login"
              className="rounded-full bg-[#ff6b35] px-4 py-2 text-sm font-medium text-white hover:bg-[#e55a28]"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
