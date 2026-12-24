import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import {
  isSupabaseConfigured,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
} from '../../config/supabaseConfig';
import {
  applyAdminGrantsToSave,
  extractPlayerSaveSummary,
  type AdminGrantRow,
  type RewardPackSpec,
} from './cloudGrants';
import type {
  AccountSaveStatus,
  PlayerProfile,
  SyncAccountProgress,
} from './playerAccounts';
import { createDefaultSave, normalizeSaveData, type PersistentSaveData } from './relicsAndSave';

const LAST_USER_KEY = 'stickman_cloud_last_user';
const CACHE_PREFIX = 'stickman_cloud_cache:';
const PENDING_SIGNUP_PREFIX = 'stickman_cloud_pending_signup:';

const CLOUD_SAVE_LABEL: Record<AccountSaveStatus, string> = {
  saved: 'Đã đồng bộ đám mây (Supabase)',
  saving: 'Đang đồng bộ lên đám mây…',
  retrying: 'Chế độ Offline — sẽ tự đồng bộ khi có mạng.',
  conflict: 'Tiến trình đã đổi ở thiết bị khác. Hãy tải lại để lấy bản mới nhất.',
  'signed-out': 'Phiên đăng nhập đã hết hạn. Đăng nhập lại để đồng bộ.',
  rejected: 'Đám mây từ chối bản lưu. Kiểm tra lại kết nối hoặc đăng nhập.',
  reloaded: 'Đã tải bản tiến trình mới nhất từ đám mây.',
};

interface CachedCloudRecord {
  userId: string;
  playerUid?: number;
  username: string;
  email: string;
  revision: number;
  lastWriteId: string | null;
  progress: PersistentSaveData;
  dirty: boolean;
  updatedAt: string;
}

interface LastCloudUser {
  userId: string;
  username: string;
  email: string;
}

interface PendingSignupMeta {
  username: string;
  importProgress: PersistentSaveData | null;
}

interface PlayerSaveRow {
  user_id: string;
  player_uid: number;
  username: string;
  progress: unknown;
  revision: number;
  last_write_id: string | null;
}

export type CloudAdminRole = 'owner' | 'admin' | null;

export interface AdminPlayerRow {
  user_id: string;
  player_uid: number;
  username: string;
  coins: number;
  emeralds: number;
  circuit_cores: number;
  crimson_rubies: number;
  circuit_line_tickets: number;
  owned_heroes_count: number;
  best_wave: number;
  updated_at: string;
}

export interface GiftCodeRow extends RewardPackSpec {
  id: number;
  code: string;
  title: string;
  message: string;
  max_uses: number | null;
  used_count: number;
  active: boolean;
  expires_at: string | null;
  created_at: string;
}

let clientSingleton: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error('Chưa cấu hình Supabase.');
  }
  if (!clientSingleton) {
    clientSingleton = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return clientSingleton;
}

function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / private browsing errors
  }
}

function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

function randomWriteId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');
}

function sanitizeUsername(raw: string, fallbackEmail?: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 24);
  if (cleaned.length >= 3) return cleaned;
  const fromEmail = (fallbackEmail ?? 'Player').split('@')[0].replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20);
  if (fromEmail.length >= 3) return fromEmail;
  return `Player_${randomWriteId().slice(0, 4)}`;
}

export function translateAuthError(message: string, code?: string): string {
  const lower = (message || '').toLowerCase();
  const normCode = (code || '').toLowerCase();
  if (normCode === 'over_email_send_rate_limit' || lower.includes('email rate limit')) {
    return 'Máy chủ email xác nhận đang chạm giới hạn (2 email/giờ của gói Supabase Free). Hãy tắt "Confirm email" trong Supabase Auth để tạo tài khoản và vào chơi ngay, hoặc thử lại sau.';
  }
  if (normCode === 'over_request_rate_limit' || lower.includes('too many requests') || lower.includes('rate limit')) {
    return 'Hệ thống đang tạm giới hạn số yêu cầu. Hãy đợi khoảng 1 phút rồi thử lại.';
  }
  if (normCode === 'invalid_credentials' || lower.includes('invalid login credentials')) {
    return 'Email hoặc mật khẩu không đúng.';
  }
  if (normCode === 'email_not_confirmed' || lower.includes('email not confirmed')) {
    return 'Tài khoản chưa xác nhận email. Hãy kiểm tra hộp thư (hoặc thư rác), hoặc nhờ Admin xác nhận trên Supabase.';
  }
  if (normCode === 'user_already_exists' || lower.includes('user already registered')) {
    return 'Email này đã được đăng ký.';
  }
  if (lower.includes('password should be at least')) {
    return 'Mật khẩu cần tối thiểu 6 ký tự (khuyến nghị 8+).';
  }
  if (lower.includes('unable to validate email')) {
    return 'Địa chỉ email không hợp lệ.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Không kết nối được tới Supabase. Hãy kiểm tra mạng.';
  }
  return message || 'Thao tác tài khoản đám mây thất bại.';
}

