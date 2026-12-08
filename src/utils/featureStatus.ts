import { SUPERUSER_EMAIL } from './subscription';

export interface FeatureStatusConfig {
  aiAdvisorMaintenance: boolean;
  aiAdvisorNote: string;
  updatedBy: string;
  updatedAt: string;
}

export const DEFAULT_AI_ADVISOR_MAINTENANCE_NOTE =
  'Soraya AI Advisor sedang dalam pemeliharaan sistem untuk peningkatan layanan. Silakan coba beberapa saat lagi.';

export const DEFAULT_FEATURE_STATUS_CONFIG: FeatureStatusConfig = {
  aiAdvisorMaintenance: false,
  aiAdvisorNote: DEFAULT_AI_ADVISOR_MAINTENANCE_NOTE,
  updatedBy: SUPERUSER_EMAIL,
  updatedAt: '',
};

export function normalizeFeatureStatusConfig(
  input?: Partial<FeatureStatusConfig> | null
): FeatureStatusConfig {
  const maintenance = Boolean(input?.aiAdvisorMaintenance);
  const rawNote =
    typeof input?.aiAdvisorNote === 'string'
      ? input.aiAdvisorNote.trim().slice(0, 260)
      : '';
  const rawUpdatedBy =
    typeof input?.updatedBy === 'string'
      ? input.updatedBy.trim().toLowerCase().slice(0, 200)
      : '';
  const updatedBy = rawUpdatedBy.length >= 3 ? rawUpdatedBy : SUPERUSER_EMAIL;
  const updatedAt = typeof input?.updatedAt === 'string' ? input.updatedAt : '';

  return {
    aiAdvisorMaintenance: maintenance,
    aiAdvisorNote: rawNote || DEFAULT_AI_ADVISOR_MAINTENANCE_NOTE,
    updatedBy,
    updatedAt,
  };
}
