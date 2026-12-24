import type { CharacterId, EnemyArchetype, StyleRankGrade } from '../types';
import type { CelestialGateState } from './celestialGate';
import type { ExpansionProgressState } from '../../types/mapExpansion';
import type { EliteProgressData } from './eliteBattle';

export type LegendaryHeroId = 'ruanguang' | 'onukatome' | 'shurunji' | 'mogolle';

export type CrossModeSealId =
  | 'seal_campaign'
  | 'seal_expedition'
  | 'seal_survival'
  | 'seal_boss_rush'
  | 'seal_elite_pvp';

export interface CrossModeSealDefinition {
  id: CrossModeSealId;
  modeNameVi: string;
  modeNameEn: string;
  nameVi: string;
  nameEn: string;
  requirementVi: string;
  requirementEn: string;
  accentHex: string;
}

export interface EnemyDialogueClue {
  id: string;
  speakerArchetype: EnemyArchetype;
  speakerNameVi: string;
  speakerNameEn: string;
  stageOriginVi: string;
  stageOriginEn: string;
  quoteVi: string;
  quoteEn: string;
  /** Which Legendary Rescue mission this quote subtly hints toward. */
  relatedHeroId: LegendaryHeroId;
}

export interface RescueBranchOption {
  id: string;
  labelVi: string;
  labelEn: string;
  detailVi: string;
  detailEn: string;
  isTrueRoute: boolean;
  /** Subtle modifier to enemy composition if decoy branch is picked (still playable & extreme hard!). */
  bonusHazardNoteVi: string;
  bonusHazardNoteEn: string;
}

export interface RescueBranchStep {
  stepIndex: number;
  titleVi: string;
  titleEn: string;
  narrativeVi: string;
  narrativeEn: string;
  options: readonly RescueBranchOption[];
}

export interface RescueCallToTeamCondition {
  id: string;
  summaryVi: string;
  summaryEn: string;
  minHpRatio?: number;
  minStyleGrade?: StyleRankGrade;
  minMaxCombo?: number;
  minPerfectParryOrDodge?: number;
  minBossBreaks?: number;
  maxClearSeconds?: number;
}

export interface RescueMissionDefinition {
  heroId: LegendaryHeroId;
  tier: 'SSS' | 'SSS Max';
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  subtitleEn: string;
  accentHex: string;
  requiredSealCount: number;
  requiredSealIds: readonly CrossModeSealId[];
  requiresCelestialGate: boolean;
  requiresMap8Cleared: boolean;
  arenaMapId: 'map9' | 'map10' | 'map11' | 'map12';
  enemyWaves: readonly (readonly EnemyArchetype[])[];
  bossArchetype: EnemyArchetype;
  bossNameVi: string;
  bossNameEn: string;
  hpMult: number;
  atkMult: number;
  defMult: number;
  branchSteps: readonly RescueBranchStep[];
  callToTeam: RescueCallToTeamCondition;
}

export interface RescueProgressState {
  rescuedHeroIds: LegendaryHeroId[];
  discoveredClueIds: string[];
  attemptsByHero: Partial<Record<LegendaryHeroId, number>>;
  lastFailureHintVi: string | null;
}

export interface RescueCombatStats {
  won: boolean;
  playerHpRatio: number;
  peakStyle: StyleRankGrade;
  maxCombo: number;
  perfectParryOrDodgeCount: number;
  bossBreakCount: number;
  elapsedSeconds: number;
  selectedBranchIds: string[];
}

export interface RescueRunSummary {
  heroId: LegendaryHeroId;
  tier: 'SSS' | 'SSS Max';
  won: boolean;
  trueBranchMatched: boolean;
  callToTeamMet: boolean;
  /** Strict "1 or None": either this single targeted hero joins, or null (0 heroes). */
  recruitedHeroId: LegendaryHeroId | null;
  alreadyOwned: boolean;
  soulsEarned: number;
  emeraldsEarned: number;
  elapsedSeconds: number;
  reasonVi: string;
  reasonEn: string;
  hintClueId: string | null;
}

export const LEGENDARY_HERO_IDS: readonly LegendaryHeroId[] = Object.freeze([
  'onukatome',
  'mogolle',
  'ruanguang',
  'shurunji',
]);

export function isLegendaryRescueHeroId(id: string): id is LegendaryHeroId {
  return id === 'ruanguang' || id === 'onukatome' || id === 'shurunji' || id === 'mogolle';
}

export const CROSS_MODE_SEALS: readonly CrossModeSealDefinition[] = Object.freeze([
  Object.freeze({
    id: 'seal_campaign',
    modeNameVi: 'Chiến Dịch',
    modeNameEn: 'Campaign',
    nameVi: 'Ấn Nhật Thực',
    nameEn: 'Eclipse Campaign Seal',
    requirementVi: 'Vượt Map 8 Ải 20 (Hạ Daritod) hoặc mở Cổng 8 Đá Thiên Thể',
    requirementEn: 'Clear Map 8 Stage 20 (Daritod) or open the 8-Stone Celestial Gate',
    accentHex: '#c084fc',
  }),
  Object.freeze({
    id: 'seal_expedition',
    modeNameVi: 'Viễn Chinh',
    modeNameEn: 'Expedition',
    nameVi: 'Ấn Viễn Chinh',
    nameEn: 'Expedition Vanguard Seal',
    requirementVi: 'Chinh phục Viễn Chinh tới Chương 2 Ải 5+ (hoặc Chương 3)',
    requirementEn: 'Reach Expedition Act 2 Stage 5+ (or Act 3)',
    accentHex: '#38bdf8',
  }),
  Object.freeze({
    id: 'seal_survival',
    modeNameVi: 'Sinh Tồn',
    modeNameEn: 'Survival',
    nameVi: 'Ấn Bất Khuất',
    nameEn: 'Endless Survival Seal',
    requirementVi: 'Sống sót qua Đợt 10+ chế độ Sinh Tồn',
    requirementEn: 'Survive to Wave 10+ in Survival Mode',
    accentHex: '#4ade80',
  }),
  Object.freeze({
    id: 'seal_boss_rush',
    modeNameVi: 'Boss Rush',
    modeNameEn: 'Boss Rush',
    nameVi: 'Ấn Sát Thủ Boss',
    nameEn: 'Boss Slayer Seal',
    requirementVi: 'Đánh bại tổng cộng 5+ Boss trong chế độ Boss Rush',
    requirementEn: 'Defeat 5+ Bosses in Boss Rush Mode',
    accentHex: '#fb923c',
  }),
  Object.freeze({
    id: 'seal_elite_pvp',
    modeNameVi: 'Tinh Anh / Đấu Trường',
    modeNameEn: 'Elite / Arena',
    nameVi: 'Ấn Đỉnh Cao Kỹ Thuật',
    nameEn: 'Mastery & Elite Seal',
    requirementVi: 'Đạt Hạng Phong Cách S+ trở lên hoặc vượt 1 ải Truy Nã Tinh Anh',
    requirementEn: 'Achieve Style Rank S+ or clear any Elite Bounty stage',
    accentHex: '#facc15',
  }),
]);

