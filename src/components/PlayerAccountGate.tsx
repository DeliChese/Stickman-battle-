import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Cloud, Download, Globe, HardDrive, Link2, MonitorDown, WifiOff } from 'lucide-react';
import { BattleMark } from './BattleMark';
import App from '../App';
import { isSupabaseConfigured } from '../config/supabaseConfig';
import { hasLocalSave, loadSaveData } from '../game/features/relicsAndSave';
import { usePwaInstallState } from '../game/features/pwaInstall';
import {
  getClientInstallUrl,
  isRunningDesktopLocalHost,
  parseInviteFromSearch,
  resolvePublicWebBaseUrl,
} from '../utils/publicShareUrl';
import {
  accountErrorMessage,
  accountRequest,
  AccountProgress,
  isStaticWebModeError,
  type AccountReply,
  type PlayerProfile,
  type SyncAccountProgress,
} from '../game/features/playerAccounts';
import {
  getCachedOfflineCloudUser,
  recoverCloudAccount,
  restoreCloudSession,
  resumeOfflineCloudProfile,
  signInCloud,
  signUpCloud,
} from '../game/features/supabaseAccount';
import { PasswordField, RecoverySlip } from './AccountFields';
import './playerAccount.css';

type LocalAccountMode = 'login' | 'register' | 'recover';
type CloudAccountMode = 'login' | 'register' | 'recover';
type AuthTab = 'cloud' | 'local';

const LOCAL_TITLES: Record<LocalAccountMode, string> = {
  login: 'Đăng nhập',
  register: 'Tạo tài khoản',
  recover: 'Đặt lại mật khẩu',
};

const CLOUD_TITLES: Record<CloudAccountMode, string> = {
  login: 'Đăng nhập',
  register: 'Tạo tài khoản',
  recover: 'Đặt lại mật khẩu',
};

function CloudAccountForm({
  onReady,
  onGuest,
}: {
  onReady: (account: SyncAccountProgress, grantSummaries: string[]) => void;
  onGuest: () => void;
}) {
  const [mode, setMode] = useState<CloudAccountMode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [importSave, setImportSave] = useState(hasLocalSave);
  const [pendingEntry, setPendingEntry] = useState<{
    account: SyncAccountProgress;
    grantSummaries: string[];
    recoveryCode: string;
  } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const cachedOfflineUser = getCachedOfflineCloudUser();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        const res = await signInCloud(username, password);
        setPassword('');
        onReady(res.account, res.grantSummaries);
      } else if (mode === 'register') {
        const res = await signUpCloud({
          username,
          password,
          importProgress: importSave ? loadSaveData() : null,
        });
        setPassword('');
        setPendingEntry(res);
      } else {
        const res = await recoverCloudAccount({
          username,
          recoveryCode,
          password,
        });
        setPassword('');
        setRecoveryCode('');
        setPendingEntry(res);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể kết nối tới Supabase.');
    } finally {
      setBusy(false);
    }
  }

  function changeMode(next: CloudAccountMode) {
    setMode(next);
    setPassword('');
    setRecoveryCode('');
    setError('');
  }

  function continueOffline() {
    const offlineAccount = resumeOfflineCloudProfile();
    if (offlineAccount) onReady(offlineAccount, []);
    else setError('Chưa có dữ liệu lưu tạm trên máy này để chơi Offline.');
  }

  if (pendingEntry) {
    return (
      <>
        <h1>{pendingEntry.account.profile.username}</h1>
        <RecoverySlip
          code={pendingEntry.recoveryCode}
          onDone={() => onReady(pendingEntry.account, pendingEntry.grantSummaries)}
        />
      </>
    );
  }

  return (
    <>
      <h1>{CLOUD_TITLES[mode]}</h1>
      <p className="account-subtitle">
        Không cần Gmail — tạo bằng Tên đăng nhập, vào chơi ngay &amp; đồng bộ mọi thiết bị.
      </p>

      {cachedOfflineUser && (
        <button
          type="button"
          className="account-button account-offline-cta"
          disabled={busy}
          onClick={continueOffline}
        >
          <WifiOff size={16} />
          Tiếp tục Offline: {cachedOfflineUser.username}
        </button>
      )}

      <form className="account-form" onSubmit={submit}>
        <div className="account-field">
          <label htmlFor="cloud-username">Tên đăng nhập</label>
          <input
            id="cloud-username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            minLength={3}
            maxLength={mode === 'login' ? 64 : 24}
            required
            pattern={mode === 'register' ? '[A-Za-z0-9_\\-]{3,24}' : undefined}
            placeholder="VD: EclipseRonin"
          />
          {mode === 'register' && (
            <p>3–24 ký tự gồm chữ không dấu, số, dấu gạch dưới (_) hoặc gạch ngang (-).</p>
          )}
        </div>
        {mode === 'recover' && (
          <div className="account-field">
            <label htmlFor="cloud-recovery">Mã khôi phục đã ghi</label>
            <input
              id="cloud-recovery"
              autoComplete="off"
              spellCheck={false}
              required
              maxLength={64}
              value={recoveryCode}
              onChange={(event) => setRecoveryCode(event.target.value)}
              placeholder="XXXX-XXXX-XXXX-XXXX-..."
            />
          </div>
        )}
        <PasswordField key={mode} value={password} onChange={setPassword} creating={mode !== 'login'} />
        {mode !== 'login' && <p>Mật khẩu từ 8 đến 128 ký tự.</p>}
        {mode === 'register' && hasLocalSave() && (
          <label className="account-checkbox">
            <input
              type="checkbox"
              checked={importSave}
              onChange={(event) => setImportSave(event.target.checked)}
            />
            Nhập tiến trình Khách từ trình duyệt này
          </label>
        )}
        {error && <p className="account-error" role="alert">{error}</p>}
        <button type="submit" className="account-button primary" disabled={busy}>
          {busy ? 'Đang xử lý…' : CLOUD_TITLES[mode]}
        </button>
      </form>

      <div className="account-entry-links">
        {mode !== 'login' ? (
          <button type="button" className="account-link" onClick={() => changeMode('login')} disabled={busy}>
            Về đăng nhập
          </button>
        ) : (
          <>
            <button type="button" className="account-link" onClick={() => changeMode('register')} disabled={busy}>
              Tạo tài khoản
            </button>
            <button type="button" className="account-link" onClick={() => changeMode('recover')} disabled={busy}>
              Quên mật khẩu?
            </button>
          </>
        )}
        <button type="button" className="account-link guest" onClick={onGuest} disabled={busy}>
          Chơi với tư cách Khách (lưu trên trình duyệt)
        </button>
      </div>
    </>
  );
}

