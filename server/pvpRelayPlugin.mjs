import crypto from 'node:crypto';
import os from 'node:os';

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DRAFT_SECONDS = 25;
const BAN_SECONDS = 20;
const REVEAL_MS = 2300;
const ROOM_IDLE_TTL_MS = 1000 * 60 * 30;
const PVP_MAP_POOL = [
  'crimson_moon', 'sakura_ruins', 'thunder_citadel', 'obsidian_foundry', 'astral_void_spire',
  'map6', 'map7', 'map8', 'map9', 'map10', 'map11', 'map12',
];
function resolveRelayMap(selection) {
  if (selection === 'random') {
    return PVP_MAP_POOL[Math.floor(Math.random() * PVP_MAP_POOL.length)];
  }
  return PVP_MAP_POOL.includes(selection) ? selection : 'crimson_moon';
}
function collectRelayBans(p1Ban, p2Ban) {
  const out = [];
  if (p1Ban && !out.includes(p1Ban)) out.push(p1Ban);
  if (p2Ban && !out.includes(p2Ban)) out.push(p2Ban);
  return out.slice(0, 2);
}

/**
 * Minimal, rock-solid RFC 6455 WebSocket wrapper over raw Node net.Socket
 * with TCP_NODELAY enabled for sub-millisecond LAN PvP packet delivery.
 */
class RawWsClient {
  constructor(socket) {
    this.socket = socket;
    this.id = crypto.randomBytes(6).toString('hex');
    this.open = true;
    this.buffer = Buffer.alloc(0);
    this.roomId = null;
    this.slot = null;
    this.onMessage = null;
    this.onClose = null;

    socket.setNoDelay(true);
    socket.setKeepAlive(true, 15000);

    socket.on('data', (chunk) => this._handleData(chunk));
    socket.on('close', () => this._cleanup());
    socket.on('end', () => this._cleanup());
    socket.on('error', () => this._cleanup());
  }

  _cleanup() {
    if (!this.open) return;
    this.open = false;
    try {
      this.socket.destroy();
    } catch {
      // ignore
    }
    if (this.onClose) this.onClose();
  }

  _handleData(chunk) {
    if (!this.open) return;
    this.buffer = this.buffer.length === 0 ? chunk : Buffer.concat([this.buffer, chunk]);

    while (this.buffer.length >= 2) {
      const b0 = this.buffer[0];
      const b1 = this.buffer[1];
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (this.buffer.length < 4) return;
        payloadLen = this.buffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (this.buffer.length < 10) return;
        const hi = this.buffer.readUInt32BE(2);
        const lo = this.buffer.readUInt32BE(6);
        payloadLen = hi * 0x100000000 + lo;
        offset = 10;
      }

      const maskLen = masked ? 4 : 0;
      const frameLen = offset + maskLen + payloadLen;
      if (this.buffer.length < frameLen) return;

      if (payloadLen > 1024 * 512) {
        this.close();
        return;
      }

      let payload;
      if (masked) {
        const mask = this.buffer.subarray(offset, offset + 4);
        payload = Buffer.allocUnsafe(payloadLen);
        const start = offset + 4;
        for (let i = 0; i < payloadLen; i++) {
          payload[i] = this.buffer[start + i] ^ mask[i & 3];
        }
      } else {
        payload = this.buffer.subarray(offset, offset + payloadLen);
      }

      this.buffer = this.buffer.subarray(frameLen);

      if (opcode === 0x8) {
        // Close
        this.close();
        return;
      }
      if (opcode === 0x9) {
        // Ping -> Pong
        this._sendFrame(0x0a, payload);
        continue;
      }
      if (opcode === 0x0a) {
        // Pong
        continue;
      }
      if (opcode === 0x1 || opcode === 0x2) {
        if (this.onMessage) {
          try {
            const parsed = JSON.parse(payload.toString('utf8'));
            this.onMessage(parsed);
          } catch {
            // ignore malformed JSON
          }
        }
      }
    }
  }

  _sendFrame(opcode, dataBuf) {
    if (!this.open || this.socket.destroyed) return;
    const len = dataBuf.length;
    let header;
    if (len < 126) {
      header = Buffer.allocUnsafe(2);
      header[0] = 0x80 | opcode;
      header[1] = len;
    } else if (len < 65536) {
      header = Buffer.allocUnsafe(4);
      header[0] = 0x80 | opcode;
      header[1] = 126;
      header.writeUInt16BE(len, 2);
    } else {
      header = Buffer.allocUnsafe(10);
      header[0] = 0x80 | opcode;
      header[1] = 127;
      header.writeUInt32BE(Math.floor(len / 0x100000000), 2);
      header.writeUInt32BE(len >>> 0, 6);
    }
    try {
      this.socket.write(Buffer.concat([header, dataBuf]));
    } catch {
      this._cleanup();
    }
  }

  send(obj) {
    if (!this.open) return;
    const buf = Buffer.from(JSON.stringify(obj), 'utf8');
    this._sendFrame(0x1, buf);
  }

  close() {
    if (!this.open) return;
    try {
      this._sendFrame(0x8, Buffer.alloc(0));
    } catch {
      // ignore
    }
    this._cleanup();
  }
}