/**
 * Hidden keys/clues woven naturally into enemy, elite, and boss battle dialogues.
 * Never presented as quiz questions — players observe them across battles and choose
 * matching tactical/narrative branches in Rescue Mode.
 */
export const CLUE_DIALOGUE_CATALOG: readonly EnemyDialogueClue[] = Object.freeze([
  Object.freeze({
    id: 'clue_onukatome_1',
    speakerArchetype: 'rift_stalker',
    speakerNameVi: 'Ma Ưng Kẽ Nứt',
    speakerNameEn: 'Rift Stalker',
    stageOriginVi: 'Map 8 / Map 10 · Không Chiến',
    stageOriginEn: 'Map 8 / Map 10 · Aerial Ambush',
    quoteVi: '“Xạ thủ cung nhật thực không bị nhốt dưới hầm — hắn bị treo ngược nơi gió tây thổi tắt ngọn đuốc!”',
    quoteEn: '“The eclipse archer is not in the dungeon — he hangs where the west wind snuffs every torch!”',
    relatedHeroId: 'onukatome',
  }),
  Object.freeze({
    id: 'clue_onukatome_2',
    speakerArchetype: 'boss_raiden',
    speakerNameVi: 'Lôi Đế Raiden',
    speakerNameEn: 'Thunder Lord Raiden',
    stageOriginVi: 'Map 3 / Map 10 · Trận Boss',
    stageOriginEn: 'Map 3 / Map 10 · Boss Encounter',
    quoteVi: '“Dây xích của Onu-katome chỉ đứt khi ngươi cắt dây dẫn sét từ đỉnh tháp, đừng phá khóa sắt phía dưới!”',
    quoteEn: '“Onu-katome’s chains only snap if you sever the spire’s lightning conduit—never touch the lower iron lock!”',
    relatedHeroId: 'onukatome',
  }),
  Object.freeze({
    id: 'clue_mogolle_1',
    speakerArchetype: 'mirage_weaver',
    speakerNameVi: 'Ảo Ảnh Pháp Sư',
    speakerNameEn: 'Mirage Weaver',
    stageOriginVi: 'Map 8 / Map 10 · Chiến Tuyến',
    stageOriginEn: 'Map 8 / Map 10 · Frontline',
    quoteVi: '“Ba tấm gương giam Mogolle đều giả dối... chỉ tấm gương KHÔNG phản chiếu bóng của ngươi mới mở sang phòng giam thật.”',
    quoteEn: '“The mirrors binding Mogolle all lie... only the mirror casting NO shadow of you opens the true cell.”',
    relatedHeroId: 'mogolle',
  }),
  Object.freeze({
    id: 'clue_mogolle_2',
    speakerArchetype: 'boss_vexa',
    speakerNameVi: 'Huyết Hậu Vexa',
    speakerNameEn: 'Blood Empress Vexa',
    stageOriginVi: 'Map 2 / Map 10 · Trận Boss',
    stageOriginEn: 'Map 2 / Map 10 · Boss Encounter',
    quoteVi: '“Mogolle ghét nghi thức hiến máu. Muốn hắn nghe lời triệu hồi, hãy đảo ngược tinh trận về hướng Sao Bắc!”',
    quoteEn: '“Mogolle despises blood rites. To earn his answer, invert the star array toward the North Star!”',
    relatedHeroId: 'mogolle',
  }),
  Object.freeze({
    id: 'clue_ruanguang_1',
    speakerArchetype: 'aegis_tactician',
    speakerNameVi: 'Quân Sư Kết Giới',
    speakerNameEn: 'Aegis Tactician',
    stageOriginVi: 'Map 8 / Map 9 · Quân Đoàn',
    stageOriginEn: 'Map 8 / Map 9 · Vanguard',
    quoteVi: '“RuanGuang bị giam giữa Lò Liệt Nhật — kẻ nào bước vào cổng phía Đông mang theo khiên sẽ bị thiêu rụi; chỉ cổng Chính Điện không che chắn mới được hắn thừa nhận!”',
    quoteEn: '“RuanGuang is sealed inside the Solar Crucible—cowards entering by the side gate burn; only the unshielded Main Gate earns his gaze!”',
    relatedHeroId: 'ruanguang',
  }),
  Object.freeze({
    id: 'clue_ruanguang_2',
    speakerArchetype: 'boss_ignis',
    speakerNameVi: 'Ignis Titan',
    speakerNameEn: 'Ignis Titan',
    stageOriginVi: 'Map 4 / Map 9 · Trận Boss',
    stageOriginEn: 'Map 4 / Map 9 · Boss Encounter',
    quoteVi: '“Đừng dập tắt ngọn lửa quanh cột trói RuanGuang — hãy ném tàn lửa vào lõi nhật thực để thức tỉnh chiến ý của hắn!”',
    quoteEn: '“Never quench the flames binding RuanGuang—feed embers into the eclipse core to awaken his war-spirit!”',
    relatedHeroId: 'ruanguang',
  }),
  Object.freeze({
    id: 'clue_ruanguang_3',
    speakerArchetype: 'boss_daritod',
    speakerNameVi: 'Daritod — Vô Sắc Chúa Tể',
    speakerNameEn: 'Daritod — Pitch-Void Sovereign',
    stageOriginVi: 'Map 8 Ải 20 · Trận Boss Cuối',
    stageOriginEn: 'Map 8 Stage 20 · Final Boss',
    quoteVi: '“RuanGuang từ chối những kẻ cầu xin... chỉ ai thách đấu trực diện trước mặt hắn mới xứng đứng cạnh mũi kích mặt trời.”',
    quoteEn: '“RuanGuang scorns beggars... only one who issues a direct duel before him is worthy of the solar halberd.”',
    relatedHeroId: 'ruanguang',
  }),
  Object.freeze({
    id: 'clue_shurunji_1',
    speakerArchetype: 'void_lancer',
    speakerNameVi: 'Hư Không Thương Kỵ',
    speakerNameEn: 'Void Lancer',
    stageOriginVi: 'Map 8 / Map 11 · Tuần Tra',
    stageOriginEn: 'Map 8 / Map 11 · Patrol',
    quoteVi: '“Shurunji không ở cuối hành lang sáng đèn — hắn ẩn trong vết nứt im lặng nơi tiếng bước chân không vang vọng.”',
    quoteEn: '“Shurunji is never at the lit corridor’s end—he waits inside the silent rift where footsteps cast no echo.”',
    relatedHeroId: 'shurunji',
  }),
  Object.freeze({
    id: 'clue_shurunji_2',
    speakerArchetype: 'boss_eclipse',
    speakerNameVi: 'Nhật Thực Đế',
    speakerNameEn: 'Eclipse Sovereign',
    stageOriginVi: 'Map 5 / Map 11 · Trận Boss',
    stageOriginEn: 'Map 5 / Map 11 · Boss Encounter',
    quoteVi: '“Nếu nghe tiếng chuông đồng vang lên trong ngục Bóng Khuyết, hãy TẮT toàn bộ ánh sáng và tiến vào bóng tối — đó là ám hiệu của Shurunji.”',
    quoteEn: '“When the bronze bell tolls in the Waning Vault, EXTINGUISH every light and step into pitch dark—that is Shurunji’s sign.”',
    relatedHeroId: 'shurunji',
  }),
  Object.freeze({
    id: 'clue_shurunji_3',
    speakerArchetype: 'boss_daritod',
    speakerNameVi: 'Daritod — Vô Sắc Chúa Tể',
    speakerNameEn: 'Daritod — Pitch-Void Sovereign',
    stageOriginVi: 'Map 8 Ải 20 / Map 12 · Trận Boss',
    stageOriginEn: 'Map 8 Stage 20 / Map 12 · Boss',
    quoteVi: '“Song đao của Shurunji chỉ rút ra cho kẻ biết tung đòn kết liễu chớp nhoáng — chần chừ quá hai phút, hắn sẽ tan vào hư không!”',
    quoteEn: '“Shurunji’s twin blades answer only swift executioners—linger beyond two minutes and he vanishes into nothingness!”',
    relatedHeroId: 'shurunji',
  }),
]);

