import { useState } from 'react';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { useI18n } from '../i18n/I18nProvider';

export function PasswordField({ value, onChange, creating = false }: {
  value: string;
  onChange: (value: string) => void;
  creating?: boolean;
}) {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const [visible, setVisible] = useState(false);
  return (
    <div className="account-field">
      <label htmlFor="account-password">
        {creating ? (isEn ? 'New Password' : 'Mật khẩu mới') : (isEn ? 'Password' : 'Mật khẩu')}
      </label>
      <div className="account-password">
        <input id="account-password" type={visible ? 'text' : 'password'} value={value}
          autoComplete={creating ? 'new-password' : 'current-password'} required minLength={creating ? 8 : undefined}
          maxLength={128} onChange={(event) => onChange(event.target.value)} />
        <button type="button" className="account-icon-button"
          aria-label={visible ? (isEn ? 'Hide password' : 'Ẩn mật khẩu') : (isEn ? 'Show password' : 'Hiện mật khẩu')}
          aria-pressed={visible} onClick={() => setVisible(!visible)}>
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
    </div>
  );
}

export function RecoverySlip({ code, onDone }: { code: string; onDone: () => void }) {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const [copied, setCopied] = useState(false);
  return (
    <div className="account-form">
      <h2><KeyRound size={21} /> {isEn ? 'New Recovery Code' : 'Mã khôi phục mới'}</h2>
      <p>
        {isEn
          ? 'Save your username and this one-time code. If you forget your password, use it to reset access without losing progress.'
          : 'Ghi lại tên đăng nhập và mã này. Khi quên mật khẩu, dùng mã một lần để đặt lại mật khẩu và giữ tiến trình.'}
      </p>
      <input
        className="account-code"
        aria-label={isEn ? 'New Recovery Code' : 'Mã khôi phục mới'}
        readOnly
        value={code}
        onFocus={(e) => e.target.select()}
      />
      <p>
        {isEn
          ? 'This code is only shown once. You can generate a new one later in Profile while you still remember your password.'
          : 'Mã chỉ hiện ở bước này. Lần sau bạn có thể tạo mã mới trong Hồ sơ khi còn nhớ mật khẩu.'}
      </p>
      <div className="account-actions">
        {navigator.clipboard && <button type="button" className="account-button" onClick={() => {
          void navigator.clipboard.writeText(code).then(() => setCopied(true)).catch(() => setCopied(false));
        }}>{copied ? (isEn ? 'Copied' : 'Đã sao chép') : (isEn ? 'Copy Code' : 'Sao chép mã')}</button>}
        <button type="button" className="account-button primary" onClick={onDone}>
          {isEn ? 'I Saved the Code' : 'Đã ghi lại mã'}
        </button>
      </div>
    </div>
  );
}