function getLanIps() {
  const ifaces = os.networkInterfaces();
  const ips = [];
  for (const list of Object.values(ifaces)) {
    if (!list) continue;
    for (const info of list) {
      if (info.family === 'IPv4' && !info.internal) {
        ips.push(info.address);
      }
    }
  }
  return ips;
}

function sanitizeName(raw, fallback) {
  const cleaned = String(raw ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
  return cleaned || fallback;
}

class PvpRoomHub {
  constructor() {
    /** @type {Map<string, any>} */
    this.rooms = new Map();
    setInterval(() => this._sweepIdleRooms(), 60_000).unref?.();
  }

  _sweepIdleRooms() {
    const now = Date.now();
    for (const [id, room] of this.rooms) {
      if (now - room.updatedAt > ROOM_IDLE_TTL_MS && !room.p1 && !room.p2) {
        this._clearRoomTimers(room);
        this.rooms.delete(id);
      }
    }
  }

  _clearRoomTimers(room) {
    if (room.draftTimer) {
      clearInterval(room.draftTimer);
      room.draftTimer = null;
    }
    if (room.revealTimer) {
      clearTimeout(room.revealTimer);
      room.revealTimer = null;
    }
  }

  _genRoomId() {
    for (let attempt = 0; attempt < 30; attempt++) {
      let code = '';
      for (let i = 0; i < 4; i++) {
        code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return crypto.randomBytes(2).toString('hex').toUpperCase();
  }

  getPublicOpenRooms() {
    const out = [];
    for (const room of this.rooms.values()) {
      if (room.phase === 'waiting' && room.p1 && !room.p2) {
        out.push({
          roomId: room.id,
          hostName: room.p1.name,
          arenaTheme: room.arenaTheme,
          bestOf: room.bestOf,
          teamMode: room.teamMode || '1v1',
          createdAt: room.createdAt,
        });
      }
    }
    return out;
  }

  attachClient(client) {
    client.onMessage = (msg) => this._handleMessage(client, msg);
    client.onClose = () => this._handleDisconnect(client);
    client.send({ type: 'welcome', clientId: client.id });
  }

  _buildRoomViewFor(room, viewerSlot) {
    const me = viewerSlot === 'p1' ? room.p1 : room.p2;
    const opp = viewerSlot === 'p1' ? room.p2 : room.p1;
    const revealOpponentHero = room.phase === 'reveal' || room.phase === 'playing';

    return {
      type: 'room_update',
      room: {
        roomId: room.id,
        phase: room.phase,
        arenaTheme: room.arenaTheme,
        bestOf: room.bestOf,
        teamMode: room.teamMode || '1v1',
        maxBans: room.maxBans ?? 2,
        draftStage: room.draftStage || 'pick',
        bannedHeroes: Array.isArray(room.bannedHeroes) ? room.bannedHeroes : [],
        draftSecondsLeft: room.draftSecondsLeft,
        mySlot: viewerSlot,
        me: me
          ? {
              name: me.name,
              heroId: me.heroId,
              partnerHeroId: me.partnerHeroId ?? null,
              bannedHeroId: me.bannedHeroId ?? null,
              banLocked: Boolean(me.banLocked),
              locked: me.locked,
              connected: true,
            }
          : null,
        opponent: opp
          ? {
              name: opp.name,
              // STRICT BLIND PICK: NEVER leak opponent's heroId or partnerHeroId until BOTH players lock in!
              heroId: revealOpponentHero ? opp.heroId : null,
              partnerHeroId: revealOpponentHero ? opp.partnerHeroId ?? null : null,
              bannedHeroId: opp.banLocked ? opp.bannedHeroId ?? null : null,
              banLocked: Boolean(opp.banLocked),
              hasPicked: Boolean(opp.heroId),
              locked: opp.locked,
              connected: true,
            }
          : null,
      },
    };
  }

  _broadcastRoom(room) {
    room.updatedAt = Date.now();
    if (room.p1?.client?.open) {
      room.p1.client.send(this._buildRoomViewFor(room, 'p1'));
    }
    if (room.p2?.client?.open) {
      room.p2.client.send(this._buildRoomViewFor(room, 'p2'));
    }
  }

  _startDraft(room) {
    this._clearRoomTimers(room);
    room.phase = 'draft';
    room.maxBans = room.maxBans === 0 ? 0 : 2;
    room.draftStage = room.maxBans > 0 ? 'ban' : 'pick';
    room.bannedHeroes = [];
    room.draftSecondsLeft = room.draftStage === 'ban' ? BAN_SECONDS : DRAFT_SECONDS;
    if (room.p1) {
      room.p1.locked = false;
      room.p1.banLocked = false;
      room.p1.bannedHeroId = null;
      room.p1.heroId = room.p1.heroId || 'ronin';
    }
    if (room.p2) {
      room.p2.locked = false;
      room.p2.banLocked = false;
      room.p2.bannedHeroId = null;
      room.p2.heroId = room.p2.heroId || 'denrai';
    }
    this._broadcastRoom(room);

    room.draftTimer = setInterval(() => {
      if (room.phase !== 'draft') {
        this._clearRoomTimers(room);
        return;
      }
      room.draftSecondsLeft = Math.max(0, room.draftSecondsLeft - 1);
      if (room.draftSecondsLeft <= 0) {
        if (room.draftStage === 'ban') {
          if (room.p1) room.p1.banLocked = true;
          if (room.p2) room.p2.banLocked = true;
          room.bannedHeroes = collectRelayBans(room.p1?.bannedHeroId, room.p2?.bannedHeroId);
          room.draftStage = 'pick';
          room.draftSecondsLeft = DRAFT_SECONDS;
          this._broadcastRoom(room);
          return;
        }
        // Auto-lock both players if time expires
        if (room.p1 && !room.p1.locked) {
          room.p1.heroId = room.p1.heroId || 'ronin';
          room.p1.locked = true;
        }
        if (room.p2 && !room.p2.locked) {
          room.p2.heroId = room.p2.heroId || 'denrai';
          room.p2.locked = true;
        }
        this._triggerRevealIfReady(room);
      } else {
        this._broadcastRoom(room);
      }
    }, 1000);
  }

  _triggerRevealIfReady(room) {
    if (room.phase !== 'draft') return;
    if (!room.p1 || !room.p2) return;
    if (!room.p1.locked || !room.p2.locked) {
      this._broadcastRoom(room);
      return;
    }

    this._clearRoomTimers(room);
    room.phase = 'reveal';
    this._broadcastRoom(room);

    room.revealTimer = setTimeout(() => {
      if (room.phase !== 'reveal' || !room.p1 || !room.p2) return;
      room.phase = 'playing';
      this._broadcastRoom(room);

      const startPayload = {
        type: 'match_start',
        matchId: crypto.randomUUID(),
        roomId: room.id,
        arenaTheme: resolveRelayMap(room.arenaTheme),
        bestOf: room.bestOf,
        teamMode: room.teamMode || '1v1',
        bannedHeroes: Array.isArray(room.bannedHeroes) ? room.bannedHeroes : [],
        p1: {
          name: room.p1.name,
          heroId: room.p1.heroId,
          partnerHeroId: room.teamMode === '2v2' ? room.p1.partnerHeroId || 'pilera' : null,
          loadout: room.p1.loadout ?? null,
        },
        p2: {
          name: room.p2.name,
          heroId: room.p2.heroId,
          partnerHeroId: room.teamMode === '2v2' ? room.p2.partnerHeroId || 'lortencha' : null,
          loadout: room.p2.loadout ?? null,
        },
      };
      room.p1.client.send({ ...startPayload, mySlot: 'p1' });
      room.p2.client.send({ ...startPayload, mySlot: 'p2' });
    }, REVEAL_MS);
  }

  _getPeerClient(client) {
    if (!client.roomId) return null;
    const room = this.rooms.get(client.roomId);
    if (!room) return null;
    return client.slot === 'p1' ? room.p2?.client ?? null : room.p1?.client ?? null;
  }

  _leaveCurrentRoom(client, notifyPeer = true) {
    if (!client.roomId) return;
    const room = this.rooms.get(client.roomId);
    const prevSlot = client.slot;
    client.roomId = null;
    client.slot = null;
    if (!room) return;

    if (prevSlot === 'p1') room.p1 = null;
    if (prevSlot === 'p2') room.p2 = null;

    this._clearRoomTimers(room);

    const remaining = room.p1 || room.p2;
    if (!remaining) {
      this.rooms.delete(room.id);
      return;
    }

    // Promote remaining player to p1 host and return room to waiting state
    if (room.p2 && !room.p1) {
      room.p1 = room.p2;
      room.p2 = null;
      room.p1.client.slot = 'p1';
    }
    room.phase = 'waiting';
    if (room.p1) {
      room.p1.locked = false;
    }
    if (notifyPeer && room.p1?.client?.open) {
      room.p1.client.send({
        type: 'peer_left',
        message: 'Đối thủ đã rời phòng. Bạn đang giữ phòng và chờ người chơi mới.',
      });
      this._broadcastRoom(room);
    }
  }

  _handleDisconnect(client) {
    this._leaveCurrentRoom(client, true);
  }

  _handleMessage(client, msg) {
    if (!msg || typeof msg.type !== 'string') return;

    switch (msg.type) {
      case 'ping': {
        client.send({ type: 'pong', t: msg.t ?? Date.now() });
        return;
      }

      case 'create_room': {
        this._leaveCurrentRoom(client, true);
        const roomId = this._genRoomId();
        const playerName = sanitizeName(msg.playerName, 'Player 1');
        const arenaTheme = msg.arenaTheme || 'crimson_moon';
        const bestOf = [1, 3, 5].includes(msg.bestOf) ? msg.bestOf : 3;
        const teamMode = msg.teamMode === '2v2' ? '2v2' : '1v1';
        const maxBans = msg.maxBans === 0 ? 0 : 2;
        const room = {
          id: roomId,
          phase: 'waiting',
          arenaTheme,
          bestOf,
          teamMode,
          maxBans,
          draftStage: maxBans > 0 ? 'ban' : 'pick',
          bannedHeroes: [],
          draftSecondsLeft: maxBans > 0 ? BAN_SECONDS : DRAFT_SECONDS,
          draftTimer: null,
          revealTimer: null,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          p1: {
            client,
            name: playerName,
            heroId: msg.heroId || 'ronin',
            partnerHeroId: typeof msg.partnerHeroId === 'string' ? msg.partnerHeroId : null,
            bannedHeroId: null,
            banLocked: false,
            loadout: msg.loadout ?? null,
            locked: false,
          },
          p2: null,
        };
        this.rooms.set(roomId, room);
        client.roomId = roomId;
        client.slot = 'p1';
        this._broadcastRoom(room);
        return;
      }

      case 'join_room': {
        const roomId = String(msg.roomId ?? '')
          .trim()
          .toUpperCase();
        const room = this.rooms.get(roomId);
        if (!room) {
          client.send({ type: 'room_error', message: `Không tìm thấy phòng "${roomId}". Kiểm tra lại mã ID!` });
          return;
        }
        if (room.p1 && room.p2) {
          client.send({ type: 'room_error', message: `Phòng ${roomId} đã đủ 2 người chơi!` });
          return;
        }
        this._leaveCurrentRoom(client, true);
        const playerName = sanitizeName(msg.playerName, 'Player 2');
        const slot = room.p1 ? 'p2' : 'p1';
        room[slot] = {
          client,
          name: playerName,
          heroId: msg.heroId || 'denrai',
          partnerHeroId: typeof msg.partnerHeroId === 'string' ? msg.partnerHeroId : null,
          bannedHeroId: null,
          banLocked: false,
          loadout: msg.loadout ?? null,
          locked: false,
        };
        client.roomId = roomId;
        client.slot = slot;

        // Immediately enter Mini-LoL Fast Blind Pick Draft!
        this._startDraft(room);
        return;
      }

      case 'leave_room': {
        this._leaveCurrentRoom(client, true);
        client.send({ type: 'left_room' });
        return;
      }

      case 'update_room_config': {
        if (!client.roomId || client.slot !== 'p1') return;
        const room = this.rooms.get(client.roomId);
        if (!room || room.phase === 'playing') return;
        if (msg.arenaTheme) room.arenaTheme = msg.arenaTheme;
        if ([1, 3, 5].includes(msg.bestOf)) room.bestOf = msg.bestOf;
        if (msg.teamMode === '1v1' || msg.teamMode === '2v2') room.teamMode = msg.teamMode;
        if (msg.maxBans === 0 || msg.maxBans === 2) room.maxBans = msg.maxBans;
        this._broadcastRoom(room);
        return;
      }

      case 'draft_ban': {
        if (!client.roomId) return;
        const room = this.rooms.get(client.roomId);
        if (!room || room.phase !== 'draft' || room.draftStage !== 'ban') return;
        const player = room[client.slot];
        if (!player || player.banLocked) return;
        player.bannedHeroId = typeof msg.heroId === 'string' && msg.heroId ? msg.heroId : null;
        player.banLocked = true;
        room.bannedHeroes = collectRelayBans(
          room.p1?.banLocked ? room.p1.bannedHeroId : null,
          room.p2?.banLocked ? room.p2.bannedHeroId : null
        );
        if (room.p1?.banLocked && room.p2?.banLocked) {
          room.draftStage = 'pick';
          room.draftSecondsLeft = DRAFT_SECONDS;
        }
        this._broadcastRoom(room);
        return;
      }

      case 'draft_select': {
        if (!client.roomId) return;
        const room = this.rooms.get(client.roomId);
        if (!room || room.phase !== 'draft') return;
        const player = room[client.slot];
        if (!player || player.locked) return;
        const bans = Array.isArray(room.bannedHeroes) ? room.bannedHeroes : [];
        if (typeof msg.heroId === 'string' && !bans.includes(msg.heroId)) {
          player.heroId = msg.heroId;
        }
        if (typeof msg.partnerHeroId === 'string' || msg.partnerHeroId === null) {
          if (!msg.partnerHeroId || !bans.includes(msg.partnerHeroId)) {
            player.partnerHeroId = msg.partnerHeroId;
          }
        }
        if (msg.loadout !== undefined) {
          player.loadout = msg.loadout;
        }
        // Broadcast updates ONLY my own heroId to me, and keeps opponent blind!
        this._broadcastRoom(room);
        return;
      }

      case 'draft_lock': {
        if (!client.roomId) return;
        const room = this.rooms.get(client.roomId);
        if (!room || room.phase !== 'draft') return;
        const player = room[client.slot];
        if (!player) return;
        const bans = Array.isArray(room.bannedHeroes) ? room.bannedHeroes : [];
        const reqHero = typeof msg.heroId === 'string' ? msg.heroId : player.heroId;
        const reqPartner =
          typeof msg.partnerHeroId === 'string' || msg.partnerHeroId === null
            ? msg.partnerHeroId
            : player.partnerHeroId;
        if (bans.includes(reqHero) || (room.teamMode === '2v2' && reqPartner && bans.includes(reqPartner))) {
          client.send({ type: 'room_error', message: 'Không thể chọn tướng đang bị cấm (khóa)!' });
          return;
        }
        player.heroId = reqHero;
        player.partnerHeroId = reqPartner;
        if (msg.loadout !== undefined) {
          player.loadout = msg.loadout;
        }
        player.locked = true;
        this._triggerRevealIfReady(room);
        return;
      }

      case 'request_redraft': {
        if (!client.roomId) return;
        const room = this.rooms.get(client.roomId);
        if (!room || !room.p1 || !room.p2) return;
        this._startDraft(room);
        return;
      }

      case 'wait_in_room': {
        const room = this.rooms.get(client.roomId);
        if (!room || room.phase !== 'playing') return;
        room.phase = 'waiting';
        this._broadcastRoom(room);
        return;
      }

      case 'request_rematch': {
        if (!client.roomId) return;
        const room = this.rooms.get(client.roomId);
        if (!room || !room.p1 || !room.p2 || !['playing', 'waiting'].includes(room.phase)) return;
        room.phase = 'playing';
        this._broadcastRoom(room);
        const startPayload = {
          type: 'match_start',
          matchId: crypto.randomUUID(),
          roomId: room.id,
          arenaTheme: resolveRelayMap(room.arenaTheme),
          bestOf: room.bestOf,
          teamMode: room.teamMode || '1v1',
          bannedHeroes: Array.isArray(room.bannedHeroes) ? room.bannedHeroes : [],
          p1: {
            name: room.p1.name,
            heroId: room.p1.heroId,
            partnerHeroId: room.teamMode === '2v2' ? room.p1.partnerHeroId || 'pilera' : null,
            loadout: room.p1.loadout ?? null,
          },
          p2: {
            name: room.p2.name,
            heroId: room.p2.heroId,
            partnerHeroId: room.teamMode === '2v2' ? room.p2.partnerHeroId || 'lortencha' : null,
            loadout: room.p2.loadout ?? null,
          },
        };
        room.p1.client.send({ ...startPayload, mySlot: 'p1' });
        room.p2.client.send({ ...startPayload, mySlot: 'p2' });
        return;
      }

      case 'pvp_input':
      case 'pvp_frame':
      case 'pvp_pause': {
        const room = this.rooms.get(client.roomId);
        const sender = msg.type === 'pvp_pause' ? client.slot : msg.type === 'pvp_frame' ? 'p1' : 'p2';
        if (room?.phase !== 'playing' || room[sender]?.client !== client) return;
        const peer = this._getPeerClient(client);
        if (peer && peer.open) {
          peer.send(msg);
        }
        return;
      }

      default:
        return;
    }
  }
}

const DEFAULT_COOP_CONFIG = {
  mode: 'campaign',
  mapId: 'crimson_moon',
  stage: 1,
  difficulty: 'NORMAL',
};

function sanitizeCoopConfig(raw) {
  const allowedModes = new Set(['campaign', 'expansion', 'expedition', 'survival', 'boss_rush']);
  const mode = allowedModes.has(raw?.mode) ? raw.mode : DEFAULT_COOP_CONFIG.mode;
  const mapId = String(raw?.mapId ?? DEFAULT_COOP_CONFIG.mapId).slice(0, 40) || 'crimson_moon';
  const stage = Math.max(1, Math.min(20, Math.floor(Number(raw?.stage) || 1)));
  const difficulty = raw?.difficulty === 'HARDCORE' ? 'HARDCORE' : 'NORMAL';
  return { mode, mapId, stage, difficulty };
}

function sanitizeCoopProfile(raw, fallbackName) {
  return {
    name: sanitizeName(raw?.name, fallbackName),
    heroId: String(raw?.heroId ?? 'kazetsu').slice(0, 32) || 'kazetsu',
    heroLevel: Math.max(1, Math.min(5, Math.floor(Number(raw?.heroLevel) || 1))),
    circuitPoints: Math.max(0, Math.min(15, Math.floor(Number(raw?.circuitPoints) || 0))),
    loadoutSummary: raw?.loadoutSummary ? String(raw.loadoutSummary).slice(0, 80) : undefined,
  };
}

/**
 * Dedicated LAN Co-op Presence, Invite & 2-Player Party Router (/ws/coop).
 * Kept completely isolated from PvpRoomHub (/ws/pvp).
 */
export class CoopPartyHub {
  constructor() {
    this.clients = new Map(); // clientId -> { client, profile, partyId }
    this.parties = new Map(); // partyId -> { id, host, guest, config, phase, lastLaunchId }
    this.invites = new Map(); // inviteId -> { inviteId, fromClientId, toClientId, createdAt }
  }

  getOnlineCount() {
    return this.clients.size;
  }

  getOpenPartyCount() {
    let n = 0;
    for (const p of this.parties.values()) {
      if (!p.guest) n++;
    }
    return n;
  }

  attachClient(client) {
    const entry = {
      client,
      profile: sanitizeCoopProfile({}, `Chiến Binh ${client.id.slice(0, 3).toUpperCase()}`),
      partyId: null,
    };
    this.clients.set(client.id, entry);
    client.onMessage = (msg) => this._handleMessage(client, msg);
    client.onClose = () => this._handleDisconnect(client);
    client.send({ type: 'coop_welcome', clientId: client.id });
    this._broadcastPresence();
  }

  _serializePresence() {
    const list = [];
    for (const [clientId, entry] of this.clients.entries()) {
      list.push({
        clientId,
        name: entry.profile.name,
        heroId: entry.profile.heroId,
        heroLevel: entry.profile.heroLevel,
        circuitPoints: entry.profile.circuitPoints,
        status: entry.partyId ? 'in_party' : 'idle',
        partyId: entry.partyId,
      });
    }
    return list;
  }

  _broadcastPresence() {
    const payload = { type: 'coop_presence_list', players: this._serializePresence() };
    for (const entry of this.clients.values()) {
      if (entry.client.open) entry.client.send(payload);
    }
  }

  _serializeParty(party) {
    return {
      id: party.id,
      host: party.host,
      guest: party.guest,
      config: party.config,
      phase: party.phase,
      lastLaunchId: party.lastLaunchId,
    };
  }

  _broadcastParty(party) {
    const msg = { type: 'coop_party_update', party: this._serializeParty(party) };
    const hostEntry = this.clients.get(party.host.clientId);
    if (hostEntry?.client.open) hostEntry.client.send(msg);
    if (party.guest) {
      const guestEntry = this.clients.get(party.guest.clientId);
      if (guestEntry?.client.open) guestEntry.client.send(msg);
    }
  }

  _syncMemberProfile(party, clientId, profile) {
    const member = party.host.clientId === clientId ? party.host : party.guest?.clientId === clientId ? party.guest : null;
    if (!member) return;
    member.name = profile.name;
    member.heroId = profile.heroId;
    member.heroLevel = profile.heroLevel;
    member.circuitPoints = profile.circuitPoints;
    member.loadoutSummary = profile.loadoutSummary;
  }

  _leaveCurrentParty(clientId, reasonText) {
    const entry = this.clients.get(clientId);
    if (!entry || !entry.partyId) return;
    const party = this.parties.get(entry.partyId);
    entry.partyId = null;
    if (!party) return;

    const peerId = party.host.clientId === clientId ? party.guest?.clientId : party.host.clientId;
    this.parties.delete(party.id);
    if (peerId) {
      const peerEntry = this.clients.get(peerId);
      if (peerEntry) {
        peerEntry.partyId = null;
        if (peerEntry.client.open) {
          peerEntry.client.send({ type: 'coop_party_update', party: null });
          peerEntry.client.send({
            type: 'coop_peer_left',
            message: reasonText || 'Đồng đội đã rời tổ đội.',
          });
        }
      }
    }
    if (entry.client.open) {
      entry.client.send({ type: 'coop_party_update', party: null });
    }
  }

  _handleDisconnect(client) {
    for (const [id, inv] of this.invites.entries()) {
      if (inv.fromClientId === client.id || inv.toClientId === client.id) {
        this.invites.delete(id);
      }
    }
    this._leaveCurrentParty(client.id, 'Đồng đội đã ngắt kết nối LAN.');
    this.clients.delete(client.id);
    this._broadcastPresence();
  }

  _handleMessage(client, msg) {
    if (!msg || typeof msg !== 'object') return;
    const entry = this.clients.get(client.id);
    if (!entry) return;

    switch (msg.type) {
      case 'coop_ping': {
        client.send({ type: 'coop_pong', t: msg.t });
        return;
      }
      case 'coop_register':
      case 'coop_update_profile': {
        entry.profile = sanitizeCoopProfile(msg.profile, entry.profile.name);
        if (entry.partyId) {
          const party = this.parties.get(entry.partyId);
          if (party) {
            this._syncMemberProfile(party, client.id, entry.profile);
            this._broadcastParty(party);
          }
        }
        this._broadcastPresence();
        return;
      }
      case 'coop_invite': {
        const targetId = String(msg.targetClientId ?? '');
        if (!targetId || targetId === client.id) {
          client.send({ type: 'coop_error', message: 'Không thể tự mời chính mình.' });
          return;
        }
        const target = this.clients.get(targetId);
        if (!target || !target.client.open) {
          client.send({ type: 'coop_error', message: 'Người chơi không còn trực tuyến.' });
          return;
        }
        if (target.partyId) {
          client.send({ type: 'coop_error', message: 'Người chơi này đã ở trong tổ đội khác.' });
          return;
        }
        if (entry.partyId) {
          client.send({ type: 'coop_error', message: 'Bạn đang ở trong tổ đội khác.' });
          return;
        }
        const inviteId = crypto.randomBytes(6).toString('hex');
        const invite = {
          inviteId,
          fromClientId: client.id,
          toClientId: targetId,
          createdAt: Date.now(),
        };
        this.invites.set(inviteId, invite);
        target.client.send({
          type: 'coop_invite_received',
          invite: {
            inviteId,
            fromClientId: client.id,
            fromName: entry.profile.name,
            fromHeroId: entry.profile.heroId,
            fromCircuitPoints: entry.profile.circuitPoints,
            createdAt: invite.createdAt,
          },
        });
        client.send({ type: 'coop_invite_sent', inviteId, targetName: target.profile.name });
        return;
      }
      case 'coop_invite_response': {
        const inviteId = String(msg.inviteId ?? '');
        const invite = this.invites.get(inviteId);
        if (!invite || invite.toClientId !== client.id) {
          client.send({ type: 'coop_error', message: 'Lời mời không còn hiệu lực.' });
          return;
        }
        this.invites.delete(inviteId);
        const inviter = this.clients.get(invite.fromClientId);
        if (!inviter || !inviter.client.open) {
          client.send({ type: 'coop_error', message: 'Người mời đã rời khỏi phòng chờ.' });
          return;
        }
        if (!msg.accept) {
          inviter.client.send({
            type: 'coop_invite_declined',
            name: entry.profile.name,
          });
          return;
        }
        if (inviter.partyId || entry.partyId) {
          client.send({ type: 'coop_error', message: 'Một trong hai người đã vào tổ đội khác.' });
          return;
        }
        const partyId = crypto.randomBytes(4).toString('hex').toUpperCase();
        const party = {
          id: partyId,
          host: { clientId: inviter.client.id, role: 'host', ...inviter.profile, ready: false },
          guest: { clientId: client.id, role: 'guest', ...entry.profile, ready: false },
          config: sanitizeCoopConfig(DEFAULT_COOP_CONFIG),
          phase: 'forming',
          lastLaunchId: null,
        };
        this.parties.set(partyId, party);
        inviter.partyId = partyId;
        entry.partyId = partyId;
        this._broadcastParty(party);
        this._broadcastPresence();
        return;
      }
      case 'coop_set_config': {
        const party = entry.partyId ? this.parties.get(entry.partyId) : null;
        if (!party || party.host.clientId !== client.id) {
          client.send({ type: 'coop_error', message: 'Chỉ Chủ đội mới đổi được cấu hình ải.' });
          return;
        }
        party.config = sanitizeCoopConfig(msg.config);
        party.host.ready = false;
        if (party.guest) party.guest.ready = false;
        party.phase = 'forming';
        this._broadcastParty(party);
        return;
      }
      case 'coop_toggle_ready': {
        const party = entry.partyId ? this.parties.get(entry.partyId) : null;
        if (!party) return;
        const member =
          party.host.clientId === client.id
            ? party.host
            : party.guest?.clientId === client.id
            ? party.guest
            : null;
        if (!member) return;
        member.ready = Boolean(msg.ready);
        party.phase = party.guest && party.host.ready && party.guest.ready ? 'ready' : 'forming';
        this._broadcastParty(party);
        return;
      }
      case 'coop_launch_request': {
        const party = entry.partyId ? this.parties.get(entry.partyId) : null;
        if (!party || party.host.clientId !== client.id) {
          client.send({ type: 'coop_error', message: 'Chỉ Chủ đội mới có thể phát lệnh xuất trận.' });
          return;
        }
        if (!party.guest || !party.host.ready || !party.guest.ready) {
          client.send({ type: 'coop_error', message: 'Cần đủ 2 người và cả 2 đều đã Sẵn sàng!' });
          return;
        }
        const sessionId = crypto.randomUUID();
        const seed = 100000 + crypto.randomInt(0, 899999);
        party.phase = 'launched';
        party.lastLaunchId = sessionId;
        const payload = {
          type: 'coop_launch',
          payload: {
            partyId: party.id,
            sessionId,
            seed,
            config: party.config,
            host: party.host,
            guest: party.guest,
          },
        };
        const hostEntry = this.clients.get(party.host.clientId);
        const guestEntry = this.clients.get(party.guest.clientId);
        if (hostEntry?.client.open) hostEntry.client.send(payload);
        if (guestEntry?.client.open) guestEntry.client.send(payload);
        this._broadcastParty(party);
        return;
      }
      case 'coop_guest_state': {
        const party = entry.partyId ? this.parties.get(entry.partyId) : null;
        if (!party || party.phase !== 'launched' || party.guest?.clientId !== client.id) return;
        const hostEntry = this.clients.get(party.host.clientId);
        if (hostEntry?.client.open) {
          hostEntry.client.send({ ...msg, fromClientId: client.id });
        }
        return;
      }
      case 'coop_host_snapshot': {
        const party = entry.partyId ? this.parties.get(entry.partyId) : null;
        if (!party || party.phase !== 'launched' || party.host.clientId !== client.id || !party.guest) return;
        const guestEntry = this.clients.get(party.guest.clientId);
        if (guestEntry?.client.open) {
          guestEntry.client.send(msg);
        }
        return;
      }
      case 'coop_combat_end': {
        const party = entry.partyId ? this.parties.get(entry.partyId) : null;
        if (!party || party.phase !== 'launched' || party.host.clientId !== client.id) return;
        party.phase = 'forming';
        party.host.ready = false;
        if (party.guest) {
          party.guest.ready = false;
          const guestEntry = this.clients.get(party.guest.clientId);
          if (guestEntry?.client.open) {
            guestEntry.client.send({ ...msg, type: 'coop_combat_end' });
          }
        }
        this._broadcastParty(party);
        return;
      }
      case 'coop_return_party': {
        const party = entry.partyId ? this.parties.get(entry.partyId) : null;
        if (!party || party.phase !== 'launched') return;
        party.phase = 'forming';
        party.host.ready = false;
        if (party.guest) party.guest.ready = false;
        const peerId = party.host.clientId === client.id ? party.guest?.clientId : party.host.clientId;
        if (peerId) {
          const peerEntry = this.clients.get(peerId);
          if (peerEntry?.client.open) {
            peerEntry.client.send({ type: 'coop_peer_returned', fromName: entry.profile.name });
          }
        }
        this._broadcastParty(party);
        return;
      }
      case 'coop_leave_party': {
        this._leaveCurrentParty(client.id, 'Đồng đội đã rời tổ đội.');
        this._broadcastPresence();
        return;
      }
      default:
        return;
    }
  }
}

export function pvpLocalRelayPlugin() {
  const hub = new PvpRoomHub();
  const coopHub = new CoopPartyHub();

  function attachToServer(httpServer, middlewares) {
    middlewares.use('/api/pvp-network', (req, res) => {
      const hostHeader = req.headers.host || 'stickman.localhost:47200';
      const portMatch = String(hostHeader).match(/:(\d+)$/);
      const port = portMatch ? Number(portMatch[1]) : 47200;
      const body = JSON.stringify({
        lanIps: getLanIps(),
        port,
        openRooms: hub.getPublicOpenRooms(),
      });
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(body);
    });

    middlewares.use('/api/coop-network', (req, res) => {
      const hostHeader = req.headers.host || 'stickman.localhost:47200';
      const portMatch = String(hostHeader).match(/:(\d+)$/);
      const port = portMatch ? Number(portMatch[1]) : 47200;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(
        JSON.stringify({
          lanIps: getLanIps(),
          port,
          onlineCount: coopHub.getOnlineCount(),
          openPartyCount: coopHub.getOpenPartyCount(),
        })
      );
    });

    if (!httpServer) return;

    httpServer.on('upgrade', (req, socket) => {
      const url = req.url || '';
      const isPvp = url.startsWith('/ws/pvp');
      const isCoop = url.startsWith('/ws/coop');
      if (!isPvp && !isCoop) return;

      const key = req.headers['sec-websocket-key'];
      if (!key) {
        socket.destroy();
        return;
      }

      const accept = crypto
        .createHash('sha1')
        .update(String(key) + WS_GUID)
        .digest('base64');

      const responseHeaders = [
        'HTTP/1.1 101 Switching Protocols',
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Accept: ${accept}`,
        '\r\n',
      ].join('\r\n');

      socket.write(responseHeaders);
      const client = new RawWsClient(socket);
      if (isCoop) {
        coopHub.attachClient(client);
      } else {
        hub.attachClient(client);
      }
    });
  }

  return {
    name: 'stickman-pvp-local-relay',
    configureServer(server) {
      attachToServer(server.httpServer, server.middlewares);
    },
    configurePreviewServer(server) {
      attachToServer(server.httpServer, server.middlewares);
    },
  };
}
