// سكريبت لتحديث مخزون كل الكتب دفعة واحدة
// التشغيل: npx tsx prisma/set-stock.ts
// (تقدر تغيّر الرقم 400 هنا لو حبيت كمية مختلفة في المستقبل)
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const NEW_STOCK = 400;

async function main() {
  const result = await prisma.product.updateMany({
    where: { type: "BOOK" },
    data: { stock: NEW_STOCK },
  });

  console.log(`✅ تم تحديث مخزون ${result.count} كتاب لـ ${NEW_STOCK} قطعة.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
