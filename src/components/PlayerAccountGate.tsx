import { useEffect, useState, type FormEvent } from 'react';
import { BattleMark } from './BattleMark';
import App from '../App';
import { hasLocalSave, loadSaveData } from '../game/features/relicsAndSave';
import { accountErrorMessage, accountRequest, AccountProgress, isStaticWebModeError, type AccountReply, type PlayerProfile } from '../game/features/playerAccounts';
import { PasswordField, RecoverySlip } from './AccountFields';
import './playerAccount.css';

type AccountMode = 'login' | 'register' | 'recover';

const AUTH_TITLES: Record<AccountMode, string> = {
  login: 'Đăng nhập',
  register: 'Tạo tài khoản',
  recover: 'Đặt lại mật khẩu',
};

function AccountForm({ onReady, onGuest, serverError, onRetry }: {
  onReady: (profile: PlayerProfile) => void;
  onGuest: () => void;
  serverError: string;
  onRetry: () => void;
}) {
  const [mode, setMode] = useState<AccountMode>('login');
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
        username, password,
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

  function changeMode(next: AccountMode) {
    setMode(next);
    setPassword('');
    setRecoveryCode('');
    setError('');
  }

  return (
    <main className="account-entry">
      <div className="entry-title">
        <BattleMark />
        <p>KỶ NGUYÊN NHẬT THỰC</p>
      </div>
      <section className="account-panel" aria-labelledby="account-title">
        <h1 id="account-title">{reply ? reply.profile.username : AUTH_TITLES[mode]}</h1>
        {reply?.recoveryCode ? (
          <RecoverySlip code={reply.recoveryCode} onDone={() => onReady(reply.profile)} />
        ) : (
          <>
            {serverError && <div className="account-server-error" role="alert">
              <span>{serverError}</span>
              <button type="button" className="account-link" onClick={onRetry} disabled={busy}>Thử kết nối lại</button>
            </div>}
            <form className="account-form" onSubmit={submit}>
              <div className="account-field">
                <label htmlFor="account-username">Tên đăng nhập</label>
                <input id="account-username" autoComplete="username" autoCapitalize="none" spellCheck={false}
                  value={username} onChange={(event) => setUsername(event.target.value)} maxLength={24}
                  required pattern={'[A-Za-z0-9_\\-]{3,24}'} />
                {mode === 'register' && <p>3–24 ký tự gồm chữ không dấu, số, dấu gạch dưới hoặc gạch ngang.</p>}
              </div>
              {mode === 'recover' && <div className="account-field">
                <label htmlFor="account-recovery">Mã khôi phục đã ghi</label>
                <input id="account-recovery" autoComplete="off" spellCheck={false} required maxLength={64}
                  value={recoveryCode} onChange={(event) => setRecoveryCode(event.target.value)} />
              </div>}
              <PasswordField key={mode} value={password} onChange={setPassword} creating={mode !== 'login'} />
              {mode !== 'login' && <p>Mật khẩu gồm 8–128 ký tự.</p>}
              {mode === 'register' && hasLocalSave() && <label className="account-checkbox">
                <input type="checkbox" checked={importSave} onChange={(event) => setImportSave(event.target.checked)} />
                Nhập tiến trình Khách từ trình duyệt này
              </label>}
              {error && <p className="account-error" role="alert">{error}</p>}
              <button type="submit" className="account-button primary" disabled={busy}>
                {busy ? 'Đang xử lý…' : AUTH_TITLES[mode]}
              </button>
            </form>
            <div className="account-entry-links">
              {mode !== 'login' ? (
                <button type="button" className="account-link" onClick={() => changeMode('login')} disabled={busy}>Về đăng nhập</button>
              ) : (
                <>
                  <button type="button" className="account-link" onClick={() => changeMode('register')} disabled={busy}>Tạo tài khoản</button>
                  <button type="button" className="account-link" onClick={() => changeMode('recover')} disabled={busy}>Quên mật khẩu?</button>
                </>
              )}
              <button type="button" className="account-link guest" onClick={onGuest} disabled={busy}>Chơi với tư cách Khách</button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

export default function PlayerAccountGate() {
  const [progress, setProgress] = useState<AccountProgress | null | undefined>(undefined);
  const [guest, setGuest] = useState(false);
  const [staticWebMode, setStaticWebMode] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  function enter(profile: PlayerProfile) {
    const account = new AccountProgress(profile);
    setProgress(account);
    void account.flush();
  }

  useEffect(() => {
    let current = true;
    void accountRequest<{ profile: PlayerProfile | null }>('session').then(({ profile }) => {
      if (!current) return;
      if (profile) enter(profile);
      else setProgress(null);
    }).catch((reason) => {
      if (!current) return;
      if (isStaticWebModeError(reason)) {
        setStaticWebMode(true);
        setGuest(true);
        setProgress(null);
        return;
      }
      setError(accountErrorMessage(reason));
      setProgress(null);
    });
    return () => { current = false; };
  }, [attempt]);

  if (progress || guest) {
    return <App progress={progress ?? null} staticWebMode={staticWebMode} onAccountExit={() => {
      setProgress(null);
      setGuest(false);
    }} />;
  }
  if (progress === undefined) return <main className="account-entry"><p role="status">Đang tải hồ sơ…</p></main>;
  return <AccountForm onReady={enter} onGuest={() => setGuest(true)} serverError={error} onRetry={() => {
    setError('');
    setProgress(undefined);
    setAttempt(attempt + 1);
  }} />;
}