export const RESCUE_MISSIONS: readonly RescueMissionDefinition[] = Object.freeze<RescueMissionDefinition[]>([
  {
    heroId: 'onukatome',
    tier: 'SSS',
    titleVi: 'Giải Cứu Onu-katome',
    titleEn: 'Rescue Onu-katome',
    subtitleVi: 'Xạ Thủ Nhật Thực · Tier SSS (Không Gacha / Không Bán)',
    subtitleEn: 'Eclipse Marksman · Tier SSS (Rescue Exclusive)',
    accentHex: '#38bdf8',
    requiredSealCount: 3,
    requiredSealIds: ['seal_campaign', 'seal_expedition', 'seal_survival'],
    requiresCelestialGate: true,
    requiresMap8Cleared: true,
    arenaMapId: 'map10',
    enemyWaves: [
      ['rift_stalker', 'void_lancer', 'pressure_sniper'],
      ['aegis_tactician', 'mirage_weaver', 'rift_stalker'],
    ],
    bossArchetype: 'boss_raiden',
    bossNameVi: 'CAI NGỤC LÔI ĐÌNH (CỰC KHÓ)',
    bossNameEn: 'THUNDER WARDEN (EXTREME HARD)',
    hpMult: 5.6,
    atkMult: 4.5,
    defMult: 4.2,
    branchSteps: [
      {
        stepIndex: 0,
        titleVi: 'Nhánh 1 · Đường Tiếp Cận Đài Giam',
        titleEn: 'Branch 1 · Approach to the Detention Spire',
        narrativeVi: 'Ngục Sương Bạc chia làm ba lối tiến quân. Chọn nhánh di chuyển dựa theo lời khai của các quái canh gác:',
        narrativeEn: 'The Silver Mist prison splits into three routes. Choose your tactical approach using enemy intel:',
        options: [
          {
            id: 'onu_s1_dungeon',
            labelVi: 'Đột kích hầm ngầm dưới chân tháp',
            labelEn: 'Raid the lower dungeon vaults',
            detailVi: 'Tiến vào khu giam tối, đối đầu bẫy và lính khiên dày đặc.',
            detailEn: 'Push through dark cells guarded by heavy shields.',
            isTrueRoute: false,
            bonusHazardNoteVi: 'Đội hình địch được tăng cường giáp chắn.',
            bonusHazardNoteEn: 'Enemy squad gains reinforced shields.',
          },
          {
            id: 'onu_s1_westwind',
            labelVi: 'Leo cầu treo phía Tây nơi gió tắt đuốc',
            labelEn: 'Scale the West Wind suspension bridge',
            detailVi: 'Lần theo hướng gió tây lạnh giá tiến thẳng lên lồng treo không trung.',
            detailEn: 'Follow the biting west wind straight to the suspended cage.',
            isTrueRoute: true,
            bonusHazardNoteVi: 'Đúng tuyến mật đạo dẫn tới vị trí giam Onu-katome.',
            bonusHazardNoteEn: 'True route leading directly to Onu-katome.',
          },
          {
            id: 'onu_s1_gate',
            labelVi: 'Phá thẳng cổng sắt phía Đông',
            labelEn: 'Breach the East Iron Gate head-on',
            detailVi: 'Gây báo động toàn pháo đài và kéo quân tiếp viện.',
            detailEn: 'Triggers full fortress alarm and reinforcements.',
            isTrueRoute: false,
            bonusHazardNoteVi: 'Báo động khiến kẻ địch phản công quyết liệt hơn.',
            bonusHazardNoteEn: 'Fortress alarm heightens enemy aggression.',
          },
        ],
      },
      {
        stepIndex: 1,
        titleVi: 'Nhánh 2 · Phá Xiềng Nhật Thực',
        titleEn: 'Branch 2 · Sever the Eclipse Chains',
        narrativeVi: 'Lồng treo đang dẫn điện cao thế. Bạn quyết định hành động nào trước khi Cai Ngục lao tới?',
        narrativeEn: 'The hanging cage surges with high-voltage arcs. Choose your tactical move:',
        options: [
          {
            id: 'onu_s2_conduit',
            labelVi: 'Cắt đứt dây dẫn sét trên đỉnh tháp',
            labelEn: 'Sever the spire’s top lightning conduit',
            detailVi: 'Ngắt nguồn điện từ trên cao khiến xiềng xích tự rã rời.',
            detailEn: 'Cuts power from above, shattering the restraints.',
            isTrueRoute: true,
            bonusHazardNoteVi: 'Giải phóng cây Cung Nhật Thực cho Onu-katome!',
            bonusHazardNoteEn: 'Frees Onu-katome’s Eclipse Longbow!',
          },
          {
            id: 'onu_s2_lock',
            labelVi: 'Dùng lực chém nát ổ khóa sắt phía dưới',
            labelEn: 'Smash the lower iron padlock directly',
            detailVi: 'Ổ khóa kích hoạt phản hồi điện giật khóa chặt cửa lồng.',
            detailEn: 'Triggers an arc lockdown sealing the cage.',
            isTrueRoute: false,
            bonusHazardNoteVi: 'Khóa dự phòng đóng sập — không thể triệu hồi Onu-katome.',
            bonusHazardNoteEn: 'Failsafe lock seals—prevents recruitment.',
          },
        ],
      },
    ],
    callToTeam: {
      id: 'ctt_onukatome',
      summaryVi: 'Hạ Cai Ngục với HP ≥ 40% & Hạng Phong Cách ≥ A',
      summaryEn: 'Defeat the Warden with HP ≥ 40% & Style Rank ≥ A',
      minHpRatio: 0.4,
      minStyleGrade: 'A',
    },
  },
  {
    heroId: 'mogolle',
    tier: 'SSS',
    titleVi: 'Giải Cứu Mogolle',
    titleEn: 'Rescue Mogolle',
    subtitleVi: 'Pháp Sư Tinh Cầu · Tier SSS (Không Gacha / Không Bán)',
    subtitleEn: 'Astral Codex Mage · Tier SSS (Rescue Exclusive)',
    accentHex: '#c084fc',
    requiredSealCount: 3,
    requiredSealIds: ['seal_campaign', 'seal_boss_rush', 'seal_elite_pvp'],
    requiresCelestialGate: true,
    requiresMap8Cleared: true,
    arenaMapId: 'map11',
    enemyWaves: [
      ['mirage_weaver', 'aegis_tactician', 'chrono_warden'],
      ['void_lancer', 'mirage_weaver', 'rift_stalker'],
    ],
    bossArchetype: 'boss_vexa',
    bossNameVi: 'GIÁM NGỤC ẢO ẢNH VEXA (CỰC KHÓ)',
    bossNameEn: 'MIRAGE JAILER VEXA (EXTREME HARD)',
    hpMult: 5.9,
    atkMult: 4.7,
    defMult: 4.5,
    branchSteps: [
      {
        stepIndex: 0,
        titleVi: 'Nhánh 1 · Sảnh Ba Tấm Gương',
        titleEn: 'Branch 1 · Hall of Three Mirrors',
        narrativeVi: 'Giữa mê cung gương của Ảo Ảnh Pháp Sư, ba cánh cổng hiện ra trước mắt bạn:',
        narrativeEn: 'Inside the Mirage Weaver’s hall, three mirrored portals shimmer before you:',
        options: [
          {
            id: 'mog_s1_gold',
            labelVi: 'Bước qua tấm gương viền vàng phản chiếu hào quang',
            labelEn: 'Step through the gilded radiant mirror',
            detailVi: 'Phản chiếu hình ảnh chiến thắng rực rỡ nhưng đầy ảo giác.',
            detailEn: 'Reflects a gleaming illusion of victory.',
            isTrueRoute: false,
            bonusHazardNoteVi: 'Rơi vào bẫy phân thân giả.',
            bonusHazardNoteEn: 'Leads into a mirage decoy trap.',
          },
          {
            id: 'mog_s1_noshadow',
            labelVi: 'Bước vào tấm gương KHÔNG phản chiếu bóng của mình',
            labelEn: 'Enter the mirror casting NO shadow of you',
            detailVi: 'Mặt gương trống rỗng xuyên thẳng qua kết giới vào phòng giam thật.',
            detailEn: 'Pierces the illusion barrier straight to the true chamber.',
            isTrueRoute: true,
            bonusHazardNoteVi: 'Kết giới ảo ảnh sụp đổ, lộ ra đài phong ấn Mogolle.',
            bonusHazardNoteEn: 'Shatters the illusion, revealing Mogolle’s seal.',
          },
        ],
      },
      {
        stepIndex: 1,
        titleVi: 'Nhánh 2 · Hiệu Chỉnh Tinh Trận',
        titleEn: 'Branch 2 · Realign the Star Array',
        narrativeVi: 'Bàn thờ cổ ngữ xung quanh Mogolle đang xoay ngược. Chọn hướng kích hoạt:',
        narrativeEn: 'The ancient star array around Mogolle spins erratically. Choose how to channel it:',
        options: [
          {
            id: 'mog_s2_blood',
            labelVi: 'Nhỏ máu kích hoạt ấn đỏ của Vexa',
            labelEn: 'Offer blood to Vexa’s crimson sigil',
            detailVi: 'Dòng huyết lực tăng sức mạnh cho ngục giam.',
            detailEn: 'Empowers the prison ward instead.',
            isTrueRoute: false,
            bonusHazardNoteVi: 'Mogolle từ chối kẻ dùng huyết thuật.',
            bonusHazardNoteEn: 'Mogolle rejects blood magic.',
          },
          {
            id: 'mog_s2_north',
            labelVi: 'Đảo ngược tinh trận xoay về hướng Sao Bắc',
            labelEn: 'Invert the star array toward the North Star',
            detailVi: 'Giải trừ ma lực giam cầm và đồng bộ với Tinh Điển của Mogolle.',
            detailEn: 'Nullifies the prison seal and resonates with Mogolle’s Codex.',
            isTrueRoute: true,
            bonusHazardNoteVi: 'Mogolle đáp lại lời triệu hồi!',
            bonusHazardNoteEn: 'Mogolle answers the astral call!',
          },
        ],
      },
    ],
    callToTeam: {
      id: 'ctt_mogolle',
      summaryVi: 'Phá Thế Boss ≥ 1 lần & thắng trận Cực Khó',
      summaryEn: 'Guard-Break the Boss ≥ 1 time & win the Extreme battle',
      minBossBreaks: 1,
    },
  },
  {
    heroId: 'ruanguang',
    tier: 'SSS Max',
    titleVi: 'Giải Cứu RuanGuang',
    titleEn: 'Rescue RuanGuang',
    subtitleVi: 'Đấu Sĩ Liệt Nhật · Tier SSS Max (Cực Hạn · 1 hoặc Không)',
    subtitleEn: 'Solar Sovereign Fighter · Tier SSS Max (Extreme · 1 or None)',
    accentHex: '#f59e0b',
    requiredSealCount: 5,
    requiredSealIds: ['seal_campaign', 'seal_expedition', 'seal_survival', 'seal_boss_rush', 'seal_elite_pvp'],
    requiresCelestialGate: true,
    requiresMap8Cleared: true,
    arenaMapId: 'map9',
    enemyWaves: [
      ['void_lancer', 'aegis_tactician', 'armor_breaker'],
      ['rift_stalker', 'mirage_weaver', 'aegis_tactician'],
    ],
    bossArchetype: 'boss_daritod',
    bossNameVi: 'HUYỄN THÂN DARITOD — CANH NGỤC LIỆT NHẬT',
    bossNameEn: 'DARITOD PHANTOM — SOLAR JAILER',
    hpMult: 6.8,
    atkMult: 5.2,
    defMult: 5.0,
    branchSteps: [
      {
        stepIndex: 0,
        titleVi: 'Nhánh 1 · Ngưỡng Cửa Lò Liệt Nhật',
        titleEn: 'Branch 1 · Threshold of the Solar Crucible',
        narrativeVi: 'Thành Liệt Nhật rực cháy trước mặt. Bạn tiến vào bằng lối nào?',
        narrativeEn: 'The Solar Crucible blazes ahead. Choose your point of entry:',
        options: [
          {
            id: 'ruan_s1_east',
            labelVi: 'Đi đường vòng cổng phía Đông có vách che chắn',
            labelEn: 'Flank through the shielded East Gate',
            detailVi: 'Giảm hỏa lực ban đầu nhưng đi ngược tinh thần chiến đấu.',
            detailEn: 'Reduces initial heat but skirts the true trial.',
            isTrueRoute: false,
            bonusHazardNoteVi: 'RuanGuang coi thường lối né tránh.',
            bonusHazardNoteEn: 'RuanGuang scorns taking cover.',
          },
          {
            id: 'ruan_s1_main',
            labelVi: 'Đạp thẳng vào Cổng Chính Điện không che chắn',
            labelEn: 'March straight through the unshielded Main Gate',
            detailVi: 'Đối mặt trực diện toàn bộ binh đoàn Quân Sư Kết Giới.',
            detailEn: 'Face the entire Aegis legion head-on.',
            isTrueRoute: true,
            bonusHazardNoteVi: 'Ánh mắt RuanGuang khóa chặt vào ý chí của bạn!',
            bonusHazardNoteEn: 'RuanGuang’s gaze locks onto your resolve!',
          },
        ],
      },
      {
        stepIndex: 1,
        titleVi: 'Nhánh 2 · Cột Trói Liệt Hỏa',
        titleEn: 'Branch 2 · Pillar of Solar Chains',
        narrativeVi: 'Ngọn lửa nhật thực bao quanh chiến kích của RuanGuang. Bạn xử lý thế nào?',
        narrativeEn: 'Eclipse fire coils around RuanGuang’s halberd. Decide:',
        options: [
          {
            id: 'ruan_s2_quench',
            labelVi: 'Dùng băng lực dập tắt ngọn lửa quanh cột',
            labelEn: 'Quench the flames with frost energy',
            detailVi: 'Lửa tắt nhưng chiến ý của RuanGuang cũng rơi vào ngủ say.',
            detailEn: 'Extinguishes the blaze—and his fighting spirit.',
            isTrueRoute: false,
            bonusHazardNoteVi: 'Lõi liệt nhật nguội lạnh.',
            bonusHazardNoteEn: 'The solar core goes cold.',
          },
          {
            id: 'ruan_s2_ember',
            labelVi: 'Ném tàn lửa vào lõi nhật thực để bùng cháy chiến ý',
            labelEn: 'Feed embers into the eclipse core to ignite his war-spirit',
            detailVi: 'Bùng nổ hào quang liệt nhật phá tan lớp gỉ sắt phong ấn!',
            detailEn: 'Erupts in solar radiance, cracking the ancient seal!',
            isTrueRoute: true,
            bonusHazardNoteVi: 'RuanGuang bừng tỉnh, sẵn sàng thử thách bạn!',
            bonusHazardNoteEn: 'RuanGuang awakens to test your mettle!',
          },
        ],
      },
      {
        stepIndex: 2,
        titleVi: 'Nhánh 3 · Lời Hiệu Triệu SSS Max',
        titleEn: 'Branch 3 · SSS Max Call-to-Team Oath',
        narrativeVi: 'RuanGuang đã rũ bỏ xiềng xích nhưng vẫn đứng bất động. Bạn chọn thái độ nào?',
        narrativeEn: 'RuanGuang sheds his chains yet stands motionless. Choose your stance:',
        options: [
          {
            id: 'ruan_s3_plead',
            labelVi: 'Khẩn cầu hắn gia nhập để cứu thế giới',
            labelEn: 'Plead for his aid to save the realm',
            detailVi: 'Một chiến thần tối thượng không đi theo lời van xin.',
            detailEn: 'A sovereign warrior never follows pleas.',
            isTrueRoute: false,
            bonusHazardNoteVi: 'RuanGuang quay lưng bỏ đi sau trận chiến.',
            bonusHazardNoteEn: 'RuanGuang walks away after the battle.',
          },
          {
            id: 'ruan_s3_duel',
            labelVi: 'Chĩa vũ khí thách đấu trực diện trước mặt hắn',
            labelEn: 'Raise your weapon and issue a direct challenge',
            detailVi: 'Chứng minh thực lực bằng đòn liên hoàn và phản công chuẩn xác!',
            detailEn: 'Prove your dominance through combo mastery and perfect counters!',
            isTrueRoute: true,
            bonusHazardNoteVi: 'Thỏa mãn đủ 3 nhánh thật — Hoàn thành điều kiện chiến đấu để chiêu mộ!',
            bonusHazardNoteEn: 'All 3 true branches aligned—clear the combat trial to recruit him!',
          },
        ],
      },
    ],
    callToTeam: {
      id: 'ctt_ruanguang',
      summaryVi: 'Đạt Combo tối đa ≥ 25 & Né/Phản hoàn hảo ≥ 2 lần trước Huyễn Thân Daritod',
      summaryEn: 'Reach Max Combo ≥ 25 & ≥ 2 Perfect Parries/Dodges vs Daritod Phantom',
      minMaxCombo: 25,
      minPerfectParryOrDodge: 2,
    },
  },
  {
    heroId: 'shurunji',
    tier: 'SSS Max',
    titleVi: 'Giải Cứu Shurunji',
    titleEn: 'Rescue Shurunji',
    subtitleVi: 'Sát Thủ Hư Bóng · Tier SSS Max (Cực Hạn · 1 hoặc Không)',
    subtitleEn: 'Void-Shadow Assassin · Tier SSS Max (Extreme · 1 or None)',
    accentHex: '#f43f5e',
    requiredSealCount: 5,
    requiredSealIds: ['seal_campaign', 'seal_expedition', 'seal_survival', 'seal_boss_rush', 'seal_elite_pvp'],
    requiresCelestialGate: true,
    requiresMap8Cleared: true,
    arenaMapId: 'map12',
    enemyWaves: [
      ['rift_stalker', 'void_lancer', 'mirage_weaver'],
      ['aegis_tactician', 'rift_stalker', 'void_lancer'],
    ],
    bossArchetype: 'boss_daritod',
    bossNameVi: 'DARITOD — BÓNG TỐI ĐOẠT MỆNH',
    bossNameEn: 'DARITOD — EXECUTIONER OF NOTHINGNESS',
    hpMult: 7.0,
    atkMult: 5.4,
    defMult: 5.1,
    branchSteps: [
      {
        stepIndex: 0,
        titleVi: 'Nhánh 1 · Truy Dấu Trong Cấm Địa',
        titleEn: 'Branch 1 · Tracking in the Waning Vault',
        narrativeVi: 'Hai hành lang mở ra trong Tinh Đài Hư Ảnh:',
        narrativeEn: 'Two passages split inside the Astral Observatory:',
        options: [
          {
            id: 'shu_s1_lit',
            labelVi: 'Đi theo hành lang thắp đầy đuốc tinh quang',
            labelEn: 'Follow the starlit torch corridor',
            detailVi: 'Dễ quan sát nhưng hoàn toàn trống rỗng.',
            detailEn: 'Clear visibility, yet devoid of his trail.',
            isTrueRoute: false,
            bonusHazardNoteVi: 'Đó chỉ là đường nghi binh của Thương Kỵ.',
            bonusHazardNoteEn: 'A decoy patrol route.',
          },
          {
            id: 'shu_s1_silent',
            labelVi: 'Lách vào vết nứt im lặng không có tiếng vang',
            labelEn: 'Slip into the silent rift with zero echo',
            detailVi: 'Dấu chân biến mất, cảm nhận sát khí mảnh như sợi chỉ.',
            detailEn: 'Footsteps fade as razor-thin killing intent emerges.',
            isTrueRoute: true,
            bonusHazardNoteVi: 'Tìm đúng nơi Shurunji đang ẩn thân.',
            bonusHazardNoteEn: 'Located Shurunji’s true sanctuary.',
          },
        ],
      },
      {
        stepIndex: 1,
        titleVi: 'Nhánh 2 · Tiếng Chuông Đồng',
        titleEn: 'Branch 2 · Toll of the Bronze Bell',
        narrativeVi: 'Tiếng chuông đồng vang lên giữa ngục Bóng Khuyết. Bạn làm gì ngay lập tức?',
        narrativeEn: 'A bronze bell tolls across the Waning Vault. React immediately:',
        options: [
          {
            id: 'shu_s2_extinguish',
            labelVi: 'TẮT toàn bộ ánh sáng và bước thẳng vào bóng tối',
            labelEn: 'EXTINGUISH all light and step into pitch darkness',
            detailVi: 'Trùng khớp ám hiệu cổ của sát thủ hư bóng!',
            detailEn: 'Matches the shadow assassin’s secret signal!',
            isTrueRoute: true,
            bonusHazardNoteVi: 'Shurunji nhận diện đồng minh cùng đẳng cấp.',
            bonusHazardNoteEn: 'Shurunji recognizes a peer in the dark.',
          },
          {
            id: 'shu_s2_flare',
            labelVi: 'Thắp sáng pháo hiệu để soi rõ kẻ mai phục',
            labelEn: 'Ignite a bright flare to expose ambushers',
            detailVi: 'Ánh sáng chói phá vỡ khế ước bóng đêm.',
            detailEn: 'Harsh light breaks the shadow pact.',
            isTrueRoute: false,
            bonusHazardNoteVi: 'Shurunji biến mất khỏi vùng sáng.',
            bonusHazardNoteEn: 'Shurunji vanishes from the lit zone.',
          },
        ],
      },
      {
        stepIndex: 2,
        titleVi: 'Nhánh 3 · Khế Ước Song Đao',
        titleEn: 'Branch 3 · Twin-Blade Pact',
        narrativeVi: 'Daritod chắn ngang tinh đài. Chọn chiến thuật kết liễu để Shurunji xuất hiện:',
        narrativeEn: 'Daritod bars the observatory. Pick your combat doctrine:',
        options: [
          {
            id: 'shu_s3_attrition',
            labelVi: 'Đánh phòng ngự kéo dài bào mòn sinh lực địch',
            labelEn: 'Play defensive attrition and outlast the boss',
            detailVi: 'An toàn hơn nhưng đánh mất nhịp đoạt mệnh.',
            detailEn: 'Safer, yet misses the execution window.',
            isTrueRoute: false,
            bonusHazardNoteVi: 'Chậm nhịp khiến khế ước kết liễu hết hiệu lực.',
            bonusHazardNoteEn: 'Too slow—the execution pact expires.',
          },
          {
            id: 'shu_s3_blitz',
            labelVi: 'Tổng lực đoạt mệnh tốc chiến dưới 2 phút',
            labelEn: 'Commit to a lethal blitz execution under 2 minutes',
            detailVi: 'Bứt tốc hạ gục Daritod trong chớp mắt với hạng Style ≥ S!',
            detailEn: 'Eliminate Daritod swiftly with Style Rank ≥ S!',
            isTrueRoute: true,
            bonusHazardNoteVi: 'Khế ước Song Đao kích hoạt — hoàn thành điều kiện chiến đấu để chiêu mộ!',
            bonusHazardNoteEn: 'Twin-Blade Pact active—clear the trial to recruit Shurunji!',
          },
        ],
      },
    ],
    callToTeam: {
      id: 'ctt_shurunji',
      summaryVi: 'Hạ Daritod dưới 120 giây & đạt Hạng Phong Cách ≥ S',
      summaryEn: 'Defeat Daritod under 120s & achieve Style Rank ≥ S',
      maxClearSeconds: 120,
      minStyleGrade: 'S',
    },
  },
]);

