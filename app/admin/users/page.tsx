"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type UserRow = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: "CUSTOMER" | "ADMIN";
  createdAt: string;
  _count: { orders: number };
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  function loadUsers() {
    setIsLoading(true);
    fetch("/api/admin/users")
      .then((r) => r.json())
      .then((data) => setUsers(data.users || []))
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function toggleRole(user: UserRow) {
    const newRole = user.role === "ADMIN" ? "CUSTOMER" : "ADMIN";
    const confirmed = confirm(
      newRole === "ADMIN"
        ? `متأكد إنك عايز تدي ${user.name} صلاحية أدمن؟`
        : `متأكد إنك عايز تشيل صلاحية الأدمن من ${user.name}؟`
    );
    if (!confirmed) return;

    const previousUsers = users;
    setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, role: newRole } : u)));

    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });
      if (!res.ok) {
        setUsers(previousUsers);
        alert("حصل خطأ، حاول تاني");
      }
    } catch {
      setUsers(previousUsers);
      alert("حصل خطأ، حاول تاني");
    }
  }

  return (
    <main className="min-h-screen bg-page">
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto max-w-4xl px-6 py-5">
          <Link href="/admin" className="font-display text-2xl text-brand-700">كتابي - المستخدمين</Link>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 py-10">
        {isLoading ? (
          <p className="text-sm text-ink/50">جاري التحميل...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px] text-sm">
            <thead>
              <tr className="border-b border-ink/10 text-right text-ink/60">
                <th className="py-2">الاسم</th>
                <th className="py-2">الموبايل</th>
                <th className="py-2">عدد الطلبات</th>
                <th className="py-2">الصلاحية</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-ink/5">
                  <td className="py-3 font-medium text-ink">{u.name}</td>
                  <td dir="ltr" className="py-3 text-ink/70">{u.phone}</td>
                  <td className="py-3 text-ink/70">{u._count.orders}</td>
                  <td className="py-3">
                    <button
                      onClick={() => toggleRole(u)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        u.role === "ADMIN" ? "bg-clay/10 text-clay" : "bg-ink/5 text-ink/60"
                      }`}
                    >
                      {u.role === "ADMIN" ? "أدمن" : "عميل"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </main>
  );
}
