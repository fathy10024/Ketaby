import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ success: true });

  // مسح كوكي الجلسة
  response.cookies.set(SESSION_COOKIE.name, "", {
    httpOnly: true,
    path: "/",
    maxAge: 0,
  });

  return response;
}
