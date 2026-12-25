import { useCallback, useEffect, useMemo, useState } from 'react';
import { CHARACTER_DEFINITIONS } from './game/classes';
import { computeHeroStatsWithLoadout, getInventoryForHero } from './game/features/gearEngine';
import { computeHeroPowerRating, getHeroLevel } from './game/features/heroProgression';
import { CIRCUIT_MAX_POINTS } from './game/features/heroCircuitGrid';
import { computeTeamCombatPower } from './game/features/partyPresets';
import type { SyncAccountProgress } from './game/features/playerAccounts';
import type { AdminGrantRow } from './game/features/cloudGrants';
import { fetchCloudMailbox, getCloudAdminRole, type CloudAdminRole } from './game/features/supabaseAccount';
import { MailboxModal } from './components/MailboxModal';
import { AdminConsoleModal } from './components/AdminConsoleModal';
import {
  APP_BUILD_INFO,
  applyAppUpdate,
  checkAppUpdate,
  formatAppVersion,
  safeReloadGame,
  type UpdateCheckResult,
} from './game/features/appUpdates';
import { useGameEngineShell } from './hooks/useGameEngineShell';
import { ArmoryOverlay } from './components/ArmoryOverlay';
import { PartyPresetOverlay } from './components/PartyPresetOverlay';
import { ShopGachaOverlay } from './components/ShopGachaOverlay';
import { MatchGearCompareModal } from './components/MatchGearInspector';
import { LobbyStageView } from './components/LobbyStageView';
import { PvpLocalModal } from './components/PvpLocalModal';
import { BattleHubOverlay } from './components/BattleHubOverlay';
import { CampaignMapPage } from './components/CampaignMapPage';
import { BestiaryOverlay } from './components/BestiaryOverlay';
import { CoopLanLobbyModal } from './components/CoopLanLobbyModal';
import { TeamFriendsModal } from './components/TeamFriendsModal';
import { EliteBattleOverlay } from './components/EliteBattleOverlay';
import { isHeroOwned } from './game/features/heroTierSystem';
import { CHARACTER_LIST } from './game/classes';
import { getCircuitSpentPoints } from './game/features/heroCircuitGrid';
import { StoryChronicleModal } from './components/StoryChronicleModal';
import { StoryDialogueOverlay } from './components/StoryDialogueOverlay';
import {
  PROLOGUE_SCENE,
  composeBossLaunchScene,
  getCampaignPostScene,
  getCampaignPreScene,
  getElitePostScene,
  getElitePreScene,
  type StorySceneDef,
} from './game/features/storyCatalog';
import {
  deriveUnlockedStorySceneIds,
  hasSeenStoryScene,
} from './game/features/storyProgress';
import type { EliteContractId, EliteTier } from './game/features/eliteBattle';
import { useI18n } from './i18n/I18nProvider';
import type { ArenaThemeId } from './game/types';
import type { ExpansionMapId } from './types/mapExpansion';
import { Minimap } from './components/Minimap';
import { AccountSaveNotice, ProfileDialog, SettingsDialog } from './components/LobbyDialogs';
import { CombatHudOverlay } from './components/hud/CombatHudOverlay';
import { PostMatchModals } from './components/hud/PostMatchModals';
import { CelestialStoneRevealPanel } from './components/CelestialStoneRevealPanel';
import { CelestialGateModal } from './components/CelestialGateModal';
import { RescueLegendaryModal } from './components/RescueLegendaryModal';
import { isExpansionMapId } from './config/balanceRules';

