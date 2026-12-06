const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("api", {
  load: () => ipcRenderer.sendSync("load"),
  save: (json) => ipcRenderer.send("save", json),
  attention: (t) => ipcRenderer.send("attention", t),
});
