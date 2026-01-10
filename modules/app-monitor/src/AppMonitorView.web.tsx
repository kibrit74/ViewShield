import * as React from 'react';

import { AppMonitorViewProps } from './AppMonitor.types';

export default function AppMonitorView(props: AppMonitorViewProps) {
  return (
    <div>
      <iframe
        style={{ flex: 1 }}
        src={props.url}
        onLoad={() => props.onLoad({ nativeEvent: { url: props.url } })}
      />
    </div>
  );
}
