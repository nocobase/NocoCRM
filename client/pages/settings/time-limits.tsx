import type { ReactElement } from 'react';
import { SettingsPart } from '../crm-settings.js';

// Business settings' Time limits tab, the second half of what was General.
export default function TimeLimitsPage(): ReactElement {
  return <SettingsPart part='timeLimits' />;
}
