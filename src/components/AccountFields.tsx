import { useState } from 'react';
import { Eye, EyeOff, KeyRound } from 'lucide-react';

export function PasswordField({ value, onChange, creating = false }: {
  value: string;
  onChange: (value: string) => void;
  creating?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="account-field">
      <label htmlFor="account-password">{creating ? 'Mật khẩu mới' : 'Mật khẩu'}</label>
      <div className="account-password">
        <input id="account-password" type={visible ? 'text' : 'password'} value={value}
          autoComplete={creating ? 'new-password' : 'current-password'} required minLength={creating ? 8 : undefined}
          maxLength={128} onChange={(event) => onChange(event.target.value)} />
        <button type="button" className="account-icon-button" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          aria-pressed={visible} onClick={() => setVisible(!visible)}>
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
    </div>
  );
}

export function RecoverySlip({ code, onDone }: { code: string; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="account-form">
      <h2><KeyRound size={21} /> Mã khôi phục mới</h2>
      <p>Ghi lại tên đăng nhập và mã này. Khi quên mật khẩu, dùng mã một lần để đặt lại mật khẩu và giữ tiến trình.</p>
      <input className="account-code" aria-label="Mã khôi phục mới" readOnly value={code} onFocus={(e) => e.target.select()} />
      <p>Mã chỉ hiện ở bước này. Lần sau bạn có thể tạo mã mới trong Hồ sơ khi còn nhớ mật khẩu.</p>
      <div className="account-actions">
        {navigator.clipboard && <button type="button" className="account-button" onClick={() => {
          void navigator.clipboard.writeText(code).then(() => setCopied(true)).catch(() => setCopied(false));
        }}>{copied ? 'Đã sao chép' : 'Sao chép mã'}</button>}
        <button type="button" className="account-button primary" onClick={onDone}>Đã ghi lại mã</button>
      </div>
    </div>
  );
}
