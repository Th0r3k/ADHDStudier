const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("api", {
  load: () => ipcRenderer.sendSync("load"),
  save: (json) => ipcRenderer.send("save", json),
  onUpdate: (cb) => ipcRenderer.on("update-state", (_e, s) => cb(s)),
  updateAccept: () => ipcRenderer.send("update-accept"),
  updateLater: () => ipcRenderer.send("update-later"),
  attention: (t) => ipcRenderer.send("attention", t),
});
