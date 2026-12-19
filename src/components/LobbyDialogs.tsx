import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import { KeyRound, LogOut, Music, Settings, SkipForward, Trash2, UserRound, Volume2, VolumeX, X } from 'lucide-react';
import { accountErrorMessage, accountRequest, AccountRequestError, type AccountProgress } from '../game/features/playerAccounts';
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

export function SettingsDialog({ muted, bgmMuted, bgmLabel, trackCount, onMute, onBgm, onNext, onReset, onClose }: {
  muted: boolean;
  bgmMuted: boolean;
  bgmLabel: string | null;
  trackCount: number;
  onMute: () => void;
  onBgm: () => void;
  onNext: () => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <LobbyDialog title="Cài đặt" icon={<Settings size={21} />} onClose={onClose}>
      <div className="account-form">
        <h3>Âm thanh</h3>
        <button type="button" className="settings-row account-button" onClick={onMute} aria-pressed={!muted}>
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />} Âm thanh <span>{muted ? 'Tắt' : 'Bật'}</span>
        </button>
        <button type="button" className="settings-row account-button" onClick={onBgm} aria-pressed={!bgmMuted}>
          <Music size={18} /> Nhạc nền <span>{bgmMuted ? 'Tắt' : 'Bật'}</span>
        </button>
        {trackCount > 1 && <button type="button" className="settings-row account-button" onClick={onNext}>
          <SkipForward size={18} /> Chuyển bài <span>{bgmLabel}</span>
        </button>}
        <div className="settings-progress">
          <h3>Tiến trình</h3>
          {confirmReset ? (
            <>
              <p>Xóa tiền, tướng, trang bị và kỷ lục của hồ sơ đang chơi? Sau đó game bắt đầu lại từ đầu.</p>
              <div className="account-actions">
                <button type="button" className="account-button" onClick={() => setConfirmReset(false)}>Hủy</button>
                <button type="button" className="account-button danger" onClick={() => {
                  onReset();
                  setConfirmReset(false);
                  onClose();
                }}>Xác nhận xóa tiến trình</button>
              </div>
            </>
          ) : <button type="button" className="account-button danger" onClick={() => setConfirmReset(true)}>
            <Trash2 size={17} /> Xóa tiến trình
          </button>}
        </div>
      </div>
    </LobbyDialog>
  );
}

export function ProfileDialog({ progress, onExit, onClose }: {
  progress: AccountProgress | null;
  onExit: () => void;
  onClose: () => void;
}) {
  if (progress) return <AccountProfile progress={progress} onExit={onExit} onClose={onClose} />;
  return (
    <LobbyDialog title="Hồ sơ" icon={<UserRound size={21} />} onClose={onClose}>
      <div className="account-form">
        <h3>Khách</h3>
        <p>Tiến trình Khách được lưu trên trình duyệt này. Bạn có thể nhập tiến trình khi tạo tài khoản.</p>
        <button type="button" className="account-button primary" onClick={onExit}>Đăng nhập hoặc tạo tài khoản</button>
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
