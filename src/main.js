const { app, BrowserWindow, ipcMain, Notification } = require("electron");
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

ipcMain.on("load", (e) => {
  try { e.returnValue = fs.readFileSync(file(), "utf8"); } catch { e.returnValue = null; }
});
ipcMain.on("save", (_e, json) => {
  try { fs.writeFileSync(file() + ".tmp", json); fs.renameSync(file() + ".tmp", file()); } catch (err) { console.error(err); }
});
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
