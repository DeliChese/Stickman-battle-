import { useState } from 'react';
import { Check, Gift, Mail, MailOpen, RefreshCw, Ticket, X } from 'lucide-react';
import { summarizeGrantRewards, type AdminGrantRow } from '../game/features/cloudGrants';
import type { SyncAccountProgress } from '../game/features/playerAccounts';
import { redeemCloudGiftCode } from '../game/features/supabaseAccount';
import type { PersistentSaveData } from '../game/features/relicsAndSave';
import './cloudAdmin.css';

interface MailboxModalProps {
  progress: SyncAccountProgress | null;
  mails: AdminGrantRow[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onAppliedSave: (nextSave: PersistentSaveData, summaries: string[]) => void;
  onClose: () => void;
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function MailboxModal({
  progress,
  mails,
  loading,
  onRefresh,
  onAppliedSave,
  onClose,
}: MailboxModalProps) {
  const isCloud = progress?.backend === 'supabase';
  const [tab, setTab] = useState<'inbox' | 'gift'>('inbox');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const unclaimedMails = mails.filter((m) => !m.claimed_at);

  async function handleClaim(list: AdminGrantRow[]) {
    if (!progress?.claimMailGrants || list.length === 0 || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await progress.claimMailGrants(list);
      if (res.appliedCount > 0 && res.nextSave) {
        onAppliedSave(res.nextSave, res.summaries);
        setNotice(`Đã nhận ${res.appliedCount} thư quà! (${res.summaries.join(' · ')})`);
        await onRefresh();
      } else {
        setNotice('Thư này đã được nhận rồi.');
        await onRefresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể nhận quà lúc này.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRedeemCode(event: React.FormEvent) {
    event.preventDefault();
    if (!isCloud || !progress?.claimMailGrants || busy) return;
    const clean = code.trim().toUpperCase();
    if (!clean) {
      setError('Hãy nhập mã Gift Code.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const createdMail = await redeemCloudGiftCode(clean);
      const claimed = await progress.claimMailGrants([createdMail]);
      setCode('');
      if (claimed.appliedCount > 0 && claimed.nextSave) {
        onAppliedSave(claimed.nextSave, claimed.summaries);
        setNotice(`Đổi mã ${clean} thành công! Quà đã cộng ngay: ${claimed.summaries.join(' · ')}`);
      } else {
        setNotice(`Đổi mã ${clean} thành công! Quà đã được gửi vào Hòm Thư.`);
      }
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đổi mã Gift Code thất bại.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ca-backdrop" role="dialog" aria-modal="true" aria-label="Hòm Thư & Gift Code">
      <section className="ca-modal">
        <header className="ca-head">
          <h2>
            <Mail size={20} /> Hòm Thư &amp; Gift Code
          </h2>
          <button type="button" className="ca-close" aria-label="Đóng" onClick={onClose}>
            <X size={18} />
          </button>
        </header>

        <nav className="ca-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'inbox'}
            className={`ca-tab ${tab === 'inbox' ? 'is-active' : ''}`}
            onClick={() => setTab('inbox')}
          >
            <MailOpen size={15} /> Hòm Thư
            {unclaimedMails.length > 0 && <span className="ca-tab-badge">{unclaimedMails.length}</span>}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'gift'}
            className={`ca-tab ${tab === 'gift' ? 'is-active' : ''}`}
            onClick={() => setTab('gift')}
          >
            <Ticket size={15} /> Nhập Gift Code
          </button>
        </nav>

        <div className="ca-body">
          {!isCloud ? (
            <div className="ca-empty">
              Hãy đăng nhập tài khoản <strong>Đám mây (Supabase)</strong> để nhận thư từ Ban Điều Hành và nhập Gift Code (mỗi tài khoản 1 lần duy nhất).
            </div>
          ) : (
            <>
              {notice && <p className="ca-notice" role="status">{notice}</p>}
              {error && <p className="ca-error" role="alert">{error}</p>}

              {tab === 'inbox' ? (
                <>
                  <div className="ca-toolbar">
                    <span className="ca-mail-meta">
                      {unclaimedMails.length > 0
                        ? `Có ${unclaimedMails.length} thư có quà chưa nhận`
                        : 'Không có quà mới chưa nhận'}
                    </span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="ca-btn sm"
                        disabled={busy || loading || progress.offlineOnly}
                        onClick={() => void onRefresh()}
                      >
                        <RefreshCw size={14} /> Làm mới
                      </button>
                      <button
                        type="button"
                        className="ca-btn primary sm"
                        disabled={busy || unclaimedMails.length === 0 || progress.offlineOnly}
                        onClick={() => void handleClaim(unclaimedMails)}
                      >
                        <Gift size={14} /> Nhận tất cả ({unclaimedMails.length})
                      </button>
                    </div>
                  </div>

                  {mails.length === 0 ? (
                    <div className="ca-empty">
                      {loading ? 'Đang tải hòm thư…' : 'Hòm thư của bạn đang trống.'}
                    </div>
                  ) : (
                    <div className="ca-mail-list">
                      {mails.map((mail) => {
                        const badges = summarizeGrantRewards(mail);
                        const claimed = Boolean(mail.claimed_at);
                        return (
                          <article key={mail.id} className={`ca-mail-card ${claimed ? 'is-claimed' : ''}`}>
                            <div className="ca-mail-top">
                              <div>
                                <h3 className="ca-mail-title">{mail.title || mail.note || 'Quà từ Ban Điều Hành'}</h3>
                                <div className="ca-mail-meta">
                                  Từ: {mail.sender_name || 'Ban Điều Hành'} · {formatDateTime(mail.created_at)}
                                </div>
                              </div>
                              {claimed ? (
                                <span className="ca-chip" style={{ borderColor: '#4ade8055', color: '#86efac', background: 'rgba(20,83,45,0.35)' }}>
                                  <Check size={12} /> Đã nhận
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  className="ca-btn primary sm"
                                  disabled={busy || progress.offlineOnly}
                                  onClick={() => void handleClaim([mail])}
                                >
                                  <Gift size={13} /> Nhận
                                </button>
                              )}
                            </div>

                            {mail.message?.trim() && <p className="ca-mail-msg">{mail.message}</p>}

                            {badges.length > 0 && (
                              <div className="ca-chips">
                                {badges.map((b, i) => (
                                  <span key={i} className="ca-chip">
                                    {b}
                                  </span>
                                ))}
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <form className="ca-gift-box" onSubmit={(e) => void handleRedeemCode(e)}>
                  <div>
                    <h3 style={{ margin: '0 0 4px', color: '#fde68a', fontSize: 15 }}>Đổi mã Gift Code</h3>
                    <p className="ca-mail-meta" style={{ margin: 0 }}>
                      Mỗi tài khoản chỉ được sử dụng mỗi mã Gift Code <strong>1 lần duy nhất</strong>. Quà sẽ cộng ngay và lưu biên lai trong Hòm Thư.
                    </p>
                  </div>
                  <div className="ca-gift-row">
                    <input
                      className="ca-input ca-gift-input"
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder="VD: SB-ECLIPSE-2026"
                      maxLength={32}
                      disabled={busy || progress.offlineOnly}
                    />
                    <button
                      type="submit"
                      className="ca-btn primary"
                      disabled={busy || progress.offlineOnly || !code.trim()}
                    >
                      <Ticket size={16} /> {busy ? 'Đang đổi…' : 'Đổi mã'}
                    </button>
                  </div>
                  {progress.offlineOnly && (
                    <p className="ca-mail-meta" style={{ margin: 0 }}>
                      Bạn đang ở chế độ Offline — hãy kết nối mạng để đổi Gift Code.
                    </p>
                  )}
                </form>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