export function getCachedOfflineCloudUser(): LastCloudUser | null {
  const last = readJson<LastCloudUser>(LAST_USER_KEY);
  if (!last?.userId) return null;
  const cache = readJson<CachedCloudRecord>(`${CACHE_PREFIX}${last.userId}`);
  if (!cache?.progress) return null;
  return last;
}

function saveLocalCache(record: CachedCloudRecord): void {
  writeJson(`${CACHE_PREFIX}${record.userId}`, record);
  writeJson(LAST_USER_KEY, {
    userId: record.userId,
    username: record.username,
    email: record.email,
  } satisfies LastCloudUser);
}

function readLocalCache(userId: string): CachedCloudRecord | null {
  return readJson<CachedCloudRecord>(`${CACHE_PREFIX}${userId}`);
}

export class SupabaseAccountProgress implements SyncAccountProgress {
  readonly backend = 'supabase' as const;
  readonly profile: PlayerProfile;
  readonly email: string;
  readonly offlineOnly: boolean;

  private revision: number;
  private lastWriteId: string | null;
  private latestSave: PersistentSaveData;
  private pendingWrite: { writeId: string; revision: number; data: PersistentSaveData } | null = null;
  private status: AccountSaveStatus;
  private listeners = new Set<() => void>();
  private retryTimer?: number;
  private running?: Promise<boolean>;
  private onlineHandler?: () => void;

  constructor(options: {
    userId: string;
    playerUid?: number;
    username: string;
    email: string;
    progress: PersistentSaveData;
    revision: number;
    lastWriteId: string | null;
    dirty?: boolean;
    offlineOnly?: boolean;
  }) {
    this.email = options.email.endsWith('@stickman.user') ? '' : options.email;
    this.offlineOnly = Boolean(options.offlineOnly);
    this.revision = options.revision;
    this.lastWriteId = options.lastWriteId;
    this.latestSave = normalizeSaveData(options.progress);
    this.profile = {
      id: options.userId,
      playerUid: options.playerUid,
      username: options.username,
      progress: this.latestSave,
      revision: options.revision,
      lastWriteId: options.lastWriteId,
    };
    this.status = options.dirty || options.offlineOnly ? 'retrying' : 'saved';
    if (options.dirty) {
      this.pendingWrite = {
        writeId: randomWriteId(),
        revision: this.revision,
        data: this.latestSave,
      };
    }

    saveLocalCache({
      userId: options.userId,
      playerUid: options.playerUid,
      username: options.username,
      email: options.email,
      revision: this.revision,
      lastWriteId: this.lastWriteId,
      progress: this.latestSave,
      dirty: Boolean(options.dirty),
      updatedAt: new Date().toISOString(),
    });

    if (typeof window !== 'undefined') {
      this.onlineHandler = () => {
        if (!this.offlineOnly && this.pendingWrite) {
          void this.flush();
        }
      };
      window.addEventListener('online', this.onlineHandler);
    }
  }

  load = (): PersistentSaveData => normalizeSaveData(this.latestSave);

  save = (data: PersistentSaveData): void => {
    this.latestSave = normalizeSaveData(data);
    this.profile.progress = this.latestSave;
    this.pendingWrite = {
      writeId: randomWriteId(),
      revision: this.revision,
      data: this.latestSave,
    };
    saveLocalCache({
      userId: this.profile.id,
      playerUid: this.profile.playerUid,
      username: this.profile.username,
      email: this.email,
      revision: this.revision,
      lastWriteId: this.lastWriteId,
      progress: this.latestSave,
      dirty: true,
      updatedAt: new Date().toISOString(),
    });

    if (this.offlineOnly) {
      this.setStatus('retrying');
      return;
    }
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
    return CLOUD_SAVE_LABEL[this.status];
  }

