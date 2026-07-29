const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const app = express();
const prisma = new PrismaClient();
const JWT_SECRET = 'secretkeybebas';

// Konfigurasi CORS agar bisa diakses langsung
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Middleware Auth
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Akses ditolak' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Token tidak valid' });
    req.user = user;
    next();
  });
};

// Auth Route
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(400).json({ message: 'Email tidak terdaftar' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(400).json({ message: 'Password salah' });

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '1d' });
    res.json({ message: 'Login berhasil!', token, user: { id: user.id, email: user.email } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Endpoint Gabungan Dashboard
app.get('/api/dashboard', authenticateToken, async (req, res) => {
  try {
    const books = await prisma.book.findMany({ include: { author: true, category: true } });
    const authors = await prisma.author.findMany();
    const categories = await prisma.category.findMany();

    res.json({
      summary: {
        totalBooks: books.length,
        totalAuthors: authors.length,
        totalCategories: categories.length,
      },
      books,
      authors,
      categories,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Books CRUD

// 1. GET ALL BOOKS
app.get('/api/books', authenticateToken, async (req, res) => {
  const books = await prisma.book.findMany({ include: { author: true, category: true } });
  res.json(books);
});

// 2. GET SINGLE BOOK BY ID (FIX FOTO 2: Diperlukan oleh edit.html)
app.get('/api/books/:id', authenticateToken, async (req, res) => {
  try {
    const book = await prisma.book.findUnique({
      where: { id: parseInt(req.params.id) },
      include: { author: true, category: true }
    });
    if (!book) return res.status(404).json({ message: 'Buku tidak ditemukan' });
    res.json(book);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 3. POST CREATE BOOK (FIX FOTO 1: Menerima authorName & categoryName)
app.post('/api/books', authenticateToken, async (req, res) => {
  const { title, year, authorName, categoryName } = req.body;
  try {
    if (!title || !authorName) {
      return res.status(400).json({ message: 'Judul dan Nama Penulis wajib diisi' });
    }

    // Cari Author atau buat baru jika belum ada
    let author = await prisma.author.findFirst({ where: { name: authorName } });
    if (!author) {
      author = await prisma.author.create({ data: { name: authorName } });
    }

    // Cari Category atau buat baru jika diisi
    let categoryId = null;
    if (categoryName && categoryName.trim() !== '') {
      let category = await prisma.category.findFirst({ where: { name: categoryName } });
      if (!category) {
        category = await prisma.category.create({ data: { name: categoryName } });
      }
      categoryId = category.id;
    }

    const book = await prisma.book.create({
      data: {
        title,
        year: parseInt(year),
        authorId: author.id,
        categoryId: categoryId,
      },
      include: { author: true, category: true },
    });
    res.json(book);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// 4. PUT UPDATE BOOK
app.put('/api/books/:id', authenticateToken, async (req, res) => {
  const { title, year, authorName, categoryName } = req.body;
  try {
    // Cari Author atau buat baru
    let author = await prisma.author.findFirst({ where: { name: authorName } });
    if (!author) {
      author = await prisma.author.create({ data: { name: authorName } });
    }

    // Cari Category atau buat baru jika diisi
    let categoryId = null;
    if (categoryName && categoryName.trim() !== '') {
      let category = await prisma.category.findFirst({ where: { name: categoryName } });
      if (!category) {
        category = await prisma.category.create({ data: { name: categoryName } });
      }
      categoryId = category.id;
    }

    const book = await prisma.book.update({
      where: { id: parseInt(req.params.id) },
      data: {
        title,
        year: parseInt(year),
        authorId: author.id,
        categoryId: categoryId,
      },
      include: { author: true, category: true },
    });
    res.json(book);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// 5. DELETE BOOK (DIPERBARUI: Hapus Author jika tidak punya buku lain)
app.delete('/api/books/:id', authenticateToken, async (req, res) => {
  try {
    const bookId = parseInt(req.params.id);

    // 1. Cari buku dulu untuk ambil authorId
    const book = await prisma.book.findUnique({
      where: { id: bookId }
    });

    if (!book) {
      return res.status(404).json({ message: 'Buku tidak ditemukan' });
    }

    const authorId = book.authorId;

    // 2. Hapus bukunya
    await prisma.book.delete({ where: { id: bookId } });

    // 3. Cek apakah Author masih punya buku lain
    if (authorId) {
      const remainingBooks = await prisma.book.count({
        where: { authorId: authorId }
      });

      // Jika sudah 0 (tidak ada buku lagi), hapus Author dari database
      if (remainingBooks === 0) {
        await prisma.author.delete({
          where: { id: authorId }
        });
      }
    }

    res.json({ message: 'Buku berhasil dihapus' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Authors CRUD
app.get('/api/authors', authenticateToken, async (req, res) => {
  try {
    const authors = await prisma.author.findMany();
    res.json(authors);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Categories CRUD
app.get('/api/categories', authenticateToken, async (req, res) => {
  const categories = await prisma.category.findMany();
  res.json(categories);
});

app.post('/api/categories', authenticateToken, async (req, res) => {
  try {
    const category = await prisma.category.create({ data: { name: req.body.name } });
    res.json(category);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

app.put('/api/categories/:id', authenticateToken, async (req, res) => {
  try {
    const category = await prisma.category.update({
      where: { id: parseInt(req.params.id) },
      data: { name: req.body.name },
    });
    res.json(category);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

app.delete('/api/categories/:id', authenticateToken, async (req, res) => {
  try {
    await prisma.category.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ message: 'Kategori berhasil dihapus' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

app.listen(3000, () => console.log('Server berjalan di http://localhost:3000'));