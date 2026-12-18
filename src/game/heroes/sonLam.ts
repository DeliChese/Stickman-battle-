import type { FighterState, HeroStatusPill, Vec2 } from '../types';
import type { SonLamId } from './sonLamAttacks';
import { segmentDistance, segmentHitsHead, type HeadHurtbox } from '../features/hurtboxes.ts';
import { ACHIKO_E, ACHIKO_Q, achikoAim } from './achiko.ts';
import { AODAWA_E, AODAWA_Q, aodawaRidgeSteps, aodawaStoneHeight, type AodawaRidge } from './aodawa.ts';
import { FUTUGO_BALANCE } from './futugoBalance.ts';

const BOSS_MARK_SCALE = 0.7;
const BRAMBLE_HP = FUTUGO_BALANCE.brambleHp;
const SPIRIT_HP = 62;
const MARK_TIME = 5;

export interface SonLamTarget extends Vec2 {
  id: number;
  isBoss: boolean;
  invincibleTimer: number;
  head?: HeadHurtbox;
}

export interface SonLamShotPath {
  from: Vec2;
  to: Vec2;
}

export type SonLamFx =
  | { shape: 'seed' | 'arrow' | 'piercingArrow' | 'hawkDive' | 'wolf' | 'owl' | 'hawk' | 'seedMark' | 'huntMark'; x: number; y: number; angle?: number; hp?: number; selected?: boolean }
  | { shape: 'bramble' | 'roots'; x: number; y: number; radius: number; hp?: number }
  | { shape: 'link' | 'aim'; x: number; y: number; end: Vec2 }
  | { shape: 'ridge'; ridge: AodawaRidge }
  | { shape: 'mask' | 'stage' | 'clown' | 'balloon' | 'candy'; x: number; y: number };

export interface SonLamHit {
  power: number;
  skill?: boolean;
  stun?: number;
  preserveMotion?: boolean;
  slow?: number;
  shot?: SonLamShotPath;
  piercing?: boolean;
  bleed?: { dpsScale: number; seconds: number };
  aodawa?: 'slam' | 'ridge';
  ridgeTopY?: number;
  flatAttack?: number;
}

export interface SonLamContext {
  player: Vec2 & { facing: 1 | -1 };
  targets: SonLamTarget[];
  clampX: (x: number) => number;
  surfaceY: (x: number) => number;
  ridgeBaseY?: (x: number, feetY: number) => number | undefined;
  hit: (target: SonLamTarget, hit: SonLamHit) => boolean;
  energy: (amount: number) => void;
  recoil: (velocity: number) => void;
  cue: (point: Vec2, radius: number, label?: string) => void;
  disruptSummons: (start: Vec2, end: Vec2) => void;
  mock?: (target: SonLamTarget) => boolean;
}

interface Spirit extends Vec2 {
  shape: 'wolf' | 'owl' | 'hawk';
  hp: number;
  revive: number;
  order?: { point: Vec2; target?: number; power: number; skill: boolean; sweepHits?: Set<number> };
}
interface Shot extends Vec2 {
  shape: 'seed' | 'arrow' | 'piercingArrow';
  origin: Vec2;
  velocity: Vec2;
  life: number;
  hitIds: Set<number>;
}