  private setStatus(next: AccountSaveStatus): void {
    if (this.status === next) return;
    this.status = next;
    for (const listener of this.listeners) listener();
  }

  flush = (): Promise<boolean> => {
    if (this.offlineOnly) return Promise.resolve(true);
    if (this.running) return this.running;
    if (!this.pendingWrite) return Promise.resolve(true);
    if (typeof window !== 'undefined') window.clearTimeout(this.retryTimer);
    this.retryTimer = undefined;
    this.running = this.flushWrites().finally(() => {
      this.running = undefined;
    });
    return this.running;
  };

  private async flushWrites(): Promise<boolean> {
    this.setStatus('saving');
    const supabase = getSupabaseClient();
    try {
      while (this.pendingWrite) {
        const currentWrite = this.pendingWrite;
        const nextRevision = currentWrite.revision + 1;
        const summary = extractPlayerSaveSummary(currentWrite.data);

        const { data, error } = await supabase
          .from('player_saves')
          .update({
            progress: currentWrite.data,
            revision: nextRevision,
            last_write_id: currentWrite.writeId,
            ...summary,
          })
          .eq('user_id', this.profile.id)
          .eq('revision', currentWrite.revision)
          .select('revision, last_write_id')
          .maybeSingle();

        if (error) {
          const code = (error as { code?: string; status?: number }).code ?? '';
          const status = (error as { status?: number }).status ?? 0;
          if (status === 401 || code === 'PGRST301') {
            this.setStatus('signed-out');
            return false;
          }
          if (status >= 400 && status < 500 && status !== 429) {
            this.setStatus('rejected');
            return false;
          }
          throw error;
        }

        if (!data) {
          const { data: serverRow, error: readErr } = await supabase
            .from('player_saves')
            .select('revision, last_write_id')
            .eq('user_id', this.profile.id)
            .maybeSingle();
          if (readErr) throw readErr;
          if (serverRow && serverRow.last_write_id === currentWrite.writeId) {
            this.revision = serverRow.revision;
            this.lastWriteId = serverRow.last_write_id;
          } else {
            this.setStatus('conflict');
            return false;
          }
        } else {
          this.revision = Number(data.revision);
          this.lastWriteId = data.last_write_id ?? currentWrite.writeId;
        }

        this.profile.revision = this.revision;
        this.profile.lastWriteId = this.lastWriteId;

        if (this.pendingWrite?.writeId === currentWrite.writeId) {
          this.pendingWrite = null;
        } else if (this.pendingWrite) {
          this.pendingWrite = { ...this.pendingWrite, revision: this.revision };
        }

        saveLocalCache({
          userId: this.profile.id,
          playerUid: this.profile.playerUid,
          username: this.profile.username,
          email: this.email,
          revision: this.revision,
          lastWriteId: this.lastWriteId,
          progress: this.latestSave,
          dirty: Boolean(this.pendingWrite),
          updatedAt: new Date().toISOString(),
        });
      }

      this.setStatus('saved');
      return true;
    } catch {
      this.setStatus('retrying');
      if (typeof window !== 'undefined' && this.retryTimer === undefined) {
        this.retryTimer = window.setTimeout(() => {
          this.retryTimer = undefined;
          void this.flush();
        }, 5000);
      }
      return false;
    }
  }

  claimGrants = async (): Promise<{ appliedCount: number; summaries: string[]; nextSave?: PersistentSaveData }> => {
    const mail = await fetchCloudMailbox(this.profile.id);
    const unclaimed = mail.filter((m) => !m.claimed_at);
    if (unclaimed.length === 0) return { appliedCount: 0, summaries: [] };
    return this.claimMailGrants(unclaimed);
  };