export const RESCUE_MISSION_BY_HERO: Record<LegendaryHeroId, RescueMissionDefinition> =
  RESCUE_MISSIONS.reduce((acc, m) => {
    acc[m.heroId] = m;
    return acc;
  }, {} as Record<LegendaryHeroId, RescueMissionDefinition>);

export function createDefaultRescueProgress(): RescueProgressState {
  return {
    rescuedHeroIds: [],
    discoveredClueIds: [],
    attemptsByHero: {},
    lastFailureHintVi: null,
  };
}

const VALID_CLUE_IDS = new Set(CLUE_DIALOGUE_CATALOG.map((c) => c.id));

export function sanitizeRescueProgress(raw?: Partial<RescueProgressState> | null): RescueProgressState {
  if (!raw || typeof raw !== 'object') return createDefaultRescueProgress();
  const rescuedSet = new Set<LegendaryHeroId>();
  if (Array.isArray(raw.rescuedHeroIds)) {
    for (const id of raw.rescuedHeroIds) {
      if (typeof id === 'string' && isLegendaryRescueHeroId(id)) {
        rescuedSet.add(id);
      }
    }
  }
  const clueSet = new Set<string>();
  if (Array.isArray(raw.discoveredClueIds)) {
    for (const id of raw.discoveredClueIds) {
      if (typeof id === 'string' && VALID_CLUE_IDS.has(id)) {
        clueSet.add(id);
      }
    }
  }
  const attemptsByHero: Partial<Record<LegendaryHeroId, number>> = {};
  if (raw.attemptsByHero && typeof raw.attemptsByHero === 'object') {
    for (const hid of LEGENDARY_HERO_IDS) {
      const n = Number(raw.attemptsByHero[hid] ?? 0);
      if (Number.isFinite(n) && n > 0) attemptsByHero[hid] = Math.floor(n);
    }
  }
  return {
    rescuedHeroIds: LEGENDARY_HERO_IDS.filter((id) => rescuedSet.has(id)),
    discoveredClueIds: CLUE_DIALOGUE_CATALOG.map((c) => c.id).filter((id) => clueSet.has(id)),
    attemptsByHero,
    lastFailureHintVi: typeof raw.lastFailureHintVi === 'string' ? raw.lastFailureHintVi : null,
  };
}

