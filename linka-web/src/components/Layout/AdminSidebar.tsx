"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/dashboard/admin", label: "Dashboard" },
  { href: "/dashboard/admin/users", label: "Users" },
  { href: "/dashboard/admin/transactions", label: "Transactions" },
  { href: "/dashboard/admin/products", label: "Products" },
  { href: "/dashboard/seller", label: "Seller View" },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-56 shrink-0 border-r bg-[#2d3e50] text-white min-h-[calc(100vh-4rem)]">
      <div className="p-4 font-bold text-[#ff6b35]">LINKA Admin</div>
      <nav className="space-y-1 px-2">
        {links.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`block rounded-lg px-3 py-2 text-sm ${
                active ? "bg-[#ff6b35] text-white" : "text-gray-200 hover:bg-white/10"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
