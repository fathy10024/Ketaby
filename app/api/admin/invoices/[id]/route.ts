import { NextRequest, NextResponse } from "next/server";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { handleApiError } from "@/lib/apiHelpers";

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ error: "غير مسموح" }, { status: 403 });
  try {
    await safeDb(() => prisma.invoice.delete({ where: { id: params.id } }));
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "حذف فاتورة");
  }
}
