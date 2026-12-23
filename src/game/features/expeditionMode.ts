import {
  ArenaModifierId,
  ArenaThemeId,
  CursedBoonId,
  ExpeditionEventView,
  ExpeditionHudState,
  ExpeditionNodeType,
  ExpeditionNodeView,
  StyleRankGrade,
} from '../types';
import {
  ExpeditionMutationId,
  pickHazardComboForNode,
} from './expeditionMutations';

export interface ArenaModifierMeta {
  id: ArenaModifierId;
  name: string;
  shortDesc: string;
  accentHex: string;
}

export const ARENA_MODIFIERS: Record<ArenaModifierId, ArenaModifierMeta> = {
  storm_surge: {
    id: 'storm_surge',
    name: 'Bão Sét Dẫn Điện',
    shortDesc: 'Sét đánh theo cột báo — dụ địch vào vùng sét để gây choáng.',
    accentHex: '#38bdf8',
  },
  void_gravity: {
    id: 'void_gravity',
    name: 'Trọng Lực Hư Không',
    shortDesc: '-30% trọng lực · +30% sát thương Air Combo.',
    accentHex: '#c084fc',
  },
  blood_moon: {
    id: 'blood_moon',
    name: 'Huyết Nguyệt Cuồng Bạo',
    shortDesc: 'Cả hai bên +25% ST · Style ≥ S hút +8% HP.',
    accentHex: '#f43f5e',
  },
  assassin_mist: {
    id: 'assassin_mist',
    name: 'Sương Mù Ám Sát',
    shortDesc: 'Địch +15% tốc chạy · Né Hoàn Hảo hoàn 50% CD E.',
    accentHex: '#14b8a6',
  },
  foundry_overheat: {
    id: 'foundry_overheat',
    name: 'Lò Lửa Quá Nhiệt',
    shortDesc: 'Cột dung nham phun định kỳ — né trên bệ cao.',
    accentHex: '#f97316',
  },
  sudden_impact: {
    id: 'sudden_impact',
    name: 'Thử Thách Nhất Kích',
    shortDesc: '+60% Wall Crash & Phá Giáp · Địch +20% ST.',
    accentHex: '#facc15',
  },
};

export interface CursedBoonMeta {
  id: CursedBoonId;
  name: string;
  benefitText: string;
  curseText: string;
  accentHex: string;
}

export const CURSED_BOONS: Record<CursedBoonId, CursedBoonMeta> = {
  glass_monarch: {
    id: 'glass_monarch',
    name: 'Vương Miện Thủy Tinh',
    benefitText: '+35% toàn bộ ST gây ra',
    curseText: 'Nhận thêm +25% ST',
    accentHex: '#f43f5e',
  },
  blood_pact: {
    id: 'blood_pact',
    name: 'Khế Ước Huyết Tế',
    benefitText: '+20% CRIT & +45% ST CRIT',
    curseText: '-20% Max HP',
    accentHex: '#ef4444',
  },
  gravity_breaker: {
    id: 'gravity_breaker',
    name: 'Ấn Phá Không',
    benefitText: '+40% ST trên không & Wall Crash',
    curseText: '-10% ST mặt đất',
    accentHex: '#c084fc',
  },
  echo_blades: {
    id: 'echo_blades',
    name: 'Dư Âm Tốc Kiếm',
    benefitText: '-22% CD E/Q · +25% tích NL',
    curseText: 'Chiêu E/Q tốn 4% HP',
    accentHex: '#38bdf8',
  },
  execution_vow: {
    id: 'execution_vow',
    name: 'Lời Thề Trảm Quyết',
    benefitText: 'Mở Kết Liễu [X] từ Style B · +50% Xu Vàng',
    curseText: 'Địch +20% Max HP',
    accentHex: '#facc15',
  },
  void_heart: {
    id: 'void_heart',
    name: 'Trái Tim Hư Không',
    benefitText: 'Đầu phòng đầy 100 NL + Khiên 65 HP',
    curseText: 'Hồi máu giảm 50%',
    accentHex: '#a855f7',
  },
};

