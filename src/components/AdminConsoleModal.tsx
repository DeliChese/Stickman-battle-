import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Gift,
  Mail,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Ticket,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { CHARACTER_LIST } from '../game/classes';
import { summarizeGrantRewards, type RewardPackSpec } from '../game/features/cloudGrants';
import {
  adminCreateGiftCode,
  adminDeleteGiftCode,
  adminListGiftCodes,
  adminListPlayers,
  adminListRoles,
  adminSendMail,
  adminSetRoleByUid,
  adminSetUserRole,
  adminToggleGiftCode,
  type AdminPlayerRow,
  type GiftCodeRow,
} from '../game/features/supabaseAccount';
import type { ArenaThemeId } from '../game/types';
import type { ExpansionMapId } from '../types/mapExpansion';
import './cloudAdmin.css';

interface AdminConsoleModalProps {
  adminUserId: string;
  adminName: string;
  adminRole: 'owner' | 'admin';
  onRefreshOwnMailbox: () => Promise<void>;
  onClose: () => void;
}

const EMPTY_PACK: RewardPackSpec = {
  add_coins: 0,
  add_emeralds: 0,
  add_circuit_cores: 0,
  add_crimson_rubies: 0,
  add_circuit_line_tickets: 0,
  unlock_heroes: [],
  hero_level_set: {},
  unlock_campaign_map: null,
  unlock_expansion_map: null,
  unlock_circuit_tier: false,
};

function randomGiftCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pick = (n: number) =>
    Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => chars[b % chars.length]).join('');
  return `SB-${pick(4)}-${pick(4)}`;
}

