const express = require('express');

//Import jsonwebtoken dan tentukan kunci rahasia
const jwt = require('jsonwebtoken');
const JWT_SECRET = 'kunci_rahasia_bebas_diisi_apa_aja';

const app = express();
const PORT = 3000;

app.use(express.json());

// Endpoint buat Login 
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  // validasi username & password sederhana
  if (username === 'admin' && password === 'el2005') {
    // Buat token JWT yang berlaku beberapa saat(suka suka aja)
    const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '1m' });
    return res.json({
      status: 'success',
      message: 'Login berhasil!',
      token: token
    });
  }

  return res.status(401).json({
    status: 'error',
    message: 'Username atau password salah!'
  });
});

// Middleware untuk memverifikasi Token JWT
function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  // Format token dari header
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      status: 'error',
      message: 'Akses ditolak! Token tidak ditemukan.'
    });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({
        status: 'error',
        message: 'Token tidak valid atau sudah kadaluarsa!'
      });
    }
    req.user = user;
    next(); // Lanjut ke endpoint jika token valid
  });
}

/**
 * Fungsi Konversi Suhu Dinamis
 * Mendukung 16 kombinasi: C, F, R, K
 */
function convertTemperature(value, from, to) {
  // 1. Konversi dari satuan asal ke Celcius terlebih dahulu (sebagai basis)
  let celsius;
  switch (from) {
    case 'C':
      celsius = value;
      break;
    case 'F':
      celsius = (value - 32) * (5 / 9);
      break;
    case 'R':
      celsius = value * (5 / 4);
      break;
    case 'K':
      celsius = value - 273.15;
      break;
    default:
      throw new Error(`Satuan asal '${from}' tidak valid. Gunakan C, F, R, atau K.`);
  }

  // 2. Konversi dari Celcius ke satuan tujuan
  let result;
  switch (to) {
    case 'C':
      result = celsius;
      break;
    case 'F':
      result = (celsius * 9 / 5) + 32;
      break;
    case 'R':
      result = celsius * (4 / 5);
      break;
    case 'K':
      result = celsius + 273.15;
      break;
    default:
      throw new Error(`Satuan tujuan '${to}' tidak valid. Gunakan C, F, R, atau K.`);
  }

  return Number(result.toFixed(2)); // Bulatkan 2 angka di belakang koma
}

//end point dinamis, menyisipkan 'verifyToken' sebelum (req, res)
app.post('/api/convert-temperature', verifyToken, (req, res) => {
  const { value, from, to } = req.body;

  // 1. Validasi keberadaan parameter
  if (value === undefined || !from || !to) {
    return res.status(400).json({
      status: 'error',
      message: 'Parameter value, from, dan to wajib diisi.'
    });
  }

  // 2. Format satuan menjadi uppercase (misal: 'c' -> 'C')
  const unitFrom = String(from).toUpperCase();
  const unitTo = String(to).toUpperCase();

  // 3. Konversi input nilai (termasuk string "12") menjadi Float/Number
  const numericValue = parseFloat(value);

  // 4. Cek apakah hasil parsing valid (menangani input seperti "Acelcius")
  if (isNaN(numericValue)) {
    return res.status(400).json({
      status: 'error',
      message: `Nilai '${value}' tidak valid. Harus berupa angka!`
    });
  }

  try {
    const convertedResult = convertTemperature(numericValue, unitFrom, unitTo);

    return res.status(200).json({
      status: 'success',
      data: {
        original_value: numericValue,
        from_unit: unitFrom,
        to_unit: unitTo,
        result: convertedResult
      }
    });
  } catch (error) {
    return res.status(400).json({
      status: 'error',
      message: error.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});