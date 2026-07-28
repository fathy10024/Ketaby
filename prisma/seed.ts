import { PrismaClient, EduStage } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // الفرع
  await prisma.branch.upsert({
    where: { id: "branch-tarfaya" },
    update: {},
    create: {
      id: "branch-tarfaya",
      name: "فرع الطرفاية",
      street: "شارع الوحدة الصحية",
      landmark: "منزل الأستاذ خيري عبد الرحمن",
    },
  });

  // المراحل والصفوف الدراسية
  const gradesByStage: Record<EduStage, string[]> = {
    PRIMARY: [
      "الصف الأول الابتدائي",
      "الصف الثاني الابتدائي",
      "الصف الثالث الابتدائي",
      "الصف الرابع الابتدائي",
      "الصف الخامس الابتدائي",
      "الصف السادس الابتدائي",
    ],
    PREPARATORY: [
      "الصف الأول الإعدادي",
      "الصف الثاني الإعدادي",
      "الصف الثالث الإعدادي",
    ],
    SECONDARY: [
      "الصف الأول الثانوي",
      "الصف الثاني الثانوي",
      "الصف الثالث الثانوي",
    ],
  };

  for (const stage of Object.keys(gradesByStage) as EduStage[]) {
    const names = gradesByStage[stage];
    for (let i = 0; i < names.length; i++) {
      await prisma.grade.upsert({
        where: { name_stage: { name: names[i], stage } },
        update: {},
        create: { name: names[i], stage, sortOrder: i },
      });
    }
  }

  // تصنيفات الأدوات المدرسية
  const supplyCategories = [
    "الكراسات",
    "الأقلام",
    "الألوان",
    "الملفات",
    "المقالم",
    "الآلات الحاسبة",
  ];

  for (const name of supplyCategories) {
    await prisma.supplyCategory.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  // المواد الدراسية لبعض الصفوف (كبداية تجريبية، هنكمل الباقي بعدين)
  const subjectsByGrade: Record<string, string[]> = {
    "الصف الرابع الابتدائي": ["اللغة العربية", "اللغة الإنجليزية", "الرياضيات", "العلوم"],
    "الصف الأول الإعدادي": ["اللغة العربية", "اللغة الإنجليزية", "الرياضيات"],
  };

  const subjectIds: Record<string, string> = {}; // "اسم الصف|اسم المادة" -> id

  for (const [gradeName, subjectNames] of Object.entries(subjectsByGrade)) {
    const grade = await prisma.grade.findFirst({ where: { name: gradeName } });
    if (!grade) continue;

    for (const subjectName of subjectNames) {
      const subject = await prisma.subject.upsert({
        where: { name_gradeId: { name: subjectName, gradeId: grade.id } },
        update: {},
        create: { name: subjectName, gradeId: grade.id },
      });
      subjectIds[`${gradeName}|${subjectName}`] = subject.id;
    }
  }

  // دور النشر
  const publisherNames = ["دار المعارف", "نهضة مصر"];
  const publisherIds: Record<string, string> = {};

  for (const name of publisherNames) {
    const publisher = await prisma.publisher.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    publisherIds[name] = publisher.id;
  }

  // منتجات تجريبية: كتب
  const sampleBooks = [
    {
      name: "اللغة الإنجليزية - الصف الرابع الابتدائي",
      price: 85,
      subjectKey: "الصف الرابع الابتدائي|اللغة الإنجليزية",
      publisher: "دار المعارف",
    },
    {
      name: "الرياضيات - الصف الرابع الابتدائي",
      price: 70,
      subjectKey: "الصف الرابع الابتدائي|الرياضيات",
      publisher: "نهضة مصر",
    },
    {
      name: "اللغة العربية - الصف الأول الإعدادي",
      price: 90,
      subjectKey: "الصف الأول الإعدادي|اللغة العربية",
      publisher: "دار المعارف",
    },
  ];

  for (const b of sampleBooks) {
    const subjectId = subjectIds[b.subjectKey];
    const publisherId = publisherIds[b.publisher];
    if (!subjectId || !publisherId) continue;

    const existing = await prisma.book.findFirst({
      where: { subjectId, publisherId, product: { name: b.name } },
    });
    if (existing) continue;

    await prisma.product.create({
      data: {
        type: "BOOK",
        name: b.name,
        price: b.price,
        stock: 50,
        book: { create: { subjectId, publisherId } },
      },
    });
  }

  // منتجات تجريبية: أدوات مدرسية
  const sampleSupplies = [
    { name: "كراسة 100 ورقة", price: 15, category: "الكراسات" },
    { name: "قلم رصاص HB", price: 5, category: "الأقلام" },
    { name: "علبة ألوان خشب 24 لون", price: 60, category: "الألوان" },
    { name: "ملف بلاستيك 40 جيب", price: 25, category: "الملفات" },
    { name: "مقلمة قماش", price: 35, category: "المقالم" },
    { name: "آلة حاسبة علمية كاسيو", price: 220, category: "الآلات الحاسبة" },
  ];

  for (const s of sampleSupplies) {
    const category = await prisma.supplyCategory.findUnique({ where: { name: s.category } });
    if (!category) continue;

    const existing = await prisma.product.findFirst({ where: { name: s.name, type: "SUPPLY" } });
    if (existing) continue;

    await prisma.product.create({
      data: {
        type: "SUPPLY",
        name: s.name,
        price: s.price,
        stock: 100,
        supply: { create: { categoryId: category.id } },
      },
    });
  }

  console.log("تم زرع البيانات الأساسية بنجاح ✅");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
