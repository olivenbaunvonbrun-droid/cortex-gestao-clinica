const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('cortexDesktop', {
  isDesktop: true,
  platform: process.platform,
});
