const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

let db;

// ==========================================
// 1. BASE DE DATOS
// ==========================================
function initDatabase() {
  const dbPath = path.join(app.getPath('userData'), 'gimnasio.db');
  db = new Database(dbPath);

  db.exec(`
    CREATE TABLE IF NOT EXISTS socios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      dni TEXT,
      telefono TEXT,
      fecha_alta TEXT,
      activo INTEGER DEFAULT 1
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS cuotas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      socio_id INTEGER NOT NULL,
      mes INTEGER,
      anio INTEGER,
      monto REAL,
      fecha_pago TEXT,
      estado TEXT,
      FOREIGN KEY (socio_id) REFERENCES socios(id)
    )
  `);

  console.log('Base de datos lista en:', dbPath);
}

// ==========================================
// 2. BACKUP
// ==========================================
function hacerBackup() {
  const dbPath = path.join(app.getPath('userData'), 'gimnasio.db');
  const backupDir = path.join(app.getPath('userData'), 'backups');

  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir);
  }

  if (!fs.existsSync(dbPath)) return;

  const ahora = new Date();
  const fecha = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`;
  const hora = `${String(ahora.getHours()).padStart(2, '0')}-${String(ahora.getMinutes()).padStart(2, '0')}`;
  const backupPath = path.join(backupDir, `gimnasio-${fecha}_${hora}.db`);

  fs.copyFileSync(dbPath, backupPath);
  console.log('Backup creado en:', backupPath);

  const backups = fs.readdirSync(backupDir)
    .filter(f => f.endsWith('.db'))
    .sort();

  if (backups.length > 7) {
    const aEliminar = backups.slice(0, backups.length - 7);
    for (const archivo of aEliminar) {
      fs.unlinkSync(path.join(backupDir, archivo));
      console.log('Backup viejo eliminado:', archivo);
    }
  }
}

// ==========================================
// 3. SPLASH SCREEN
// ==========================================
function createSplash() {
  const splash = new BrowserWindow({
    fullscreen: true,
    frame: false,
    alwaysOnTop: true,
    transparent: false,
    icon: path.join(__dirname, 'assets/icon.ico'),
    webPreferences: {
      nodeIntegration: false
    }
  });

  splash.loadFile(path.join(__dirname, 'splash.html'));
  return splash;
}

// ==========================================
// 4. VENTANA PRINCIPAL
// ==========================================
function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    icon: path.join(__dirname, 'assets/icon.ico'),
    show: false,
    backgroundColor: '#121212',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  const isDev = !app.isPackaged;

  if (isDev) {
    win.loadURL('http://localhost:4200');
  } else {
    win.loadFile(path.join(__dirname, '../dist/gimnasio-app/browser/index.html'));
  }

  return win;
}

// ==========================================
// 6. CICLO DE VIDA
// ==========================================
app.whenReady().then(() => {
  initDatabase();
  hacerBackup();

  const splash = createSplash();
  const win = createWindow();

  win.once('ready-to-show', () => {
    setTimeout(() => {
      win.maximize();
      splash.close();
      win.show();
    }, 2500);
  });

  // ==========================================
  // 7. HANDLERS IPC
  // ==========================================

  // --- SOCIOS ---
  ipcMain.handle('get-socios', () => {
    return db.prepare('SELECT * FROM socios WHERE activo = 1').all();
  });

  ipcMain.handle('add-socio', (event, socio) => {
    const stmt = db.prepare(`
      INSERT INTO socios (nombre, dni, telefono, fecha_alta, activo)
      VALUES (@nombre, @dni, @telefono, @fecha_alta, 1)
    `);
    const result = stmt.run(socio);
    return result.lastInsertRowid;
  });

  ipcMain.handle('update-socio', (event, socio) => {
    const stmt = db.prepare(`
      UPDATE socios SET nombre=@nombre, dni=@dni, telefono=@telefono
      WHERE id=@id
    `);
    return stmt.run(socio);
  });

  ipcMain.handle('delete-socio', (event, id) => {
    return db.prepare('DELETE FROM socios WHERE id = ?').run(id);
  });

  ipcMain.handle('set-socio-activo', (event, { id, activo }) => {
    return db.prepare('UPDATE socios SET activo = ? WHERE id = ?').run(activo, id);
  });

  ipcMain.handle('get-socios-inactivos', () => {
    return db.prepare('SELECT * FROM socios WHERE activo = 0').all();
  });

  // --- CUOTAS ---
  ipcMain.handle('get-cuotas', (event, socioId) => {
    return db.prepare('SELECT * FROM cuotas WHERE socio_id = ?').all(socioId);
  });

  ipcMain.handle('add-cuota', (event, cuota) => {
    const stmt = db.prepare(`
      INSERT INTO cuotas (socio_id, mes, anio, monto, fecha_pago, estado)
      VALUES (@socio_id, @mes, @anio, @monto, @fecha_pago, @estado)
    `);
    const result = stmt.run(cuota);
    return result.lastInsertRowid;
  });

  ipcMain.handle('delete-cuota', (event, id) => {
    return db.prepare('DELETE FROM cuotas WHERE id = ?').run(id);
  });

  ipcMain.handle('get-all-cuotas', () => {
    return db.prepare('SELECT * FROM cuotas').all();
  });

  ipcMain.handle('verificar-dni', (event, dni) => {
    const socio = db.prepare('SELECT * FROM socios WHERE dni = ? AND activo = 1').get(dni);
    if (!socio) return null;

    const cuota = db.prepare(
      'SELECT * FROM cuotas WHERE socio_id = ? ORDER BY fecha_pago DESC LIMIT 1'
    ).get(socio.id);

    if (!cuota) return { nombre: socio.nombre, activo: false };

    const fechaVencimiento = new Date(cuota.fecha_pago + 'T00:00:00');
    fechaVencimiento.setMonth(fechaVencimiento.getMonth() + 1);
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    return {
      nombre: socio.nombre,
      activo: fechaVencimiento >= hoy
    };
  });

  // --- UTILIDADES ---
  ipcMain.handle('open-external', (event, url) => {
    const { shell } = require('electron');
    shell.openExternal(url);
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});