/**
 * نسخة من fetch بمهلة زمنية قصوى، عشان لو النت بطيء جدًا أو الاستجابة
 * اتأخرت، الصفحة ما تفضلش "معلّقة" على طول (مثلاً "جاري التحميل..." للأبد)،
 * وبدل كده بترجع خطأ واضح تقدر تعرض بيه رسالة للمستخدم.
 */
export async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs = 10000
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("النت بطيء دلوقتي، حاول تاني");
    }
    throw new Error("مش قادرين نوصل للسيرفر دلوقتي");
  } finally {
    clearTimeout(timeoutId);
  }
}