const STYLE_GRADE_ORDER: readonly StyleRankGrade[] = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];

export function meetsStyleGrade(actual: StyleRankGrade, required: StyleRankGrade): boolean {
  return STYLE_GRADE_ORDER.indexOf(actual) >= STYLE_GRADE_ORDER.indexOf(required);
}

/**
 * Evaluates which Cross-Mode Seals the player has earned across Campaign, Expedition,
 * Survival, Boss Rush, and Elite/Style mastery.
 */
export function evaluateEarnedCrossModeSeals(params: {
  expansionProgress: ExpansionProgressState;
  celestialGate: CelestialGateState;
  bestExpeditionAct: number;
  bestExpeditionStage: number;
  bestWave: number;
  bestBossKills: number;
  highestStyleRank: StyleRankGrade;
  eliteProgress: EliteProgressData;
}): CrossModeSealId[] {
  const earned: CrossModeSealId[] = [];
  if (params.expansionProgress.map8_normal_stage >= 20 || params.celestialGate.gateOpened) {
    earned.push('seal_campaign');
  }
  if (
    params.bestExpeditionAct >= 3 ||
    (params.bestExpeditionAct >= 2 && params.bestExpeditionStage >= 5)
  ) {
    earned.push('seal_expedition');
  }
  if (params.bestWave >= 10) {
    earned.push('seal_survival');
  }
  if (params.bestBossKills >= 5) {
    earned.push('seal_boss_rush');
  }
  const hasEliteClear = Object.values(params.eliteProgress?.clearedTiers ?? {}).some(
    (tiers) => Array.isArray(tiers) && tiers.length > 0
  );
  if (hasEliteClear || meetsStyleGrade(params.highestStyleRank, 'S')) {
    earned.push('seal_elite_pvp');
  }
  return earned;
}

