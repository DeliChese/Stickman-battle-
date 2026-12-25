import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import { Check, Copy, Globe, Link2, Play, ShieldCheck, UserPlus, Users, Wifi, X } from 'lucide-react';
import { buildOnlineShareUrl, stripInviteParamsFromUrl } from '../utils/publicShareUrl';
import { ARENA_THEMES } from '../game/arena';
import { EXPANSION_MAP_CONFIGS } from '../config/balanceRules';
import { CHARACTER_DEFINITIONS } from '../game/classes';
import { CIRCUIT_MAX_POINTS } from '../game/features/heroCircuitGrid';
import { fetchCoopNetworkInfo } from '../game/features/coopLanClient';
import {
  CoopInviteView,
  CoopLaunchPayload,
  CoopModeId,
  CoopNetworkInfo,
  CoopOnlinePlayer,
  CoopPartyConfig,
  CoopPartyView,
  CoopTransportKind,
} from '../game/features/coopLanTypes';

interface CoopLanLobbyModalProps {
  myClientId: string;
  transport: CoopTransportKind;
  pingMs?: number;
  onlineRoomId?: string | null;
  initialOnlineCode?: string;
  onlineFriends?: Array<{ userId: string; username: string; playerUid: number; status: string }>;
  onlinePlayers: CoopOnlinePlayer[];
  party: CoopPartyView | null;
  pendingInvite: CoopInviteView | null;
  launchPayload: CoopLaunchPayload | null;
  notice: { text: string; tone: 'info' | 'err' | 'ok' } | null;
  onCreateOnlineParty?: () => void;
  onJoinOnlineParty?: (roomId: string) => void;
  onInviteOnlineFriend?: (userId: string) => void;
  onInvite: (targetClientId: string) => void;
  onRespondInvite: (inviteId: string, accept: boolean) => void;
  onUpdateConfig: (config: CoopPartyConfig) => void;
  onToggleReady: (ready: boolean) => void;
  onLaunch: () => void;
  onLeaveParty: () => void;
  onClearLaunch: () => void;
  onClose: () => void;
}

const MODE_LABELS: Record<CoopModeId, string> = {
  campaign: 'Chiến Dịch (Map 1–5)',
  expansion: 'Bản Đồ Mở Rộng (Map 6–8)',
  expedition: 'Đột Kích (3×10)',
  survival: 'Sinh Tồn',
  boss_rush: 'Săn Boss',
};

