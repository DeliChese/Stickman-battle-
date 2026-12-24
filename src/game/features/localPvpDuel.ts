import type { Fighter } from '../engineTypes';
import type { FighterState } from '../types';
import type { PvpCombatPacket, PvpHitPacket, PvpRoundSyncPacket, PvpSlot } from './localPvpTypes';
import type { LocalPvpSyncController } from './localPvpSync';
import { withDuelSeed } from './duelRandom.ts';

const KEYS = ['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space',
  'ShiftLeft','ShiftRight','KeyJ','KeyK','KeyC','KeyE','KeyQ','KeyR','KeyF','Escape'];
export type DuelControl =
  | { kind: 'key'; code: string; down: boolean }
  | { kind: 'pointer'; op: 'move' | 'press' | 'release'; button: number; x: number; y: number }
  | { kind: 'move'; x: -1 | 0 | 1; y: -1 | 0 | 1 }
  | { kind: 'aim'; x: number; y: number; active: boolean }
  | { kind: 'attack' | 'jump' | 'dodge' | 'deflect' | 'eDown' | 'eUp' | 'q' | 'r' | 'f'; x?: number; y?: number };

function valid(c: DuelControl): boolean {
  if (!c) return false;
  if (c.kind === 'key') return KEYS.includes(c.code) && typeof c.down === 'boolean';
  if (c.kind === 'pointer') return ['move','press','release'].includes(c.op) &&
    (c.button === 0 || c.button === 2) && Number.isFinite(c.x) && Number.isFinite(c.y) &&
    Math.abs(c.x) < 10000 && Math.abs(c.y) < 5000;
  if (c.kind === 'move') return [-1,0,1].includes(c.x) && [-1,0,1].includes(c.y);
  if (c.kind === 'aim') return Number.isFinite(c.x + c.y) && typeof c.active === 'boolean';
  return ['attack','jump','dodge','deflect','eDown','eUp','q','r','f'].includes(c.kind)
    && (c.x === undefined || Number.isFinite(c.x)) && (c.y === undefined || Number.isFinite(c.y));
}

export interface DuelCheckpoint {
  x: number; y: number; vx: number; vy: number; facing: 1 | -1;
  hp: number; maxHp: number; shield: number; energy: number;
  state: FighterState; stateTime: number; stateDuration: number;
  stunTimer: number; invincibleTimer: number; slowTimer: number;
  attackSlowTimer?: number;
  e: number; q: number; dodge: number; attack: number;
  denraiStealthed: boolean;
  dodgeDir?: Fighter['dodgeDir'];
  dodgeStyle?: Fighter['dodgeStyle'];
  deathStyle?: Fighter['deathStyle'];
  legendaryComboStep?: number;
  ruanguangFCooldown?: number;
  ruanguangFState?: Fighter['ruanguangFState'];
  onuAmmo?: number;
  onuReloadTimer?: number;
}
export interface DuelSide {
  timeStopActive?: () => boolean;
  setTimeFrozen?: (frozen: boolean) => void;
  oceanorCarry?: () => OceanorCarry | undefined;
  receiveOceanorCarry?: (carry: OceanorCarry) => void;
  sync: LocalPvpSyncController;
  fighter: () => Fighter;
  read: () => DuelCheckpoint;
  correct: (state: DuelCheckpoint) => void;
  target: (other: Fighter, info: DuelCheckpoint) => void;
  input: (control: DuelControl) => void;
  step: (draw: boolean) => void;
  finish: () => void;
}

export interface OceanorCarry { x: number; y: number; caughtDuringDodge?: boolean }

interface Tick {
  id: number;
  controls: [PvpSlot, DuelControl][];
  hits: [PvpSlot, PvpHitPacket][];
  oceanorCarries?: [PvpSlot, OceanorCarry][];
  verdict?: PvpRoundSyncPacket;
  states?: [DuelCheckpoint, DuelCheckpoint];
}
export type DuelWire =
  | { type: 'pvp_input'; match: string; seq: number; round: number; control: DuelControl }
  | { type: 'pvp_frame'; match: string; ticks: Tick[] }
  | { type: 'pvp_pause'; match: string; paused: boolean };

