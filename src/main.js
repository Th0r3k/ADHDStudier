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

function buscarActualizacion() {
  try { autoUpdater.checkForUpdatesAndNotify().catch(() => {}); } catch {}
}
app.whenReady().then(() => {
  createWindow();
  if (app.isPackaged) { // solo en la app instalada: se actualiza sola al cerrarla
    buscarActualizacion();
    setInterval(buscarActualizacion, 4 * 60 * 60 * 1000);
  }
});
app.on("window-all-closed", () => app.quit());
