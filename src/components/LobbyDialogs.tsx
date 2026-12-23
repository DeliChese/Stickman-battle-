import { useEffect, useRef, useState, useSyncExternalStore, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { Download, Globe, KeyRound, LogOut, Music, Settings, SkipForward, Trash2, Upload, UserRound, Volume2, VolumeX, X } from 'lucide-react';
import { accountErrorMessage, accountRequest, AccountRequestError, type AccountProgress } from '../game/features/playerAccounts';
import { loadSaveData, normalizeSaveData, saveProgress } from '../game/features/relicsAndSave';
import { useI18n } from '../i18n/I18nProvider';
import type { Locale } from '../i18n/types';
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

export function SettingsDialog({ muted, bgmMuted, bgmLabel, trackCount, language, onChangeLanguage, onMute, onBgm, onNext, onReset, onClose }: {
  muted: boolean;
  bgmMuted: boolean;
  bgmLabel: string | null;
  trackCount: number;
  language: Locale;
  onChangeLanguage: (locale: Locale) => void;
  onMute: () => void;
  onBgm: () => void;
  onNext: () => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <LobbyDialog title={t('settings.title')} icon={<Settings size={21} />} onClose={onClose}>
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
          <h3>{t('settings.language')}</h3>
          <div className="account-actions">
            <button
              type="button"
              className={`account-button ${language === 'vi' ? 'primary' : ''}`}
              aria-pressed={language === 'vi'}
              onClick={() => onChangeLanguage('vi')}
            >
              <Globe size={16} /> {t('settings.langVi')}
            </button>
            <button
              type="button"
              className={`account-button ${language === 'en' ? 'primary' : ''}`}
              aria-pressed={language === 'en'}
              onClick={() => onChangeLanguage('en')}
            >
              <Globe size={16} /> {t('settings.langEn')}
            </button>
          </div>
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

export function ProfileDialog({ progress, staticWebMode = false, onExit, onClose }: {
  progress: AccountProgress | null;
  staticWebMode?: boolean;
  onExit: () => void;
  onClose: () => void;
}) {
  if (progress) return <AccountProfile progress={progress} onExit={onExit} onClose={onClose} />;
  return <LocalBrowserProfile staticWebMode={staticWebMode} onExit={onExit} onClose={onClose} />;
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
  progress: AccountProgress;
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

export function AccountSaveNotice({ progress }: { progress: AccountProgress }) {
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