  claimMailGrants = async (
    grantsInput: readonly unknown[]
  ): Promise<{ appliedCount: number; summaries: string[]; nextSave?: PersistentSaveData }> => {
    if (this.offlineOnly) {
      throw new Error('Cần kết nối mạng để nhận thư và quà.');
    }
    const grantsToClaim = (grantsInput as AdminGrantRow[]).filter((g) => g && !g.claimed_at);
    if (grantsToClaim.length === 0) return { appliedCount: 0, summaries: [] };

    const flushed = await this.flush();
    if (!flushed) {
      throw new Error('Hãy đồng bộ xong tiến trình hiện tại trước khi nhận quà.');
    }

    const supabase = getSupabaseClient();
    const { data: serverSave, error: saveErr } = await supabase
      .from('player_saves')
      .select('user_id, player_uid, username, progress, revision, last_write_id')
      .eq('user_id', this.profile.id)
      .single();
    if (saveErr || !serverSave) throw new Error('Không đọc được hồ sơ đám mây.');

    const baseSave = normalizeSaveData((serverSave as PlayerSaveRow).progress);
    const applied = applyAdminGrantsToSave(baseSave, grantsToClaim);
    if (applied.appliedGrantIds.length === 0) {
      return { appliedCount: 0, summaries: [] };
    }

    const nextRevision = Number((serverSave as PlayerSaveRow).revision ?? 0) + 1;
    const nextWriteId = randomWriteId();
    const summary = extractPlayerSaveSummary(applied.nextSave);

    const { data: updated, error: updateErr } = await supabase
      .from('player_saves')
      .update({
        progress: applied.nextSave,
        revision: nextRevision,
        last_write_id: nextWriteId,
        ...summary,
      })
      .eq('user_id', this.profile.id)
      .eq('revision', (serverSave as PlayerSaveRow).revision)
      .select('revision, last_write_id')
      .maybeSingle();

    if (updateErr || !updated) {
      throw new Error('Tiến trình vừa thay đổi ở phiên khác. Hãy thử nhận lại.');
    }

    const nowIso = new Date().toISOString();
    await supabase
      .from('admin_grants')
      .update({ claimed_at: nowIso, read_at: nowIso })
      .in('id', applied.appliedGrantIds)
      .is('claimed_at', null);

    this.latestSave = applied.nextSave;
    this.revision = Number(updated.revision);
    this.lastWriteId = updated.last_write_id ?? nextWriteId;
    this.profile.progress = this.latestSave;
    this.profile.revision = this.revision;
    this.profile.lastWriteId = this.lastWriteId;

    saveLocalCache({
      userId: this.profile.id,
      playerUid: this.profile.playerUid,
      username: this.profile.username,
      email: this.email,
      revision: this.revision,
      lastWriteId: this.lastWriteId,
      progress: this.latestSave,
      dirty: false,
      updatedAt: nowIso,
    });
    this.setStatus('saved');

    return {
      appliedCount: applied.appliedGrantIds.length,
      summaries: applied.summaries,
      nextSave: applied.nextSave,
    };
  };

  updateUsername = async (nextUsername: string): Promise<string> => {
    if (this.offlineOnly) {
      throw new Error('Cần kết nối mạng để đổi tên hiển thị.');
    }
    const cleaned = nextUsername.trim().replace(/[^a-zA-Z0-9 _-]/g, '');
    if (cleaned.length < 3 || cleaned.length > 24) {
      throw new Error('Tên trong game cần 3–24 ký tự (chữ không dấu, số, khoảng trắng, _ hoặc -).');
    }
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('player_saves')
      .update({ username: cleaned })
      .eq('user_id', this.profile.id)
      .select('username')
      .single();
    if (error) {
      if ((error as { code?: string })?.code === '23505') {
        throw new Error('Tên trong game này đã có người sử dụng.');
      }
      throw new Error(translateAuthError(error.message, (error as { code?: string })?.code));
    }
    const updatedName = String(data?.username || cleaned);
    this.profile.username = updatedName;
    saveLocalCache({
      userId: this.profile.id,
      playerUid: this.profile.playerUid,
      username: updatedName,
      email: this.email,
      revision: this.revision,
      lastWriteId: this.lastWriteId,
      progress: this.latestSave,
      dirty: Boolean(this.pendingWrite),
      updatedAt: new Date().toISOString(),
    });
    for (const listener of this.listeners) listener();
    return updatedName;
  };

  updatePassword = async (nextPassword: string): Promise<void> => {
    if (this.offlineOnly) {
      throw new Error('Cần kết nối mạng để đổi mật khẩu.');
    }
    if (nextPassword.length < 8 || nextPassword.length > 128) {
      throw new Error('Mật khẩu mới cần từ 8 đến 128 ký tự.');
    }
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.updateUser({ password: nextPassword });
    if (error) {
      throw new Error(translateAuthError(error.message, error.code));
    }
  };