function RewardPackBuilder({
  value,
  onChange,
}: {
  value: RewardPackSpec;
  onChange: (next: RewardPackSpec) => void;
}) {
  const [heroFilter, setHeroFilter] = useState('');
  const [heroLevelBulk, setHeroLevelBulk] = useState(0);

  const playableHeroes = useMemo(
    () =>
      CHARACTER_LIST.filter(
        (d) =>
          d.playable &&
          (!heroFilter.trim() ||
            d.name.toLowerCase().includes(heroFilter.toLowerCase()) ||
            d.id.toLowerCase().includes(heroFilter.toLowerCase()))
      ),
    [heroFilter]
  );

  const selectedHeroes = value.unlock_heroes ?? [];
  const allSelected = selectedHeroes.includes('all');

  function toggleHero(id: string) {
    if (allSelected) return;
    const set = new Set(selectedHeroes);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    const nextList = [...set];
    const nextLevels = { ...(value.hero_level_set ?? {}) };
    if (!set.has(id)) delete nextLevels[id];
    else if (heroLevelBulk > 0) nextLevels[id] = heroLevelBulk;
    onChange({ ...value, unlock_heroes: nextList, hero_level_set: nextLevels });
  }

  function applyBulkLevel(lv: number) {
    setHeroLevelBulk(lv);
    if (allSelected || selectedHeroes.length === 0) return;
    const nextLevels: Record<string, number> = {};
    if (lv > 0) {
      for (const hid of selectedHeroes) nextLevels[hid] = lv;
    }
    onChange({ ...value, hero_level_set: nextLevels });
  }

  const numField = (
    label: string,
    key: 'add_coins' | 'add_emeralds' | 'add_circuit_cores' | 'add_crimson_rubies' | 'add_circuit_line_tickets',
    presets: number[]
  ) => (
    <div className="ca-field">
      <label>{label}</label>
      <input
        type="number"
        min={0}
        className="ca-input"
        value={value[key] ?? 0}
        onChange={(e) => onChange({ ...value, [key]: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
      />
      <div className="ca-quick-row">
        {presets.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onChange({ ...value, [key]: (value[key] ?? 0) + p })}
          >
            +{p >= 1000 ? `${p / 1000}k` : p}
          </button>
        ))}
        <button type="button" onClick={() => onChange({ ...value, [key]: 0 })}>
          0
        </button>
      </div>
    </div>
  );

  const previewBadges = summarizeGrantRewards(value);

  return (
    <>
      <div className="ca-section">
        <h3>
          <span>Tài nguyên &amp; Thẻ quà</span>
        </h3>
        <div className="ca-grid-5">
          {numField('Xu Vàng (Coins)', 'add_coins', [5000, 20000, 100000])}
          {numField('Ngọc Lục Bảo', 'add_emeralds', [100, 500, 2000])}
          {numField('Thạch Anh Hư Không', 'add_circuit_cores', [5, 15, 50])}
          {numField('Hồng Ngọc Chiến Trận', 'add_crimson_rubies', [5, 15, 50])}
          {numField('Thẻ Mở Line CMH', 'add_circuit_line_tickets', [1, 3, 5])}
        </div>
      </div>

      <div className="ca-section">
        <h3>
          <span>Mở khóa Tướng ({allSelected ? 'Tất cả 27' : `${selectedHeroes.length} đã chọn`})</span>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="ca-btn sm"
              onClick={() =>
                onChange({
                  ...value,
                  unlock_heroes: allSelected ? [] : ['all'],
                  hero_level_set: {},
                })
              }
            >
              {allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả 27 tướng'}
            </button>
            {selectedHeroes.length > 0 && !allSelected && (
              <button
                type="button"
                className="ca-btn sm"
                onClick={() => onChange({ ...value, unlock_heroes: [], hero_level_set: {} })}
              >
                Xóa chọn
              </button>
            )}
          </div>
        </h3>

        <div className="ca-grid-2">
          <input
            className="ca-input"
            placeholder="Tìm tướng theo tên…"
            value={heroFilter}
            onChange={(e) => setHeroFilter(e.target.value)}
            disabled={allSelected}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 12, color: '#cbd5e1', whiteSpace: 'nowrap' }}>Đặt cấp tướng đã chọn:</span>
            <input
              type="number"
              min={0}
              max={60}
              className="ca-input"
              value={heroLevelBulk}
              disabled={allSelected || selectedHeroes.length === 0}
              onChange={(e) => applyBulkLevel(Math.max(0, Math.min(60, Math.floor(Number(e.target.value) || 0))))}
              placeholder="0 = giữ nguyên"
            />
          </div>
        </div>

        <div className="ca-hero-grid">
          {playableHeroes.map((hero) => {
            const active = allSelected || selectedHeroes.includes(hero.id);
            return (
              <button
                key={hero.id}
                type="button"
                className={`ca-hero-chip ${active ? 'is-selected' : ''}`}
                disabled={allSelected}
                onClick={() => toggleHero(hero.id)}
              >
                {hero.name} ({hero.tier})
              </button>
            );
          })}
        </div>
      </div>

      <div className="ca-section">
        <h3>Mở khóa Bản đồ &amp; Chuyên Môn Hóa</h3>
        <div className="ca-grid-2">
          <div className="ca-field">
            <label>Mở Map Chiến Dịch (1–5)</label>
            <select
              className="ca-select"
              value={value.unlock_campaign_map ?? ''}
              onChange={(e) =>
                onChange({
                  ...value,
                  unlock_campaign_map: (e.target.value || null) as ArenaThemeId | 'all' | null,
                })
              }
            >
              <option value="">Không thay đổi</option>
              <option value="sakura_ruins">Mở tới Map 2 · Rừng Anh Đào</option>
              <option value="thunder_citadel">Mở tới Map 3 · Đỉnh Lôi Đài</option>
              <option value="obsidian_foundry">Mở tới Map 4 · Lò Rèn Hắc Ám</option>
              <option value="astral_void_spire">Mở tới Map 5 · Tháp Hư Không</option>
              <option value="all">Vượt &amp; Mở đủ Map 1–5</option>
            </select>
          </div>
          <div className="ca-field">
            <label>Mở Map Mở Rộng (6–8)</label>
            <select
              className="ca-select"
              value={value.unlock_expansion_map ?? ''}
              onChange={(e) =>
                onChange({
                  ...value,
                  unlock_expansion_map: (e.target.value || null) as ExpansionMapId | 'all' | null,
                })
              }
            >
              <option value="">Không thay đổi</option>
              <option value="map6">Mở Map 6 · Pháo Đài Băng Giá</option>
              <option value="map7">Mở tới Map 7 · Thung Lũng Tro Tàn</option>
              <option value="map8">Mở tới Map 8 · Thánh Điện Hư Không</option>
              <option value="all">Mở đủ Map 6–8</option>
            </select>
          </div>
        </div>
        <label className="ca-checkbox">
          <input
            type="checkbox"
            checked={Boolean(value.unlock_circuit_tier)}
            onChange={(e) => onChange({ ...value, unlock_circuit_tier: e.target.checked })}
          />
          Mở khóa ngay Bảng Chuyên Môn Hóa &amp; rơi nguyên liệu (tương đương vượt Map 5 Thường)
        </label>
      </div>

      {previewBadges.length > 0 && (
        <div className="ca-chips">
          {previewBadges.map((b, i) => (
            <span key={i} className="ca-chip">
              {b}
            </span>
          ))}
        </div>
      )}
    </>
  );
}

