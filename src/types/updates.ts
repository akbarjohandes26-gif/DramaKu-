export type UpdateFrequency = 'harian' | 'mingguan' | 'dwimingguan' | 'bulanan' | 'manual';

export type UpdateChannel = 'production' | 'beta' | 'internal';

export type ReleaseType = 'patch' | 'minor' | 'major';

export type ReleaseStatus = 'Aktif' | 'Terjadwal' | 'Diarsipkan';

export interface AppReleaseItem {
  id: string;
  version: string;
  buildNumber: number;
  title: string;
  notes: string;
  releaseType: ReleaseType;
  channel: UpdateChannel;
  rolloutPercent: number;
  releasedAt: number;
  status: ReleaseStatus;
  mandatory: boolean;
}

export interface ScheduledUpdateConfig {
  autoUpdateEnabled: boolean;
  frequency: UpdateFrequency;
  preferredTime: string; // HH:mm
  preferredDay: string; // e.g. 'Minggu'
  channel: UpdateChannel;
  rolloutPercent: number;
  requireForceUpdate: boolean;
  notifyUsers: boolean;
  lastCheckedAt: number;
  nextScheduledAt: number;
}