export function canStartRescueMission(
  mission: RescueMissionDefinition,
  earnedSeals: readonly CrossModeSealId[],
  celestialGate: CelestialGateState,
  expansionProgress: ExpansionProgressState
): { unlocked: boolean; reasonVi: string; reasonEn: string } {
  if (mission.requiresMap8Cleared && expansionProgress.map8_normal_stage < 20 && !celestialGate.gateOpened) {
    return {
      unlocked: false,
      reasonVi: 'Cần hạ Daritod (Map 8 Ải 20) để mở khóa chiến dịch giải cứu.',
      reasonEn: 'Defeat Daritod (Map 8 Stage 20) to unlock this rescue operation.',
    };
  }
  if (mission.requiresCelestialGate && !celestialGate.gateOpened) {
    return {
      unlocked: false,
      reasonVi: 'Cần lắp đủ 8 Đá Thiên Thể và mở Cổng Nhật Thực (Map 9–12).',
      reasonEn: 'Socket all 8 Celestial Eclipse Stones and open the Gate (Maps 9–12).',
    };
  }
  const missingSeals = mission.requiredSealIds.filter((s) => !earnedSeals.includes(s));
  if (earnedSeals.length < mission.requiredSealCount || missingSeals.length > 0) {
    return {
      unlocked: false,
      reasonVi: `Cần ${mission.requiredSealCount}/5 Ấn Ký Liên Chế Độ (đã có ${earnedSeals.length}/5).`,
      reasonEn: `Requires ${mission.requiredSealCount}/5 Cross-Mode Seals (currently ${earnedSeals.length}/5).`,
    };
  }
  return { unlocked: true, reasonVi: 'Đủ điều kiện xuất kích!', reasonEn: 'Ready to launch!' };
}

