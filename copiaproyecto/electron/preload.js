const { contextBridge, ipcRenderer, shell } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Socios
  getSocios: () => ipcRenderer.invoke('get-socios'),
  addSocio: (socio) => ipcRenderer.invoke('add-socio', socio),
  updateSocio: (socio) => ipcRenderer.invoke('update-socio', socio),
  deleteSocio: (id) => ipcRenderer.invoke('delete-socio', id),
  setSocioActivo: (id, activo) => ipcRenderer.invoke('set-socio-activo', { id, activo }),
  getSociosInactivos: () => ipcRenderer.invoke('get-socios-inactivos'),
  verificarDNI: (dni) => ipcRenderer.invoke('verificar-dni', dni),

  // Cuotas
  getCuotasBySocio: (socioId) => ipcRenderer.invoke('get-cuotas', socioId),
  addCuota: (cuota) => ipcRenderer.invoke('add-cuota', cuota),
  deleteCuota: (id) => ipcRenderer.invoke('delete-cuota', id),
  getAllCuotas: () => ipcRenderer.invoke('get-all-cuotas'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
});