function LocalAccountForm({
  onReady,
  onGuest,
  serverError,
  onRetry,
}: {
  onReady: (profile: PlayerProfile) => void;
  onGuest: () => void;
  serverError: string;
  onRetry: () => void;
}) {
  const [mode, setMode] = useState<LocalAccountMode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [importSave, setImportSave] = useState(false);
  const [reply, setReply] = useState<AccountReply | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      const result = await accountRequest<AccountReply>(mode, {
        username,
        password,
        recoveryCode: mode === 'recover' ? recoveryCode : undefined,
        progress: mode === 'register' && importSave ? loadSaveData() : undefined,
      });
      setPassword('');
      setRecoveryCode('');
      if (result.recoveryCode) setReply(result);
      else onReady(result.profile);
    } catch (reason) {
      setError(accountErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  function changeMode(next: LocalAccountMode) {
    setMode(next);
    setPassword('');
    setRecoveryCode('');
    setError('');
  }

  return (
    <>
      <h1 id="account-title">{reply ? reply.profile.username : LOCAL_TITLES[mode]}</h1>
      {reply?.recoveryCode ? (
        <RecoverySlip code={reply.recoveryCode} onDone={() => onReady(reply.profile)} />
      ) : (
        <>
          {serverError && (
            <div className="account-server-error" role="alert">
              <span>{serverError}</span>
              <button type="button" className="account-link" onClick={onRetry} disabled={busy}>
                Thử kết nối lại
              </button>
            </div>
          )}
          <form className="account-form" onSubmit={submit}>
            <div className="account-field">
              <label htmlFor="account-username">Tên đăng nhập</label>
              <input
                id="account-username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                maxLength={24}
                required
                pattern={'[A-Za-z0-9_\\-]{3,24}'}
              />
              {mode === 'register' && <p>3–24 ký tự gồm chữ không dấu, số, dấu gạch dưới hoặc gạch ngang.</p>}
            </div>
            {mode === 'recover' && (
              <div className="account-field">
                <label htmlFor="account-recovery">Mã khôi phục đã ghi</label>
                <input
                  id="account-recovery"
                  autoComplete="off"
                  spellCheck={false}
                  required
                  maxLength={64}
                  value={recoveryCode}
                  onChange={(event) => setRecoveryCode(event.target.value)}
                />
              </div>
            )}
            <PasswordField key={mode} value={password} onChange={setPassword} creating={mode !== 'login'} />
            {mode !== 'login' && <p>Mật khẩu gồm 8–128 ký tự.</p>}
            {mode === 'register' && hasLocalSave() && (
              <label className="account-checkbox">
                <input
                  type="checkbox"
                  checked={importSave}
                  onChange={(event) => setImportSave(event.target.checked)}
                />
                Nhập tiến trình Khách từ trình duyệt này
              </label>
            )}
            {error && <p className="account-error" role="alert">{error}</p>}
            <button type="submit" className="account-button primary" disabled={busy}>
              {busy ? 'Đang xử lý…' : LOCAL_TITLES[mode]}
            </button>
          </form>
          <div className="account-entry-links">
            {mode !== 'login' ? (
              <button type="button" className="account-link" onClick={() => changeMode('login')} disabled={busy}>
                Về đăng nhập
              </button>
            ) : (
              <>
                <button type="button" className="account-link" onClick={() => changeMode('register')} disabled={busy}>
                  Tạo tài khoản
                </button>
                <button type="button" className="account-link" onClick={() => changeMode('recover')} disabled={busy}>
                  Quên mật khẩu?
                </button>
              </>
            )}
            <button type="button" className="account-link guest" onClick={onGuest} disabled={busy}>
              Chơi với tư cách Khách
            </button>
          </div>
        </>
      )}
    </>
  );
}

function PlayModeChoiceCard({
  onPlayWeb,
  showWebButton,
}: {
  onPlayWeb: () => void;
  showWebButton: boolean;
}) {
  const { canPromptInstall, isInstalled, isIos, promptInstall } = usePwaInstallState();
  const [copiedWeb, setCopiedWeb] = useState(false);
  const [installNote, setInstallNote] = useState('');
  const desktopHost = isRunningDesktopLocalHost();
  const webUrl = resolvePublicWebBaseUrl();
  const winInstallUrl = getClientInstallUrl();

  const handlePwaInstall = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      setInstallNote('Đã cài ứng dụng thành công!');
    }
  };

  const handleCopyWeb = () => {
    navigator.clipboard?.writeText(webUrl).catch(() => {});
    setCopiedWeb(true);
    window.setTimeout(() => setCopiedWeb(false), 1800);
  };

  return (
    <section className="platform-choice-panel" aria-label="Chọn cách chơi Web hoặc Cài về máy">
      <div className="platform-choice-title">Chọn cách chơi</div>
      <div className="platform-choice-grid">
        <div className={`platform-choice-card ${!desktopHost ? 'is-current' : ''}`}>
          <div className="platform-choice-head">
            <Globe size={18} />
            <strong>Chơi trên Web</strong>
            {!desktopHost && <span className="platform-choice-badge">Đang dùng</span>}
          </div>
          <p>Không cần cài bất kỳ gì. Mở thẳng bằng trình duyệt trên máy tính hoặc điện thoại, vẫn ghép phòng khác mạng bình thường.</p>
          <div className="platform-choice-actions">
            {showWebButton && (
              <button type="button" className="account-button primary" onClick={onPlayWeb}>
                <Globe size={15} /> Chơi ngay trên Web
              </button>
            )}
            <button type="button" className="account-button" onClick={handleCopyWeb}>
              <Link2 size={14} /> {copiedWeb ? 'Đã chép link Web' : 'Chép link Web'}
            </button>
          </div>
        </div>

        <div className={`platform-choice-card ${isInstalled || desktopHost ? 'is-current' : ''}`}>
          <div className="platform-choice-head">
            <MonitorDown size={18} />
            <strong>Cài về máy</strong>
            {(isInstalled || desktopHost) && <span className="platform-choice-badge ok">Đã cài</span>}
          </div>
          <p>Mở nhanh từ màn hình chính như ứng dụng riêng, lưu cache offline &amp; tự động cập nhật bản mới.</p>
          <div className="platform-choice-actions">
            {canPromptInstall && !isInstalled && (
              <button type="button" className="account-button primary" onClick={() => void handlePwaInstall()}>
                <Download size={15} /> Cài ứng dụng nhanh (PWA)
              </button>
            )}
            <a
              className="account-button"
              href={winInstallUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Download size={14} /> Tải bản Windows (.zip)
            </a>
          </div>
          {isIos && !isInstalled && (
            <small className="platform-ios-hint">Trên iPhone/iPad: bấm Chia sẻ → &ldquo;Thêm vào MH chính&rdquo;.</small>
          )}
          {installNote && <small className="platform-ios-hint ok">{installNote}</small>}
        </div>
      </div>
    </section>
  );
}

