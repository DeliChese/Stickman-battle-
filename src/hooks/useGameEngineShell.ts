import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { StickmanGameEngine } from '../game/engine';
import { INITIAL_HUD } from '../game/features/hudDefaults';
import { localPvpClient } from '../game/features/localPvpClient';
import { CoopLanClient } from '../game/features/coopLanClient';
import {
  CoopInviteView,
  CoopLaunchPayload,
  CoopOnlinePlayer,
  CoopPartyView,
  CoopTransportKind,
} from '../game/features/coopLanTypes';
import { getCircuitSpentPoints } from '../game/features/heroCircuitGrid';
import { getHeroLevel } from '../game/features/heroProgression';
import type { PvpBanMode, PvpMapSelection, PvpRoomView, PvpTeamMode, PvpTransportKind } from '../game/features/localPvpTypes';
import {
  onlineSocialClient,
  type DirectGameInvite,
  type FriendRecord,
  type OnlineActivityStatus,
  type OnlinePresenceEntry,
} from '../game/features/onlineSocialClient';
import type { SyncAccountProgress } from '../game/features/playerAccounts';
import type { HudSnapshot } from '../game/types';
import { parseInviteFromSearch } from '../utils/publicShareUrl';
import type { LobbyRoute } from '../components/BattleHubOverlay';

