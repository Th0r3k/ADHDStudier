const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("api", {
  load: () => ipcRenderer.sendSync("load"),
  save: (json) => ipcRenderer.send("save", json),
  onUpdate: (cb) => ipcRenderer.on("update-state", (_e, s) => cb(s)),
  updateAccept: () => ipcRenderer.send("update-accept"),
  updateLater: () => ipcRenderer.send("update-later"),
  backups: () => ipcRenderer.invoke("backups-list"),
  restore: (n) => ipcRenderer.invoke("backups-restore", n),
  openBackups: () => ipcRenderer.invoke("backups-open"),
  notify: (t, b) => ipcRenderer.send("notify", t, b),
  attention: (t) => ipcRenderer.send("attention", t),
});