// Both screens step the same two real hero controllers in P1, P2 order.
// Only P1 orders the controls, accepts collisions and issues round results.
// P2 replays confirmed ticks and corrects both bodies from each host draw.
export class LocalPvpDuel {
  private pending: Tick['controls'] = [];
  private outbound: Tick[] = [];
  private incoming: Tick[] = [];
  private tick = 0;
  private lastReceived = 0;
  private inputSeq = 0;
  private pendingAim?: DuelControl;
  private lastCheckpoint = 0;
  private seed = 0;
  private current?: Tick;
  public paused = false;
  public applying = false;
  private bufferPrimed = false;
  private readonly sides: Record<PvpSlot, DuelSide>;
  constructor(
    readonly local: PvpSlot, readonly match: string,
    p1: DuelSide, p2: DuelSide, private send: (message: DuelWire) => void,
    private readonly jitterBufferTicks = 0
  ) {
    this.sides = { p1, p2 };
    for (const ch of match) this.seed = Math.imul(31, this.seed) + ch.charCodeAt(0);
    p1.sync.replica = p2.sync.replica = local === 'p2';
  }

  private enqueue(slot: PvpSlot, control: DuelControl) {
    const tail = this.pending.at(-1);
    if (tail && tail[0] === slot && (control.kind === 'aim' && tail[1].kind === 'aim' ||
        control.kind === 'pointer' && control.op === 'move' && tail[1].kind === 'pointer' && tail[1].op === 'move')) {
      tail[1] = control;
    } else if (this.pending.length < 128) this.pending.push([slot, control]);
  }

  capture(control: DuelControl): boolean {
    if (this.applying || !valid(control)) return false;
    const release = (control.kind === 'key' && !control.down) ||
      (control.kind === 'pointer' && control.op === 'release') || control.kind === 'eUp';
    if (this.paused && !release) return true;
    if (this.local === 'p1') this.enqueue('p1', control);
    else if ((control.kind === 'pointer' && control.op === 'move') || (control.kind === 'aim' && control.active)) {
      this.pendingAim = control;
    } else {
      this.flushAim();
      this.sendInput(control);
    }
    return true;
  }

  private sendInput(control: DuelControl): void {
    this.send({ type: 'pvp_input', match: this.match, seq: ++this.inputSeq,
      round: this.sides.p2.sync.roundNumber, control });
  }

  private flushAim(): void {
    const aim = this.pendingAim;
    this.pendingAim = undefined;
    if (aim) this.sendInput(aim);
  }

  receive(packet: DuelWire) {
    if (packet.match !== this.match) return;
    if (packet.type === 'pvp_pause') {
      if (typeof packet.paused !== 'boolean') return;
      if (this.local === 'p1') this.requestPause(packet.paused);
      else this.paused = packet.paused;
      return;
    }
    if (packet.type === 'pvp_input' && this.local === 'p1') {
      if (packet.round !== this.sides.p1.sync.roundNumber || !Number.isSafeInteger(packet.seq) ||
          packet.seq <= this.inputSeq || !valid(packet.control)) return;
      this.inputSeq = packet.seq;
      this.enqueue('p2', packet.control);
    } else if (packet.type === 'pvp_frame' && this.local === 'p2') {
      for (const t of packet.ticks) {
        if (t.id <= this.lastReceived) continue;
        this.lastReceived = t.id;
        this.incoming.push(t);
      }
    }
  }

  requestPause(paused: boolean) {
    if (this.finished() || (paused && this.sides.p1.sync.matchWinnerSlot)) return;
    if (this.local === 'p1') {
      if (this.paused === paused) return;
      this.paused = paused;
    }
    this.send({ type: 'pvp_pause', match: this.match, paused });
  }

  settlePendingMatchEnd(): void {
    const verdict = this.incoming.find((tick) => tick.verdict?.action === 'match_end')?.verdict;
    if (!verdict) return;
    this.sides.p1.sync.handlePacket(verdict);
    this.sides.p2.sync.handlePacket(verdict);
  }

  // The legacy combat packets are now internal messages between fighters.
  route(sender: PvpSlot, packet: PvpCombatPacket) {
    const other = this.sides[sender === 'p1' ? 'p2' : 'p1'].sync;
    switch (packet.type) {
      case 'pvp_hit':
        if (this.local === 'p1') this.current?.hits.push([sender, packet]);
        break;
      case 'pvp_ko':
        if (this.local === 'p1' && sender === 'p2') other.handlePacket(packet);
        break;
      case 'pvp_round_sync':
        if (this.local === 'p1' && sender === 'p1' && this.current) {
          this.current.verdict = packet;
          other.handlePacket(packet);
        }
        break;
      case 'pvp_state':
        other.handlePacket(packet);
        break;
      case 'pvp_reflect':
      case 'pvp_parry':
        other.handlePacket(packet);
        break;
    }
  }

