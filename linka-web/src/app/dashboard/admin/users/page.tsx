"use client";

import { useEffect, useState } from "react";
import api from "@/services/api";
import AdminLayout from "@/components/Layout/AdminLayout";

type User = {
  id: string;
  full_name: string;
  phone: string;
  email?: string;
  role: string;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api
      .getAdminUsers()
      .then((res: { data: { users: User[] } }) => setUsers(res.data.users))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const toggleSuspend = async (user: User) => {
    if (user.is_active) {
      await api.suspendUser(user.id, { reason: "Admin action" });
    } else {
      await api.activateUser(user.id);
    }
    load();
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold">User Management</h1>
      {loading ? (
        <p className="mt-4">Loading...</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-3 text-left">Name</th>
                <th className="p-3 text-left">Phone</th>
                <th className="p-3 text-left">Role</th>
                <th className="p-3 text-left">Status</th>
                <th className="p-3 text-left">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t">
                  <td className="p-3">{u.full_name}</td>
                  <td className="p-3">{u.phone}</td>
                  <td className="p-3 capitalize">{u.role}</td>
                  <td className="p-3">{u.is_active ? "Active" : "Suspended"}</td>
                  <td className="p-3">
                    <button
                      onClick={() => toggleSuspend(u)}
                      className={`rounded px-3 py-1 text-xs text-white ${u.is_active ? "bg-red-500" : "bg-green-600"}`}
                    >
                      {u.is_active ? "Suspend" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