export interface ComputedCursedMods {
  damageMult: number;
  incomingDamageMult: number;
  critRateBonus: number;
  critDmgBonus: number;
  maxHpMult: number;
  airDamageMult: number;
  groundDamageMult: number;
  cdMult: number;
  energyMult: number;
  skillHpCostPct: number;
  executionVow: boolean;
  soulsMult: number;
  enemyHpMult: number;
  startFullEnergyShield: boolean;
  healMult: number;
}

export function computeCursedBoonMods(boons: CursedBoonId[]): ComputedCursedMods {
  const has = (id: CursedBoonId) => boons.includes(id);
  return {
    damageMult: has('glass_monarch') ? 1.35 : 1.0,
    incomingDamageMult: has('glass_monarch') ? 1.25 : 1.0,
    critRateBonus: has('blood_pact') ? 0.2 : 0,
    critDmgBonus: has('blood_pact') ? 0.45 : 0,
    maxHpMult: has('blood_pact') ? 0.8 : 1.0,
    airDamageMult: has('gravity_breaker') ? 1.4 : 1.0,
    groundDamageMult: has('gravity_breaker') ? 0.9 : 1.0,
    cdMult: has('echo_blades') ? 0.78 : 1.0,
    energyMult: has('echo_blades') ? 1.25 : 1.0,
    skillHpCostPct: has('echo_blades') ? 0.04 : 0,
    executionVow: has('execution_vow'),
    soulsMult: has('execution_vow') ? 1.5 : 1.0,
    enemyHpMult: has('execution_vow') ? 1.2 : 1.0,
    startFullEnergyShield: has('void_heart'),
    healMult: has('void_heart') ? 0.5 : 1.0,
  };
}

const ACT_METADATA: Record<
  1 | 2 | 3,
  { name: string; themes: ArenaThemeId[]; bossTheme: ArenaThemeId; bossTitle: string; bossSub: string }
> = {
  1: {
    name: 'CHƯƠNG I · ĐÊM HUYẾT NGUYỆT',
    themes: ['crimson_moon', 'sakura_ruins'],
    bossTheme: 'crimson_moon',
    bossTitle: 'BOSS CHƯƠNG I · KUROGANE',
    bossSub: 'Boss Tầng 10 · Mở Chương II',
  },
  2: {
    name: 'CHƯƠNG II · LÒ RÈN & LÔI ĐÀI',
    themes: ['thunder_citadel', 'obsidian_foundry'],
    bossTheme: 'obsidian_foundry',
    bossTitle: 'RAIDEN-X (BOSS TẠM THỜI)',
    bossSub: 'Boss Tầng 10 tạm thời · Boss riêng thiết kế sau',
  },
  3: {
    name: 'CHƯƠNG III · ĐỈNH THÁP HƯ KHÔNG',
    themes: ['astral_void_spire', 'thunder_citadel'],
    bossTheme: 'astral_void_spire',
    bossTitle: 'ECLIPSE SOVEREIGN (BOSS TẠM THỜI)',
    bossSub: 'Boss Tầng 10 tạm thời · Boss riêng thiết kế sau',
  },
};

const MODIFIER_POOL: ArenaModifierId[] = [
  'storm_surge',
  'void_gravity',
  'blood_moon',
  'assassin_mist',
  'foundry_overheat',
  'sudden_impact',
];

export interface ExpeditionEventResolution {
  healPct?: number;
  damagePct?: number;
  soulsDelta?: number;
  grantShield?: number;
  startingStyle?: StyleRankGrade;
  fullEnergy?: boolean;
  grantCursedBoon?: CursedBoonId;
  grantRelicDraft?: boolean;
  enterCombatAfterEvent?: boolean;
  toastLabel: string;
}

export class ExpeditionRunManager {
  public active = false;
  public act: 1 | 2 | 3 = 1;
  public stage = 0;
  public screen: 'map' | 'combat' | 'event' | 'victory' = 'map';
  public nodes: ExpeditionNodeView[] = [];
  public currentNodeId: string | null = null;
  public cursedBoons: CursedBoonId[] = [];
  public activeMutations: ExpeditionMutationId[] = [];
  public pendingEvent: ExpeditionEventView | null = null;
  public nextRoomStartStyle: StyleRankGrade = 'D';
  public nextRoomBonusShield = 0;
  public nextRoomFullEnergy = false;

  private pendingCursedChoices: CursedBoonId[] = [];