export function AdminConsoleModal({
  adminUserId,
  adminName,
  adminRole,
  onRefreshOwnMailbox,
  onClose,
}: AdminConsoleModalProps) {
  const [tab, setTab] = useState<'mail' | 'gift' | 'players'>('mail');
  const [players, setPlayers] = useState<AdminPlayerRow[]>([]);
  const [roleMap, setRoleMap] = useState<Record<string, 'owner' | 'admin'>>({});
  const [giftCodes, setGiftCodes] = useState<GiftCodeRow[]>([]);
  const [playerQuery, setPlayerQuery] = useState('');
  const [roleUidInput, setRoleUidInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Send Mail form state
  const [targetUserId, setTargetUserId] = useState<string>('ALL');
  const [mailTitle, setMailTitle] = useState('Quà từ Ban Điều Hành');
  const [mailMessage, setMailMessage] = useState('');
  const [mailPack, setMailPack] = useState<RewardPackSpec>({ ...EMPTY_PACK });

  // Gift Code form state
  const [gcCode, setGcCode] = useState(() => randomGiftCode());
  const [gcTitle, setGcTitle] = useState('Quà Gift Code');
  const [gcMessage, setGcMessage] = useState('');
  const [gcMaxUses, setGcMaxUses] = useState<number>(0);
  const [gcDays, setGcDays] = useState<number>(0);
  const [gcPack, setGcPack] = useState<RewardPackSpec>({ ...EMPTY_PACK });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [pList, gList, rMap] = await Promise.all([
        adminListPlayers(),
        adminListGiftCodes(),
        adminListRoles(),
      ]);
      setPlayers(pList);
      setGiftCodes(gList);
      setRoleMap(rMap);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được dữ liệu điều hành.');
    } finally {
      setLoading(false);
    }
  }, []);

  const filteredPlayers = useMemo(() => {
    const q = playerQuery.trim().toLowerCase().replace(/^#/, '');
    if (!q) return players;
    return players.filter(
      (p) =>
        p.username.toLowerCase().includes(q) ||
        String(p.player_uid ?? '').includes(q)
    );
  }, [players, playerQuery]);

  async function handleTogglePlayerAdmin(player: AdminPlayerRow, makeAdmin: boolean) {
    if (busy || adminRole !== 'owner') return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const nextRole = await adminSetUserRole(player.user_id, makeAdmin);
      setRoleMap((prev) => {
        const next = { ...prev };
        if (nextRole === 'admin') next[player.user_id] = 'admin';
        else delete next[player.user_id];
        return next;
      });
      setNotice(
        makeAdmin
          ? `Đã cấp quyền Admin cho #${player.player_uid} · ${player.username}`
          : `Đã gỡ quyền Admin của #${player.player_uid} · ${player.username}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không cập nhật được quyền Admin.');
    } finally {
      setBusy(false);
    }
  }

  async function handleQuickRoleByUid(makeAdmin: boolean) {
    if (busy || adminRole !== 'owner') return;
    const cleaned = roleUidInput.trim().replace(/^#/, '');
    if (!/^\d{1,9}$/.test(cleaned)) {
      setError('Hãy nhập ID số hợp lệ (VD: 100002).');
      return;
    }
    const uid = Number(cleaned);
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const updated = await adminSetRoleByUid(uid, makeAdmin);
      setRoleMap((prev) => {
        const next = { ...prev };
        if (updated.role === 'admin') next[updated.user_id] = 'admin';
        else if (updated.role === 'owner') next[updated.user_id] = 'owner';
        else delete next[updated.user_id];
        return next;
      });
      setRoleUidInput('');
      setNotice(
        makeAdmin
          ? `Đã cấp quyền Admin cho #${updated.player_uid} · ${updated.username}`
          : `Đã gỡ quyền Admin của #${updated.player_uid} · ${updated.username}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không cập nhật được quyền Admin.');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSendMail(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError('');
    setNotice('');
    const targets = targetUserId === 'ALL' ? players.map((p) => p.user_id) : [targetUserId];
    if (targets.length === 0) {
      setError('Chưa có người chơi nào để gửi.');
      return;
    }
    setBusy(true);
    try {
      const count = await adminSendMail({
        targetUserIds: targets,
        title: mailTitle,
        message: mailMessage,
        senderName: adminName || 'Ban Điều Hành',
        rewards: mailPack,
      });
      setNotice(`Đã gửi thư & gói quà tới ${count} người chơi!`);
      setMailMessage('');
      setMailPack({ ...EMPTY_PACK });
      await onRefreshOwnMailbox();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gửi thư thất bại.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateGiftCode(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const created = await adminCreateGiftCode({
        code: gcCode,
        title: gcTitle,
        message: gcMessage,
        maxUses: gcMaxUses > 0 ? gcMaxUses : null,
        expiresInDays: gcDays > 0 ? gcDays : null,
        createdBy: adminUserId,
        rewards: gcPack,
      });
      setNotice(`Đã tạo Gift Code "${created.code}" thành công! Mỗi tài khoản chỉ nhập 1 lần.`);
      setGcCode(randomGiftCode());
      setGcMessage('');
      setGcPack({ ...EMPTY_PACK });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tạo được Gift Code.');
    } finally {
      setBusy(false);
    }
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setNotice(`Đã sao chép mã ${code}`);
    } catch {
      setNotice(`Mã Gift Code: ${code}`);
    }
  }

  return (
    <div className="ca-backdrop" role="dialog" aria-modal="true" aria-label="Bảng Điều Hành Admin">
      <section className="ca-modal is-wide">
        <header className="ca-head">
          <h2>
            <ShieldCheck size={21} /> Bảng Điều Hành • Stickman Battle
          </h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="ca-btn sm" disabled={loading} onClick={() => void loadData()}>
              <RefreshCw size={14} /> Làm mới
            </button>
            <button type="button" className="ca-close" aria-label="Đóng" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </header>

        <nav className="ca-tabs" role="tablist">
          <button
            type="button"
            className={`ca-tab ${tab === 'mail' ? 'is-active' : ''}`}
            onClick={() => setTab('mail')}
          >
            <Mail size={15} /> Gửi Thư &amp; Cấp Quà
          </button>
          <button
            type="button"
            className={`ca-tab ${tab === 'gift' ? 'is-active' : ''}`}
            onClick={() => setTab('gift')}
          >
            <Ticket size={15} /> Gift Code ({giftCodes.length})
          </button>
          <button
            type="button"
            className={`ca-tab ${tab === 'players' ? 'is-active' : ''}`}
            onClick={() => setTab('players')}
          >
            <Users size={15} /> Người chơi ({players.length})
          </button>
        </nav>

        <div className="ca-body">
          {notice && <p className="ca-notice" role="status">{notice}</p>}
          {error && <p className="ca-error" role="alert">{error}</p>}

          {tab === 'mail' && (
            <form onSubmit={(e) => void handleSendMail(e)} style={{ display: 'grid', gap: 12 }}>
              <div className="ca-grid-2">
                <div className="ca-field">
                  <label>Người nhận</label>
                  <select
                    className="ca-select"
                    value={targetUserId}
                    onChange={(e) => setTargetUserId(e.target.value)}
                  >
                    <option value="ALL">Gửi toàn bộ người chơi ({players.length})</option>
                    {players.map((p) => (
                      <option key={p.user_id} value={p.user_id}>
                        #{p.player_uid} · {p.username} · {p.coins.toLocaleString('vi-VN')} Xu · {p.owned_heroes_count} tướng
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ca-field">
                  <label>Tiêu đề thư</label>
                  <input
                    className="ca-input"
                    value={mailTitle}
                    onChange={(e) => setMailTitle(e.target.value)}
                    placeholder="VD: Quà cảm ơn / Đền bù bảo trì"
                  />
                </div>
              </div>

              <div className="ca-field">
                <label>Thông điệp gửi kèm</label>
                <textarea
                  className="ca-textarea"
                  value={mailMessage}
                  onChange={(e) => setMailMessage(e.target.value)}
                  placeholder="Viết lời nhắn của bạn tới người chơi…"
                />
              </div>

              <RewardPackBuilder value={mailPack} onChange={setMailPack} />

              <div className="ca-toolbar">
                <span className="ca-mail-meta">Thư sẽ gửi thẳng vào Hòm Thư — không xung đột tiến trình người chơi.</span>
                <button type="submit" className="ca-btn primary" disabled={busy || players.length === 0}>
                  <Send size={15} /> {busy ? 'Đang gửi…' : 'Gửi Thư Ngay'}
                </button>
              </div>
            </form>
          )}

          {tab === 'gift' && (
            <div style={{ display: 'grid', gap: 16 }}>
              <form onSubmit={(e) => void handleCreateGiftCode(e)} style={{ display: 'grid', gap: 12 }}>
                <div className="ca-grid-2">
                  <div className="ca-field">
                    <label>Mã Gift Code (1 lần / tài khoản)</label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        className="ca-input"
                        style={{ textTransform: 'uppercase', fontFamily: 'ui-monospace, monospace', fontWeight: 800 }}
                        value={gcCode}
                        onChange={(e) => setGcCode(e.target.value.toUpperCase())}
                        maxLength={32}
                        required
                      />
                      <button type="button" className="ca-btn sm" onClick={() => setGcCode(randomGiftCode())}>
                        Ngẫu nhiên
                      </button>
                    </div>
                  </div>
                  <div className="ca-field">
                    <label>Tiêu đề thư khi đổi mã</label>
                    <input
                      className="ca-input"
                      value={gcTitle}
                      onChange={(e) => setGcTitle(e.target.value)}
                    />
                  </div>
                </div>

                <div className="ca-grid-2">
                  <div className="ca-field">
                    <label>Giới hạn tổng lượt nhập (0 = không giới hạn)</label>
                    <input
                      type="number"
                      min={0}
                      className="ca-input"
                      value={gcMaxUses}
                      onChange={(e) => setGcMaxUses(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                    />
                  </div>
                  <div className="ca-field">
                    <label>Hết hạn sau (số ngày, 0 = vĩnh viễn)</label>
                    <input
                      type="number"
                      min={0}
                      className="ca-input"
                      value={gcDays}
                      onChange={(e) => setGcDays(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                    />
                  </div>
                </div>

                <div className="ca-field">
                  <label>Thông điệp kèm Gift Code</label>
                  <textarea
                    className="ca-textarea"
                    value={gcMessage}
                    onChange={(e) => setGcMessage(e.target.value)}
                    placeholder="VD: Chúc bạn chơi vui! Nhớ dùng Thẻ Mở Line trong bảng Chuyên Môn Hóa."
                  />
                </div>

                <RewardPackBuilder value={gcPack} onChange={setGcPack} />

                <div className="ca-toolbar">
                  <span className="ca-mail-meta">Mỗi tài khoản chỉ nhập mỗi mã 1 lần duy nhất (khóa cứng trên DB).</span>
                  <button type="submit" className="ca-btn primary" disabled={busy}>
                    <Plus size={15} /> {busy ? 'Đang tạo…' : 'Đóng gói & Tạo Gift Code'}
                  </button>
                </div>
              </form>

              <div className="ca-section">
                <h3>Danh sách Gift Code đã tạo</h3>
                {giftCodes.length === 0 ? (
                  <p className="ca-mail-meta" style={{ margin: 0 }}>Chưa có mã Gift Code nào.</p>
                ) : (
                  <div className="ca-table-wrap">
                    <table className="ca-table">
                      <thead>
                        <tr>
                          <th>Mã</th>
                          <th>Quà</th>
                          <th>Lượt dùng</th>
                          <th>Trạng thái</th>
                          <th>Thao tác</th>
                        </tr>
                      </thead>
                      <tbody>
                        {giftCodes.map((gc) => {
                          const badges = summarizeGrantRewards(gc);
                          return (
                            <tr key={gc.id}>
                              <td>
                                <span className="ca-code-pill">{gc.code}</span>
                              </td>
                              <td style={{ maxWidth: 320, whiteSpace: 'normal' }}>
                                <div className="ca-chips">
                                  {badges.map((b, i) => (
                                    <span key={i} className="ca-chip">
                                      {b}
                                    </span>
                                  ))}
                                </div>
                              </td>
                              <td>
                                {gc.used_count} / {gc.max_uses ?? '∞'}
                              </td>
                              <td>
                                <span className={gc.active ? 'ca-status-active' : 'ca-status-paused'}>
                                  {gc.active ? 'Đang mở' : 'Đã khóa'}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <button type="button" className="ca-btn sm" onClick={() => void copyCode(gc.code)}>
                                    <Copy size={13} /> Copy
                                  </button>
                                  <button
                                    type="button"
                                    className="ca-btn sm"
                                    onClick={() =>
                                      void adminToggleGiftCode(gc.id, !gc.active).then(() => loadData())
                                    }
                                  >
                                    {gc.active ? 'Khóa' : 'Mở'}
                                  </button>
                                  <button
                                    type="button"
                                    className="ca-btn danger sm"
                                    onClick={() =>
                                      void adminDeleteGiftCode(gc.id).then(() => loadData())
                                    }
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'players' && (
            <div style={{ display: 'grid', gap: 10 }}>
              <div className="ca-toolbar">
                <input
                  className="ca-input"
                  style={{ maxWidth: 280 }}
                  placeholder="Tìm theo ID #100001 hoặc tên…"
                  value={playerQuery}
                  onChange={(e) => setPlayerQuery(e.target.value)}
                />
                {adminRole === 'owner' && (
                  <div className="ca-role-bar">
                    <input
                      className="ca-input"
                      style={{ width: 140 }}
                      placeholder="ID (VD: 100002)"
                      value={roleUidInput}
                      onChange={(e) => setRoleUidInput(e.target.value)}
                    />
                    <button
                      type="button"
                      className="ca-btn sm"
                      disabled={busy}
                      onClick={() => void handleQuickRoleByUid(true)}
                    >
                      Cấp Admin
                    </button>
                    <button
                      type="button"
                      className="ca-btn danger sm"
                      disabled={busy}
                      onClick={() => void handleQuickRoleByUid(false)}
                    >
                      Gỡ Admin
                    </button>
                  </div>
                )}
              </div>
              <div className="ca-table-wrap">
                <table className="ca-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Tên</th>
                      <th>Xu Vàng (Coins)</th>
                      <th>Ngọc</th>
                      <th>Thạch Anh</th>
                      <th>Hồng Ngọc</th>
                      <th>Thẻ Line</th>
                      <th>Tướng</th>
                      <th>Wave</th>
                      <th>Hành động</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPlayers.map((p) => {
                      const pRole = roleMap[p.user_id] ?? null;
                      return (
                        <tr key={p.user_id}>
                          <td>
                            <span className="ca-uid-pill">#{p.player_uid}</span>
                          </td>
                          <td>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                              <strong>{p.username}</strong>
                              {pRole === 'owner' && <span className="ca-role-pill is-owner">Owner</span>}
                              {pRole === 'admin' && <span className="ca-role-pill is-admin">Admin</span>}
                            </div>
                          </td>
                          <td>{p.coins.toLocaleString('vi-VN')}</td>
                          <td>{p.emeralds.toLocaleString('vi-VN')}</td>
                          <td>{p.circuit_cores}</td>
                          <td>{p.crimson_rubies}</td>
                          <td>{p.circuit_line_tickets}</td>
                          <td>{p.owned_heroes_count}/27</td>
                          <td>{p.best_wave}</td>
                          <td>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                type="button"
                                className="ca-btn primary sm"
                                onClick={() => {
                                  setTargetUserId(p.user_id);
                                  setTab('mail');
                                }}
                              >
                                <Gift size={13} /> Gửi thư
                              </button>
                              {adminRole === 'owner' && pRole !== 'owner' && (
                                <button
                                  type="button"
                                  className={`ca-btn sm ${pRole === 'admin' ? 'danger' : ''}`}
                                  disabled={busy}
                                  onClick={() => void handleTogglePlayerAdmin(p, pRole !== 'admin')}
                                >
                                  {pRole === 'admin' ? 'Gỡ Admin' : 'Cấp Admin'}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredPlayers.length === 0 && (
                      <tr>
                        <td colSpan={10} style={{ textAlign: 'center', color: '#94a3b8' }}>
                          {loading ? 'Đang tải…' : playerQuery.trim() ? 'Không tìm thấy người chơi phù hợp.' : 'Chưa có người chơi nào đăng ký Cloud.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
