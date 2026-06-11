"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/services/api";
import { getStoredUser } from "@/lib/auth";
import AdminSidebar from "./AdminSidebar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (!api.getToken()) {
      router.push("/auth/login");
      return;
    }
    const user = getStoredUser();
    if (user?.role === "admin") {
      setAllowed(true);
      return;
    }
    api.getProfile()
      .then((res: { data: { role?: string } }) => {
        if (res.data.role === "admin") {
          api.setUser(res.data as { id: string; role?: string });
          setAllowed(true);
        } else {
          router.push("/");
        }
      })
      .catch(() => router.push("/auth/login"));
  }, [router]);

  if (!allowed) {
    return <div className="p-10 text-center text-[#6c757d]">Checking admin access...</div>;
  }

  return (
    <div className="flex min-h-[calc(100vh-8rem)]">
      <AdminSidebar />
      <div className="flex-1 overflow-auto p-6 md:p-8">{children}</div>
    </div>
  );
}
