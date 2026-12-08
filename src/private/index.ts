import { SuperuserConsoleTab } from './SuperuserConsoleTab';
import { ProSubscribersTrackerTab } from './ProSubscribersTrackerTab';
import { HostingExportTab } from './HostingExportTab';
import { PromoPricingTab } from './PromoPricingTab';
import { DeveloperNotificationsDrawer } from './DeveloperNotificationsDrawer';
import { ImperialSixThemeSelector } from './ImperialSixThemeSelector';
import { ImperialLivingSuiteSection } from './ImperialLivingSuiteSection';
import {
  FOUNDER_VISUAL_FOUNDATION,
  injectFounderPrivateStyles,
} from './founderVisualFoundation';

if (typeof window !== 'undefined') {
  injectFounderPrivateStyles();
  (window as unknown as { __CENDANA_PRIVATE_MODULES__?: unknown }).__CENDANA_PRIVATE_MODULES__ = {
    SuperuserConsoleTab,
    ProSubscribersTrackerTab,
    HostingExportTab,
    PromoPricingTab,
    DeveloperNotificationsDrawer,
    ImperialSixThemeSelector,
    ImperialLivingSuiteSection,
    visualFoundation: FOUNDER_VISUAL_FOUNDATION,
  };
}