export function useGameEngineShell(progress: SyncAccountProgress | null) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StickmanGameEngine | null>(null);
  const comboRef = useRef<HTMLDivElement | null>(null);
  const bannerRef = useRef<HTMLDivElement | null>(null);
  const lastEventIdRef = useRef<number>(0);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [bannerText, setBannerText] = useState('');
  const [initError, setInitError] = useState<string | null>(null);

  const [armoryOpen, setArmoryOpen] = useState(false);
  const [shopTab, setShopTab] = useState<'heroes' | 'fixed' | null>(null);
  const [lobbyDialog, setLobbyDialog] = useState<'profile' | 'settings' | null>(null);
  const shopOpen = shopTab !== null;
  const [bestiaryOpen, setBestiaryOpen] = useState(false);
  const [chronicleOpen, setChronicleOpen] = useState(false);
  const [matchInspectorOpen, setMatchInspectorOpen] = useState(false);

  const coopClientRef = useRef<CoopLanClient | null>(null);
  const [coopModalOpen, setCoopModalOpen] = useState(false);
  const [coopClientId, setCoopClientId] = useState('');
  const [coopTransport, setCoopTransport] = useState<CoopTransportKind>('offline');
  const [coopPingMs, setCoopPingMs] = useState(0);
  const [coopOnlinePlayers, setCoopOnlinePlayers] = useState<CoopOnlinePlayer[]>([]);
  const [coopParty, setCoopParty] = useState<CoopPartyView | null>(null);
  const [coopPendingInvite, setCoopPendingInvite] = useState<CoopInviteView | null>(null);
  const [coopLaunchPayload, setCoopLaunchPayload] = useState<CoopLaunchPayload | null>(null);
  const [coopNotice, setCoopNotice] = useState<{ text: string; tone: 'info' | 'err' | 'ok' } | null>(null);

  // Friends, Realtime Presence & Direct Invites (Supabase Cloud)
  const [friendsModalOpen, setFriendsModalOpen] = useState(false);
  const [socialConnected, setSocialConnected] = useState(false);
  const [friendsList, setFriendsList] = useState<FriendRecord[]>([]);
  const [presenceMap, setPresenceMap] = useState<Record<string, OnlinePresenceEntry>>({});
  const [directInvite, setDirectInvite] = useState<DirectGameInvite | null>(null);

  const [lobbyRoute, setLobbyRoute] = useState<LobbyRoute>(() => {
    if (typeof window === 'undefined') return 'home';
    const hash = window.location.hash;
    if (hash === '#/battle/maps') return 'map_select';
    if (hash === '#/battle/elite') return 'elite_battle';
    if (hash === '#/battle') return 'battle_modes';
    return 'home';
  });

  const navigateLobby = useCallback((next: LobbyRoute) => {
    setLobbyRoute(next);
    try {
      const nextHash =
        next === 'map_select'
          ? '#/battle/maps'
          : next === 'elite_battle'
          ? '#/battle/elite'
          : next === 'battle_modes'
          ? '#/battle'
          : '#/lobby';
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }
    } catch {
      // Ignore history API restrictions inside sandboxed iframes
    }
  }, []);

  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash;
      if (h === '#/battle/maps') setLobbyRoute('map_select');
      else if (h === '#/battle/elite') setLobbyRoute('elite_battle');
      else if (h === '#/battle') setLobbyRoute('battle_modes');
      else setLobbyRoute('home');
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const [initialInvite] = useState(() =>
    typeof window !== 'undefined' ? parseInviteFromSearch(window.location.search) : null
  );
  const [initialRoomCode] = useState<string>(() =>
    initialInvite?.kind === 'room' ? initialInvite.roomId : ''
  );
  const [initialOnlinePvpCode] = useState<string>(() =>
    initialInvite?.kind === 'pvp_online' ? initialInvite.roomId : ''
  );
  const [initialOnlineCoopCode] = useState<string>(() =>
    initialInvite?.kind === 'coop_online' ? initialInvite.roomId : ''
  );
  const [pvpModalOpen, setPvpModalOpen] = useState<boolean>(() => Boolean(initialRoomCode || initialOnlinePvpCode));
  const [pvpRoom, setPvpRoom] = useState<PvpRoomView | null>(null);
  const [pvpTransport, setPvpTransport] = useState<PvpTransportKind>('disconnected');
  const [pvpPingMs, setPvpPingMs] = useState(0);
  const [pvpError, setPvpError] = useState<string | null>(null);

  useEffect(() => {
    if (initialOnlineCoopCode) {
      setCoopModalOpen(true);
    }
  }, [initialOnlineCoopCode]);

  useEffect(() => {
    const client = new CoopLanClient();
    coopClientRef.current = client;
    client.setListeners({
      onWelcome: (id, transport) => {
        setCoopClientId(id);
        setCoopTransport(transport);
      },
      onConnectionChange: (connected, transport) => {
        setCoopTransport(connected ? transport : 'offline');
        if (!connected || transport !== 'webrtc') setCoopPingMs(0);
      },
      onPingChange: (pingMs) => setCoopPingMs(pingMs),
      onPresenceChange: (players) => setCoopOnlinePlayers(players),
      onPartyChange: (party) => setCoopParty(party),
      onInviteReceived: (inv) => setCoopPendingInvite(inv),
      onNotice: (text, tone) => setCoopNotice({ text, tone }),
      onLaunch: (payload) => {
        setCoopLaunchPayload(payload);
        setCoopPendingInvite(null);
        setCoopModalOpen(false);
        const c = coopClientRef.current;
        if (c && engineRef.current) {
          engineRef.current.startCoopLanSession(payload, c.getClientId(), c);
        }
      },
    });
    const initName = progress?.profile.username || 'Chiến Binh';
    client.connect({
      name: initName,
      heroId: hud.characterId,
      heroLevel: getHeroLevel(hud.characterId, hud.heroLevels),
      circuitPoints: getCircuitSpentPoints(hud.heroCircuits[hud.characterId]),
    });
    return () => {
      client.disconnect();
      coopClientRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isCloudSignedIn = Boolean(progress && progress.backend === 'supabase' && !progress.offlineOnly);

  useEffect(() => {
    if (!isCloudSignedIn || !progress) {
      onlineSocialClient.disconnect();
      setSocialConnected(false);
      setFriendsList([]);
      setPresenceMap({});
      setDirectInvite(null);
      return;
    }
    onlineSocialClient.setListeners({
      onConnectedChange: (connected) => setSocialConnected(connected),
      onFriendsChange: (list) => setFriendsList(list),
      onPresenceChange: (map) => setPresenceMap(map),
      onInviteReceived: (invite) => setDirectInvite(invite),
      onError: (msg) => setCoopNotice({ text: msg, tone: 'err' }),
    });
    onlineSocialClient.connect({
      userId: progress.profile.id,
      playerUid: progress.profile.playerUid ?? 0,
      username: progress.profile.username || 'Chiến Binh',
      heroId: hud.characterId,
      heroLevel: getHeroLevel(hud.characterId, hud.heroLevels),
      circuitPoints: getCircuitSpentPoints(hud.heroCircuits[hud.characterId]),
      status: 'online',
    });
    return () => {
      onlineSocialClient.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCloudSignedIn, progress?.profile.id]);

  useEffect(() => {
    if (!isCloudSignedIn || !progress) return;
    let status: OnlineActivityStatus = 'online';
    if (pvpRoom || (hud.phase === 'playing' && hud.mode === 'pvp_local')) {
      status = 'in_pvp';
    } else if (coopParty || hud.coop?.active) {
      status = 'in_coop';
    } else if (hud.phase === 'playing') {
      status = 'in_battle';
    }
    onlineSocialClient.updatePresence({
      playerUid: progress.profile.playerUid ?? 0,
      username: progress.profile.username || 'Chiến Binh',
      heroId: hud.characterId,
      heroLevel: getHeroLevel(hud.characterId, hud.heroLevels),
      circuitPoints: getCircuitSpentPoints(hud.heroCircuits[hud.characterId]),
      status,
    });
  }, [
    isCloudSignedIn,
    progress,
    hud.phase,
    hud.mode,
    hud.coop?.active,
    hud.characterId,
    hud.heroLevels,
    hud.heroCircuits,
    pvpRoom,
    coopParty,
  ]);

  const inviteFriendToPvp = useCallback(
    async (
      friendUserId: string,
      opts?: { teamMode?: PvpTeamMode; bestOf?: 1 | 3 | 5; arenaTheme?: PvpMapSelection; maxBans?: PvpBanMode }
    ) => {
      const playerName = progress?.profile.username || 'Player 1';
      let roomId = localPvpClient.getTransport() === 'webrtc' ? localPvpClient.getOnlineRoomId() : null;
      if (!roomId || !pvpRoom || pvpRoom.phase !== 'waiting') {
        roomId = localPvpClient.createOnlineRoom(
          playerName,
          hud.characterId,
          opts?.arenaTheme ?? 'random',
          opts?.bestOf ?? 3,
          engineRef.current?.getPvpLoadout(hud.characterId) ?? null,
          '1v1',
          null,
          undefined,
          opts?.maxBans ?? 2
        );
      }
      setFriendsModalOpen(false);
      setArmoryOpen(false);
      setShopTab(null);
      setPvpModalOpen(true);
      await onlineSocialClient.sendGameInvite(friendUserId, {
        kind: 'pvp',
        roomId,
        teamMode: '1v1',
        bestOf: opts?.bestOf ?? pvpRoom?.bestOf ?? 3,
      });
    },
    [progress?.profile.username, hud.characterId, pvpRoom]
  );

  const launchPvpWithSettings = useCallback(
    async (opts: {
      teamMode: PvpTeamMode;
      bestOf: 1 | 3 | 5;
      arenaTheme: PvpMapSelection;
      maxBans: PvpBanMode;
      targetFriendUserId?: string | null;
    }) => {
      const playerName = progress?.profile.username || 'Player 1';
      const roomId = localPvpClient.createOnlineRoom(
        playerName,
        hud.characterId,
        opts.arenaTheme,
        opts.bestOf,
        engineRef.current?.getPvpLoadout(hud.characterId) ?? null,
        '1v1',
        null,
        undefined,
        opts.maxBans
      );
      setFriendsModalOpen(false);
      setArmoryOpen(false);
      setShopTab(null);
      setPvpModalOpen(true);
      if (opts.targetFriendUserId) {
        await onlineSocialClient.sendGameInvite(opts.targetFriendUserId, {
          kind: 'pvp',
          roomId,
          teamMode: '1v1',
          bestOf: opts.bestOf,
        });
      }
    },
    [progress?.profile.username, hud.characterId]
  );

  const inviteFriendToCoop = useCallback(async (friendUserId: string) => {
    const client = coopClientRef.current;
    if (!client) return;
    let roomId = client.getTransport() === 'webrtc' ? client.getOnlineRoomId() : null;
    if (!roomId) {
      roomId = client.createOnlineParty();
    }
    setFriendsModalOpen(true);
    setArmoryOpen(false);
    setShopTab(null);
    await onlineSocialClient.sendGameInvite(friendUserId, {
      kind: 'coop',
      roomId,
    });
  }, []);

  const acceptDirectInvite = useCallback(
    (invite: DirectGameInvite) => {
      setDirectInvite(null);
      setArmoryOpen(false);
      setShopTab(null);
      if (invite.kind === 'pvp') {
        setFriendsModalOpen(false);
        const playerName = progress?.profile.username || 'Player 2';
        localPvpClient.joinOnlineRoom(
          invite.roomId,
          playerName,
          hud.characterId,
          engineRef.current?.getPvpLoadout(hud.characterId) ?? null,
          null
        );
        setPvpModalOpen(true);
      } else {
        coopClientRef.current?.joinOnlineParty(invite.roomId);
        setFriendsModalOpen(true);
      }
    },
    [progress?.profile.username, hud.characterId]
  );

  const declineDirectInvite = useCallback(() => {
    setDirectInvite(null);
  }, []);

  const refreshFriendsList = useCallback(async () => {
    await onlineSocialClient.refreshFriends();
  }, []);

  useEffect(() => {
    coopClientRef.current?.updateProfile({
      name: progress?.profile.username || 'Chiến Binh',
      heroId: hud.characterId,
      heroLevel: getHeroLevel(hud.characterId, hud.heroLevels),
      circuitPoints: getCircuitSpentPoints(hud.heroCircuits[hud.characterId]),
    });
  }, [progress?.profile.username, hud.characterId, hud.heroLevels, hud.heroCircuits]);

  useEffect(() => {
    localPvpClient.setListeners({
      onConnectionChange: (transport, pingMs) => {
        setPvpTransport((prev) => (prev === transport ? prev : transport));
        engineRef.current?.setLocalPvpPing(pingMs);
        setPvpModalOpen((isOpen) => {
          if (isOpen) setPvpPingMs(pingMs);
          return isOpen;
        });
      },
      onRoomUpdate: (room) => {
        setPvpRoom(room);
        if (room?.phase === 'waiting' && room.opponent) {
          engineRef.current?.markLocalPvpReturnedToRoom();
        }
        if (room && (room.phase === 'draft' || room.phase === 'reveal')) {
          setArmoryOpen(false);
          setShopTab(null);
          setPvpModalOpen(true);
        }
      },
      onRoomError: (msg) => setPvpError(msg),
      onPeerLeft: (msg) => {
        setPvpError(msg);
        engineRef.current?.markLocalPvpDisconnected(msg);
      },
      onMatchStart: (payload) => {
        setPvpError(null);
        setPvpModalOpen(false);
        setArmoryOpen(false);
        setShopTab(null);
        engineRef.current?.startLocalPvpMatch(payload);
      },
      onCombatPacket: (packet) => {
        engineRef.current?.handleLocalPvpPacket(packet);
      },
    });
    localPvpClient.connect();
    const leaveOnPageHide = () => localPvpClient.leaveRoom();
    window.addEventListener('pagehide', leaveOnPageHide);
    return () => {
      window.removeEventListener('pagehide', leaveOnPageHide);
      localPvpClient.disconnect();
    };
  }, []);

  const resetLobbyOverlays = () => {
    setArmoryOpen(false);
    setShopTab(null);
    setBestiaryOpen(false);
    setChronicleOpen(false);
    setMatchInspectorOpen(false);
    setLobbyDialog(null);
  };

  const waitInPvpRoom = () => {
    resetLobbyOverlays();
    engineRef.current?.returnToLobby();
    localPvpClient.waitInRoom();
    setPvpModalOpen(true);
  };

  const leavePvpRoom = () => {
    localPvpClient.leaveRoom();
    resetLobbyOverlays();
    navigateLobby('home');
    engineRef.current?.returnToLobby();
    setPvpError(null);
    setPvpModalOpen(false);
  };

  useEffect(() => {
    if (hud.phase !== 'lobby') {
      setArmoryOpen(false);
      setShopTab(null);
      setBestiaryOpen(false);
      setLobbyDialog(null);
    }
    if (hud.phase !== 'playing') {
      setMatchInspectorOpen(false);
    }
  }, [hud.phase]);

  useEffect(() => {
    engineRef.current?.setShowcaseMode(hud.phase === 'lobby' && armoryOpen);
  }, [hud.phase, armoryOpen]);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if (lobbyDialog || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Tab' && hud.phase === 'playing') {
        e.preventDefault();
        setMatchInspectorOpen((prev) => !prev);
      } else if (e.code === 'KeyU') {
        if (hud.phase === 'lobby') {
          setShopTab(null);
          setBestiaryOpen(false);
          navigateLobby('home');
          setArmoryOpen((prev) => !prev);
        } else if (hud.phase === 'playing') {
          setMatchInspectorOpen((prev) => !prev);
        }
      } else if (e.code === 'KeyB' && hud.phase === 'lobby') {
        setArmoryOpen(false);
        setShopTab(null);
        navigateLobby('home');
        setBestiaryOpen((prev) => !prev);
      } else if (e.code === 'Escape') {
        if (bestiaryOpen) setBestiaryOpen(false);
        else if (shopOpen) setShopTab(null);
        else if (armoryOpen) setArmoryOpen(false);
        else if (matchInspectorOpen) setMatchInspectorOpen(false);
        else if (hud.phase === 'lobby' && lobbyRoute === 'map_select') navigateLobby('battle_modes');
        else if (hud.phase === 'lobby' && lobbyRoute === 'battle_modes') navigateLobby('home');
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [hud.phase, armoryOpen, shopOpen, bestiaryOpen, matchInspectorOpen, lobbyRoute, lobbyDialog, navigateLobby]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const engine = new StickmanGameEngine(el, (snap) => setHud(snap), false, progress ?? undefined);
    engineRef.current = engine;
    let active = true;
    setInitError(null);
    void engine.init().catch((err) => {
      const msg = err instanceof Error ? err.message : String(err ?? '');
      const isStaleDynamicChunk =
        /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
          msg
        );
      if (isStaleDynamicChunk && typeof window !== 'undefined') {
        const key = 'stickman_stale_chunk_reload_ts';
        const last = Number(window.sessionStorage.getItem(key) ?? '0');
        const now = Date.now();
        if (!Number.isFinite(last) || now - last > 15_000) {
          window.sessionStorage.setItem(key, String(now));
          window.location.reload();
          return;
        }
      }
      console.error('StickmanGameEngine init failed:', err);
      if (active) {
        setInitError(err instanceof Error ? err.message : 'Không thể khởi tạo đồ họa trò chơi.');
      }
    });

    return () => {
      active = false;
      engine.destroy();
      engineRef.current = null;
    };
  }, [progress]);

  useEffect(() => {
    if (hud.combo > 0 && comboRef.current) {
      gsap.fromTo(
        comboRef.current,
        { scale: 1.42, x: 14, rotation: -3 },
        { scale: 1, x: 0, rotation: 0, duration: 0.28, ease: 'back.out(2.2)' }
      );
    }
  }, [hud.combo]);

  useEffect(() => {
    if (!hud.lastEvent || hud.lastEvent.id === lastEventIdRef.current) return;
    lastEventIdRef.current = hud.lastEvent.id;
    setBannerText(hud.lastEvent.label);

    if (bannerRef.current) {
      gsap.killTweensOf(bannerRef.current);
      const tl = gsap.timeline();
      tl.fromTo(
        bannerRef.current,
        { opacity: 0, scale: 1.55, y: 18 },
        { opacity: 1, scale: 1, y: 0, duration: 0.24, ease: 'power3.out' }
      ).to(bannerRef.current, {
        opacity: 0,
        y: -26,
        scale: 0.94,
        duration: 0.42,
        delay: 0.72,
        ease: 'power2.in',
      });
    }
  }, [hud.lastEvent]);

  return {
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
  };
}
