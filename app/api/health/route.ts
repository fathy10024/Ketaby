import { NextResponse } from "next/server";
import { prisma, safeDb, DatabaseUnavailableError } from "@/lib/prisma";

// نقطة فحص بسيطة تقدر تستخدمها أي أداة مراقبة (Uptime monitor) للتأكد
// إن الموقع وقاعدة البيانات شغالين. بترجع 200 لو تمام، 503 لو قاعدة البيانات مش راضية ترد.
export async function GET() {
  try {
    await safeDb(() => prisma.$queryRaw`SELECT 1`, 5000);
    return NextResponse.json({ status: "ok", database: "connected" });
  } catch (error) {
    const message = error instanceof DatabaseUnavailableError ? error.message : "خطأ غير معروف";
    return NextResponse.json({ status: "error", database: "unreachable", message }, { status: 503 });
  }
}
