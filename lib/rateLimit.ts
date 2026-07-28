// حماية بسيطة من محاولات تسجيل الدخول المتكررة (Brute Force)
// ملحوظة مهمة: التخزين في الذاكرة (Map) بيتصفر لو السيرفر أعاد تشغيل نفسه
// (شائع في البيئات الـ Serverless زي Vercel). ده أفضل من مفيش حماية خالص،
// لكنه مش بديل كامل عن حل مركزي زي Redis لو المشروع كبر وبقى فيه حركة كبيرة.

type AttemptRecord = { count: number; firstAttemptAt: number };

const attempts = new Map<string, AttemptRecord>();

const WINDOW_MS = 15 * 60 * 1000; // نافذة 15 دقيقة
const MAX_ATTEMPTS = 10; // أقصى عدد محاولات مسموح بيها في النافذة دي

// تنظيف دوري بسيط عشان الـ Map ما تكبرش من غير حد
function cleanupOldEntries() {
  const now = Date.now();
  for (const [key, record] of attempts.entries()) {
    if (now - record.firstAttemptAt > WINDOW_MS) {
      attempts.delete(key);
    }
  }
}

/**
 * بيرجع true لو المفتاح (مثلاً IP أو رقم موبايل) تعدى الحد المسموح من المحاولات.
 */
export function isRateLimited(key: string): boolean {
  cleanupOldEntries();

  const now = Date.now();
  const record = attempts.get(key);

  if (!record || now - record.firstAttemptAt > WINDOW_MS) {
    attempts.set(key, { count: 1, firstAttemptAt: now });
    return false;
  }

  record.count += 1;

  if (record.count > MAX_ATTEMPTS) {
    return true;
  }

  return false;
}

// استخراج IP الطلب بشكل آمن (Vercel بيحط الـ IP الحقيقي في هذا الهيدر)
export function getRequestIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  return "unknown";
}