export default function PlayerAccountGate() {
  const cloudEnabled = isSupabaseConfigured();
  const [progress, setProgress] = useState<SyncAccountProgress | null | undefined>(undefined);
  const [guest, setGuest] = useState(false);
  const [staticWebMode, setStaticWebMode] = useState(false);
  const [hasLocalBackend, setHasLocalBackend] = useState(false);
  const [tab, setTab] = useState<AuthTab>(cloudEnabled ? 'cloud' : 'local');
  const [grantNotices, setGrantNotices] = useState<string[]>([]);
  const [localError, setLocalError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const incomingInvite = useMemo(
    () => (typeof window !== 'undefined' ? parseInviteFromSearch(window.location.search) : null),
    []
  );

  function enterLocal(profile: PlayerProfile) {
    const account = new AccountProgress(profile);
    setGrantNotices([]);
    setProgress(account);
    void account.flush();
  }

  function enterCloud(account: SyncAccountProgress, grants: string[]) {
    setGrantNotices(grants);
    setProgress(account);
    void account.flush();
  }

  useEffect(() => {
    let current = true;

    async function bootstrap() {
      // 1. Restore Supabase Cloud session first when configured.
      if (cloudEnabled) {
        try {
          const cloud = await restoreCloudSession();
          if (!current) return;
          if (cloud.account) {
            enterCloud(cloud.account, cloud.grantSummaries);
            return;
          }
        } catch {
          // Proceed to check local backend & show login form (offline button will appear if cached).
        }
      }

      // 2. Check if local LAN SQLite backend exists (desktop app / dev server).
      try {
        const { profile } = await accountRequest<{ profile: PlayerProfile | null }>('session');
        if (!current) return;
        setHasLocalBackend(true);
        setStaticWebMode(false);
        if (profile) {
          enterLocal(profile);
          return;
        }
        setProgress(null);
      } catch (reason) {
        if (!current) return;
        if (isStaticWebModeError(reason)) {
          setHasLocalBackend(false);
          setStaticWebMode(true);
          if (!cloudEnabled) {
            setGuest(true);
          }
          setProgress(null);
          return;
        }
        setHasLocalBackend(true);
        setLocalError(accountErrorMessage(reason));
        setProgress(null);
      }
    }

    void bootstrap();
    return () => {
      current = false;
    };
  }, [attempt, cloudEnabled]);

  if (progress || guest) {
    return (
      <App
        progress={progress ?? null}
        staticWebMode={staticWebMode}
        grantNotices={grantNotices}
        onDismissGrantNotices={() => setGrantNotices([])}
        onAccountExit={() => {
          setGrantNotices([]);
          setProgress(null);
          setGuest(false);
        }}
      />
    );
  }

  if (progress === undefined) {
    return (
      <main className="account-entry">
        <p role="status">Đang tải hồ sơ…</p>
      </main>
    );
  }

  return (
    <main className="account-entry">
      <div className="entry-title">
        <BattleMark />
        <p>KỶ NGUYÊN NHẬT THỰC</p>
      </div>
      <section className="account-panel" aria-label="Tài khoản Stickman Battle">
        {incomingInvite && (incomingInvite.kind === 'pvp_online' || incomingInvite.kind === 'coop_online') && (
          <div className="account-invite-banner" role="status">
            <strong>
              <Globe size={15} />{' '}
              {incomingInvite.kind === 'pvp_online'
                ? `Bạn được mời đấu PvP Online · Phòng #${incomingInvite.roomId}`
                : `Bạn được mời tổ đội Co-op Online · Phòng #${incomingInvite.roomId}`}
            </strong>
            <p>Không cần cài đặt hay tạo tài khoản — vào thẳng phòng khác mạng ngay trên trình duyệt.</p>
            <button type="button" className="account-button primary" onClick={() => setGuest(true)}>
              Vào phòng ngay (Web • Không cần tài khoản)
            </button>
          </div>
        )}
        {cloudEnabled && hasLocalBackend && (
          <div className="account-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'cloud'}
              className={tab === 'cloud' ? 'is-active' : ''}
              onClick={() => setTab('cloud')}
            >
              <Cloud size={15} /> Đám mây (Supabase)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'local'}
              className={tab === 'local' ? 'is-active' : ''}
              onClick={() => setTab('local')}
            >
              <HardDrive size={15} /> Cục bộ (LAN)
            </button>
          </div>
        )}

        {tab === 'cloud' && cloudEnabled ? (
          <CloudAccountForm onReady={enterCloud} onGuest={() => setGuest(true)} />
        ) : (
          <LocalAccountForm
            onReady={enterLocal}
            onGuest={() => setGuest(true)}
            serverError={localError}
            onRetry={() => {
              setLocalError('');
              setProgress(undefined);
              setAttempt(attempt + 1);
            }}
          />
        )}
      </section>
      <PlayModeChoiceCard
        showWebButton={true}
        onPlayWeb={() => setGuest(true)}
      />
    </main>
  );
}