  rotateRecoveryCode = async (currentPassword: string): Promise<string> => {
    if (this.offlineOnly) {
      throw new Error('Cần kết nối mạng để tạo mã khôi phục.');
    }
    if (!currentPassword) {
      throw new Error('Hãy nhập mật khẩu hiện tại.');
    }
    const supabase = getSupabaseClient();
    const { data: sessData } = await supabase.auth.getSession();
    const accessToken = sessData.session?.access_token;
    if (!accessToken) {
      throw new Error('Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.');
    }
    const res = await invokeUsernameAuth<{ recoveryCode: string }>(
      { action: 'rotate-recovery', password: currentPassword },
      accessToken
    );
    return res.recoveryCode;
  };

  signOut = async (): Promise<void> => {
    if (!this.offlineOnly) {
      await this.flush();
      const supabase = getSupabaseClient();
      await supabase.auth.signOut();
    }
    if (typeof window !== 'undefined' && this.onlineHandler) {
      window.removeEventListener('online', this.onlineHandler);
    }
  };
}

// ─── Mailbox & Gift Code APIs ───────────────────────────────────────────────

export async function fetchCloudMailbox(userId: string): Promise<AdminGrantRow[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('admin_grants')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) return [];
  return (data ?? []) as AdminGrantRow[];
}

export async function redeemCloudGiftCode(code: string): Promise<AdminGrantRow> {
  const supabase = getSupabaseClient();
  const clean = code.trim().toUpperCase();
  if (!clean) throw new Error('Hãy nhập mã Gift Code.');
  const { data, error } = await supabase.rpc('redeem_gift_code', { p_code: clean });
  if (error) throw new Error(error.message || 'Không thể đổi Gift Code.');
  const rows = Array.isArray(data) ? data : data ? [data] : [];
  if (rows.length === 0) throw new Error('Đổi mã thành công nhưng không nhận được dữ liệu quà.');
  return rows[0] as AdminGrantRow;
}

// ─── Admin Console APIs (RLS enforced by public.admin_users) ────────────────

export async function getCloudAdminRole(userId: string): Promise<CloudAdminRole> {
  if (!isSupabaseConfigured()) return null;
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('admin_users')
    .select('role')
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return data.role === 'owner' ? 'owner' : 'admin';
}

export async function checkIsCloudAdmin(userId: string): Promise<boolean> {
  return (await getCloudAdminRole(userId)) !== null;
}

export async function adminListRoles(): Promise<Record<string, 'owner' | 'admin'>> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('admin_list_roles');
  if (error) return {};
  const map: Record<string, 'owner' | 'admin'> = {};
  for (const row of (data ?? []) as Array<{ user_id: string; role: string }>) {
    map[row.user_id] = row.role === 'owner' ? 'owner' : 'admin';
  }
  return map;
}

export async function adminSetUserRole(
  targetUserId: string,
  makeAdmin: boolean
): Promise<'admin' | 'player'> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('admin_set_user_role', {
    p_target_user_id: targetUserId,
    p_make_admin: makeAdmin,
  });
  if (error) throw new Error(error.message || 'Không cập nhật được quyền Admin.');
  return data === 'admin' ? 'admin' : 'player';
}

export async function adminSetRoleByUid(
  playerUid: number,
  makeAdmin: boolean
): Promise<{ user_id: string; player_uid: number; username: string; role: string }> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('admin_set_role_by_uid', {
    p_player_uid: playerUid,
    p_make_admin: makeAdmin,
  });
  if (error) throw new Error(error.message || 'Không cập nhật được quyền Admin.');
  const rows = Array.isArray(data) ? data : data ? [data] : [];
  if (rows.length === 0) throw new Error('Không nhận được kết quả cập nhật quyền.');
  return rows[0] as { user_id: string; player_uid: number; username: string; role: string };
}

export async function adminListPlayers(): Promise<AdminPlayerRow[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('player_saves')
    .select('user_id, player_uid, username, coins, emeralds, circuit_cores, crimson_rubies, circuit_line_tickets, owned_heroes_count, best_wave, updated_at')
    .order('updated_at', { ascending: false });
  if (error) throw new Error(error.message || 'Không tải được danh sách người chơi.');
  return (data ?? []) as AdminPlayerRow[];
}

