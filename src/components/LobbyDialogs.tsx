import { useEffect, useRef, useState, useSyncExternalStore, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { ArrowDownToLine, Cloud, Copy, Download, Gift, Globe, KeyRound, LogOut, MonitorDown, Music, RefreshCw, Settings, ShieldCheck, SkipForward, Trash2, Upload, UserRound, Volume2, VolumeX, X } from 'lucide-react';
import { formatAppVersion, type UpdateCheckResult } from '../game/features/appUpdates';
import { usePwaInstallState } from '../game/features/pwaInstall';
import { getClientInstallUrl, resolvePublicWebBaseUrl } from '../utils/publicShareUrl';
import { accountErrorMessage, accountRequest, AccountRequestError, type SyncAccountProgress } from '../game/features/playerAccounts';
import { loadSaveData, normalizeSaveData, saveProgress } from '../game/features/relicsAndSave';
import { useI18n } from '../i18n/I18nProvider';
import { PasswordField, RecoverySlip } from './AccountFields';

function LobbyDialog({ title, icon, onClose, busy = false, children }: {
  title: string;
  icon: ReactNode;
  onClose: () => void;
  busy?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} className="account-panel lobby-dialog" aria-labelledby="lobby-dialog-title"
      onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
      <header className="lobby-dialog-head">
        <h2 id="lobby-dialog-title">{icon}{title}</h2>
        <button type="button" className="account-icon-button" aria-label="Đóng" disabled={busy} onClick={onClose}>
          <X size={20} />
        </button>
      </header>
      {children}
    </dialog>
  );
}