  advance(steps: number): boolean {
    if (this.finished() || steps <= 0) return false;
    if (this.local === 'p1') {
      if (this.paused) return false;
      for (let i = 0; i < steps; i++) {
        const t: Tick = { id: ++this.tick, controls: this.pending, hits: [] };
        this.pending = [];
        this.simulate(t, i === steps - 1);
        this.outbound.push(t);
        if (this.finished()) break;
      }
      const last = this.outbound[this.outbound.length - 1];
      if (last.id - this.lastCheckpoint >= 3 || this.outbound.some(tick => tick.verdict)) {
        last.states = [this.sides.p1.read(), this.sides.p2.read()];
        this.lastCheckpoint = last.id;
      }
      this.send({ type: 'pvp_frame', match: this.match, ticks: this.outbound });
      this.outbound = [];
      return true;
    } else {
      this.flushAim();
      const queued = this.incoming.length;
      if (this.jitterBufferTicks > 0 && !this.bufferPrimed) {
        if (queued < this.jitterBufferTicks) return false;
        this.bufferPrimed = true;
      }
      // Catch up on bursts without playing a whole queue in one screen refresh.
      const surplus = this.jitterBufferTicks > 0 ? Math.max(0, queued - this.jitterBufferTicks) : queued;
      const extra = Math.min(3, Math.max(0, Math.floor((surplus - 1) / 3)));
      const count = Math.min(queued, 10, steps + extra);
      for (let i = 0; i < count; i++) {
        const t = this.incoming.shift()!;
        this.tick = t.id;
        this.simulate(t, i === count - 1);
      }
      return count > 0;
    }
  }

  private finished() {
    const sync = this.sides.p1.sync;
    return sync.matchWinnerSlot && sync.roundTransitionTimer <= 0;
  }

  private simulate(t: Tick, draw: boolean) {
    withDuelSeed(this.seed ^ Math.imul(t.id, 0x9e3779b1), () => this.runTick(t, draw));
  }

  private runTick(t: Tick, draw: boolean) {
    const { p1, p2 } = this.sides;
    this.current = t;
    this.applying = true;
    try {
      p1.target(p2.fighter(), p2.read());
      p2.target(p1.fighter(), p1.read());
      this.syncTimeStop(p1, p2);
      for (const [slot, c] of t.controls) {
        this.sides[slot].input(c);
        // Q may start Time Stop before the other player's next input in this tick.
        this.syncTimeStop(p1, p2);
      }
      if (t.controls.length > 0) {
        p1.target(p2.fighter(), p2.read());
        p2.target(p1.fighter(), p1.read());
      }
      p1.step(draw);
      p2.step(draw);
      this.syncTimeStop(p1, p2);
      for (const [from, hit] of t.hits) {
        this.sides[from === 'p1' ? 'p2' : 'p1'].sync.handlePacket(hit);
      }
      if (this.local === 'p1') {
        for (const slot of ['p1', 'p2'] as const) {
          const carry = this.sides[slot].oceanorCarry?.();
          if (carry) (t.oceanorCarries ??= []).push([slot, carry]);
        }
      }
      for (const [from, carry] of t.oceanorCarries ?? []) {
        this.sides[from === 'p1' ? 'p2' : 'p1'].receiveOceanorCarry?.(carry);
      }
      if (this.local === 'p1') {
        if (p1.fighter().hp <= 0) p1.sync.notifyLocalPlayerKo();
        else if (p2.fighter().hp <= 0) p2.sync.notifyLocalPlayerKo();
      }
      const verdict = this.local === 'p2' ? t.verdict : undefined;
      if (verdict?.action === 'match_end') {
        p1.sync.handlePacket(verdict);
        p2.sync.handlePacket(verdict);
      }
      p2.sync.tickTimers(1 / 60);
      p1.sync.tickTimers(1 / 60);
      if (verdict && verdict.action !== 'match_end') {
        p1.sync.handlePacket(verdict);
        p2.sync.handlePacket(verdict);
      }
      if (t.states) {
        p1.correct(t.states[0]);
        p2.correct(t.states[1]);
      }
      p1.target(p2.fighter(), p2.read());
      p2.target(p1.fighter(), p1.read());
      p1.finish();
      p2.finish();
    } finally {
      this.current = undefined;
      this.applying = false;
    }
  }

  private syncTimeStop(p1: DuelSide, p2: DuelSide): void {
    p1.setTimeFrozen?.(Boolean(p2.timeStopActive?.()));
    p2.setTimeFrozen?.(Boolean(p1.timeStopActive?.()));
  }
}