export async function adminSendMail(payload: {
  targetUserIds: string[];
  title: string;
  message: string;
  senderName?: string;
  rewards: RewardPackSpec;
}): Promise<number> {
  if (payload.targetUserIds.length === 0) {
    throw new Error('Hãy chọn ít nhất 1 người chơi nhận thư.');
  }
  const supabase = getSupabaseClient();
  const rows = payload.targetUserIds.map((userId) => ({
    user_id: userId,
    title: payload.title.trim() || 'Quà từ Ban Điều Hành',
    message: payload.message.trim(),
    sender_name: payload.senderName?.trim() || 'Ban Điều Hành',
    note: payload.title.trim() || 'Thư Admin',
    add_coins: Math.max(0, Math.floor(payload.rewards.add_coins ?? 0)),
    add_emeralds: Math.max(0, Math.floor(payload.rewards.add_emeralds ?? 0)),
    add_circuit_cores: Math.max(0, Math.floor(payload.rewards.add_circuit_cores ?? 0)),
    add_crimson_rubies: Math.max(0, Math.floor(payload.rewards.add_crimson_rubies ?? 0)),
    add_circuit_line_tickets: Math.max(0, Math.floor(payload.rewards.add_circuit_line_tickets ?? 0)),
    unlock_heroes: payload.rewards.unlock_heroes ?? [],
    hero_level_set: payload.rewards.hero_level_set ?? {},
    unlock_campaign_map: payload.rewards.unlock_campaign_map || null,
    unlock_expansion_map: payload.rewards.unlock_expansion_map || null,
    unlock_circuit_tier: Boolean(payload.rewards.unlock_circuit_tier),
    extra_payload: payload.rewards.extra_payload ?? {},
  }));
  const { error } = await supabase.from('admin_grants').insert(rows);
  if (error) throw new Error(error.message || 'Không gửi được thư.');
  return rows.length;
}

export async function adminListGiftCodes(): Promise<GiftCodeRow[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('gift_codes')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message || 'Không tải được danh sách Gift Code.');
  return (data ?? []) as GiftCodeRow[];
}

export async function adminCreateGiftCode(payload: {
  code: string;
  title: string;
  message: string;
  maxUses: number | null;
  expiresInDays: number | null;
  createdBy: string;
  rewards: RewardPackSpec;
}): Promise<GiftCodeRow> {
  const code = payload.code.trim().toUpperCase();
  if (code.length < 3 || code.length > 32) {
    throw new Error('Mã Gift Code cần từ 3 đến 32 ký tự.');
  }
  const expiresAt =
    payload.expiresInDays && payload.expiresInDays > 0
      ? new Date(Date.now() + payload.expiresInDays * 24 * 60 * 60 * 1000).toISOString()
      : null;

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('gift_codes')
    .insert({
      code,
      title: payload.title.trim() || `Quà Gift Code ${code}`,
      message: payload.message.trim(),
      add_coins: Math.max(0, Math.floor(payload.rewards.add_coins ?? 0)),
      add_emeralds: Math.max(0, Math.floor(payload.rewards.add_emeralds ?? 0)),
      add_circuit_cores: Math.max(0, Math.floor(payload.rewards.add_circuit_cores ?? 0)),
      add_crimson_rubies: Math.max(0, Math.floor(payload.rewards.add_crimson_rubies ?? 0)),
      add_circuit_line_tickets: Math.max(0, Math.floor(payload.rewards.add_circuit_line_tickets ?? 0)),
      unlock_heroes: payload.rewards.unlock_heroes ?? [],
      hero_level_set: payload.rewards.hero_level_set ?? {},
      unlock_campaign_map: payload.rewards.unlock_campaign_map || null,
      unlock_expansion_map: payload.rewards.unlock_expansion_map || null,
      unlock_circuit_tier: Boolean(payload.rewards.unlock_circuit_tier),
      extra_payload: payload.rewards.extra_payload ?? {},
      max_uses: payload.maxUses && payload.maxUses > 0 ? Math.floor(payload.maxUses) : null,
      expires_at: expiresAt,
      created_by: payload.createdBy,
    })
    .select('*')
    .single();
  if (error) {
    if ((error as { code?: string })?.code === '23505') {
      throw new Error(`Mã Gift Code "${code}" đã tồn tại.`);
    }
    throw new Error(error.message || 'Không tạo được Gift Code.');
  }
  return data as GiftCodeRow;
}

export async function adminToggleGiftCode(id: number, active: boolean): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('gift_codes').update({ active }).eq('id', id);
  if (error) throw new Error(error.message || 'Không cập nhật được trạng thái mã.');
}

export async function adminDeleteGiftCode(id: number): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('gift_codes').delete().eq('id', id);
  if (error) throw new Error(error.message || 'Không xóa được mã Gift Code.');
}