const torso = (p: Vec2): Vec2 => ({ x: p.x, y: p.y - 48 });
const distance = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
const bounded = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export class SonLamController {
  private marks = new Map<number, { count: number; until: number }>();
  private spirits: Spirit[] = [];
  private shots: Shot[] = [];
  private pulses: Array<{ at: number; run: (ctx: SonLamContext) => void }> = [];
  private bramble?: Vec2 & { hp: number; until: number };
  private roots?: Vec2 & { until: number };
  private elapsed = 0;
  private linkUntil = 0;
  private selected = 0;
  private mountain = 0;
  private quickdrawUntil = 0;
  private spiritEchoUntil = 0;
  private mountainWaves: Array<{ ridge: AodawaRidge; stacks: number; hitIds: Set<number> }> = [];
  private aodawaCastStacks = 0;
  private aim: Vec2 = { x: 0, y: 0 };
  private mockTarget?: { id: number; until: number };
  private stage?: { target: number; x: number; y: number; until: number; next: number; count: number };
  private stageShots: Array<{ x: number; y: number; to: Vec2; kind: 'balloon' | 'candy'; life: number }> = [];

  reset(): void {
    this.marks.clear();
    this.spirits = [];
    this.shots = [];
    this.pulses = [];
    this.bramble = undefined;
    this.roots = undefined;
    this.elapsed = 0;
    this.linkUntil = 0;
    this.selected = 0;
    this.mountain = 0;
    this.quickdrawUntil = 0;
    this.spiritEchoUntil = 0;
    this.mountainWaves = [];
    this.aodawaCastStacks = 0;
    this.mockTarget = undefined;
    this.stage = undefined;
    this.stageShots = [];
  }

  prepare(aim: Vec2): void {
    this.aim = aim;
  }

  selectSpirit(): void {
    this.selected = 1 - this.selected;
  }

  get quickdraw(): boolean {
    return this.quickdrawUntil > this.elapsed;
  }

  get performing(): boolean {
    return Boolean(this.stage && this.stage.until > this.elapsed);
  }

  get shootingSpeed(): number {
    return this.quickdraw ? ACHIKO_Q.shotSpeedMultiplier : 1;
  }

  getAimAngle(player: SonLamContext['player']): number {
    return achikoAim(torso(player), this.aim, player.facing);
  }

  canLink(): boolean {
    const [wolf, owl] = this.spirits;
    return Boolean(wolf?.hp && owl?.hp);
  }

  onMeleeHit(state: FighterState, target: SonLamTarget, ctx: SonLamContext): void {
    if (state === 'aodawaCleave') this.addMountain(ctx);
    if (state !== 'moutteStrike') return;
    const point = torso(target);
    const available = this.spirits.filter((spirit) => spirit.hp > 0 && !spirit.order && distance(spirit, point) <= 260);
    const spirit = available.find((candidate) => candidate === this.spirits[this.selected]) ?? available[0];
    if (spirit) spirit.order = { point, target: target.id, power: 1, skill: false };
  }

  private addMountain(ctx: SonLamContext): void {
    if (this.mountain >= 3) return;
    this.mountain++;
    ctx.cue(torso(ctx.player), 46, `THẾ SƠN ${this.mountain}/3`);
  }

  private fire(shape: Shot['shape'], aim: Vec2, ctx: SonLamContext): void {
    const origin = torso(ctx.player);
    const angle = achikoAim(origin, aim, ctx.player.facing);
    const speed = shape === 'seed' ? 885 : shape === 'arrow' ? 1490 : ACHIKO_Q.speed;
    this.shots.push({
      ...origin, origin, shape, velocity: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
      life: shape === 'piercingArrow' ? ACHIKO_Q.range / speed : shape === 'seed' ? 0.58 : 0.8,
      hitIds: new Set(),
    });
  }

  private schedule(delay: number, run: (ctx: SonLamContext) => void): void {
    this.pulses.push({ at: this.elapsed + delay, run });
  }

  activate(state: FighterState, ctx: SonLamContext): void {
    const p = ctx.player;
    const aim = this.aim;
    const groundPoint = (range: number) => {
      const x = ctx.clampX(p.x + bounded(aim.x - p.x, -range, range));
      return { x, y: ctx.surfaceY(x) };
    };
    switch (state) {
      case 'futugoShot':
        this.fire('seed', aim, ctx);
        return;
      case 'futugoSkillE': {
        const x = ctx.clampX(p.x + p.facing * 100);
        this.bramble = { x, y: Math.min(ctx.surfaceY(x), p.y), hp: BRAMBLE_HP, until: this.elapsed + FUTUGO_BALANCE.brambleDuration };
        ctx.cue(this.bramble, 55);
        return;
      }
      case 'futugoSkillQ': {
        const point = groundPoint(450);
        point.y = Math.min(point.y, p.y + 80);
        this.roots = { ...point, until: this.elapsed + 0.88 };
        for (let index = 0; index < 3; index++) {
          this.schedule(index * 0.3, (env) => {
            env.cue({ x: point.x, y: point.y - 20 }, FUTUGO_BALANCE.rootRadius);
            for (const target of env.targets) {
              if (Math.abs(target.x - point.x) > FUTUGO_BALANCE.rootRadius || Math.abs(target.y - point.y) > 115) continue;
              const mark = index === 0 ? this.marks.get(target.id) : undefined;
              const bonus = (mark?.count ?? 0) * FUTUGO_BALANCE.markPower * (target.isBoss ? BOSS_MARK_SCALE : 1);
              if (env.hit(target, { power: FUTUGO_BALANCE.rootPower + bonus, skill: true, slow: index === 0 ? FUTUGO_BALANCE.rootSlow : 0 }) && mark) {
                this.marks.delete(target.id);
              }
            }
          });
        }
        return;
      }
      case 'aodawaSkillE': {
        let landed = false;
        const impactX = p.x + p.facing * 50;
        for (const target of ctx.targets) {
          if (Math.abs(target.x - impactX) > AODAWA_E.radius || Math.abs(target.y - p.y) > 105) continue;
          landed = ctx.hit(target, { power: AODAWA_E.power, skill: true, aodawa: 'slam' }) || landed;
        }
        if (landed) {
          this.addMountain(ctx);
          ctx.energy(16);
        }
        return;
      }
      case 'aodawaSkillQ': {
        this.plantAodawaColumn(ctx.clampX(aim.x), 0);
        return;
      }
      case 'moutteSkillE': {
        const target = ctx.targets.filter((t) => distance(torso(t), aim) <= 160 && distance(p, t) <= 900)
          .sort((a, b) => distance(torso(a), aim) - distance(torso(b), aim))[0];
        if (target && ctx.mock?.(target)) this.mockTarget = { id: target.id, until: this.elapsed + 8 };
        return;
      }
      case 'moutteSkillQ': {
        const target = ctx.targets.filter((t) => distance(p, t) <= 1100)
          .sort((a, b) => distance(torso(a), aim) - distance(torso(b), aim))[0];
        if (target) {
          for (const spirit of this.spirits) spirit.order = undefined;
          this.stage = { target: target.id, x: target.x, y: target.y, until: this.elapsed + 10, next: this.elapsed, count: 0 };
        }
        return;
      }
      case 'achikoShot':
        this.fire('arrow', aim, ctx);
        return;
      case 'achikoSkillE': {
        const hawk = this.spirits[0];
        const path = this.previewHawkPath(ctx);
        if (!hawk || !path) return;
        ctx.recoil(-p.facing * 300);
        hawk.order = { point: path.end, power: ACHIKO_E.power, skill: true, sweepHits: new Set() };
        return;
      }
      case 'achikoSkillQ':
        this.quickdrawUntil = this.elapsed + ACHIKO_Q.buffSeconds;
        this.fire('piercingArrow', aim, ctx);
        ctx.cue(torso(p), 114, 'THIÊN KHÔNG LIỆP');
    }
  }

  previewHawkPath(ctx: SonLamContext): Extract<SonLamFx, { end: Vec2 }> | undefined {
    const hawk = this.spirits[0];
    if (!hawk?.hp) return;
    const aim = this.aim;
    const marked = ctx.targets.filter((target) => this.marks.has(target.id) && distance(torso(target), aim) < 145)
      .sort((a, b) => distance(torso(a), aim) - distance(torso(b), aim))[0];
    const destination = marked ? torso(marked) : aim;
    const angle = achikoAim(hawk, destination, ctx.player.facing);
    const range = Math.min(ACHIKO_E.range, Math.max(185, distance(hawk, destination) + 72));
    const x = ctx.clampX(hawk.x + Math.cos(angle) * range);
    const y = bounded(hawk.y + Math.sin(angle) * range, ctx.player.y - 550, ctx.surfaceY(x) - 16);
    return { shape: 'aim', x: hawk.x, y: hawk.y, end: { x, y } };
  }

  plantAodawaColumn(x: number, index: number, held = false): void {
    if (index === 0) {
      this.aodawaCastStacks = this.mountain;
      this.mountain = 0;
    }
    this.mountainWaves.push({ ridge: { x, index, age: 0, held }, stacks: this.aodawaCastStacks, hitIds: new Set() });
  }

  finishAodawaColumns(): void {
    for (const { ridge } of this.mountainWaves) ridge.held = false;
  }

  hasAodawaColumnNear(x: number, halfWidth: number): boolean {
    return this.mountainWaves.some(({ ridge }) =>
      aodawaRidgeSteps(ridge).some((step) => x + halfWidth >= step.left && x - halfWidth <= step.right));
  }

  blockShot(path: SonLamShotPath, power: number): boolean {
    const b = this.bramble;
    if (!b || !b.hp || b.until <= this.elapsed) return false;
    const dx = path.to.x - path.from.x;
    if (Math.abs(dx) < 0.01) return false;
    const t = (b.x - path.from.x) / dx;
    if (t < 0 || t > 1) return false;
    const y = path.from.y + t * (path.to.y - path.from.y);
    if (y < b.y - 100 || y > b.y + 3) return false;
    b.hp = Math.max(0, b.hp - power);
    return true;
  }

  strikeSpirits(from: Vec2, to: Vec2, radius: number, damage: number, hitIds?: Set<number>): boolean {
    for (const [index, spirit] of this.spirits.entries()) {
      const id = -610 - index;
      if (!spirit.hp || hitIds?.has(id) || segmentDistance(spirit, from, to) > radius) continue;
      hitIds?.add(id);
      spirit.hp = Math.max(0, spirit.hp - damage);
      if (!spirit.hp) {
        spirit.revive = this.elapsed + 4.5;
        spirit.order = undefined;
      }
      if (!hitIds) return true;
    }
    return false;
  }

  update(hero: SonLamId, dt: number, ctx: SonLamContext): void {
    this.elapsed += dt;
    if (this.stage && this.elapsed < this.stage.until) {
      const stage = this.stage;
      const target = ctx.targets.find((t) => t.id === stage.target);
      if (target && this.elapsed >= stage.next) {
        const kind = stage.count++ % 2 ? 'candy' : 'balloon';
        stage.next = this.elapsed + 0.65;
        this.stageShots.push({ x: stage.x + Math.sin(this.elapsed * 2) * 135, y: stage.y - 90,
          to: torso(target), kind, life: 1.2 });
      }
    } else if (this.stage) {
      this.stage = undefined;
      this.stageShots = [];
    }
    this.stageShots = this.stageShots.filter((shot) => {
      const from = { x: shot.x, y: shot.y };
      const travel = Math.min(1, dt * 580 / (distance(shot, shot.to) || 1));
      shot.x += (shot.to.x - shot.x) * travel;
      shot.y += (shot.to.y - shot.y) * travel;
      shot.life -= dt;
      const target = ctx.targets.find((t) => t.id === this.stage?.target);
      if (target && segmentDistance(torso(target), from, shot) < 38 &&
        ctx.hit(target, { power: shot.kind === 'candy' ? 1.55 : 1.15, skill: true, preserveMotion: true })) return false;
      return shot.life > 0 && travel < 1;
    });
    for (const wave of this.mountainWaves) {
      wave.ridge.age += dt;
      wave.ridge.remaining = (wave.ridge.remaining ?? AODAWA_Q.columnSeconds) - (wave.ridge.held ? 0 : dt);
      if (wave.ridge.remaining > 0) {
        const steps = aodawaRidgeSteps(wave.ridge);
        for (const target of ctx.targets) {
          const base = ctx.ridgeBaseY ? ctx.ridgeBaseY(target.x, target.y) : ctx.surfaceY(target.x);
          if (base === undefined || target.y > base + 8) continue;
          const step = steps.find((s) => target.x >= s.left - 1 && target.x <= s.right + 1);
          if (!step) continue;
          const contact = Math.max(step.left, Math.min(step.right, target.x));
          const top = base - aodawaStoneHeight(contact, [step]);
          if (wave.hitIds.has(target.id) || target.y <= top) continue;
          if (ctx.hit(target, {
            power: AODAWA_Q.power + wave.stacks * AODAWA_Q.stackPower * (target.isBoss ? BOSS_MARK_SCALE : 1),
            flatAttack: AODAWA_Q.flatAttack, skill: true, aodawa: 'ridge', ridgeTopY: top,
          })) wave.hitIds.add(target.id);
        }
      }
    }
    if (this.mountainWaves.length) {
      this.mountainWaves = this.mountainWaves.filter(({ ridge }) => (ridge.remaining ?? AODAWA_Q.columnSeconds) > 0);
    }
    this.ensureSpirits(hero, ctx);
    for (const [id, mark] of this.marks) {
      if (mark.until <= this.elapsed || !ctx.targets.some((target) => target.id === id)) this.marks.delete(id);
    }
    const due = this.pulses.filter(({ at }) => at <= this.elapsed);
    this.pulses = this.pulses.filter(({ at }) => at > this.elapsed);
    for (const pulse of due) pulse.run(ctx);
    this.updateShots(dt, ctx);
    this.updateSpirits(dt, ctx);
  }

  private ensureSpirits(hero: SonLamId, ctx: SonLamContext): void {
    if (this.spirits.length) return;
    const spawn = (shape: Spirit['shape'], dx: number, dy: number): Spirit => ({
      x: ctx.clampX(ctx.player.x + dx), y: ctx.player.y + dy, shape, hp: SPIRIT_HP, revive: 0,
    });
    if (hero === 'moutte') this.spirits = [spawn('wolf', 42, -26), spawn('owl', -55, -114)];
    if (hero === 'achiko') this.spirits = [spawn('hawk', -45, -111)];
  }

  private updateShots(dt: number, ctx: SonLamContext): void {
    this.shots = this.shots.filter((shot) => {
      const from = { x: shot.x, y: shot.y };
      const step = Math.min(dt, shot.life);
      shot.x += shot.velocity.x * step;
      shot.y += shot.velocity.y * step;
      shot.life -= dt;
      if (shot.shape === 'piercingArrow') {
        for (const target of ctx.targets) {
          if (shot.hitIds.has(target.id) || (segmentDistance(torso(target), from, shot) > ACHIKO_Q.radius &&
            !segmentHitsHead(target.head, from, shot, ACHIKO_Q.radius))) continue;
          shot.hitIds.add(target.id);
          ctx.hit(target, { power: ACHIKO_Q.power, skill: true, stun: ACHIKO_Q.stun, piercing: true });
        }
        return shot.life > 0;
      }
      const target = ctx.targets.filter((candidate) => !(candidate.invincibleTimer > 0) &&
        (segmentDistance(torso(candidate), from, shot) < 38 || segmentHitsHead(candidate.head, from, shot, 5)))
        .sort((a, b) => distance(from, torso(a)) - distance(from, torso(b)))[0];
      if (!target) return shot.life > 0 && ctx.clampX(shot.x) === shot.x;
      const seed = shot.shape === 'seed';
      const old = this.marks.get(target.id);
      const count = (old?.count ?? 0) + 1;
      const featherProc = !seed && count >= 3;
      if (!ctx.hit(target, {
        power: seed ? FUTUGO_BALANCE.seedPower : 1.16 + (featherProc ? 0.62 * (target.isBoss ? BOSS_MARK_SCALE : 1) : 0),
        shot: { from: shot.origin, to: { x: shot.x, y: shot.y } },
      })) return shot.life > 0;
      this.marks.set(target.id, { count: seed ? Math.min(3, count) : count % 3, until: this.elapsed + MARK_TIME });
      ctx.energy(seed ? 13 : 14);
      if (featherProc) ctx.cue(torso(target), 37);
      return false;
    });
  }

  private updateSpirits(dt: number, ctx: SonLamContext): void {
    for (const spirit of this.spirits) {
      if (!spirit.hp) {
        if (this.elapsed < spirit.revive) continue;
        spirit.hp = SPIRIT_HP;
        const offset = spirit.shape === 'wolf' ? 42 : -55;
        spirit.x = ctx.clampX(ctx.player.x + ctx.player.facing * offset);
        spirit.y = ctx.player.y - (spirit.shape === 'wolf' ? 26 : 114);
      }
      const order = spirit.order;
      if (!order) {
        if (spirit.shape === 'hawk' || distance(spirit, ctx.player) > 470) {
          const x = ctx.clampX(ctx.player.x - ctx.player.facing * 50);
          spirit.x += (x - spirit.x) * Math.min(1, dt * 4);
          spirit.y += (ctx.player.y - 105 - spirit.y) * Math.min(1, dt * 4);
        }
        continue;
      }
      const tracked = ctx.targets.find((target) => target.id === order.target);
      const point = tracked ? torso(tracked) : order.point;
      const gap = distance(spirit, point);
      const travel = dt * (order.sweepHits ? ACHIKO_E.speed : spirit.shape === 'wolf' ? 640 : 960);
      const from = { x: spirit.x, y: spirit.y };
      const progress = Math.min(1, travel / (gap || 1));
      spirit.x += (point.x - spirit.x) * progress;
      spirit.y += (point.y - spirit.y) * progress;
      if (order.sweepHits) {
        for (const target of ctx.targets) {
          if (order.sweepHits.has(target.id) || segmentDistance(torso(target), from, spirit) > ACHIKO_E.radius) continue;
          order.sweepHits.add(target.id);
          ctx.hit(target, {
            power: order.power, skill: true,
            bleed: { dpsScale: ACHIKO_E.bleedPowerPerSecond, seconds: ACHIKO_E.bleedSeconds },
          });
        }
        if (gap <= travel) spirit.order = undefined;
        continue;
      }
      if (gap > travel) {
        continue;
      }
      Object.assign(spirit, point);
      spirit.order = undefined;
      if (order.power <= 0) continue;
      ctx.cue(point, 66);
      for (const target of ctx.targets) {
        if (distance(point, torso(target)) > 66) continue;
        if (!ctx.hit(target, { power: order.power, skill: order.skill })) continue;
        const partner = this.spirits.find((other) => other !== spirit && other.hp > 0 && distance(other, torso(target)) <= 185);
        if (spirit.shape !== 'hawk' && partner && this.spiritEchoUntil <= this.elapsed) {
          this.spiritEchoUntil = this.elapsed + 1.1;
          ctx.hit(target, { power: 0.56, skill: true, preserveMotion: true });
          ctx.cue(partner, 42);
        }
      }
    }
  }

  visuals(hero: SonLamId, targets: SonLamTarget[]): SonLamFx[] {
    const effects: SonLamFx[] = [];
    const mocked = targets.find((target) => target.id === this.mockTarget?.id);
    if (mocked && this.mockTarget && this.mockTarget.until > this.elapsed) {
      effects.push({ shape: 'mask', x: mocked.x, y: mocked.y - 65 });
    }
    if (this.stage && this.stage.until > this.elapsed) {
      effects.push({ shape: 'stage', x: this.stage.x, y: this.stage.y });
      effects.push({ shape: 'clown', x: this.stage.x + Math.sin(this.elapsed * 2) * 135, y: this.stage.y });
      effects.push(...this.stageShots.map((shot) => ({ shape: shot.kind, x: shot.x, y: shot.y })));
    }
    const b = this.bramble;
    if (b?.hp && b.until > this.elapsed) effects.push({ shape: 'bramble', x: b.x, y: b.y, radius: 28, hp: b.hp / BRAMBLE_HP });
    if (this.roots && this.roots.until > this.elapsed) effects.push({ shape: 'roots', x: this.roots.x, y: this.roots.y, radius: 125 });
    for (const shot of this.shots) effects.push({ shape: shot.shape, x: shot.x, y: shot.y, angle: Math.atan2(shot.velocity.y, shot.velocity.x) });
    for (const [index, spirit] of this.spirits.entries()) {
      if (!spirit.hp) continue;
      const sweep = spirit.order?.sweepHits ? spirit.order.point : undefined;
      effects.push({
        shape: sweep ? 'hawkDive' : spirit.shape, x: spirit.x, y: spirit.y, hp: spirit.hp / SPIRIT_HP,
        selected: hero === 'moutte' && index === this.selected,
        angle: sweep ? achikoAim(spirit, sweep, 1) : undefined,
      });
    }
    for (const target of targets) {
      if (this.marks.has(target.id)) effects.push({ shape: hero === 'futugo' ? 'seedMark' : 'huntMark', x: target.x, y: target.y - 104 });
    }
    if (hero === 'moutte' && this.linkUntil > this.elapsed && this.canLink()) {
      const [wolf, owl] = this.spirits;
      effects.push({ shape: 'link', x: wolf.x, y: wolf.y, end: { x: owl.x, y: owl.y } });
    }
    for (const { ridge } of this.mountainWaves) {
      effects.push({ shape: 'ridge', ridge: { ...ridge } });
    }
    return effects;
  }

  hud(hero: SonLamId): HeroStatusPill {
    const label = { futugo: 'Hạt Mầm', aodawa: 'Thế Sơn', moutte: 'Linh thú nhận lệnh', achiko: 'Dấu Săn' }[hero];
    const value = hero === 'aodawa' ? `${this.mountain}/3`
      : hero === 'moutte' && this.performing ? `Sân khấu ${Math.ceil(this.stage!.until - this.elapsed)}s`
      : hero === 'moutte' ? (this.selected === 0 ? 'Sói · R đổi' : 'Cú · R đổi')
      : hero === 'achiko' && this.quickdraw ? `+45% tốc bắn · +10% hút máu · ${(this.quickdrawUntil - this.elapsed).toFixed(1)}s`
      : `${this.marks.size}`;
    return { id: `${hero}.resource`, characterId: hero, kind: 'text', label, value, tone: 'buff', icon: 'sparkle', priority: 90 };
  }
}