export default function App({ progress, staticWebMode = false, grantNotices = [], onDismissGrantNotices, onAccountExit }: {
  progress: SyncAccountProgress | null;
  staticWebMode?: boolean;
  grantNotices?: readonly string[];
  onDismissGrantNotices?: () => void;
  onAccountExit: () => void;
}) {
  const shell = useGameEngineShell(progress);
  const {
    hostRef,
    engineRef,
    comboRef,
    bannerRef,
    coopClientRef,
    hud,
    bannerText,
    initError,
    armoryOpen,
    setArmoryOpen,
    shopTab,
    setShopTab,
    shopOpen,
    lobbyDialog,
    setLobbyDialog,
    bestiaryOpen,
    setBestiaryOpen,
    chronicleOpen,
    setChronicleOpen,
    matchInspectorOpen,
    setMatchInspectorOpen,
    coopModalOpen,
    setCoopModalOpen,
    coopClientId,
    coopTransport,
    coopPingMs,
    coopOnlinePlayers,
    coopParty,
    coopPendingInvite,
    setCoopPendingInvite,
    coopLaunchPayload,
    setCoopLaunchPayload,
    coopNotice,
    friendsModalOpen,
    setFriendsModalOpen,
    isCloudSignedIn,
    socialConnected,
    friendsList,
    presenceMap,
    directInvite,
    refreshFriendsList,
    inviteFriendToPvp,
    launchPvpWithSettings,
    inviteFriendToCoop,
    acceptDirectInvite,
    declineDirectInvite,
    lobbyRoute,
    navigateLobby,
    initialRoomCode,
    initialOnlinePvpCode,
    initialOnlineCoopCode,
    pvpModalOpen,
    setPvpModalOpen,
    pvpRoom,
    pvpTransport,
    pvpPingMs,
    pvpError,
    setPvpError,
    waitInPvpRoom,
    leavePvpRoom,
  } = shell;

  const activeHeroLevel = getHeroLevel(hud.characterId, hud.heroLevels);
  const activeHeroPower = useMemo(
    () => computeHeroPowerRating(hud.characterId, activeHeroLevel),
    [hud.characterId, activeHeroLevel]
  );
  const computedLobbyStats = useMemo(
    () => computeHeroStatsWithLoadout(hud.characterId, hud.activeLoadout, activeHeroLevel),
    [hud.characterId, hud.activeLoadout, activeHeroLevel]
  );
  const activeChar = CHARACTER_DEFINITIONS[hud.characterId];
  const [partyOverlayOpen, setPartyOverlayOpen] = useState(false);
  const { t } = useI18n();
  const [pendingStory, setPendingStory] = useState<{
    scene: StorySceneDef;
    onComplete: () => void;
    markSeen?: boolean;
  } | null>(null);
  const [lastPostSceneKey, setLastPostSceneKey] = useState<string | null>(null);
  const versionLabel = useMemo(
    () => formatAppVersion(APP_BUILD_INFO.version, APP_BUILD_INFO.commit),
    []
  );
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState('');
  const [updateError, setUpdateError] = useState('');
  const [mailboxOpen, setMailboxOpen] = useState(false);
  const [adminConsoleOpen, setAdminConsoleOpen] = useState(false);
  const [mailboxItems, setMailboxItems] = useState<AdminGrantRow[]>([]);
  const [mailboxLoading, setMailboxLoading] = useState(false);
  const [cloudAdminRole, setCloudAdminRole] = useState<CloudAdminRole>(null);
  const [profileNameOverride, setProfileNameOverride] = useState<string | null>(null);
  const [celestialGateOpen, setCelestialGateOpen] = useState(false);
  const [rescueModalOpen, setRescueModalOpen] = useState(false);

  useEffect(() => {
    setProfileNameOverride(null);
  }, [progress?.profile.id]);

  const refreshMailbox = useCallback(async () => {
    if (!progress || progress.backend !== 'supabase' || progress.offlineOnly) {
      setMailboxItems([]);
      return;
    }
    setMailboxLoading(true);
    try {
      const list = await fetchCloudMailbox(progress.profile.id);
      setMailboxItems(list);
    } finally {
      setMailboxLoading(false);
    }
  }, [progress]);

  useEffect(() => {
    let active = true;
    if (!progress || progress.backend !== 'supabase' || progress.offlineOnly) {
      setCloudAdminRole(null);
      setMailboxItems([]);
      return;
    }
    void refreshMailbox();
    void getCloudAdminRole(progress.profile.id).then((role) => {
      if (active) setCloudAdminRole(role);
    });
    return () => {
      active = false;
    };
  }, [progress, refreshMailbox]);

  const unclaimedMailCount = useMemo(
    () => mailboxItems.filter((m) => !m.claimed_at).length,
    [mailboxItems]
  );

  const onlineFriends = useMemo(
    () =>
      friendsList
        .filter((f) => f.status === 'accepted' && Boolean(presenceMap[f.userId]))
        .map((f) => ({
          userId: f.userId,
          username: f.username,
          playerUid: f.playerUid,
          status: presenceMap[f.userId]?.status ?? 'online',
        })),
    [friendsList, presenceMap]
  );

  const pendingFriendReqCount = useMemo(
    () => friendsList.filter((f) => f.status === 'pending' && f.direction === 'incoming').length,
    [friendsList]
  );

  const ownedHeroIds = useMemo(
    () =>
      CHARACTER_LIST.filter((c) => isHeroOwned(c.id, hud.heroLevels, hud.heroCopies, c.tier)).map(
        (c) => c.id
      ),
    [hud.heroLevels, hud.heroCopies]
  );

  const teamMemberCount = coopParty ? (coopParty.guest ? 2 : 1) : 0;

  const runUpdateCheck = useCallback(async () => {
    setCheckingUpdate(true);
    setUpdateError('');
    try {
      const result = await checkAppUpdate();
      setUpdateInfo(result);
    } finally {
      setCheckingUpdate(false);
    }
  }, []);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    void runUpdateCheck();
  }, [runUpdateCheck]);

  const handleOpenUpdateCheck = useCallback(() => {
    setLobbyDialog('settings');
    void runUpdateCheck();
  }, [setLobbyDialog, runUpdateCheck]);

  const handleApplyUpdate = useCallback(async () => {
    if (!updateInfo || !updateInfo.updateAvailable || !updateInfo.canApplyUpdate) return;
    if (updateInfo.mode === 'local') return;
    setUpdateError('');
    try {
      await applyAppUpdate(progress, updateInfo.mode, (msg) => setUpdatingStatus(msg));
    } catch (err) {
      setUpdatingStatus('');
      setUpdateError(err instanceof Error ? err.message : 'Không thể cập nhật ngay lúc này.');
    }
  }, [updateInfo, progress]);

  const handleRefreshGame = useCallback(() => {
    setUpdateError('');
    void safeReloadGame(progress).catch((err) => {
      setLobbyDialog('settings');
      setUpdateError(err instanceof Error ? err.message : 'Chưa lưu xong tài khoản để tải lại.');
    });
  }, [progress, setLobbyDialog]);

  const enqueueScenes = useCallback(
    (scenes: StorySceneDef[], afterAll: () => void) => {
      if (scenes.length === 0) {
        afterAll();
        return;
      }
      const [head, ...rest] = scenes;
      setPendingStory({
        scene: head,
        markSeen: true,
        onComplete: () => {
          engineRef.current?.markStorySceneSeen(head.id);
          if (rest.length > 0) {
            enqueueScenes(rest, afterAll);
          } else {
            setPendingStory(null);
            afterAll();
          }
        },
      });
    },
    [engineRef]
  );

  const launchCampaignWithStory = useCallback(
    (mapId: ArenaThemeId | ExpansionMapId, stage: number, customSeed?: number) => {
      const queue: StorySceneDef[] = [];
      if (!hasSeenStoryScene(hud.storyProgress, PROLOGUE_SCENE.id)) {
        queue.push(PROLOGUE_SCENE);
      }
      const isBossStage = isExpansionMapId(mapId) ? stage === 20 : stage === 15;
      const preScene = getCampaignPreScene(mapId, stage);
      if (isBossStage) {
        const alreadySeen = preScene ? hasSeenStoryScene(hud.storyProgress, preScene.id) : true;
        const bossScene = composeBossLaunchScene(preScene, alreadySeen, `${mapId}_${stage}`);
        if (bossScene) queue.push(bossScene);
      } else if (preScene && !hasSeenStoryScene(hud.storyProgress, preScene.id)) {
        queue.push(preScene);
      }
      const start = () => {
        navigateLobby('home');
        engineRef.current?.startCampaignStage(mapId, stage, customSeed);
      };
      enqueueScenes(queue, start);
    },
    [hud.storyProgress, navigateLobby, engineRef, enqueueScenes]
  );

  const launchEliteWithStory = useCallback(
    (contractId: EliteContractId, tier: EliteTier) => {
      const queue: StorySceneDef[] = [];
      const preScene = getElitePreScene(contractId);
      const alreadySeen = preScene ? hasSeenStoryScene(hud.storyProgress, preScene.id) : true;
      const eliteScene = composeBossLaunchScene(preScene, alreadySeen, `elite_${contractId}`);
      if (eliteScene) queue.push(eliteScene);
      const start = () => {
        navigateLobby('home');
        engineRef.current?.startEliteContract(contractId, tier);
      };
      enqueueScenes(queue, start);
    },
    [hud.storyProgress, navigateLobby, engineRef, enqueueScenes]
  );

  // Trigger concise post-boss / post-elite epilogue once on first clear
  useEffect(() => {
    if (pendingStory) return;
    if (hud.campaignVictory) {
      const key = `cv:${hud.campaignVictory.mapId}:${hud.campaignVictory.stage}`;
      if (key === lastPostSceneKey) return;
      const postScene = getCampaignPostScene(hud.campaignVictory.mapId, hud.campaignVictory.stage);
      if (postScene && !hasSeenStoryScene(hud.storyProgress, postScene.id)) {
        setLastPostSceneKey(key);
        enqueueScenes([postScene], () => {});
      }
    } else if (hud.expansionVictory) {
      const key = `ev:${hud.expansionVictory.mapId}:${hud.expansionVictory.stage}`;
      if (key === lastPostSceneKey) return;
      const postScene = getCampaignPostScene(hud.expansionVictory.mapId, hud.expansionVictory.stage);
      if (postScene && !hasSeenStoryScene(hud.storyProgress, postScene.id)) {
        setLastPostSceneKey(key);
        enqueueScenes([postScene], () => {});
      }
    } else if (hud.eliteVictory) {
      const key = `elv:${hud.eliteVictory.contractId}:${hud.eliteVictory.tier}`;
      if (key === lastPostSceneKey) return;
      const postScene = getElitePostScene(hud.eliteVictory.contractId);
      if (postScene && !hasSeenStoryScene(hud.storyProgress, postScene.id)) {
        setLastPostSceneKey(key);
        enqueueScenes([postScene], () => {});
      }
    }
  }, [hud.campaignVictory, hud.expansionVictory, hud.eliteVictory, hud.storyProgress, pendingStory, lastPostSceneKey, enqueueScenes]);

  const chronicleUnlockedCount = useMemo(
    () =>
      deriveUnlockedStorySceneIds(
        hud.storyProgress,
        hud.campaignProgress,
        hud.expansionProgress,
        hud.eliteProgress
      ).size,
    [hud.storyProgress, hud.campaignProgress, hud.expansionProgress, hud.eliteProgress]
  );

  const handleOpenChronicle = useCallback(() => setChronicleOpen(true), [setChronicleOpen]);

  useEffect(() => {
    if (!armoryOpen || hud.phase !== 'lobby') setPartyOverlayOpen(false);
  }, [armoryOpen, hud.phase]);

  const teamPowerSummary = useMemo(
    () =>
      computeTeamCombatPower(
        hud.characterId,
        hud.partyReserve,
        hud.heroLoadouts,
        hud.heroLevels,
        hud.heroCircuits
      ),
    [hud.characterId, hud.partyReserve, hud.heroLoadouts, hud.heroLevels, hud.heroCircuits]
  );

  const bestiaryDiscoveredCount = useMemo(
    () => Object.keys(hud.bestiaryProgress).length,
    [hud.bestiaryProgress]
  );

  const handleOpenProfile = useCallback(() => setLobbyDialog('profile'), [setLobbyDialog]);
  const handleOpenSettings = useCallback(() => setLobbyDialog('settings'), [setLobbyDialog]);
  const handleOpenArmory = useCallback(() => setArmoryOpen(true), [setArmoryOpen]);
  const handleOpenRecruit = useCallback(() => setShopTab('heroes'), [setShopTab]);
  const handleOpenShop = useCallback(() => setShopTab('fixed'), [setShopTab]);
  const handleOpenBestiary = useCallback(() => setBestiaryOpen(true), [setBestiaryOpen]);
  const handleOpenCoop = useCallback(() => setCoopModalOpen(true), [setCoopModalOpen]);
  const handlePreviewSkill = useCallback(
    (kind: 'basic' | 'skillE' | 'skillQ') => engineRef.current?.previewSkill(kind),
    [engineRef]
  );
  const handleEnterBattleHub = useCallback(() => {
    navigateLobby('battle_modes');
  }, [navigateLobby]);

  return (
    <div className="game-shell">
      <div ref={hostRef} className="canvas-host" />
      {initError && (
        <main
          role="alert"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 200,
            display: 'grid',
            placeItems: 'center',
            padding: 24,
            background: '#070812',
            color: '#f8fafc',
          }}
        >
          <section
            style={{
              width: 'min(100%, 460px)',
              padding: 24,
              borderRadius: 16,
              border: '1px solid #41516c',
              background: '#0f172a',
            }}
          >
            <h1 style={{ fontSize: 20, marginBottom: 8, color: '#fde68a' }}>{t('error.initTitle')}</h1>
            <p style={{ fontSize: 13, lineHeight: 1.5, color: '#cbd5e1', marginBottom: 14 }}>
              {initError}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '9px 16px',
                borderRadius: 8,
                border: 'none',
                background: 'linear-gradient(110deg, #ffdf94, #ffb54a 65%, #ff8336)',
                color: '#090c15',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {t('error.reload')}
            </button>
          </section>
        </main>
      )}
      {hud.phase === 'playing' && !hud.campaignVictory && !hud.expansionVictory && !hud.eliteVictory && !hud.rescueVictory && (
        <Minimap map={hud.minimap} onToggle={() => engineRef.current?.toggleMinimap()} />
      )}
      {progress && <AccountSaveNotice progress={progress} />}
      {hud.phase === 'lobby' && grantNotices.length > 0 && (
        <div
          role="status"
          style={{
            position: 'fixed',
            top: '84px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 130,
            maxWidth: 'min(92vw, 560px)',
            padding: '12px 16px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, rgba(20, 83, 45, 0.96), rgba(15, 23, 42, 0.96))',
            border: '1px solid rgba(74, 222, 128, 0.65)',
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.55)',
            color: '#f0fdf4',
            fontSize: '13px',
            lineHeight: 1.45,
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
          }}
        >
          <div style={{ flex: 1 }}>
            <strong style={{ color: '#86efac', display: 'block', marginBottom: 4 }}>
              Quà &amp; Mở khóa từ Admin
            </strong>
            {grantNotices.map((line, idx) => (
              <div key={idx}>• {line}</div>
            ))}
          </div>
          {onDismissGrantNotices && (
            <button
              type="button"
              onClick={onDismissGrantNotices}
              style={{
                border: '1px solid rgba(134, 239, 172, 0.45)',
                background: 'rgba(255,255,255,0.08)',
                color: '#f0fdf4',
                borderRadius: 6,
                padding: '4px 10px',
                cursor: 'pointer',
                fontWeight: 700,
              }}
            >
              OK
            </button>
          )}
        </div>
      )}

      {hud.phase === 'lobby' && !armoryOpen && !shopOpen && !bestiaryOpen && !chronicleOpen && lobbyRoute === 'home' && (
        <LobbyStageView
          activeChar={activeChar}
          activeHeroLevel={activeHeroLevel}
          activeHeroPowerCurrent={activeHeroPower.current}
          activeHeroPowerCap={activeHeroPower.maxCap}
          computedLobbyStats={computedLobbyStats}
          activeLoadout={hud.activeLoadout}
          bestWave={hud.bestWave}
          bestExpeditionAct={hud.bestExpeditionAct}
          highestStyleRank={hud.highestStyleRank}
          souls={hud.souls}
          emeralds={hud.emeralds}
          username={profileNameOverride ?? progress?.profile.username ?? 'Khách'}
          bestiaryDiscoveredCount={bestiaryDiscoveredCount}
          chronicleUnlockedCount={chronicleUnlockedCount}
          coopBadgeText={coopParty ? '2/2' : Math.max(0, coopOnlinePlayers.length - 1)}
          onlineFriendsCount={onlineFriends.length}
          pendingFriendReqCount={pendingFriendReqCount}
          teamMemberCount={teamMemberCount}
          unclaimedMailCount={unclaimedMailCount}
          versionLabel={versionLabel}
          updateAvailable={Boolean(updateInfo?.updateAvailable)}
          checkingUpdate={checkingUpdate}
          onOpenFriends={() => {
            setFriendsModalOpen(true);
            if (isCloudSignedIn) void refreshFriendsList();
          }}
          onOpenMailbox={() => {
            setMailboxOpen(true);
            void refreshMailbox();
          }}
          onRefreshGame={handleRefreshGame}
          onCheckUpdate={handleOpenUpdateCheck}
          onOpenProfile={handleOpenProfile}
          onOpenSettings={handleOpenSettings}
          onOpenArmory={handleOpenArmory}
          onOpenRecruit={handleOpenRecruit}
          onOpenShop={handleOpenShop}
          onOpenBestiary={handleOpenBestiary}
          onOpenChronicle={handleOpenChronicle}
          onOpenCoop={handleOpenCoop}
          onPreviewSkill={handlePreviewSkill}
          onEnterBattleHub={handleEnterBattleHub}
        />
      )}

      {lobbyDialog === 'profile' && (
        <ProfileDialog
          progress={progress}
          staticWebMode={staticWebMode}
          onOpenMailbox={() => {
            setMailboxOpen(true);
            void refreshMailbox();
          }}
          onUsernameUpdated={(nextName) => setProfileNameOverride(nextName)}
          onExit={onAccountExit}
          onClose={() => setLobbyDialog(null)}
        />
      )}
      {mailboxOpen && (
        <MailboxModal
          progress={progress}
          mails={mailboxItems}
          loading={mailboxLoading}
          onRefresh={refreshMailbox}
          onAppliedSave={(nextSave) => {
            engineRef.current?.applyExternalSave(nextSave);
          }}
          onClose={() => setMailboxOpen(false)}
        />
      )}
      {adminConsoleOpen && cloudAdminRole !== null && progress?.backend === 'supabase' && (
        <AdminConsoleModal
          adminUserId={progress.profile.id}
          adminName={progress.profile.username}
          adminRole={cloudAdminRole}
          onRefreshOwnMailbox={refreshMailbox}
          onClose={() => setAdminConsoleOpen(false)}
        />
      )}
      {lobbyDialog === 'settings' && (
        <SettingsDialog
          muted={hud.muted}
          bgmMuted={hud.bgmMuted}
          bgmLabel={hud.bgmLabel}
          trackCount={hud.bgmTrackCount}
          versionLabel={versionLabel}
          updateInfo={updateInfo}
          checkingUpdate={checkingUpdate}
          updatingStatus={updatingStatus}
          updateError={updateError}
          isCloudAdmin={cloudAdminRole !== null}
          onOpenAdminConsole={() => setAdminConsoleOpen(true)}
          onCheckUpdate={() => void runUpdateCheck()}
          onApplyUpdate={() => void handleApplyUpdate()}
          onRefreshGame={handleRefreshGame}
          onMute={() => engineRef.current?.toggleMute()}
          onBgm={() => engineRef.current?.toggleBgmMute()}
          onNext={() => engineRef.current?.nextBgmTrack()}
          onReset={() => engineRef.current?.resetSavedProgress()}
          onClose={() => setLobbyDialog(null)}
        />
      )}

      {hud.phase === 'lobby' && !coopModalOpen && coopPendingInvite && (
        <div
          style={{
            position: 'fixed',
            top: '68px',
            right: '18px',
            zIndex: 115,
            padding: '10px 12px',
            borderRadius: '12px',
            background: 'rgba(15, 23, 42, 0.94)',
            border: '1px solid rgba(250, 204, 21, 0.65)',
            boxShadow: '0 12px 30px rgba(0,0,0,0.5)',
            color: '#f8fafc',
            fontSize: '12px',
            minWidth: '240px',
          }}
        >
          <div style={{ fontWeight: 800, color: '#fef08a' }}>
            {t('coop.inviteTitle', { name: coopPendingInvite.fromName })}
          </div>
          <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '2px' }}>
            {CHARACTER_DEFINITIONS[coopPendingInvite.fromHeroId]?.name ?? coopPendingInvite.fromHeroId} · {coopPendingInvite.fromCircuitPoints}/{CIRCUIT_MAX_POINTS}đ
          </div>
          <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
            <button
              type="button"
              onClick={() => {
                coopClientRef.current?.respondInvite(coopPendingInvite.inviteId, true);
                setCoopPendingInvite(null);
                setCoopModalOpen(true);
              }}
              style={{ flex: 1, padding: '5px', borderRadius: '7px', border: 'none', background: '#10b981', color: '#052e16', fontWeight: 800, cursor: 'pointer' }}
            >
              {t('coop.accept')}
            </button>
            <button
              type="button"
              onClick={() => {
                coopClientRef.current?.respondInvite(coopPendingInvite.inviteId, false);
                setCoopPendingInvite(null);
              }}
              style={{ padding: '5px 10px', borderRadius: '7px', border: '1px solid rgba(148,163,184,0.35)', background: 'rgba(30,41,59,0.8)', color: '#cbd5e1', fontWeight: 700, cursor: 'pointer' }}
            >
              {t('coop.decline')}
            </button>
          </div>
        </div>
      )}

      {hud.phase === 'lobby' && directInvite && (
        <div className={`direct-invite-toast ${directInvite.kind === 'pvp' ? 'is-pvp' : ''}`}>
          <div className="direct-invite-title">
            {directInvite.kind === 'pvp'
              ? t('friends.inviteToastPvp', { name: directInvite.fromUsername })
              : t('friends.inviteToastCoop', { name: directInvite.fromUsername })}
          </div>
          <div className="direct-invite-meta">
            #{directInvite.fromPlayerUid} · {CHARACTER_DEFINITIONS[directInvite.fromHeroId]?.name ?? directInvite.fromHeroId} · Lv.{directInvite.fromHeroLevel} · #{directInvite.roomId}
          </div>
          <div className="direct-invite-actions">
            <button type="button" className="accept" onClick={() => acceptDirectInvite(directInvite)}>
              {t('friends.accept')}
            </button>
            <button type="button" className="decline" onClick={declineDirectInvite}>
              {t('friends.decline')}
            </button>
          </div>
        </div>
      )}

      {hud.phase === 'lobby' && friendsModalOpen && (
        <TeamFriendsModal
          open={friendsModalOpen}
          isCloudSignedIn={isCloudSignedIn}
          myPlayerUid={progress?.profile.playerUid}
          myUsername={profileNameOverride ?? progress?.profile.username ?? 'Khách'}
          myHeroId={hud.characterId}
          myHeroLevel={activeHeroLevel}
          myCircuitPoints={getCircuitSpentPoints(hud.heroCircuits[hud.characterId])}
          myClientId={coopClientId}
          socialConnected={socialConnected}
          coopTransport={coopTransport}
          coopPingMs={coopPingMs}
          coopParty={coopParty}
          coopNotice={coopNotice}
          coopOnlineRoomId={coopClientRef.current?.getOnlineRoomId() ?? null}
          friends={friendsList}
          presenceMap={presenceMap}
          onRefreshFriends={refreshFriendsList}
          onCreateOnlineTeam={() => coopClientRef.current?.createOnlineParty()}
          onJoinOnlineTeam={(code) => coopClientRef.current?.joinOnlineParty(code)}
          onInviteFriendToTeam={(uid) => void inviteFriendToCoop(uid)}
          onInviteFriendToPvp={(uid, opts) => void inviteFriendToPvp(uid, opts)}
          onUpdateCoopConfig={(cfg) => coopClientRef.current?.updatePartyConfig(cfg)}
          onToggleCoopReady={(ready) => coopClientRef.current?.setReady(ready)}
          onLaunchCoop={() => coopClientRef.current?.requestLaunch()}
          onLaunchPvpWithSettings={(opts) => void launchPvpWithSettings(opts)}
          onLeaveTeam={() => coopClientRef.current?.leaveParty()}
          onOpenBattleHub={handleEnterBattleHub}
          onOpenProfile={() => setLobbyDialog('profile')}
          onOpenLanCoopModal={() => {
            setFriendsModalOpen(false);
            setCoopModalOpen(true);
          }}
          onCloseKeepTeam={() => setFriendsModalOpen(false)}
        />
      )}

      {hud.phase === 'lobby' && coopModalOpen && (
        <CoopLanLobbyModal
          myClientId={coopClientId}
          transport={coopTransport}
          pingMs={coopPingMs}
          onlineRoomId={coopClientRef.current?.getOnlineRoomId() ?? null}
          initialOnlineCode={initialOnlineCoopCode}
          onlineFriends={onlineFriends}
          onlinePlayers={coopOnlinePlayers}
          party={coopParty}
          pendingInvite={coopPendingInvite}
          launchPayload={coopLaunchPayload}
          notice={coopNotice}
          onCreateOnlineParty={() => coopClientRef.current?.createOnlineParty()}
          onJoinOnlineParty={(code) => coopClientRef.current?.joinOnlineParty(code)}
          onInviteOnlineFriend={(uid) => void inviteFriendToCoop(uid)}
          onInvite={(targetId) => coopClientRef.current?.sendInvite(targetId)}
          onRespondInvite={(inviteId, accept) => {
            coopClientRef.current?.respondInvite(inviteId, accept);
            setCoopPendingInvite(null);
          }}
          onUpdateConfig={(cfg) => coopClientRef.current?.updatePartyConfig(cfg)}
          onToggleReady={(ready) => coopClientRef.current?.setReady(ready)}
          onLaunch={() => coopClientRef.current?.requestLaunch()}
          onLeaveParty={() => coopClientRef.current?.leaveParty()}
          onClearLaunch={() => setCoopLaunchPayload(null)}
          onClose={() => setCoopModalOpen(false)}
        />
      )}

      {hud.phase === 'lobby' && !armoryOpen && !shopOpen && lobbyRoute === 'battle_modes' && (
        <BattleHubOverlay
          hud={hud}
          onNavigate={navigateLobby}
          onLaunchMode={(mode, arenaTheme) => {
            navigateLobby('home');
            engineRef.current?.startMatchWithMode(mode, arenaTheme);
          }}
          onOpenPvpModal={() => {
            setArmoryOpen(false);
            setShopTab(null);
            setPvpModalOpen(true);
          }}
          onOpenRescueModal={() => setRescueModalOpen(true)}
        />
      )}

      {hud.phase === 'lobby' && !armoryOpen && !shopOpen && !chronicleOpen && lobbyRoute === 'map_select' && (
        <CampaignMapPage
          hud={hud}
          onBack={() => navigateLobby('battle_modes')}
          onSelectArena={(theme) => engineRef.current?.selectArenaTheme(theme)}
          onStartCampaignStage={launchCampaignWithStory}
          onStartArenaMode={(mode, mapId) => {
            navigateLobby('home');
            engineRef.current?.startMatchWithMode(mode, mapId);
          }}
          onSetDifficultyMode={(mode) => engineRef.current?.setDifficultyMode(mode)}
          onOpenChronicle={handleOpenChronicle}
          onOpenCelestialGate={() => setCelestialGateOpen(true)}
        />
      )}

      {hud.phase === 'lobby' && !armoryOpen && !shopOpen && !chronicleOpen && lobbyRoute === 'elite_battle' && (
        <EliteBattleOverlay
          hud={hud}
          onBack={() => navigateLobby('battle_modes')}
          onStartEliteContract={launchEliteWithStory}
        />
      )}

      {hud.phase === 'lobby' && chronicleOpen && !pendingStory && (
        <StoryChronicleModal
          hud={hud}
          onReplayScene={(scene) => {
            setPendingStory({
              scene,
              markSeen: false,
              onComplete: () => setPendingStory(null),
            });
          }}
          onClose={() => setChronicleOpen(false)}
        />
      )}

      {hud.phase === 'lobby' && armoryOpen && (
        <ArmoryOverlay
          key={hud.characterId}
          characterId={hud.characterId}
          souls={hud.souls}
          emeralds={hud.emeralds}
          activeLoadout={hud.activeLoadout}
          inventory={getInventoryForHero(hud.inventory, hud.heroLoadouts, hud.characterId)}
          fullInventory={hud.inventory}
          heroLoadouts={hud.heroLoadouts}
          ownedGear={hud.inventory.gear}
          heroLevels={hud.heroLevels}
          heroCopies={hud.heroCopies}
          heroShards={hud.heroShards}
          circuitCores={hud.circuitCores}
          crimsonRubies={hud.crimsonRubies}
          circuitForges={hud.circuitForges}
          circuitLineTickets={hud.circuitLineTickets}
          specializationMaterialsUnlocked={hud.specializationMaterialsUnlocked}
          circuitLibrary={hud.circuitLibrary}
          heroCircuits={hud.heroCircuits}
          partyReserve={hud.partyReserve}
          teamTotalPower={teamPowerSummary.totalPower}
          onSelectHero={(id) => engineRef.current?.selectCharacter(id)}
          onApplyLoadout={(id, loadout) => engineRef.current?.applyHeroLoadout(id, loadout)}
          onUpgradeHeroLevel={(id) => engineRef.current?.upgradeHeroLevel(id) ?? false}
          onFuseHeroShards={(id) => engineRef.current?.fuseHeroShards(id).ok ?? false}
          onUnlockCircuitNode={(id, nodeId) =>
            engineRef.current?.unlockHeroCircuitNode(id, nodeId) ?? { ok: false }
          }
          onEditCircuit={(id, action) => engineRef.current?.editCircuit(id, action) ?? { ok: false }}
          onForgeCircuitCore={() =>
            engineRef.current?.forgeCircuitCore() ?? { ok: false, cost: 0 }
          }
          onUseCircuitLineTicket={(id, targetNodes) =>
            engineRef.current?.useCircuitLineTicket(id, targetNodes) ?? {
              ok: false,
              unlockedCount: 0,
              equippedCount: 0,
            }
          }
          onConsultCircuitAdvisor={(id) =>
            engineRef.current?.consultHeroCircuitAdvisor(id) ?? { ok: false, cost: 1000 }
          }
          onSaveCircuitBlueprint={(id, styleId) =>
            engineRef.current?.saveHeroCircuitBlueprint(id, styleId) ?? { ok: false }
          }
          onApplyCircuitBlueprintOwned={(id, target) =>
            engineRef.current?.applyHeroCircuitBlueprintOwned(id, target) ?? { ok: false, appliedCount: 0, totalCount: 0 }
          }
          onSellSelectedItems={(selections) =>
            engineRef.current?.sellSelectedItems(selections) ?? { soulsGained: 0, itemsSold: 0, skippedLocked: 0 }
          }
          onPreviewSkill={(kind) => engineRef.current?.previewSkill(kind)}
          onOpenPartyOverlay={() => setPartyOverlayOpen(true)}
          onOpenShop={() => {
            setArmoryOpen(false);
            setShopTab('fixed');
          }}
          onClose={() => setArmoryOpen(false)}
        />
      )}

      {hud.phase === 'lobby' && armoryOpen && partyOverlayOpen && (
        <PartyPresetOverlay
          characterId={hud.characterId}
          partyReserve={hud.partyReserve}
          partyPresets={hud.partyPresets}
          activePartyPresetIndex={hud.activePartyPresetIndex}
          heroLoadouts={hud.heroLoadouts}
          heroLevels={hud.heroLevels}
          heroCopies={hud.heroCopies}
          heroCircuits={hud.heroCircuits}
          onSelectPreset={(idx) => engineRef.current?.selectPartyPreset(idx)}
          onUpdatePreset={(idx, patch) => engineRef.current?.updatePartyPreset(idx, patch)}
          onSetLiveAllyStance={(stance) => engineRef.current?.setLiveAllyStance(stance)}
          onEquipHero={(id) => {
            engineRef.current?.selectCharacter(id);
            setPartyOverlayOpen(false);
          }}
          onClose={() => setPartyOverlayOpen(false)}
        />
      )}

      {hud.phase === 'lobby' && shopTab && (
        <ShopGachaOverlay
          initialTab={shopTab}
          souls={hud.souls}
          emeralds={hud.emeralds}
          muted={hud.muted}
          inventory={hud.inventory}
          heroLevels={hud.heroLevels}
          heroCopies={hud.heroCopies}
          heroShards={hud.heroShards}
          gachaPity={hud.gachaPity}
          heroGachaPity={hud.heroGachaPity}
          emeraldGachaPity={hud.emeraldGachaPity}
          shopRotation={hud.shopRotation}
          onBuyGear={(id) => engineRef.current?.buyShopGear(id) ?? false}
          onBuyRune={(id) => engineRef.current?.buyShopRune(id) ?? false}
          onRefreshShop={() => engineRef.current?.refreshShopRotation() ?? false}
          onRollGacha={(count) => engineRef.current?.rollGacha(count) ?? null}
          onRecruitHero={(count) => engineRef.current?.recruitHero(count) ?? null}
          onRollEmeraldGacha={(count) => engineRef.current?.rollEmeraldGacha(count) ?? null}
          onFuseHeroShards={(id) => engineRef.current?.fuseHeroShards(id) ?? { ok: false }}
          onBuyHeroDirect={(id) => engineRef.current?.buyHeroDirect(id) ?? false}
          onOpenArmory={() => {
            setShopTab(null);
            setArmoryOpen(true);
          }}
          onClose={() => setShopTab(null)}
        />
      )}

      {hud.phase === 'lobby' && bestiaryOpen && (
        <BestiaryOverlay
          progress={hud.bestiaryProgress}
          onClose={() => setBestiaryOpen(false)}
        />
      )}

      {hud.phase === 'playing' && (
        <CombatHudOverlay
          hud={hud}
          activeChar={activeChar}
          engineRef={engineRef}
          comboRef={comboRef}
          bannerRef={bannerRef}
          bannerText={bannerText}
          pvpTransport={pvpTransport}
          matchInspectorOpen={matchInspectorOpen}
          onToggleMatchInspector={() => setMatchInspectorOpen((prev) => !prev)}
          onOpenMatchInspector={() => setMatchInspectorOpen(true)}
        />
      )}

      {hud.phase === 'playing' && matchInspectorOpen && (
        <MatchGearCompareModal
          characterId={hud.characterId}
          playerLoadout={hud.activeLoadout}
          playerLevel={hud.mode === 'pvp_local' ? hud.playerHeroLevel : undefined}
          opponentGear={hud.opponentGear}
          onClose={() => setMatchInspectorOpen(false)}
        />
      )}

      <PostMatchModals
        hud={hud}
        activeChar={activeChar}
        engineRef={engineRef}
        pvpRoom={pvpRoom}
        pvpError={pvpError}
        navigateLobby={navigateLobby}
        onOpenMatchInspector={() => setMatchInspectorOpen(true)}
        onOpenRescueModal={() => setRescueModalOpen(true)}
        onWaitInPvpRoom={waitInPvpRoom}
        onLeavePvpRoom={leavePvpRoom}
      />

      {hud.recentCelestialStoneDrop && (
        <CelestialStoneRevealPanel
          drop={hud.recentCelestialStoneDrop}
          gateState={hud.celestialGate}
          onOpenGate={() => {
            engineRef.current?.dismissCelestialStoneDrop();
            setCelestialGateOpen(true);
          }}
          onDismiss={() => engineRef.current?.dismissCelestialStoneDrop()}
        />
      )}

      <CelestialGateModal
        open={celestialGateOpen}
        gateState={hud.celestialGate}
        onSocketStone={(stoneId) => engineRef.current?.socketCelestialStone(stoneId)}
        onSocketAll={() => engineRef.current?.socketAllCelestialStones()}
        onOpenGate={() => engineRef.current?.openCelestialGate()}
        onClose={() => setCelestialGateOpen(false)}
      />

      <RescueLegendaryModal
        open={rescueModalOpen}
        hud={hud}
        onLaunchRescue={(heroId, selectedBranchIds) => {
          if (engineRef.current?.startRescueMission(heroId, selectedBranchIds)) {
            setRescueModalOpen(false);
            navigateLobby('home');
          }
        }}
        onOpenCelestialGate={() => setCelestialGateOpen(true)}
        onClose={() => setRescueModalOpen(false)}
      />

      <PvpLocalModal
        open={pvpModalOpen}
        room={pvpRoom}
        transport={pvpTransport}
        pingMs={pvpPingMs}
        errorMsg={pvpError}
        defaultHeroId={hud.characterId}
        defaultArenaTheme={hud.arenaTheme}
        initialJoinRoomId={initialRoomCode}
        initialOnlineRoomId={initialOnlinePvpCode}
        defaultOnlineMode={isCloudSignedIn || staticWebMode || !initialRoomCode}
        onlineFriends={onlineFriends}
        onInviteFriend={(uid) => void inviteFriendToPvp(uid)}
        ownedHeroIds={ownedHeroIds}
        getLoadoutForHero={(heroId) => engineRef.current?.getPvpLoadout(heroId) ?? null}
        onClearError={() => setPvpError(null)}
        onClose={() => setPvpModalOpen(false)}
      />

      {pendingStory && (
        <StoryDialogueOverlay
          scene={pendingStory.scene}
          heroId={hud.characterId}
          onComplete={pendingStory.onComplete}
        />
      )}
    </div>
  );
}
