import { UIAbility } from '@kit.AbilityKit';
import { window } from '@kit.ArkUI';

export default class EntryAbility extends UIAbility {
  onWindowStageCreate(stage: window.WindowStage): void {
    stage.loadContent('pages/Index').catch(() => {
      console.error('JobsRemote could not open the session page');
    });
  }

  onBackground(): void {
    AppStorage.setOrCreate('closeSession', Date.now());
  }
}
