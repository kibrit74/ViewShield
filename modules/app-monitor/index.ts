// Reexport the native module. On web, it will be resolved to AppMonitorModule.web.ts
// and on native platforms to AppMonitorModule.ts
export { default } from './src/AppMonitorModule';
// export { default as AppMonitorView } from './src/AppMonitorView';
export * from './src/AppMonitor.types';