// ─── Auth Helpers ───────────────────────────────────────────────────────────

async function ensurePlayerSaveRow(
  user: User,
  overrideUsername?: string,
  importProgress?: PersistentSaveData | null
): Promise<PlayerSaveRow> {
  const supabase = getSupabaseClient();
  const { data: existing, error: readErr } = await supabase
    .from('player_saves')
    .select('user_id, player_uid, username, progress, revision, last_write_id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (readErr) throw new Error(translateAuthError(readErr.message));
  if (existing) return existing as PlayerSaveRow;

  const emailKey = (user.email ?? '').toLowerCase();
  const pending = emailKey ? readJson<PendingSignupMeta>(`${PENDING_SIGNUP_PREFIX}${emailKey}`) : null;
  const metaName =
    overrideUsername ||
    pending?.username ||
    (typeof user.user_metadata?.username === 'string' ? user.user_metadata.username : '');
  const baseName = sanitizeUsername(metaName, user.email);
  const initialSave = normalizeSaveData(importProgress ?? pending?.importProgress ?? createDefaultSave());
  const summary = extractPlayerSaveSummary(initialSave);

  let candidateName = baseName;
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: created, error: insertErr } = await supabase
      .from('player_saves')
      .insert({
        user_id: user.id,
        username: candidateName,
        progress: initialSave,
        revision: 0,
        last_write_id: null,
        ...summary,
      })
      .select('user_id, player_uid, username, progress, revision, last_write_id')
      .single();

    if (!insertErr && created) {
      if (emailKey) removeKey(`${PENDING_SIGNUP_PREFIX}${emailKey}`);
      return created as PlayerSaveRow;
    }
    if ((insertErr as { code?: string })?.code === '23505') {
      const { data: retryExisting } = await supabase
        .from('player_saves')
        .select('user_id, player_uid, username, progress, revision, last_write_id')
        .eq('user_id', user.id)
        .maybeSingle();
      if (retryExisting) return retryExisting as PlayerSaveRow;
      candidateName = `${baseName.slice(0, 19)}_${randomWriteId().slice(0, 4)}`;
      continue;
    }
    throw new Error(translateAuthError(insertErr?.message ?? 'Không khởi tạo được hồ sơ đám mây.'));
  }
  throw new Error('Tên hiển thị đã được dùng. Hãy thử tên khác.');
}

async function hydrateCloudAccount(
  user: User,
  overrideUsername?: string,
  importProgress?: PersistentSaveData | null
): Promise<{ account: SupabaseAccountProgress; grantSummaries: string[] }> {
  const email = user.email ?? '';
  const cached = readLocalCache(user.id);
  try {
    const row = await ensurePlayerSaveRow(user, overrideUsername, importProgress);
    const shouldKeepLocalDirty = Boolean(cached?.dirty && cached.revision === Number(row.revision));
    const account = new SupabaseAccountProgress({
      userId: user.id,
      playerUid: Number(row.player_uid) || undefined,
      username: row.username,
      email,
      progress: shouldKeepLocalDirty && cached ? cached.progress : normalizeSaveData(row.progress),
      revision: shouldKeepLocalDirty && cached ? cached.revision : Number(row.revision),
      lastWriteId: shouldKeepLocalDirty && cached ? cached.lastWriteId : row.last_write_id,
      dirty: shouldKeepLocalDirty,
    });
    if (shouldKeepLocalDirty) void account.flush();
    // Letters remain unread/unclaimed in Mailbox until player opens Mailbox and claims them.
    return { account, grantSummaries: [] };
  } catch (err) {
    if (cached?.progress) {
      const account = new SupabaseAccountProgress({
        userId: user.id,
        playerUid: cached.playerUid,
        username: cached.username,
        email: cached.email || email,
        progress: cached.progress,
        revision: cached.revision,
        lastWriteId: cached.lastWriteId,
        dirty: cached.dirty,
      });
      return { account, grantSummaries: [] };
    }
    throw err;
  }
}

export async function restoreCloudSession(): Promise<{
  account: SupabaseAccountProgress | null;
  grantSummaries: string[];
}> {
  if (!isSupabaseConfigured()) return { account: null, grantSummaries: [] };
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.user) return { account: null, grantSummaries: [] };
  return hydrateCloudAccount(data.session.user);
}