export function SettingsDialog({
  muted,
  bgmMuted,
  bgmLabel,
  trackCount,
  versionLabel,
  updateInfo,
  checkingUpdate,
  updatingStatus,
  updateError,
  isCloudAdmin = false,
  onOpenAdminConsole,
  onCheckUpdate,
  onApplyUpdate,
  onRefreshGame,
  onMute,
  onBgm,
  onNext,
  onReset,
  onClose,
}: {
  muted: boolean;
  bgmMuted: boolean;
  bgmLabel: string | null;
  trackCount: number;
  versionLabel: string;
  updateInfo: UpdateCheckResult | null;
  checkingUpdate: boolean;
  updatingStatus: string;
  updateError: string;
  isCloudAdmin?: boolean;
  onOpenAdminConsole?: () => void;
  onCheckUpdate: () => void;
  onApplyUpdate: () => void;
  onRefreshGame: () => void;
  onMute: () => void;
  onBgm: () => void;
  onNext: () => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [confirmReset, setConfirmReset] = useState(false);
  const { canPromptInstall, isInstalled, isIos, promptInstall } = usePwaInstallState();
  const [copiedWebLink, setCopiedWebLink] = useState(false);
  const publicWebUrl = resolvePublicWebBaseUrl();
  const winInstallUrl = getClientInstallUrl();
  const busyUpdate = Boolean(updatingStatus);
  const latestLabel = updateInfo
    ? formatAppVersion(updateInfo.latestVersion || updateInfo.currentVersion, updateInfo.latestCommit)
    : '';
  const sizeText = updateInfo?.sizeBytes ? ` · ${(updateInfo.sizeBytes / (1024 * 1024)).toFixed(1)} MB` : '';
  return (
    <LobbyDialog title={t('settings.title')} icon={<Settings size={21} />} onClose={onClose} busy={busyUpdate}>
      <div className="account-form">
        <h3>{t('settings.audio')}</h3>
        <button type="button" className="settings-row account-button" onClick={onMute} aria-pressed={!muted}>
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />} {t('settings.sfx')} <span>{muted ? t('settings.off') : t('settings.on')}</span>
        </button>
        <button type="button" className="settings-row account-button" onClick={onBgm} aria-pressed={!bgmMuted}>
          <Music size={18} /> {t('settings.bgm')} <span>{bgmMuted ? t('settings.off') : t('settings.on')}</span>
        </button>
        {trackCount > 1 && <button type="button" className="settings-row account-button" onClick={onNext}>
          <SkipForward size={18} /> {t('settings.nextTrack')} <span>{bgmLabel}</span>
        </button>}
        <div className="settings-progress">
          <h3>{t('settings.version')}</h3>
          <div className="settings-version-meta">
            <span>{t('settings.currentVersion')}</span>
            <span className="settings-version-code">{versionLabel}</span>
          </div>
          <p className="settings-update-note">{t('settings.saveProtected')}</p>
          {updatingStatus ? (
            <p className="settings-update-status is-ready" role="status">{updatingStatus}</p>
          ) : updateInfo ? (
            <p
              className={`settings-update-status ${
                !updateInfo.online ? 'is-offline' : updateInfo.updateAvailable ? 'is-ready' : 'is-ok'
              }`}
              role="status"
            >
              {!updateInfo.online
                ? t('settings.offline')
                : updateInfo.updateAvailable
                  ? `${t('settings.updateFound', { ver: latestLabel })}${sizeText}`
                  : t('settings.upToDate')}
            </p>
          ) : null}
          {updateInfo?.updateAvailable && !updateInfo.canApplyUpdate && (
            <p className="settings-update-note">{t('settings.updateManualHint')}</p>
          )}
          {updateError && <p className="account-error" role="alert">{updateError}</p>}
          <div className="account-actions">
            {updateInfo?.updateAvailable && updateInfo.canApplyUpdate && (
              <button
                type="button"
                className="account-button primary"
                disabled={busyUpdate || checkingUpdate}
                onClick={onApplyUpdate}
              >
                <ArrowDownToLine size={16} />{' '}
                {updateInfo.mode === 'web' ? t('settings.reloadNewWeb') : t('settings.applyUpdate')}
              </button>
            )}
            <button
              type="button"
              className="account-button"
              disabled={busyUpdate || checkingUpdate}
              onClick={onCheckUpdate}
            >
              <ArrowDownToLine size={16} />{' '}
              {checkingUpdate ? t('settings.checkingUpdate') : t('settings.checkUpdate')}
            </button>
            <button
              type="button"
              className="account-button"
              disabled={busyUpdate}
              onClick={onRefreshGame}
            >
              <RefreshCw size={16} /> {t('settings.reloadApp')}
            </button>
          </div>
          {isCloudAdmin && onOpenAdminConsole && (
            <button
              type="button"
              className="settings-admin-stealth"
              disabled={busyUpdate}
              onClick={() => {
                onClose();
                onOpenAdminConsole();
              }}
            >
              <ShieldCheck size={14} /> Điều hành hệ thống
            </button>
          )}
        </div>
        <div className="settings-progress">
          <h3>{t('platform.choiceTitle')}</h3>
          <p className="settings-update-note">{t('platform.webDesc')}</p>
          <div className="settings-platform-actions">
            {canPromptInstall && !isInstalled && (
              <button type="button" className="account-button primary" onClick={() => void promptInstall()}>
                <MonitorDown size={16} /> {t('platform.installPwa')}
              </button>
            )}
            <a
              className="account-button"
              href={winInstallUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Download size={16} /> {t('platform.installWin')}
            </a>
            <button
              type="button"
              className="account-button"
              onClick={() => {
                navigator.clipboard?.writeText(publicWebUrl).catch(() => {});
                setCopiedWebLink(true);
                window.setTimeout(() => setCopiedWebLink(false), 1800);
              }}
            >
              <Globe size={16} /> {copiedWebLink ? t('platform.copiedWebLink') : t('platform.copyWebLink')}
            </button>
          </div>
          {isIos && !isInstalled && <p className="settings-update-note">{t('platform.iosHint')}</p>}
        </div>
        <div className="settings-progress">
          <h3>{t('settings.progress')}</h3>
          {confirmReset ? (
            <>
              <p>{t('settings.resetWarn')}</p>
              <div className="account-actions">
                <button type="button" className="account-button" onClick={() => setConfirmReset(false)}>{t('common.cancel')}</button>
                <button type="button" className="account-button danger" onClick={() => {
                  onReset();
                  setConfirmReset(false);
                  onClose();
                }}>{t('settings.resetConfirm')}</button>
              </div>
            </>
          ) : <button type="button" className="account-button danger" onClick={() => setConfirmReset(true)}>
            <Trash2 size={17} /> {t('settings.reset')}
          </button>}
        </div>
      </div>
    </LobbyDialog>
  );
}

export function ProfileDialog({ progress, staticWebMode = false, onOpenMailbox, onUsernameUpdated, onExit, onClose }: {
  progress: SyncAccountProgress | null;
  staticWebMode?: boolean;
  onOpenMailbox?: () => void;
  onUsernameUpdated?: (nextName: string) => void;
  onExit: () => void;
  onClose: () => void;
}) {
  if (progress?.backend === 'supabase') {
    return (
      <CloudAccountProfile
        progress={progress}
        onOpenMailbox={onOpenMailbox}
        onUsernameUpdated={onUsernameUpdated}
        onExit={onExit}
        onClose={onClose}
      />
    );
  }
  if (progress) return <AccountProfile progress={progress} onExit={onExit} onClose={onClose} />;
  return <LocalBrowserProfile staticWebMode={staticWebMode} onExit={onExit} onClose={onClose} />;
}

function CloudAccountProfile({ progress, onOpenMailbox, onUsernameUpdated, onExit, onClose }: {
  progress: SyncAccountProgress;
  onOpenMailbox?: () => void;
  onUsernameUpdated?: (nextName: string) => void;
  onExit: () => void;
  onClose: () => void;
}) {
  useSyncExternalStore(progress.subscribe, progress.getStatus);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [rotatingRecovery, setRotatingRecovery] = useState(false);
  const [recoveryPassword, setRecoveryPassword] = useState('');
  const [newRecoveryCode, setNewRecoveryCode] = useState('');
  const [draftName, setDraftName] = useState(progress.profile.username);
  const [newPassword, setNewPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function handleRotateRecovery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !progress.rotateRecoveryCode) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const code = await progress.rotateRecoveryCode(recoveryPassword);
      setRecoveryPassword('');
      setRotatingRecovery(false);
      setNewRecoveryCode(code);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa thể tạo mã khôi phục mới.');
    } finally {
      setBusy(false);
    }
  }

  async function saveProfileChanges(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const done: string[] = [];
      const trimmedName = draftName.trim();
      if (trimmedName && trimmedName !== progress.profile.username && progress.updateUsername) {
        const updated = await progress.updateUsername(trimmedName);
        setDraftName(updated);
        onUsernameUpdated?.(updated);
        done.push(`đổi tên thành "${updated}"`);
      }
      if (newPassword.length > 0 && progress.updatePassword) {
        await progress.updatePassword(newPassword);
        setNewPassword('');
        done.push('cập nhật mật khẩu');
      }
      if (done.length === 0) {
        setNotice('Không có thay đổi nào để lưu.');
      } else {
        setNotice(`Đã ${done.join(' và ')} thành công!`);
        setEditing(false);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa thể cập nhật thông tin tài khoản.');
    } finally {
      setBusy(false);
    }
  }

  function exportSaveFile() {
    try {
      const data = progress.load();
      const date = new Date().toISOString().slice(0, 10);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `stickman-battle-${progress.profile.username}-${date}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setError('');
      setNotice('Đã tải file sao lưu tiến trình.');
    } catch {
      setError('Không thể xuất file sao lưu.');
    }
  }

  async function syncAndCheckGrants() {
    if (busy || !progress.claimGrants) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await progress.claimGrants();
      if (result.appliedCount > 0) {
        setNotice(`Đã nhận ${result.appliedCount} quà từ Admin: ${result.summaries.join(' | ')}. Đang tải lại…`);
        window.setTimeout(() => window.location.reload(), 900);
      } else {
        setNotice('Đã đồng bộ đám mây. Chưa có quà Admin mới.');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa thể đồng bộ hoặc kiểm tra quà.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    setError('');
    try {
      await progress.signOut?.();
      onExit();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa thể đăng xuất.');
    } finally {
      setBusy(false);
    }
  }

  async function copyPlayerUid() {
    if (!progress.profile.playerUid) return;
    const text = `#${progress.profile.playerUid}`;
    try {
      await navigator.clipboard.writeText(text);
      setNotice(`Đã sao chép ID ${text}`);
    } catch {
      setNotice(`ID người chơi: ${text}`);
    }
  }

  return (
    <LobbyDialog title="Hồ sơ Đám mây" icon={<Cloud size={21} />} onClose={onClose} busy={busy || Boolean(newRecoveryCode)}>
      <div className="account-form">
        <h3>{progress.profile.username}</h3>
        {typeof progress.profile.playerUid === 'number' && progress.profile.playerUid > 0 && (
          <div className="profile-uid-row">
            <span className="profile-uid-pill">ID: #{progress.profile.playerUid}</span>
            <button type="button" className="profile-uid-copy" onClick={() => void copyPlayerUid()}>
              <Copy size={12} /> Copy
            </button>
          </div>
        )}
        {progress.email && <p>{progress.email}</p>}
        <p role="status">{progress.statusMessage}</p>
        {notice && <p className="account-notice-ok" role="status">{notice}</p>}
        {error && <p className="account-error" role="alert">{error}</p>}
        {newRecoveryCode ? (
          <RecoverySlip code={newRecoveryCode} onDone={() => setNewRecoveryCode('')} />
        ) : rotatingRecovery ? (
          <form className="account-form" onSubmit={(e) => void handleRotateRecovery(e)}>
            <p>Mã khôi phục mới dùng để đặt lại mật khẩu mà không cần Gmail.</p>
            <PasswordField value={recoveryPassword} onChange={setRecoveryPassword} />
            <div className="account-actions">
              <button
                type="button"
                className="account-button"
                disabled={busy}
                onClick={() => {
                  setRecoveryPassword('');
                  setError('');
                  setRotatingRecovery(false);
                }}
              >
                Hủy
              </button>
              <button type="submit" className="account-button primary" disabled={busy}>
                {busy ? 'Đang tạo…' : 'Tạo mã khôi phục mới'}
              </button>
            </div>
          </form>
        ) : editing ? (
          <form className="account-form" onSubmit={(e) => void saveProfileChanges(e)}>
            <div className="account-field">
              <label htmlFor="cloud-edit-username">Tên trong game (3–24 ký tự)</label>
              <input
                id="cloud-edit-username"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                minLength={3}
                maxLength={24}
                required
                spellCheck={false}
              />
            </div>
            <div className="account-field">
              <label htmlFor="cloud-edit-password">Mật khẩu mới (để trống nếu không đổi)</label>
              <input
                id="cloud-edit-password"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                maxLength={128}
                placeholder="Tối thiểu 8 ký tự"
              />
            </div>
            <div className="account-actions">
              <button
                type="button"
                className="account-button"
                disabled={busy}
                onClick={() => {
                  setDraftName(progress.profile.username);
                  setNewPassword('');
                  setError('');
                  setEditing(false);
                }}
              >
                Hủy
              </button>
              <button type="submit" className="account-button primary" disabled={busy}>
                {busy ? 'Đang lưu…' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        ) : (
          <div className="account-actions">
            <button
              type="button"
              className="account-button primary"
              disabled={busy || progress.offlineOnly}
              onClick={() => {
                if (onOpenMailbox) {
                  onClose();
                  onOpenMailbox();
                } else {
                  void syncAndCheckGrants();
                }
              }}
            >
              <Gift size={17} /> Mở Hòm Thư &amp; Gift Code
            </button>
            <button
              type="button"
              className="account-button"
              disabled={busy || progress.offlineOnly}
              onClick={() => {
                setDraftName(progress.profile.username);
                setNewPassword('');
                setError('');
                setNotice('');
                setEditing(true);
              }}
            >
              <KeyRound size={17} /> Đổi tên / Mật khẩu
            </button>
            {progress.rotateRecoveryCode && (
              <button
                type="button"
                className="account-button"
                disabled={busy || progress.offlineOnly}
                onClick={() => {
                  setRecoveryPassword('');
                  setError('');
                  setNotice('');
                  setRotatingRecovery(true);
                }}
              >
                <KeyRound size={17} /> Mã khôi phục
              </button>
            )}
            <button type="button" className="account-button" disabled={busy} onClick={exportSaveFile}>
              <Download size={17} /> Sao lưu (.json)
            </button>
            <button type="button" className="account-button" disabled={busy} onClick={() => void logout()}>
              <LogOut size={17} /> Đăng xuất
            </button>
          </div>
        )}
      </div>
    </LobbyDialog>
  );
}

function LocalBrowserProfile({ staticWebMode, onExit, onClose }: {
  staticWebMode: boolean;
  onExit: () => void;
  onClose: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  function exportSaveFile() {
    try {
      const data = loadSaveData();
      const date = new Date().toISOString().slice(0, 10);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `stickman-battle-save-${date}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setError('');
      setNotice('Đã tải file sao lưu tiến trình.');
    } catch {
      setError('Không thể xuất file sao lưu trên trình duyệt này.');
    }
  }

  async function importSaveFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setNotice('');
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setError('File sao lưu không hợp lệ.');
        return;
      }
      const record = parsed as Record<string, unknown>;
      if (!('version' in record) && !('souls' in record) && !('campaignProgress' in record)) {
        setError('File không chứa dữ liệu tiến trình Stickman Battle.');
        return;
      }
      const normalized = normalizeSaveData(record);
      saveProgress(normalized);
      window.location.reload();
    } catch {
      setError('Không đọc được file sao lưu JSON. Hãy kiểm tra lại file.');
    }
  }

  return (
    <LobbyDialog title="Hồ sơ" icon={<UserRound size={21} />} onClose={onClose}>
      <div className="account-form">
        <h3>{staticWebMode ? 'Bản Web (lưu trên trình duyệt)' : 'Khách'}</h3>
        <p>
          {staticWebMode
            ? 'Tiến trình tự động lưu trên trình duyệt này và được giữ nguyên khi game cập nhật bản mới. Bạn có thể tải file sao lưu (.json) để giữ hoặc chuyển sang thiết bị khác.'
            : 'Tiến trình Khách được lưu trên trình duyệt này. Bạn có thể nhập tiến trình khi tạo tài khoản hoặc sao lưu ra file (.json).'}
        </p>
        <div className="account-actions">
          <button type="button" className="account-button" onClick={exportSaveFile}>
            <Download size={18} /> Tải file sao lưu (.json)
          </button>
          <button type="button" className="account-button" onClick={() => fileInputRef.current?.click()}>
            <Upload size={18} /> Khôi phục từ file (.json)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(event) => void importSaveFile(event)}
          />
        </div>
        {notice && <p role="status">{notice}</p>}
        {error && <p className="account-error" role="alert">{error}</p>}
        {!staticWebMode && (
          <button type="button" className="account-button primary" onClick={onExit}>Đăng nhập hoặc tạo tài khoản</button>
        )}
      </div>
    </LobbyDialog>
  );
}

function AccountProfile({ progress, onExit, onClose }: {
  progress: SyncAccountProgress;
  onExit: () => void;
  onClose: () => void;
}) {
  useSyncExternalStore(progress.subscribe, progress.getStatus);
  const [rotating, setRotating] = useState(false);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function rotate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await accountRequest<{ recoveryCode: string }>('recovery-code', { id: progress.profile.id, password });
      setCode(result.recoveryCode);
      setPassword('');
      setRotating(false);
    } catch (reason) {
      setError(accountErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    setError('');
    try {
      if (!await progress.flush()) {
        setError(progress.statusMessage);
        return;
      }
      await accountRequest('logout', { id: progress.profile.id });
      onExit();
    } catch (reason) {
      if (reason instanceof AccountRequestError && reason.status === 401) onExit();
      else setError(accountErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <LobbyDialog title="Hồ sơ" icon={<UserRound size={21} />} onClose={onClose} busy={busy || Boolean(code)}>
      <div className="account-form">
        <h3>{progress.profile.username}</h3>
        <p role="status">{progress.statusMessage}</p>
        {code ? <RecoverySlip code={code} onDone={() => setCode('')} /> : rotating ? (
          <form className="account-form" onSubmit={rotate}>
            <p>Mã mới sẽ thay thế mã đã ghi trước đây.</p>
            <PasswordField value={password} onChange={setPassword} />
            <div className="account-actions">
              <button type="button" className="account-button" disabled={busy} onClick={() => {
                setPassword('');
                setError('');
                setRotating(false);
              }}>Hủy</button>
              <button type="submit" className="account-button primary" disabled={busy}>Tạo mã khôi phục mới</button>
            </div>
          </form>
        ) : <div className="account-actions">
          <button type="button" className="account-button" disabled={busy} onClick={() => { setError(''); setRotating(true); }}>
            <KeyRound size={18} /> Tạo mã khôi phục mới
          </button>
          <button type="button" className="account-button" disabled={busy} onClick={() => void logout()}>
            <LogOut size={18} /> Đăng xuất
          </button>
        </div>}
        {error && <p className="account-error" role="alert">{error}</p>}
      </div>
    </LobbyDialog>
  );
}

export function AccountSaveNotice({ progress }: { progress: SyncAccountProgress }) {
  const status = useSyncExternalStore(progress.subscribe, progress.getStatus);
  if (status === 'saved' || status === 'saving') return null;
  return (
    <div className="account-save-notice" role="status">
      {progress.statusMessage}
      {(status === 'conflict' || status === 'signed-out') && <button type="button" className="account-link"
        onClick={() => window.location.reload()}>{status === 'signed-out' ? 'Đăng nhập lại' : 'Tải lại'}</button>}
    </div>
  );
}