/**
 * Checks whether all selected branch option IDs correspond to the true route.
 */
export function isTrueBranchSelection(
  mission: RescueMissionDefinition,
  selectedBranchIds: readonly string[]
): boolean {
  if (selectedBranchIds.length !== mission.branchSteps.length) return false;
  return mission.branchSteps.every((step, idx) => {
    const picked = step.options.find((o) => o.id === selectedBranchIds[idx]);
    return Boolean(picked?.isTrueRoute);
  });
}

export function checkCallToTeamCondition(
  cond: RescueCallToTeamCondition,
  stats: RescueCombatStats
): boolean {
  if (!stats.won) return false;
  if (cond.minHpRatio !== undefined && stats.playerHpRatio < cond.minHpRatio) return false;
  if (cond.minStyleGrade && !meetsStyleGrade(stats.peakStyle, cond.minStyleGrade)) return false;
  if (cond.minMaxCombo !== undefined && stats.maxCombo < cond.minMaxCombo) return false;
  if (
    cond.minPerfectParryOrDodge !== undefined &&
    stats.perfectParryOrDodgeCount < cond.minPerfectParryOrDodge
  ) {
    return false;
  }
  if (cond.minBossBreaks !== undefined && stats.bossBreakCount < cond.minBossBreaks) return false;
  if (cond.maxClearSeconds !== undefined && stats.elapsedSeconds > cond.maxClearSeconds) return false;
  return true;
}

