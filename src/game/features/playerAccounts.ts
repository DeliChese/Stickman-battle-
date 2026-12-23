import { normalizeSaveData, type PersistentSaveData, type ProgressStorage } from './relicsAndSave';

export interface PlayerProfile {
  id: string;
  playerUid?: number;
  username: string;
  progress: unknown;
  revision: number;
  lastWriteId: string | null;
}

export interface AccountReply {
  profile: PlayerProfile;
  recoveryCode?: string;
}

export class AccountRequestError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export async function accountRequest<T>(endpoint: string, data?: object, keepalive = false): Promise<T> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(`/api/player-account/${endpoint}`, {
      method: data ? 'POST' : 'GET',
      headers: { Accept: 'application/json', ...(data ? { 'Content-Type': 'application/json' } : {}) },
      body: data ? JSON.stringify(data) : undefined,
      cache: 'no-store',
      signal: controller.signal,
      keepalive,
    });
    if (!response.headers.get('content-type')?.includes('application/json')) {
      throw new AccountRequestError(response.status, 'Máy chủ này chưa có dịch vụ tài khoản.');
    }
    const result = await response.json();
    if (!response.ok) throw new AccountRequestError(response.status, result.error ?? 'Yêu cầu tài khoản thất bại.');
    return result as T;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

export function isStaticWebModeError(error: unknown): boolean {
  return (
    error instanceof AccountRequestError &&
    (error.status === 404 || error.status === 405 || error.message === 'Máy chủ này chưa có dịch vụ tài khoản.')
  );
}

export function accountErrorMessage(error: unknown): string {
  return error instanceof AccountRequestError ? error.message : 'Không kết nối được với máy chủ game. Hãy thử lại.';
}

export type AccountSaveStatus = 'saved' | 'saving' | 'retrying' | 'conflict' | 'signed-out' | 'rejected' | 'reloaded';

export interface SyncAccountProgress extends ProgressStorage {
  readonly profile: PlayerProfile;
  readonly backend: 'local' | 'supabase';
  readonly email?: string;
  readonly offlineOnly?: boolean;
  readonly statusMessage: string;
  subscribe: (listener: () => void) => () => void;
  getStatus: () => AccountSaveStatus;
  flush: () => Promise<boolean>;
  claimGrants?: () => Promise<{ appliedCount: number; summaries: string[]; nextSave?: PersistentSaveData }>;
  claimMailGrants?: (grants: readonly unknown[]) => Promise<{ appliedCount: number; summaries: string[]; nextSave?: PersistentSaveData }>;
  updateUsername?: (nextUsername: string) => Promise<string>;
  updatePassword?: (nextPassword: string) => Promise<void>;
  rotateRecoveryCode?: (currentPassword: string) => Promise<string>;
  signOut?: () => Promise<void>;
}

const SAVE_LABEL: Record<AccountSaveStatus, string> = {
  saved: 'Đã đồng bộ với máy chủ',
  saving: 'Đang lưu tiến trình…',
  retrying: 'Chưa lưu được. Đang thử lại…',
  conflict: 'Tiến trình đã thay đổi ở phiên khác. Tải lại để dùng bản trên máy chủ.',
  'signed-out': 'Phiên đã kết thúc. Đăng nhập lại để đồng bộ tiến trình.',
  rejected: 'Máy chủ từ chối bản lưu. Tiến trình mới chưa được đồng bộ.',
  reloaded: 'Đã tải tiến trình mới hơn từ máy chủ.',
};

interface QueuedWrite {
  revision: number;
  writeId: string;
  progress: string;
}

interface Outbox {
  write: QueuedWrite | null;
  latest: string | null;
}

export class AccountProgress implements SyncAccountProgress {
  readonly backend = 'local' as const;
  private readonly storageKey: string;
  private readonly initialProgress: unknown;
  private outbox: Outbox = { write: null, latest: null };
  private revision: number;
  private status: AccountSaveStatus = 'saved';
  private listeners = new Set<() => void>();
  private retryTimer?: number;
  private running?: Promise<boolean>;

  constructor(readonly profile: PlayerProfile) {
    this.revision = profile.revision;
    this.storageKey = `stickman_profile_outbox:${profile.id}`;
    this.initialProgress = profile.progress;
    try {
      const raw = window.sessionStorage.getItem(this.storageKey);
      if (raw) {
        const queued = JSON.parse(raw) as Outbox;
        const write = queued.write;
        if (write && (write.revision === profile.revision ||
          (write.writeId === profile.lastWriteId && write.revision + 1 === profile.revision))) {
          this.initialProgress = JSON.parse(queued.latest ?? write.progress);
          this.outbox = queued;
        } else {
          window.sessionStorage.removeItem(this.storageKey);
          this.status = 'reloaded';
        }
      }
    } catch {
      // Browser storage is optional. Confirmed saves are held by the server.
    }
  }

  load = (): PersistentSaveData => normalizeSaveData(this.initialProgress);

  save = (data: PersistentSaveData): void => {
    this.outbox.latest = JSON.stringify(data);
    if (!this.outbox.write) this.stageNextWrite();
    this.remember();
    if (this.retryTimer === undefined && !['conflict', 'signed-out', 'rejected'].includes(this.status)) {
      void this.flush();
    }
  };

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getStatus = (): AccountSaveStatus => this.status;

  get statusMessage(): string {
    return SAVE_LABEL[this.status];
  }

  private setStatus(status: AccountSaveStatus) {
    if (this.status === status) return;
    this.status = status;
    for (const listener of this.listeners) listener();
  }

  private remember() {
    try {
      if (this.outbox.write) window.sessionStorage.setItem(this.storageKey, JSON.stringify(this.outbox));
      else window.sessionStorage.removeItem(this.storageKey);
    } catch {
      // The pending write remains in memory and can still reach the server.
    }
  }

  private stageNextWrite() {
    const { latest } = this.outbox;
    this.outbox = { latest: null, write: null };
    if (latest === null) return;
    const writeId = Array.from(crypto.getRandomValues(new Uint8Array(16)),
      (byte) => byte.toString(16).padStart(2, '0')).join('');
    this.outbox.write = { revision: this.revision, writeId, progress: latest };
  }

  flush = (): Promise<boolean> => {
    if (this.running) return this.running;
    if (!this.outbox.write) return Promise.resolve(true);
    window.clearTimeout(this.retryTimer);
    this.retryTimer = undefined;
    this.running = this.flushWrites().finally(() => { this.running = undefined; });
    return this.running;
  };

  private async flushWrites(): Promise<boolean> {
    this.setStatus('saving');
    try {
      while (this.outbox.write) {
        const { revision, writeId, progress } = this.outbox.write;
        const result = await accountRequest<{ revision: number }>('save', {
          id: this.profile.id, revision, writeId, progress: JSON.parse(progress),
        }, progress.length < 20_000);
        this.revision = result.revision;
        this.stageNextWrite();
        this.remember();
      }
      this.setStatus('saved');
      return true;
    } catch (error) {
      const status = error instanceof AccountRequestError ? error.status : 0;
      if (status === 401) this.setStatus('signed-out');
      else if (status === 409) this.setStatus('conflict');
      else if (status >= 400 && status < 500 && status !== 429) this.setStatus('rejected');
      else {
        this.setStatus('retrying');
        this.retryTimer = window.setTimeout(() => void this.flush(), 3000);
      }
      return false;
    }
  }
}
