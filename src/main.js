const { app, BrowserWindow, ipcMain, Notification, shell } = require("electron");
const { autoUpdater } = require("electron-updater");
const fs = require("fs");
const path = require("path");

const file = () => path.join(app.getPath("userData"), "datos.json");
let win;

function createWindow() {
  win = new BrowserWindow({
    width: 980, height: 800, minWidth: 560,
    title: "Estudio en pasos", autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      backgroundThrottling: false, // los temporizadores siguen exactos con la ventana minimizada
      contextIsolation: true, sandbox: false,
    },
  });
  win.loadFile(path.join(__dirname, "index.html"));
}

// --- Datos y copias de seguridad -------------------------------------------------
// Cada vez que cambian los datos se guarda en backups/ el estado ANTERIOR. Se conservan las
// últimas 100 copias y una copia por día durante 30 días.
const dirCopias = () => path.join(app.getPath("userData"), "backups");
const OK_NOMBRE = /^(datos|diario)-[0-9-]+\.json$/;
const pad = (n, l = 2) => String(n).padStart(l, "0");
function valido(txt) { try { const o = JSON.parse(txt); return o && typeof o === "object" && Array.isArray(o.subjects); } catch { return false; } }

function respaldar(anterior) {
  try {
    fs.mkdirSync(dirCopias(), { recursive: true });
    const d = new Date(), dia = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    const hora = `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}-${pad(d.getMilliseconds(), 3)}`;
    fs.writeFileSync(path.join(dirCopias(), `datos-${dia}-${hora}.json`), anterior);
    const diario = path.join(dirCopias(), `diario-${dia}.json`);
    if (!fs.existsSync(diario)) fs.writeFileSync(diario, anterior);
    const lista = fs.readdirSync(dirCopias());
    const datos = lista.filter((n) => n.startsWith("datos-")).sort();
    while (datos.length > 100) fs.unlinkSync(path.join(dirCopias(), datos.shift()));
    lista.filter((n) => n.startsWith("diario-")).sort().slice(0, -30).forEach((n) => fs.unlinkSync(path.join(dirCopias(), n)));
  } catch (err) { console.error("backup", err); }
}
function copiasOrdenadas() {
  try {
    return fs.readdirSync(dirCopias()).filter((n) => OK_NOMBRE.test(n))
      .map((n) => ({ name: n, ms: fs.statSync(path.join(dirCopias(), n)).mtimeMs, kind: n.startsWith("diario-") ? "diario" : "cambio" }))
      .sort((a, b) => b.ms - a.ms);
  } catch { return []; }
}

ipcMain.on("load", (e) => {
  let txt = null;
  try { txt = fs.readFileSync(file(), "utf8"); } catch {}
  if (txt && !valido(txt)) txt = null; // archivo dañado: se recupera la última copia buena
  if (!txt && fs.existsSync(file())) {
    for (const c of copiasOrdenadas()) {
      try { const t = fs.readFileSync(path.join(dirCopias(), c.name), "utf8"); if (valido(t)) { txt = t; break; } } catch {}
    }
  }
  e.returnValue = txt;
});
ipcMain.on("save", (_e, json) => {
  try {
    if (!valido(json)) return; // nunca se sobrescribe un archivo bueno con datos raros
    let anterior = null;
    try { anterior = fs.readFileSync(file(), "utf8"); } catch {}
    if (anterior && anterior !== json && valido(anterior)) respaldar(anterior);
    fs.writeFileSync(file() + ".tmp", json); fs.renameSync(file() + ".tmp", file());
  } catch (err) { console.error(err); }
});
ipcMain.handle("backups-list", () => copiasOrdenadas().slice(0, 60));
ipcMain.handle("backups-restore", (_e, name) => {
  if (!OK_NOMBRE.test(String(name))) return false;
  try {
    const t = fs.readFileSync(path.join(dirCopias(), name), "utf8");
    if (!valido(t)) return false;
    let actual = null; try { actual = fs.readFileSync(file(), "utf8"); } catch {}
    if (actual && valido(actual)) respaldar(actual); // lo de ahora también queda guardado
    fs.writeFileSync(file() + ".tmp", t); fs.renameSync(file() + ".tmp", file());
    return true;
  } catch { return false; }
});
ipcMain.handle("backups-open", () => { fs.mkdirSync(dirCopias(), { recursive: true }); return shell.openPath(dirCopias()); });
ipcMain.on("notify", (_e, t, b) => { if (Notification.isSupported()) new Notification({ title: String(t), body: String(b) }).show(); });
// Una alarma trae la ventana al frente, la hace parpadear en la barra de tareas y muestra aviso de Windows
ipcMain.on("attention", (_e, title) => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show(); win.focus(); win.flashFrame(true);
  win.once("focus", () => win.flashFrame(false));
  if (Notification.isSupported()) new Notification({ title: "Estudio en pasos", body: String(title) }).show();
});

// --- Actualizaciones: se comprueba cada minuto, se avisa y la usuaria decide cuándo instalar ---
autoUpdater.autoDownload = false;
autoUpdater.autoInstallOnAppQuit = false;
let ocupado = false;      // hay un aviso abierto o una descarga en marcha
let posponerHasta = 0;    // «Más tarde» vuelve a avisar pasados 30 minutos
const aviso = (estado) => { if (win && !win.isDestroyed()) win.webContents.send("update-state", estado); };

autoUpdater.on("update-available", (info) => {
  if (Date.now() < posponerHasta) return;
  ocupado = true;
  aviso({ tipo: "disponible", version: info.version });
  if (win) { win.flashFrame(true); win.once("focus", () => win.flashFrame(false)); }
  if (Notification.isSupported()) new Notification({ title: "Estudio en pasos", body: "Hay una versión nueva. Abre la app para actualizar." }).show();
});
autoUpdater.on("download-progress", (p) => aviso({ tipo: "descargando", porcentaje: Math.round(p.percent) }));
autoUpdater.on("update-downloaded", () => {
  aviso({ tipo: "instalando" });
  setTimeout(() => autoUpdater.quitAndInstall(true, true), 1500); // cierra, instala y vuelve a abrir sola
});
autoUpdater.on("error", () => { if (ocupado) aviso({ tipo: "error" }); ocupado = false; });

ipcMain.on("update-accept", () => { try { autoUpdater.downloadUpdate().catch(() => { ocupado = false; aviso({ tipo: "error" }); }); } catch {} aviso({ tipo: "descargando", porcentaje: 0 }); });
ipcMain.on("update-later", () => { ocupado = false; posponerHasta = Date.now() + 30 * 60 * 1000; });

function buscarActualizacion() {
  if (ocupado) return;
  try { autoUpdater.checkForUpdates().catch(() => {}); } catch {}
}
app.whenReady().then(() => {
  createWindow();
  if (app.isPackaged) { // solo en la app instalada
    setTimeout(buscarActualizacion, 5000);
    setInterval(buscarActualizacion, 60 * 1000);
  }
});
app.on("window-all-closed", () => app.quit());
