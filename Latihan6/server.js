const express = require('express');
const jwt = require('jsonwebtoken');
const path = require('path');

const JWT_SECRET = 'kunci_rahasia_bebas_diisi_apa_aja';
const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// === ROUTING HALAMAN HTML ===
// Route halaman utama (otomatis redirect ke /login)
app.get('/', (req, res) => {
  res.redirect('/login');
});

// Route /login
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Route /konversi-suhu
app.get('/konversi-suhu', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'konversi.html'));
});


// === API ENDPOINTS ===
// Endpoint Login 
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  if (username === 'admin' && password === 'el2005') {
    const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '10m' });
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

// Middleware Verifikasi Token JWT
function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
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
    next();
  });
}

// Fungsi Konversi Suhu
function convertTemperature(value, from, to) {
  let celsius;
  switch (from) {
    case 'C': celsius = value; break;
    case 'F': celsius = (value - 32) * (5 / 9); break;
    case 'R': celsius = value * (5 / 4); break;
    case 'K': celsius = value - 273.15; break;
    default: throw new Error(`Satuan asal '${from}' tidak valid.`);
  }

  let result;
  switch (to) {
    case 'C': result = celsius; break;
    case 'F': result = (celsius * 9 / 5) + 32; break;
    case 'R': result = celsius * (4 / 5); break;
    case 'K': result = celsius + 273.15; break;
    default: throw new Error(`Satuan tujuan '${to}' tidak valid.`);
  }

  return Number(result.toFixed(2));
}

// Endpoint Konversi Suhu
app.post('/api/convert-temperature', verifyToken, (req, res) => {
  const { value, from, to } = req.body;

  if (value === undefined || !from || !to) {
    return res.status(400).json({
      status: 'error',
      message: 'Parameter value, from, dan to wajib diisi.'
    });
  }

  const unitFrom = String(from).toUpperCase();
  const unitTo = String(to).toUpperCase();
  const numericValue = parseFloat(value);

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