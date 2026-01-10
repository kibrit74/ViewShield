import { requireNativeView } from 'expo';
import * as React from 'react';

import { AppMonitorViewProps } from './AppMonitor.types';

const NativeView: React.ComponentType<AppMonitorViewProps> =
  requireNativeView('AppMonitor');

export default function AppMonitorView(props: AppMonitorViewProps) {
  return <NativeView {...props} />;
}