/**
 * Resolves a Rescue Legendary Character attempt with strict "1 or None" recruitment.
 */
export function resolveRescueRunOutcome(
  mission: RescueMissionDefinition,
  stats: RescueCombatStats,
  alreadyRescued: boolean
): RescueRunSummary {
  const trueBranchMatched = isTrueBranchSelection(mission, stats.selectedBranchIds);
  const callToTeamMet = checkCallToTeamCondition(mission.callToTeam, stats);
  const relatedClues = CLUE_DIALOGUE_CATALOG.filter((c) => c.relatedHeroId === mission.heroId);
  const hintClue = relatedClues[0] ?? null;

  if (!stats.won) {
    return {
      heroId: mission.heroId,
      tier: mission.tier,
      won: false,
      trueBranchMatched,
      callToTeamMet: false,
      recruitedHeroId: null,
      alreadyOwned: alreadyRescued,
      soulsEarned: 400,
      emeraldsEarned: 0,
      elapsedSeconds: stats.elapsedSeconds,
      reasonVi: 'Giải cứu thất bại! Kẻ địch Cực Khó đã đánh gục đội hình (0 tướng gia nhập).',
      reasonEn: 'Rescue failed! Extreme Hard forces overwhelmed your squad (0 heroes recruited).',
      hintClueId: hintClue?.id ?? null,
    };
  }

  if (!trueBranchMatched) {
    return {
      heroId: mission.heroId,
      tier: mission.tier,
      won: true,
      trueBranchMatched: false,
      callToTeamMet,
      recruitedHeroId: null,
      alreadyOwned: alreadyRescued,
      soulsEarned: 2200,
      emeraldsEarned: 35,
      elapsedSeconds: stats.elapsedSeconds,
      reasonVi:
        'Hạ được Cai Ngục nhưng CHỌN SAI NHÁNH tiếp cận — dấu tích Huyền Thoại biến mất (0 tướng gia nhập). Hãy đọc lại lời thoại của các quái mạnh & Boss!',
      reasonEn:
        'Warden defeated, but WRONG BRANCH chosen—the Legendary hero vanished (0 heroes recruited). Review enemy & boss dialogues!',
      hintClueId: hintClue?.id ?? null,
    };
  }

  if (!callToTeamMet) {
    return {
      heroId: mission.heroId,
      tier: mission.tier,
      won: true,
      trueBranchMatched: true,
      callToTeamMet: false,
      recruitedHeroId: null,
      alreadyOwned: alreadyRescued,
      soulsEarned: 2800,
      emeraldsEarned: 50,
      elapsedSeconds: stats.elapsedSeconds,
      reasonVi: `Đúng nhánh nhưng chưa đạt Yêu Cầu Triệu Hồi: ${mission.callToTeam.summaryVi} (0 tướng gia nhập).`,
      reasonEn: `True branch reached, but Call-to-Team requirement missed: ${mission.callToTeam.summaryEn} (0 heroes recruited).`,
      hintClueId: hintClue?.id ?? null,
    };
  }

  return {
    heroId: mission.heroId,
    tier: mission.tier,
    won: true,
    trueBranchMatched: true,
    callToTeamMet: true,
    recruitedHeroId: alreadyRescued ? null : mission.heroId,
    alreadyOwned: alreadyRescued,
    soulsEarned: mission.tier === 'SSS Max' ? 8500 : 5500,
    emeraldsEarned: mission.tier === 'SSS Max' ? 180 : 120,
    elapsedSeconds: stats.elapsedSeconds,
    reasonVi: alreadyRescued
      ? `${mission.titleVi} hoàn tất! Nhận thưởng vinh quang (đã sở hữu tướng này).`
      : `GIẢI CỨU THÀNH CÔNG! ${mission.titleVi.replace('Giải Cứu ', '')} (${mission.tier}) đã chính thức gia nhập đội hình!`,
    reasonEn: alreadyRescued
      ? `${mission.titleEn} cleared! Bonus glory rewards granted (hero already owned).`
      : `RESCUE SUCCESS! ${mission.titleEn.replace('Rescue ', '')} (${mission.tier}) has joined your team!`,
    hintClueId: null,
  };
}

/**
 * Discovers any uncollected dialogue clues associated with a spawned enemy/boss archetype.
 */
export function discoverCluesForArchetype(
  currentClueIds: readonly string[],
  archetype: EnemyArchetype
): { nextClueIds: string[]; newlyDiscovered: EnemyDialogueClue | null } {
  const match = CLUE_DIALOGUE_CATALOG.find(
    (c) => c.speakerArchetype === archetype && !currentClueIds.includes(c.id)
  );
  if (!match) return { nextClueIds: [...currentClueIds], newlyDiscovered: null };
  return {
    nextClueIds: [...currentClueIds, match.id],
    newlyDiscovered: match,
  };
}

export function getHeroRoleLabelForRescue(heroId: CharacterId): string {
  switch (heroId) {
    case 'ruanguang': return 'Đấu Sĩ · SSS Max';
    case 'onukatome': return 'Xạ Thủ · SSS';
    case 'shurunji': return 'Sát Thủ · SSS Max';
    case 'mogolle': return 'Pháp Sư · SSS';
    default: return '';
  }
}
