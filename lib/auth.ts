import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const SESSION_COOKIE_NAME = "ketaby_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 يوم

// بنتحقق من وجود المفتاح وقت الاستخدام الفعلي، مش وقت تحميل الملف
// (لو حطينا الفحص فوق مباشرة، أي استيراد للملف ده وقت الـ Build ممكن يوقف
// عملية البناء كلها بخطأ غامض حتى لو المتغير هيكون موجود وقت التشغيل الفعلي)
function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error(
      "JWT_SECRET غير موجود في متغيرات البيئة. تأكد من إضافته في .env محليًا أو في إعدادات Vercel"
    );
  }
  return secret;
}

export type SessionPayload = {
  userId: string;
  role: "CUSTOMER" | "ADMIN";
};

// تشفير الباسورد قبل التخزين في قاعدة البيانات
export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, 10);
}

// مقارنة الباسورد اللي كتبه المستخدم بالنسخة المشفرة المخزنة
export async function verifyPassword(
  plainPassword: string,
  hashedPassword: string
): Promise<boolean> {
  return bcrypt.compare(plainPassword, hashedPassword);
}

// إنشاء توكن الجلسة بعد تسجيل الدخول بنجاح
export function createSessionToken(payload: SessionPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: SESSION_MAX_AGE_SECONDS });
}

// التحقق من صلاحية توكن الجلسة وقراءة بياناته
export function verifySessionToken(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, getJwtSecret()) as SessionPayload;
  } catch {
    return null; // التوكن غير صالح أو منتهي الصلاحية أو المفتاح غير مُعرَّف
  }
}

export const SESSION_COOKIE = {
  name: SESSION_COOKIE_NAME,
  maxAge: SESSION_MAX_AGE_SECONDS,
};
