import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { getCartWithDetails } from "@/lib/cart";
import { handleApiError } from "@/lib/apiHelpers";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "لازم تسجل دخولك الأول" }, { status: 401 });
  }

  try {
    const cart = await getCartWithDetails(user.id);
    return NextResponse.json(cart);
  } catch (error) {
    return handleApiError(error, "جلب السلة");
  }
}
