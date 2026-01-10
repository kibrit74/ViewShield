import { registerWebModule, NativeModule } from 'expo';

import { ChangeEventPayload } from './AppMonitor.types';

type AppMonitorModuleEvents = {
  onChange: (params: ChangeEventPayload) => void;
}

class AppMonitorModule extends NativeModule<AppMonitorModuleEvents> {
  PI = Math.PI;
  async setValueAsync(value: string): Promise<void> {
    this.emit('onChange', { value });
  }
  hello() {
    return 'Hello world! 👋';
  }
};

export default registerWebModule(AppMonitorModule);
