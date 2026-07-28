import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import { prisma, safeDb, DatabaseUnavailableError } from "@/lib/prisma";

// بترجع بيانات المستخدم المسجل دخوله حاليًا، أو null لو مفيش جلسة صالحة
// لو قاعدة البيانات بطيئة/متوقفة، برضو بترجع null بدل ما توقع الصفحة كلها،
// عشان الموقع يفضل شغال حتى لو بشكل "زائر" مؤقتًا بدل ما يقف تمامًا
export async function getCurrentUser() {
  const token = cookies().get(SESSION_COOKIE.name)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  try {
    const user = await safeDb(
      () =>
        prisma.user.findUnique({
          where: { id: payload.userId },
          select: { id: true, name: true, phone: true, email: true, role: true },
        }),
      5000
    );

    return user;
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      console.error("getCurrentUser: قاعدة البيانات مش راضية ترد دلوقتي");
      return null;
    }
    throw error;
  }
}