  public startNewRun(): void {
    this.active = true;
    this.act = 1;
    this.stage = 0;
    this.screen = 'map';
    this.cursedBoons = [];
    this.activeMutations = [];
    this.pendingEvent = null;
    this.currentNodeId = null;
    this.nextRoomStartStyle = 'D';
    this.nextRoomBonusShield = 0;
    this.nextRoomFullEnergy = false;
    this.generateActGraph(1);
  }

  public stop(): void {
    this.active = false;
    this.activeMutations = [];
    this.pendingEvent = null;
    this.currentNodeId = null;
  }

  public addMutation(id: ExpeditionMutationId): void {
    if (!this.activeMutations.includes(id)) {
      this.activeMutations.push(id);
    }
  }

  private pickModifier(act: 1 | 2 | 3, seed: number): ArenaModifierId {
    return MODIFIER_POOL[(seed + act * 2) % MODIFIER_POOL.length];
  }

  private generateActGraph(act: 1 | 2 | 3): void {
    this.act = act;
    this.stage = 0;
    this.currentNodeId = null;
    const meta = ACT_METADATA[act];
    const randSeed = Math.floor(Math.random() * 100);

    const makeNode = (
      id: string,
      stage: number,
      lane: number,
      type: ExpeditionNodeType,
      nextIds: string[]
    ): ExpeditionNodeView => {
      const theme =
        type === 'boss'
          ? meta.bossTheme
          : meta.themes[(stage + lane + randSeed) % meta.themes.length];
      const hasMod =
        type === 'elite' ||
        (type === 'boss' && act >= 2) ||
        (type === 'combat' && (stage === 4 || stage === 8));
      const modifierId = hasMod ? this.pickModifier(act, stage * 3 + lane + randSeed) : null;
      const hazardComboId = pickHazardComboForNode(act, stage, lane, type, theme, randSeed);

      const labels: Record<ExpeditionNodeType, { title: string; sub: string }> = {
        combat: { title: 'Giao Tranh', sub: 'Quái đa tầng · Xu Vàng & Cổ Vật' },
        elite: {
          title: stage === 5 ? 'Thử Thách Giữa Chương' : 'Tinh Anh Biến Dị',
          sub: 'Tinh anh + Biến Cố · Thưởng lớn',
        },
        anomaly: {
          title: 'Biến Cố & Phục Kích',
          sub: 'Chọn đánh đổi rồi đánh phục kích',
        },
        sanctuary: {
          title: 'Đền Nghỉ',
          sub: 'Hồi HP, Khiên hoặc Style B',
        },
        cursed: {
          title: 'Kho Báu Nguyền',
          sub: 'Chọn Ấn Nguyền rồi hạ Vệ Binh',
        },
        boss: {
          title: meta.bossTitle,
          sub: meta.bossSub,
        },
      };

      return {
        id,
        stage,
        lane,
        type,
        title: labels[type].title,
        subtitle: labels[type].sub,
        arenaTheme: theme,
        modifierId,
        hazardComboId,
        nextIds,
        cleared: false,
        available: stage === 1,
        current: false,
      };
    };

    const pickOrder = <T,>(a: T[], b: T[]): T[] => (Math.random() < 0.5 ? a : b);

    const s2Pool = pickOrder<ExpeditionNodeType>(
      ['combat', 'anomaly', 'elite'],
      ['elite', 'combat', 'anomaly']
    );
    const s3Pool = pickOrder<ExpeditionNodeType>(
      ['combat', 'sanctuary', 'anomaly'],
      ['anomaly', 'combat', 'sanctuary']
    );
    const s4Pool = pickOrder<ExpeditionNodeType>(
      ['elite', 'combat', 'anomaly'],
      ['combat', 'elite', 'combat']
    );
    const s5Pool = pickOrder<ExpeditionNodeType>(['elite', 'cursed'], ['cursed', 'elite']);
    const s6Pool = pickOrder<ExpeditionNodeType>(
      ['sanctuary', 'combat', 'anomaly'],
      ['anomaly', 'sanctuary', 'combat']
    );
    const s7Pool = pickOrder<ExpeditionNodeType>(
      ['combat', 'elite', 'cursed'],
      ['cursed', 'combat', 'elite']
    );
    const s8Pool = pickOrder<ExpeditionNodeType>(
      ['elite', 'anomaly', 'combat'],
      ['combat', 'elite', 'anomaly']
    );
    const s9Pool: ExpeditionNodeType[] = ['sanctuary', 'elite'];

    const bossId = `a${act}_s10_boss`;

    const nodes: ExpeditionNodeView[] = [
      // Stage 1 (2 opening paths)
      makeNode(`a${act}_s1_0`, 1, 0, 'combat', [`a${act}_s2_0`, `a${act}_s2_1`]),
      makeNode(`a${act}_s1_1`, 1, 2, act === 1 ? 'combat' : 'elite', [`a${act}_s2_1`, `a${act}_s2_2`]),
      // Stage 2 (3 lanes)
      makeNode(`a${act}_s2_0`, 2, 0, s2Pool[0], [`a${act}_s3_0`, `a${act}_s3_1`]),
      makeNode(`a${act}_s2_1`, 2, 1, s2Pool[1], [`a${act}_s3_0`, `a${act}_s3_1`, `a${act}_s3_2`]),
      makeNode(`a${act}_s2_2`, 2, 2, s2Pool[2], [`a${act}_s3_1`, `a${act}_s3_2`]),
      // Stage 3 (3 lanes)
      makeNode(`a${act}_s3_0`, 3, 0, s3Pool[0], [`a${act}_s4_0`, `a${act}_s4_1`]),
      makeNode(`a${act}_s3_1`, 3, 1, s3Pool[1], [`a${act}_s4_0`, `a${act}_s4_1`, `a${act}_s4_2`]),
      makeNode(`a${act}_s3_2`, 3, 2, s3Pool[2], [`a${act}_s4_1`, `a${act}_s4_2`]),
      // Stage 4 (3 lanes -> converges to Stage 5 Mid-Chapter Trial)
      makeNode(`a${act}_s4_0`, 4, 0, s4Pool[0], [`a${act}_s5_0`]),
      makeNode(`a${act}_s4_1`, 4, 1, s4Pool[1], [`a${act}_s5_0`, `a${act}_s5_1`]),
      makeNode(`a${act}_s4_2`, 4, 2, s4Pool[2], [`a${act}_s5_1`]),
      // Stage 5 (2 lanes — Mid-Chapter Trial)
      makeNode(`a${act}_s5_0`, 5, 0, s5Pool[0], [`a${act}_s6_0`, `a${act}_s6_1`]),
      makeNode(`a${act}_s5_1`, 5, 2, s5Pool[1], [`a${act}_s6_1`, `a${act}_s6_2`]),
      // Stage 6 (3 lanes — Recovery / Pivot)
      makeNode(`a${act}_s6_0`, 6, 0, s6Pool[0], [`a${act}_s7_0`, `a${act}_s7_1`]),
      makeNode(`a${act}_s6_1`, 6, 1, s6Pool[1], [`a${act}_s7_0`, `a${act}_s7_1`, `a${act}_s7_2`]),
      makeNode(`a${act}_s6_2`, 6, 2, s6Pool[2], [`a${act}_s7_1`, `a${act}_s7_2`]),
      // Stage 7 (3 lanes — Deep Escalation)
      makeNode(`a${act}_s7_0`, 7, 0, s7Pool[0], [`a${act}_s8_0`, `a${act}_s8_1`]),
      makeNode(`a${act}_s7_1`, 7, 1, s7Pool[1], [`a${act}_s8_0`, `a${act}_s8_1`, `a${act}_s8_2`]),
      makeNode(`a${act}_s7_2`, 7, 2, s7Pool[2], [`a${act}_s8_1`, `a${act}_s8_2`]),
      // Stage 8 (3 lanes -> converges to Stage 9 Pre-Boss)
      makeNode(`a${act}_s8_0`, 8, 0, s8Pool[0], [`a${act}_s9_0`]),
      makeNode(`a${act}_s8_1`, 8, 1, s8Pool[1], [`a${act}_s9_0`, `a${act}_s9_1`]),
      makeNode(`a${act}_s8_2`, 8, 2, s8Pool[2], [`a${act}_s9_1`]),
      // Stage 9 (2 lanes — Pre-Boss Sanctuary or Elite)
      makeNode(`a${act}_s9_0`, 9, 0, s9Pool[0], [bossId]),
      makeNode(`a${act}_s9_1`, 9, 2, s9Pool[1], [bossId]),
      // Stage 10 (Act Boss)
      makeNode(bossId, 10, 1, 'boss', []),
    ];

    this.nodes = nodes;
  }

