const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("pinger", {
  start: (ip, count) => ipcRenderer.invoke("ping-start", { ip, count }),
  stop: (id) => ipcRenderer.invoke("ping-stop", { id }),
  stopAll: () => ipcRenderer.invoke("ping-stop-all"),
  onData: (cb) => {
    const handler = (_event, data) => cb(data);
    ipcRenderer.on("ping-data", handler);
    return () => ipcRenderer.removeListener("ping-data", handler);
  },
  onDone: (cb) => {
    const handler = (_event, data) => cb(data);
    ipcRenderer.on("ping-done", handler);
    return () => ipcRenderer.removeListener("ping-done", handler);
  },
});
