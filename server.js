const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const AdmZip = require('adm-zip');
const cookieParser = require('cookie-parser');
const app = express();

app.use(cookieParser());
const PORT = 3000;

// Middleware untuk parsing request
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware cek login
function authMiddleware(req, res, next) {
  if (req.cookies && req.cookies.login === 'true') {
    next();
  } else {
    res.redirect('/login');
  }
}

// ====== Static Routes ======
app.use('/dashboard', authMiddleware, express.static(path.join(__dirname, 'dashboard')));
app.use('/project', express.static(path.join(__dirname, 'projects')));

// ====== Auth Routes ======
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'login.html'));
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const validUser = 'admin';
  const validPass = 'NdanMunthe0303';

  if (username === validUser && password === validPass) {
    res.cookie('login', 'true');
    res.redirect('/dashboard');
  } else {
    res.send(`<script>alert("Login gagal!"); window.location="/login"</script>`);
  }
});

app.get('/logout', (req, res) => {
  res.clearCookie('login');
  res.redirect('/login');
});

// ====== Project API ======
app.get('/api/projects', (req, res) => {
  const projectsDir = path.join(__dirname, 'projects');
  if (!fs.existsSync(projectsDir)) fs.mkdirSync(projectsDir);

  const folders = fs.readdirSync(projectsDir, { withFileTypes: true })
    .filter(item => item.isDirectory())
    .map(dir => dir.name);

  res.json(folders);
});

app.delete('/api/projects/:name', (req, res) => {
  const name = req.params.name;
  const folderPath = path.join(__dirname, 'projects', name);
  if (fs.existsSync(folderPath)) {
    fs.rmSync(folderPath, { recursive: true, force: true });
    return res.sendStatus(200);
  } else {
    return res.status(404).json({ error: 'Project tidak ditemukan' });
  }
});

// ====== Upload ZIP Config ======
const upload = multer({ dest: 'temp_zip/' });

// ====== Upload Project HTML ======
app.post('/api/upload-html', upload.single('zipFile'), (req, res) => {
  const projectName = req.body.projectName.trim().replace(/\s+/g, '_');
  const tempPath = req.file.path;
  const extractPath = path.join(__dirname, 'projects', projectName);

  if (!fs.existsSync(extractPath)) fs.mkdirSync(extractPath);

  const zip = new AdmZip(tempPath);
  zip.extractAllTo(extractPath, true);
  fs.unlinkSync(tempPath);

  res.send(`
    <script>
      alert("Project HTML berhasil diupload!");
      window.location.href = "/dashboard";
    </script>
  `);
});

// ====== Upload Project PHP ======
app.post('/api/upload-php', upload.single('zipFile'), (req, res) => {
  const projectName = req.body.projectName.trim().replace(/\s+/g, '_');
  const tempPath = req.file.path;
  const extractPath = path.join('C:/xampp/htdocs/project_server', projectName);

  if (!fs.existsSync(extractPath)) fs.mkdirSync(extractPath);

  const zip = new AdmZip(tempPath);
  zip.extractAllTo(extractPath, true);
  fs.unlinkSync(tempPath);

  res.send(`
    <script>
      alert("Project PHP berhasil diupload!");
      window.location.href = "http://localhost/project_server/${projectName}";
    </script>
  `);
});

// ====== Buat Project Kosong (HTML) ======
app.post('/api/create', (req, res) => {
  const name = req.body.projectName.trim().replace(/\s+/g, '_');
  const projectPath = path.join(__dirname, 'projects', name);

  if (fs.existsSync(projectPath)) {
    return res.send(`<script>alert('Project sudah ada!');window.location='/dashboard'</script>`);
  }

  fs.mkdirSync(projectPath);
  fs.writeFileSync(path.join(projectPath, 'index.html'), `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>${name}</title>
    </head>
    <body>
      <h1>Selamat datang di project "${name}"</h1>
    </body>
    </html>
  `);

  res.redirect('/dashboard');
});

// ====== Jalankan server ======
app.listen(PORT, () => {
  console.log(`✅ Server berjalan di http://localhost:${PORT}/dashboard`);
});
