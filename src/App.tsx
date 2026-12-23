import { useCallback, useEffect, useMemo, useState } from 'react';
import { CHARACTER_DEFINITIONS } from './game/classes';
import { computeHeroStatsWithLoadout, getInventoryForHero } from './game/features/gearEngine';
import { computeHeroPowerRating, getHeroLevel } from './game/features/heroProgression';
import { CIRCUIT_MAX_POINTS } from './game/features/heroCircuitGrid';
import { computeTeamCombatPower } from './game/features/partyPresets';
import type { AccountProgress } from './game/features/playerAccounts';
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
import { Minimap } from './components/Minimap';
import { AccountSaveNotice, ProfileDialog, SettingsDialog } from './components/LobbyDialogs';
import { CombatHudOverlay } from './components/hud/CombatHudOverlay';
import { PostMatchModals } from './components/hud/PostMatchModals';

export default function App({ progress, staticWebMode = false, onAccountExit }: {
  progress: AccountProgress | null;
  staticWebMode?: boolean;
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
    matchInspectorOpen,
    setMatchInspectorOpen,
    coopModalOpen,
    setCoopModalOpen,
    coopClientId,
    coopTransport,
    coopOnlinePlayers,
    coopParty,
    coopPendingInvite,
    setCoopPendingInvite,
    coopLaunchPayload,
    setCoopLaunchPayload,
    coopNotice,
    lobbyRoute,
    navigateLobby,
    initialRoomCode,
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
            <h1 style={{ fontSize: 20, marginBottom: 8, color: '#fde68a' }}>Không thể khởi tạo đồ họa</h1>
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
              Tải lại trang
            </button>
          </section>
        </main>
      )}
      {hud.phase === 'playing' && !hud.campaignVictory && !hud.expansionVictory && (
        <Minimap map={hud.minimap} onToggle={() => engineRef.current?.toggleMinimap()} />
      )}
      {progress && <AccountSaveNotice progress={progress} />}

      {hud.phase === 'lobby' && !armoryOpen && !shopOpen && !bestiaryOpen && lobbyRoute === 'home' && (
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
          username={progress?.profile.username ?? 'Khách'}
          bestiaryDiscoveredCount={bestiaryDiscoveredCount}
          coopBadgeText={coopParty ? '2/2' : Math.max(0, coopOnlinePlayers.length - 1)}
          onOpenProfile={handleOpenProfile}
          onOpenSettings={handleOpenSettings}
          onOpenArmory={handleOpenArmory}
          onOpenRecruit={handleOpenRecruit}
          onOpenShop={handleOpenShop}
          onOpenBestiary={handleOpenBestiary}
          onOpenCoop={handleOpenCoop}
          onPreviewSkill={handlePreviewSkill}
          onEnterBattleHub={handleEnterBattleHub}
        />
      )}

      {lobbyDialog === 'profile' && <ProfileDialog progress={progress} staticWebMode={staticWebMode} onExit={onAccountExit} onClose={() => setLobbyDialog(null)} />}
      {lobbyDialog === 'settings' && (
        <SettingsDialog
          muted={hud.muted}
          bgmMuted={hud.bgmMuted}
          bgmLabel={hud.bgmLabel}
          trackCount={hud.bgmTrackCount}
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
            Lời mời Tổ Đội LAN từ {coopPendingInvite.fromName}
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
              Chấp nhận
            </button>
            <button
              type="button"
              onClick={() => {
                coopClientRef.current?.respondInvite(coopPendingInvite.inviteId, false);
                setCoopPendingInvite(null);
              }}
              style={{ padding: '5px 10px', borderRadius: '7px', border: '1px solid rgba(148,163,184,0.35)', background: 'rgba(30,41,59,0.8)', color: '#cbd5e1', fontWeight: 700, cursor: 'pointer' }}
            >
              Từ chối
            </button>
          </div>
        </div>
      )}

      {hud.phase === 'lobby' && coopModalOpen && (
        <CoopLanLobbyModal
          myClientId={coopClientId}
          transport={coopTransport}
          onlinePlayers={coopOnlinePlayers}
          party={coopParty}
          pendingInvite={coopPendingInvite}
          launchPayload={coopLaunchPayload}
          notice={coopNotice}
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
        />
      )}

      {hud.phase === 'lobby' && !armoryOpen && !shopOpen && lobbyRoute === 'map_select' && (
        <CampaignMapPage
          hud={hud}
          onBack={() => navigateLobby('battle_modes')}
          onSelectArena={(theme) => engineRef.current?.selectArenaTheme(theme)}
          onStartCampaignStage={(mapId, stage, customSeed) => {
            navigateLobby('home');
            engineRef.current?.startCampaignStage(mapId, stage, customSeed);
          }}
          onStartArenaMode={(mode, mapId) => {
            navigateLobby('home');
            engineRef.current?.startMatchWithMode(mode, mapId);
          }}
          onSetDifficultyMode={(mode) => engineRef.current?.setDifficultyMode(mode)}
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
        onWaitInPvpRoom={waitInPvpRoom}
        onLeavePvpRoom={leavePvpRoom}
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
        getLoadoutForHero={(heroId) => engineRef.current?.getPvpLoadout(heroId) ?? null}
        onClearError={() => setPvpError(null)}
        onClose={() => setPvpModalOpen(false)}
      />
    </div>
  );
}
