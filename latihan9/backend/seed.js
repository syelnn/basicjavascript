const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  // 1. Bersihkan data lama
  await prisma.book.deleteMany();
  await prisma.author.deleteMany();
  await prisma.category.deleteMany();

  // Reset ID Sequence PostgreSQL
  await prisma.$executeRawUnsafe(`ALTER SEQUENCE "Book_id_seq" RESTART WITH 1;`);
  await prisma.$executeRawUnsafe(`ALTER SEQUENCE "Author_id_seq" RESTART WITH 1;`);
  await prisma.$executeRawUnsafe(`ALTER SEQUENCE "Category_id_seq" RESTART WITH 1;`);

  // 2. User Default
  const hashedPassword = await bcrypt.hash('12345678', 10);
  await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: { password: hashedPassword },
    create: { email: 'user@example.com', password: hashedPassword },
  });

  // 3. Buat Kategori
  const fiksi = await prisma.category.create({ data: { name: 'Fiksi Novel' } });
  const romance = await prisma.category.create({ data: { name: 'Romance' } });
  const remaja = await prisma.category.create({ data: { name: 'Fiksi Remaja' } });

  // 4. Buat Author & Buku (Tanpa kolom bio)
  const author1 = await prisma.author.create({ data: { name: 'Leila S. Chudori' } });
  await prisma.book.create({
    data: { title: 'Laut Bercerita', year: 2017, authorId: author1.id, categoryId: fiksi.id }
  });

  const author2 = await prisma.author.create({ data: { name: 'Ita Krn' } });
  await prisma.book.create({
    data: { title: 'Eccedentesiast', year: 2022, authorId: author2.id, categoryId: remaja.id }
  });

  const author3 = await prisma.author.create({ data: { name: 'Tere Liye' } });
  await prisma.book.create({
    data: { title: 'Hujan', year: 2016, authorId: author3.id, categoryId: fiksi.id }
  });

  const author4 = await prisma.author.create({ data: { name: 'Skysphire' } });
  await prisma.book.create({
    data: { title: 'Malioboro at Midnight', year: 2023, authorId: author4.id, categoryId: romance.id }
  });

  console.log('Seed berhasil! Data siap digunakan.');
}

main()
  .catch((e) => console.error(e))
  .finally(async () => await prisma.$disconnect());