export function CoopLanLobbyModal({
  myClientId,
  transport,
  pingMs = 0,
  onlineRoomId = null,
  initialOnlineCode = '',
  onlineFriends = [],
  onlinePlayers,
  party,
  pendingInvite,
  launchPayload,
  notice,
  onCreateOnlineParty,
  onJoinOnlineParty,
  onInviteOnlineFriend,
  onInvite,
  onRespondInvite,
  onUpdateConfig,
  onToggleReady,
  onLaunch,
  onLeaveParty,
  onClearLaunch,
  onClose,
}: CoopLanLobbyModalProps) {
  const { t } = useI18n();
  const [netInfo, setNetInfo] = useState<CoopNetworkInfo | null>(null);
  const [copiedIp, setCopiedIp] = useState(false);
  const [joinOnlineCode, setJoinOnlineCode] = useState(initialOnlineCode);
  const [copiedRoom, setCopiedRoom] = useState(false);
  const [copiedOnlineLink, setCopiedOnlineLink] = useState(false);
  const autoJoinedCodeRef = useRef<string>('');

  useEffect(() => {
    const clean = initialOnlineCode.trim().toUpperCase();
    if (!clean) return;
    setJoinOnlineCode(clean);
    if (party || autoJoinedCodeRef.current === clean || !onJoinOnlineParty) return;
    autoJoinedCodeRef.current = clean;
    stripInviteParamsFromUrl();
    onJoinOnlineParty(clean);
  }, [initialOnlineCode, party, onJoinOnlineParty]);

  useEffect(() => {
    fetchCoopNetworkInfo().then((info) => {
      if (info) setNetInfo(info);
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const peers = onlinePlayers.filter((p) => p.clientId !== myClientId);
  const isHost = Boolean(party && party.host.clientId === myClientId);
  const meInParty = party
    ? party.host.clientId === myClientId
      ? party.host
      : party.guest?.clientId === myClientId
      ? party.guest
      : null
    : null;
  const bothReady = Boolean(party?.guest && party.host.ready && party.guest.ready);

  const lanUrl =
    netInfo && netInfo.lanIps.length > 0 ? `http://${netInfo.lanIps[0]}:${netInfo.port}` : null;

  const copyLanUrl = async () => {
    if (!lanUrl) return;
    try {
      await navigator.clipboard.writeText(lanUrl);
      setCopiedIp(true);
      window.setTimeout(() => setCopiedIp(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const mapOptions =
    party?.config.mode === 'expansion'
      ? EXPANSION_MAP_CONFIGS.map((m) => ({ id: m.id, name: m.name }))
      : ARENA_THEMES.map((t) => ({ id: t.id, name: t.name }));

  return (
    <div
      className="coop-screen"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 120,
        background: 'rgba(2, 6, 23, 0.84)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        role="dialog"
        aria-label="Phòng Lập Tổ Đội Co-op LAN"
        style={{
          width: 'min(960px, 100%)',
          maxHeight: '86vh',
          display: 'flex',
          flexDirection: 'column',
          background: 'rgba(10, 15, 28, 0.96)',
          border: '1px solid rgba(56, 189, 248, 0.42)',
          borderRadius: '18px',
          boxShadow: '0 24px 64px rgba(0,0,0,0.65)',
          overflow: 'hidden',
          color: '#f8fafc',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 18px',
            borderBottom: '1px solid rgba(148, 163, 184, 0.18)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Users size={20} color="#38bdf8" />
            <div>
              <div className="font-display" style={{ fontSize: '16px', letterSpacing: '0.06em' }}>
                TỔ ĐỘI CO-OP LAN (2 NGƯỜI)
              </div>
              <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                Mời một đồng đội, chọn bản đồ và cùng xác nhận Sẵn sàng.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '11px',
                padding: '4px 9px',
                borderRadius: '999px',
                background:
                  transport === 'ws' || transport === 'webrtc'
                    ? 'rgba(16, 185, 129, 0.16)'
                    : 'rgba(251, 191, 36, 0.14)',
                border: `1px solid ${
                  transport === 'ws' || transport === 'webrtc'
                    ? 'rgba(16,185,129,0.5)'
                    : 'rgba(251,191,36,0.45)'
                }`,
                color: transport === 'ws' || transport === 'webrtc' ? '#6ee7b7' : '#fde68a',
                fontWeight: 700,
              }}
            >
              {transport === 'webrtc' ? (
                <>
                  <Globe size={12} /> {t('online.badge')}{pingMs > 0 ? ` · ${pingMs}ms` : ''}
                </>
              ) : (
                <>
                  <Wifi size={12} /> {transport === 'ws' ? 'LAN WS' : transport === 'bc' ? '2-Tab BC' : 'Offline'}
                </>
              )}
            </span>
            {lanUrl && (
              <button
                type="button"
                onClick={copyLanUrl}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 9px',
                  borderRadius: '8px',
                  border: '1px solid rgba(56, 189, 248, 0.45)',
                  background: 'rgba(56, 189, 248, 0.12)',
                  color: '#bae6fd',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {copiedIp ? <Check size={12} /> : <Copy size={12} />} {lanUrl}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                border: '1px solid rgba(148,163,184,0.3)',
                background: 'rgba(30,41,59,0.75)',
                color: '#e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
              aria-label={t('common.close')}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.15fr)',
            gap: '14px',
            padding: '16px',
            overflowY: 'auto',
          }}
        >
          {/* Left Column: Online P2P + Online Friends + LAN Players */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.72)',
              border: '1px solid rgba(148, 163, 184, 0.16)',
              borderRadius: '12px',
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            {onCreateOnlineParty && onJoinOnlineParty && (
              <div
                style={{
                  padding: '10px',
                  borderRadius: '10px',
                  background: 'rgba(16, 185, 129, 0.08)',
                  border: '1px solid rgba(52, 211, 153, 0.35)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '7px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11.5px', fontWeight: 800, color: '#6ee7b7' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <Globe size={13} /> {t('online.modeP2p')}
                  </span>
                  {onlineRoomId && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(onlineRoomId).catch(() => {});
                          setCopiedRoom(true);
                          window.setTimeout(() => setCopiedRoom(false), 1500);
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '2px 7px',
                          borderRadius: '6px',
                          border: '1px solid rgba(52,211,153,0.45)',
                          background: 'rgba(15,23,42,0.8)',
                          color: '#a7f3d0',
                          fontSize: '10.5px',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {copiedRoom ? <Check size={11} /> : <Copy size={11} />} #{onlineRoomId}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const shareUrl = buildOnlineShareUrl('coop_online', onlineRoomId);
                          navigator.clipboard?.writeText(shareUrl).catch(() => {});
                          setCopiedOnlineLink(true);
                          window.setTimeout(() => setCopiedOnlineLink(false), 1800);
                        }}
                        title={t('online.shareHint')}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '2px 7px',
                          borderRadius: '6px',
                          border: '1px solid rgba(56,189,248,0.5)',
                          background: 'rgba(14,116,144,0.28)',
                          color: '#bae6fd',
                          fontSize: '10.5px',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {copiedOnlineLink ? <Check size={11} /> : <Link2 size={11} />}
                        {copiedOnlineLink ? t('online.shareLinkCopied') : t('online.shareLink')}
                      </button>
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={onCreateOnlineParty}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '8px',
                      border: 'none',
                      background: 'linear-gradient(135deg, #10b981, #0ea5e9)',
                      color: '#022c22',
                      fontWeight: 800,
                      fontSize: '11px',
                      cursor: 'pointer',
                    }}
                  >
                    {t('online.createRoom')}
                  </button>
                  <input
                    type="text"
                    maxLength={8}
                    value={joinOnlineCode}
                    onChange={(e) => setJoinOnlineCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    placeholder={t('online.roomPlaceholder')}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      padding: '5px 8px',
                      borderRadius: '8px',
                      border: '1px solid rgba(148,163,184,0.3)',
                      background: '#0f172a',
                      color: '#f8fafc',
                      fontSize: '11.5px',
                      fontWeight: 700,
                    }}
                  />
                  <button
                    type="button"
                    disabled={!joinOnlineCode.trim()}
                    onClick={() => onJoinOnlineParty(joinOnlineCode.trim().toUpperCase())}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '8px',
                      border: '1px solid rgba(56,189,248,0.55)',
                      background: 'rgba(56,189,248,0.18)',
                      color: '#bae6fd',
                      fontWeight: 800,
                      fontSize: '11px',
                      cursor: joinOnlineCode.trim() ? 'pointer' : 'not-allowed',
                    }}
                  >
                    {t('coop.join')}
                  </button>
                </div>
                {onlineFriends.length > 0 && onInviteOnlineFriend && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '2px' }}>
                    <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#94a3b8' }}>
                      {t('online.friendsHeader', { count: onlineFriends.length })}
                    </div>
                    {onlineFriends.map((fr) => (
                      <div
                        key={fr.userId}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '5px 8px',
                          borderRadius: '8px',
                          background: 'rgba(15, 23, 42, 0.7)',
                          fontSize: '11.5px',
                        }}
                      >
                        <span>
                          <span className={`friends-status-dot ${fr.status}`} style={{ marginRight: 6 }} />
                          <strong>{fr.username}</strong> <span style={{ color: '#64748b' }}>#{fr.playerUid}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onInviteOnlineFriend(fr.userId)}
                          className="friends-action-btn coop"
                        >
                          <UserPlus size={11} /> {t('coop.invite')}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div style={{ fontSize: '12px', fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.05em', marginTop: '2px' }}>
              ĐANG ONLINE TRONG LAN ({peers.length})
            </div>

            {pendingInvite && (
              <div
                style={{
                  padding: '10px',
                  borderRadius: '10px',
                  background: 'rgba(250, 204, 21, 0.14)',
                  border: '1px solid rgba(250, 204, 21, 0.5)',
                  fontSize: '12px',
                }}
              >
                <div style={{ fontWeight: 800, color: '#fef08a' }}>
                  Lời mời từ {pendingInvite.fromName}
                </div>
                <div style={{ fontSize: '11px', color: '#e2e8f0', marginTop: '2px' }}>
                  {CHARACTER_DEFINITIONS[pendingInvite.fromHeroId]?.name ?? pendingInvite.fromHeroId} · Chuyên môn{' '}
                  {pendingInvite.fromCircuitPoints}/{CIRCUIT_MAX_POINTS}đ
                </div>
                <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                  <button
                    type="button"
                    onClick={() => onRespondInvite(pendingInvite.inviteId, true)}
                    style={{
                      flex: 1,
                      padding: '6px',
                      borderRadius: '7px',
                      border: 'none',
                      background: '#10b981',
                      color: '#052e16',
                      fontWeight: 800,
                      fontSize: '11.5px',
                      cursor: 'pointer',
                    }}
                  >
                    Chấp nhận
                  </button>
                  <button
                    type="button"
                    onClick={() => onRespondInvite(pendingInvite.inviteId, false)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '7px',
                      border: '1px solid rgba(148,163,184,0.3)',
                      background: 'rgba(30,41,59,0.8)',
                      color: '#cbd5e1',
                      fontWeight: 700,
                      fontSize: '11.5px',
                      cursor: 'pointer',
                    }}
                  >
                    Từ chối
                  </button>
                </div>
              </div>
            )}

            {peers.length === 0 ? (
              <div style={{ fontSize: '12px', color: '#64748b', padding: '16px 4px' }}>
                Chưa thấy chiến binh nào khác trong mạng LAN. Hãy gửi link địa chỉ mạng phía trên cho bạn cùng Wi-Fi hoặc mở thêm tab mới để thử.
              </div>
            ) : (
              peers.map((p) => {
                const heroName = CHARACTER_DEFINITIONS[p.heroId]?.name ?? p.heroId;
                const canInvite = !party && p.status === 'idle' && (transport === 'ws' || transport === 'webrtc');
                return (
                  <div
                    key={p.clientId}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      padding: '9px 10px',
                      borderRadius: '10px',
                      background: 'rgba(30, 41, 59, 0.65)',
                      border: '1px solid rgba(148, 163, 184, 0.16)',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '12.5px', fontWeight: 800 }}>{p.name}</div>
                      <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                        {heroName} · Lv.{p.heroLevel} · {p.circuitPoints}/{CIRCUIT_MAX_POINTS}đ
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canInvite}
                      onClick={() => onInvite(p.clientId)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '5px 10px',
                        borderRadius: '8px',
                        border: `1px solid ${canInvite ? 'rgba(56,189,248,0.6)' : 'rgba(148,163,184,0.2)'}`,
                        background: canInvite ? 'rgba(56,189,248,0.2)' : 'rgba(15,23,42,0.5)',
                        color: canInvite ? '#e0f2fe' : '#64748b',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: canInvite ? 'pointer' : 'not-allowed',
                      }}
                    >
                      <UserPlus size={12} /> {p.status === 'in_party' ? 'Trong đội' : 'Mời'}
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Right Column: Active 2-Player Party & Ready/Launch Controls */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.72)',
              border: '1px solid rgba(148, 163, 184, 0.16)',
              borderRadius: '12px',
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#fde047', letterSpacing: '0.05em' }}>
              PHÒNG TỔ ĐỘI {party ? `#${party.id}` : '(CHƯA LẬP)'}
            </div>

            {!party ? (
              <div style={{ fontSize: '12px', color: '#94a3b8', padding: '18px 6px' }}>
                Chọn một người đang Online ở cột bên trái và bấm <strong>Mời</strong> (hoặc chấp nhận lời mời) để tạo tổ đội 2 người.
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  {[party.host, party.guest].map((m, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '10px',
                        borderRadius: '10px',
                        background: 'rgba(30, 41, 59, 0.78)',
                        border: `1px solid ${m?.ready ? 'rgba(16,185,129,0.6)' : 'rgba(148,163,184,0.22)'}`,
                      }}
                    >
                      <div style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 800 }}>
                        {idx === 0 ? 'CHỦ ĐỘI' : 'ĐỒNG ĐỘI'}
                      </div>
                      {m ? (
                        <>
                          <div style={{ fontSize: '13px', fontWeight: 800, marginTop: '2px' }}>{m.name}</div>
                          <div style={{ fontSize: '11px', color: '#cbd5e1' }}>
                            {CHARACTER_DEFINITIONS[m.heroId]?.name ?? m.heroId} · Lv.{m.heroLevel} · {m.circuitPoints}/{CIRCUIT_MAX_POINTS}đ
                          </div>
                          <div
                            style={{
                              marginTop: '6px',
                              fontSize: '10.5px',
                              fontWeight: 800,
                              color: m.ready ? '#4ade80' : '#fbbf24',
                            }}
                          >
                            {m.ready ? '✓ ĐÃ SẴN SÀNG' : 'ĐANG CHỜ...'}
                          </div>
                        </>
                      ) : (
                        <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '8px' }}>Đang trống...</div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Party Config */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <label style={{ fontSize: '11px', color: '#94a3b8', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    Chế độ
                    <select
                      disabled={!isHost}
                      value={party.config.mode}
                      onChange={(e) => {
                        const mode = e.target.value as CoopModeId;
                        onUpdateConfig({
                          ...party.config,
                          mode,
                          mapId: mode === 'expansion' ? 'map6' : 'crimson_moon',
                        });
                      }}
                      style={{ padding: '6px', borderRadius: '7px', background: '#0f172a', color: '#f8fafc', border: '1px solid rgba(148,163,184,0.3)' }}
                    >
                      {Object.entries(MODE_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label style={{ fontSize: '11px', color: '#94a3b8', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    Bản đồ
                    <select
                      disabled={!isHost}
                      value={party.config.mapId}
                      onChange={(e) => onUpdateConfig({ ...party.config, mapId: e.target.value })}
                      style={{ padding: '6px', borderRadius: '7px', background: '#0f172a', color: '#f8fafc', border: '1px solid rgba(148,163,184,0.3)' }}
                    >
                      {mapOptions.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label style={{ fontSize: '11px', color: '#94a3b8', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    Ải / Màn
                    <input
                      type="number"
                      min={1}
                      max={20}
                      disabled={!isHost}
                      value={party.config.stage}
                      onChange={(e) =>
                        onUpdateConfig({
                          ...party.config,
                          stage: Math.max(1, Math.min(20, Math.floor(Number(e.target.value) || 1))),
                        })
                      }
                      style={{ padding: '5px 8px', borderRadius: '7px', background: '#0f172a', color: '#f8fafc', border: '1px solid rgba(148,163,184,0.3)' }}
                    />
                  </label>
                  <label style={{ fontSize: '11px', color: '#94a3b8', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    Độ khó
                    <select
                      disabled={!isHost}
                      value={party.config.difficulty}
                      onChange={(e) =>
                        onUpdateConfig({
                          ...party.config,
                          difficulty: e.target.value === 'HARDCORE' ? 'HARDCORE' : 'NORMAL',
                        })
                      }
                      style={{ padding: '6px', borderRadius: '7px', background: '#0f172a', color: '#f8fafc', border: '1px solid rgba(148,163,184,0.3)' }}
                    >
                      <option value="NORMAL">Thường</option>
                      <option value="HARDCORE">HARDCORE</option>
                    </select>
                  </label>
                </div>

                {/* Ready & Launch Controls */}
                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  <button
                    type="button"
                    onClick={() => onToggleReady(!(meInParty?.ready ?? false))}
                    style={{
                      flex: 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      padding: '9px',
                      borderRadius: '9px',
                      border: `1px solid ${meInParty?.ready ? 'rgba(248,113,113,0.5)' : 'rgba(16,185,129,0.6)'}`,
                      background: meInParty?.ready ? 'rgba(127,29,29,0.35)' : 'rgba(16,185,129,0.2)',
                      color: meInParty?.ready ? '#fecaca' : '#6ee7b7',
                      fontWeight: 800,
                      fontSize: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    <ShieldCheck size={15} /> {meInParty?.ready ? 'Hủy Sẵn sàng' : 'Sẵn sàng'}
                  </button>
                  {isHost && (
                    <button
                      type="button"
                      disabled={!bothReady}
                      onClick={onLaunch}
                      style={{
                        flex: 1,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        padding: '9px',
                        borderRadius: '9px',
                        border: 'none',
                        background: bothReady ? 'linear-gradient(135deg, #f97316, #ea580c)' : 'rgba(51,65,85,0.65)',
                        color: bothReady ? '#fff' : '#64748b',
                        fontWeight: 800,
                        fontSize: '12px',
                        cursor: bothReady ? 'pointer' : 'not-allowed',
                      }}
                    >
                      <Play size={14} fill="currentColor" /> XUẤT TRẬN CO-OP
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onLeaveParty}
                    style={{
                      padding: '9px 12px',
                      borderRadius: '9px',
                      border: '1px solid rgba(148,163,184,0.3)',
                      background: 'rgba(30,41,59,0.8)',
                      color: '#cbd5e1',
                      fontWeight: 700,
                      fontSize: '11.5px',
                      cursor: 'pointer',
                    }}
                  >
                    Rời đội
                  </button>
                </div>
              </>
            )}

            {launchPayload && (
              <div
                style={{
                  padding: '10px',
                  borderRadius: '10px',
                  background: 'rgba(16, 185, 129, 0.16)',
                  border: '1px solid rgba(16, 185, 129, 0.55)',
                  fontSize: '11.5px',
                }}
              >
                <div style={{ fontWeight: 800, color: '#6ee7b7' }}>
                  ✓ Đã phát lệnh đồng bộ Co-op LAN!
                </div>
                <div style={{ color: '#e2e8f0', marginTop: '3px' }}>
                  Seed chung: <strong>{launchPayload.seed}</strong> · Phiên: <code>{launchPayload.sessionId.slice(0, 8)}</code>
                  <br />
                  {MODE_LABELS[launchPayload.config.mode]} · {launchPayload.config.mapId} · Màn {launchPayload.config.stage} ({launchPayload.config.difficulty})
                </div>
                <div style={{ color: '#86efac', marginTop: '4px', fontSize: '11px', fontWeight: 700 }}>
                  Đang vào trận Co-op LAN 2 người (Quái ×1.65 · Boss ×1.85 · Hồi sinh đồng đội [F])!
                </div>
                <button
                  type="button"
                  onClick={onClearLaunch}
                  style={{
                    marginTop: '6px',
                    padding: '4px 9px',
                    borderRadius: '6px',
                    border: '1px solid rgba(148,163,184,0.3)',
                    background: 'rgba(15,23,42,0.75)',
                    color: '#cbd5e1',
                    fontSize: '10.5px',
                    cursor: 'pointer',
                  }}
                >
                  Ẩn thông báo
                </button>
              </div>
            )}

            {notice && (
              <div
                style={{
                  padding: '7px 10px',
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: notice.tone === 'ok' ? '#86efac' : notice.tone === 'err' ? '#fca5a5' : '#bae6fd',
                  background:
                    notice.tone === 'ok'
                      ? 'rgba(22,101,52,0.35)'
                      : notice.tone === 'err'
                      ? 'rgba(127,29,29,0.35)'
                      : 'rgba(12,74,110,0.35)',
                }}
              >
                {notice.text}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