async function invokeUsernameAuth<T>(
  payload: Record<string, unknown>,
  accessToken?: string
): Promise<T> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), 15_000);
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/username-auth`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_PUBLISHABLE_KEY,
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify(payload),
      cache: 'no-store',
      signal: controller.signal,
    });
    const body = (await res.json().catch(() => ({}))) as { error?: string } & T;
    if (!res.ok) {
      throw new Error(body.error || 'Không thể kết nối máy chủ xác thực.');
    }
    return body;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Máy chủ xác thực phản hồi quá lâu. Hãy thử lại.', { cause: err });
    }
    if (err instanceof Error && err.message.toLowerCase().includes('failed to fetch')) {
      throw new Error('Không kết nối được tới máy chủ đám mây. Hãy kiểm tra mạng.', { cause: err });
    }
    throw err;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

export async function signInCloud(
  identifier: string,
  password: string
): Promise<{ account: SupabaseAccountProgress; grantSummaries: string[] }> {
  const cleanId = identifier.trim();
  if (!cleanId || !password) {
    throw new Error('Hãy nhập tên đăng nhập và mật khẩu.');
  }
  const reply = await invokeUsernameAuth<{
    session: { access_token: string; refresh_token: string };
  }>({ action: 'login', identifier: cleanId, password });

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.setSession(reply.session);
  if (error || !data.user) {
    throw new Error(translateAuthError(error?.message ?? 'Đăng nhập thất bại.', error?.code));
  }
  return hydrateCloudAccount(data.user);
}

export async function signUpCloud(options: {
  username: string;
  password: string;
  importProgress: PersistentSaveData | null;
}): Promise<{
  account: SupabaseAccountProgress;
  recoveryCode: string;
  grantSummaries: string[];
}> {
  const username = options.username.trim();
  if (!/^[A-Za-z0-9_-]{3,24}$/.test(username)) {
    throw new Error('Tên đăng nhập cần 3–24 ký tự gồm chữ không dấu, số, _ hoặc -.');
  }
  if (options.password.length < 8 || options.password.length > 128) {
    throw new Error('Mật khẩu cần từ 8 đến 128 ký tự.');
  }

  const reply = await invokeUsernameAuth<{
    username: string;
    recoveryCode: string;
    session: { access_token: string; refresh_token: string };
  }>({ action: 'register', username, password: options.password });

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.setSession(reply.session);
  if (error || !data.user) {
    throw new Error(translateAuthError(error?.message ?? 'Không mở được phiên đăng nhập mới.', error?.code));
  }
  const hydrated = await hydrateCloudAccount(data.user, reply.username || username, options.importProgress);
  return { ...hydrated, recoveryCode: reply.recoveryCode };
}

export async function recoverCloudAccount(options: {
  username: string;
  recoveryCode: string;
  password: string;
}): Promise<{
  account: SupabaseAccountProgress;
  recoveryCode: string;
  grantSummaries: string[];
}> {
  const username = options.username.trim();
  if (!username) {
    throw new Error('Hãy nhập tên đăng nhập.');
  }
  if (options.password.length < 8 || options.password.length > 128) {
    throw new Error('Mật khẩu mới cần từ 8 đến 128 ký tự.');
  }

  const reply = await invokeUsernameAuth<{
    recoveryCode: string;
    session: { access_token: string; refresh_token: string };
  }>({
    action: 'recover',
    username,
    recoveryCode: options.recoveryCode.trim(),
    password: options.password,
  });

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.setSession(reply.session);
  if (error || !data.user) {
    throw new Error(translateAuthError(error?.message ?? 'Đã đặt lại mật khẩu nhưng chưa mở được phiên mới.', error?.code));
  }
  const hydrated = await hydrateCloudAccount(data.user);
  return { ...hydrated, recoveryCode: reply.recoveryCode };
}

export function resumeOfflineCloudProfile(): SupabaseAccountProgress | null {
  const last = readJson<LastCloudUser>(LAST_USER_KEY);
  if (!last?.userId) return null;
  const cached = readLocalCache(last.userId);
  if (!cached?.progress) return null;
  return new SupabaseAccountProgress({
    userId: cached.userId,
    playerUid: cached.playerUid,
    username: cached.username,
    email: cached.email,
    progress: cached.progress,
    revision: cached.revision,
    lastWriteId: cached.lastWriteId,
    dirty: cached.dirty,
    offlineOnly: true,
  });
}
