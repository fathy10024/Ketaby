import { NextResponse } from "next/server";
import { DatabaseUnavailableError } from "@/lib/prisma";

// دالة موحدة لتحويل أي خطأ غير متوقع لرد JSON واضح بدل ما الـ API يفشل بشكل غامض
export function handleApiError(error: unknown, context: string) {
  if (error instanceof DatabaseUnavailableError) {
    return NextResponse.json({ error: error.message }, { status: 503 });
  }
  console.error(`خطأ غير متوقع في ${context}:`, error);
  return NextResponse.json({ error: "حصل خطأ غير متوقع، حاول تاني" }, { status: 500 });
}
