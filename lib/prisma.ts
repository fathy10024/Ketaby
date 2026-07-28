import { PrismaClient } from "@prisma/client";

// نمنع إنشاء أكتر من اتصال بقاعدة البيانات في وضع التطوير (Hot Reload)
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// خطأ مخصص نرجعه لما قاعدة البيانات ماتردش في وقت معقول
// (بطء في النت / قاعدة البيانات متوقفة / انقطاع مؤقت)
export class DatabaseUnavailableError extends Error {
  constructor(message = "الخدمة غير متاحة مؤقتًا، حاول تاني بعد شوية") {
    super(message);
    this.name = "DatabaseUnavailableError";
  }
}

/**
 * غلاف آمن لأي استعلام Prisma: بيحط حد أقصى للانتظار (Timeout)
 * عشان لو النت بطيء أو قاعدة البيانات واقفة، الصفحة ما تفضلش معلقة
 * وترجع رسالة واضحة بدل ما "تقفل" أو تدي شاشة خطأ بيضاء.
 *
 * الاستخدام: await safeDb(() => prisma.product.findMany())
 */
export async function safeDb<T>(
  queryFn: () => Promise<T>,
  timeoutMs = 8000
): Promise<T> {
  let timeoutHandle: ReturnType<typeof setTimeout>;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutHandle = setTimeout(() => {
      reject(new DatabaseUnavailableError());
    }, timeoutMs);
  });

  try {
    const result = await Promise.race([queryFn(), timeoutPromise]);
    clearTimeout(timeoutHandle!);
    return result;
  } catch (error) {
    clearTimeout(timeoutHandle!);

    if (error instanceof DatabaseUnavailableError) throw error;

    // أي خطأ اتصال حقيقي من Prisma (السيرفر مش راضي يرد) بنحوّله لنفس الرسالة الودودة
    const message = error instanceof Error ? error.message : String(error);
    if (
      message.includes("Can't reach database server") ||
      message.includes("Connection") ||
      message.includes("timed out") ||
      message.includes("ECONNREFUSED")
    ) {
      throw new DatabaseUnavailableError();
    }

    throw error;
  }
}