  public getCurrentNode(): ExpeditionNodeView | null {
    if (!this.currentNodeId) return null;
    return this.nodes.find((n) => n.id === this.currentNodeId) ?? null;
  }

  public selectNode(nodeId: string): {
    kind: 'combat' | 'event' | 'invalid';
    node?: ExpeditionNodeView;
  } {
    const node = this.nodes.find((n) => n.id === nodeId);
    if (!node || !node.available) return { kind: 'invalid' };

    for (const n of this.nodes) {
      n.available = false;
      n.current = n.id === nodeId;
    }
    this.currentNodeId = node.id;
    this.stage = node.stage;

    if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
      this.screen = 'combat';
      this.pendingEvent = null;
      return { kind: 'combat', node };
    }

    this.screen = 'event';
    this.pendingEvent = this.buildEventForNode(node.type);
    return { kind: 'event', node };
  }

  private buildEventForNode(type: 'anomaly' | 'sanctuary' | 'cursed'): ExpeditionEventView {
    if (type === 'sanctuary') {
      return {
        nodeType: 'sanctuary',
        title: 'Đền Nghỉ',
        description: 'Chọn 1 chuẩn bị trước tầng sau:',
        options: [
          {
            id: 'sanc_heal',
            title: 'Hồi Huyết',
            effectText: 'Hồi ngay +48% Max HP',
            accentHex: '#22c55e',
          },
          {
            id: 'sanc_style',
            title: 'Mài Kiếm Ý',
            effectText: 'Vào phòng sau với Style B + Khiên 55 HP',
            accentHex: '#f59e0b',
          },
          {
            id: 'sanc_souls',
            title: 'Thu Tàn Hồn',
            effectText: '+70 Xu Vàng · Đầy 100% NL phòng sau',
            accentHex: '#38bdf8',
          },
        ],
      };
    }

    if (type === 'cursed') {
      const availableBoons = (Object.keys(CURSED_BOONS) as CursedBoonId[]).filter(
        (id) => !this.cursedBoons.includes(id)
      );
      const shuffled = [...availableBoons].sort(() => Math.random() - 0.5).slice(0, 2);
      this.pendingCursedChoices = shuffled;

      const options: ExpeditionEventView['options'] = shuffled.map((id) => {
        const b = CURSED_BOONS[id];
        return {
          id: `curse_${id}`,
          title: b.name,
          effectText: b.benefitText,
          riskText: b.curseText,
          accentHex: b.accentHex,
        };
      });
      options.push({
        id: 'curse_skip',
        title: 'Từ Chối',
        effectText: 'Rời an toàn · +38 Xu Vàng',
        accentHex: '#94a3b8',
      });

      return {
        nodeType: 'cursed',
        title: 'Kho Báu Nguyền',
        description: 'Chọn 1 Ấn Nguyền (mạnh kèm đánh đổi):',
        options,
      };
    }

    // Anomaly narrative trade-off event
    return {
      nodeType: 'anomaly',
      title: 'Bàn Thờ Nguyệt Thực',
      description: 'Chọn đánh đổi trước đợt phục kích:',
      options: [
        {
          id: 'anom_blood',
          title: 'Tế Huyết',
          effectText: 'Chọn 1 Cổ Vật + 50 Xu Vàng',
          riskText: '-25% HP hiện tại',
          accentHex: '#f43f5e',
        },
        {
          id: 'anom_greed',
          title: 'Hấp Thụ Dư Chấn',
          effectText: '+95 Xu Vàng · Style A phòng sau',
          riskText: '-15% HP hiện tại',
          accentHex: '#facc15',
        },
        {
          id: 'anom_safe',
          title: 'Hồi Sức',
          effectText: '+20% HP · Khiên 40 HP phòng sau',
          accentHex: '#14b8a6',
        },
      ],
    };
  }

  public resolveEventChoice(optionId: string): ExpeditionEventResolution {
    let res: ExpeditionEventResolution = { toastLabel: 'TIẾP TỤC HÀNH TRÌNH' };

    if (optionId === 'sanc_heal') {
      res = { healPct: 0.48, toastLabel: 'ĐỀN NGHỈ · HỒI +48% HP!' };
    } else if (optionId === 'sanc_style') {
      this.nextRoomStartStyle = 'B';
      this.nextRoomBonusShield += 55;
      res = { grantShield: 55, startingStyle: 'B', toastLabel: 'RÈN KHÍ · KHỞI ĐẦU STYLE B + 55 KHIÊN!' };
    } else if (optionId === 'sanc_souls') {
      this.nextRoomFullEnergy = true;
      res = { soulsDelta: 70, fullEnergy: true, toastLabel: 'THU TÀN HỒN · +70 XU VÀNG & FULL NL!' };
    } else if (optionId.startsWith('curse_') && optionId !== 'curse_skip') {
      const boonId = optionId.replace('curse_', '') as CursedBoonId;
      if (this.pendingCursedChoices.includes(boonId) && !this.cursedBoons.includes(boonId)) {
        this.cursedBoons.push(boonId);
        res = {
          grantCursedBoon: boonId,
          toastLabel: `ẤN NGUYỀN · ${CURSED_BOONS[boonId].name.toUpperCase()}!`,
        };
      }
    } else if (optionId === 'curse_skip') {
      res = { soulsDelta: 38, toastLabel: 'TỪ CHỐI NGUYỀN · +38 XU VÀNG' };
    } else if (optionId === 'anom_blood') {
      res = {
        damagePct: 0.25,
        soulsDelta: 50,
        grantRelicDraft: true,
        toastLabel: 'TẾ HUYẾT · NHẬN CỔ VẬT & +50 XU VÀNG!',
      };
    } else if (optionId === 'anom_greed') {
      this.nextRoomStartStyle = 'A';
      res = {
        damagePct: 0.15,
        soulsDelta: 95,
        startingStyle: 'A',
        toastLabel: 'DƯ CHẤN · +95 XU VÀNG & KHỞI ĐẦU STYLE A!',
      };
    } else if (optionId === 'anom_safe') {
      this.nextRoomBonusShield += 40;
      res = { healPct: 0.2, grantShield: 40, toastLabel: 'HỒI SỨC · +20% HP & +40 KHIÊN!' };
    }

    const curNode = this.getCurrentNode();
    this.pendingEvent = null;

    // Anomaly and Cursed Vault events immediately transition into an ambush/guardian battle!
    // Only Sanctuary (Stage 3 optional shrine) clears the room peacefully.
    if (curNode && (curNode.type === 'anomaly' || curNode.type === 'cursed')) {
      this.screen = 'combat';
      return { ...res, enterCombatAfterEvent: true };
    }

    this.markCurrentNodeCleared();
    return res;
  }

  public markCurrentNodeCleared(): { actCleared: boolean; runVictory: boolean } {
    const node = this.getCurrentNode();
    if (!node) return { actCleared: false, runVictory: false };

    node.cleared = true;
    node.current = false;

    if (node.type === 'boss') {
      if (this.act < 3) {
        this.generateActGraph((this.act + 1) as 1 | 2 | 3);
        this.screen = 'map';
        return { actCleared: true, runVictory: false };
      }
      this.screen = 'victory';
      return { actCleared: true, runVictory: true };
    }

    // Unlock connected nodes in next stage
    for (const n of this.nodes) {
      n.available = node.nextIds.includes(n.id);
    }
    this.screen = 'map';
    return { actCleared: false, runVictory: false };
  }

  public getHudSnapshot(): ExpeditionHudState | null {
    if (!this.active) return null;
    const cur = this.getCurrentNode();
    return {
      active: true,
      act: this.act,
      actName: ACT_METADATA[this.act].name,
      stage: this.stage,
      totalStages: 10,
      screen: this.screen,
      nodes: this.nodes.map((n) => ({ ...n })),
      cursedBoons: [...this.cursedBoons],
      activeMutations: [...this.activeMutations],
      pendingEvent: this.pendingEvent
        ? {
            ...this.pendingEvent,
            options: this.pendingEvent.options.map((o) => ({ ...o })),
          }
        : null,
      currentRoomTitle: cur ? cur.title : null,
      currentNodeType: cur ? cur.type : null,
    };
  }
}
