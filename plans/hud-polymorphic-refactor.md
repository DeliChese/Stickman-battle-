# KẾ HOẠCH REFACTOR: HudSnapshot phẳng → HeroStatusPill đa hình

> **Trạng thái (ĐÃ HOÀN TẤT):** Toàn bộ kênh `HeroStatusPill[]`, `SkillHintSnapshot.hudThemeVariant`, bộ nhớ đệm `HudMetaSliceCache` (`metaRevision`), bảng 27 adapter lazy tại `src/game/features/heroHudRegistry.ts`, và việc gỡ 5 field phẳng chết (`resolveActiveTimer`, `resolveCooldown`, `mouttePinned`, `mouttePinTimeLeft`, `moutteSkin`) khỏi `HudSnapshot` đã được triển khai và khóa bằng kiểm thử tự động trong `tests/architectureRefactor.test.mjs`.
> **Dự án:** Stickman Battle (PixiJS v8 + React 19 + TypeScript + Vite)
> **Mục tiêu:** Xoá ~120 field per-hero phẳng trong `HudSnapshot`, thay bằng một kênh đa hình `HeroStatusPill[]`; đồng thời làm nền cho game feel, chiều sâu cơ chế và chống "đại trà" về sau.
> **Nguyên tắc an toàn:** mỗi bước chỉ sửa 1 file (hoặc 1 vùng đỏ bằng bản vá), chạy `npm run build` sau mỗi bước, playtest đủ 3 mode trước khi sang bước mới.
> **Chiến lược tổng:** **Đánh dấu deprecate → dùng kênh mới → xoá field phẳng**. Không xoá field phẳng ngay ở bước đầu vì `App.tsx` còn đọc chúng ở nhiều chỗ ngoài pill.

---

## 1. Lý do (đọc nhanh để hiểu vì sao làm)

Bằng chứng nợ kỹ thuật:

| Vấn đề | Vị trí | Hệ quả |
|---|---|---|
| `HudSnapshot` có ~120 field per-hero nằm phẳng trong 1 interface | `src/game/types.ts:524` (per-hero: dòng 557–624 và 647–709) | Thêm 1 tướng = sửa 3 nơi + UI rối |
| `INITIAL_HUD` lặp lại từng field | `src/game/features/hudDefaults.ts:10` (per-hero: dòng 46–179) | Dễ lệch default |
| Engine ghi snapshot tại 1 điểm duy nhất | `src/game/engine.ts:13049` (khối per-hero: dòng 13089–13257) | Điểm ghi tập trung → refactor được |
| UI đọc pill ở 2 nơi tách rời | `src/components/NewHeroStatusPills.tsx` (wave 1+2) và `src/App.tsx` buff-strip (tướng gốc) | Trùng lặp hiển thị |

Kết luận: đổi từ "1 field cho mỗi chỉ số mỗi tướng" thành "1 đối tượng mô tả cho mỗi pill", UI render chung, không cần biết tướng nào.

---

## 2. Thiết kế đích

### 2.1 Contract mới trong `src/game/types.ts`

```ts
export type HeroPillKind = 'gauge' | 'timer' | 'stack' | 'toggle' | 'text';

export type HeroPillTone =
  | 'default'
  | 'buff'        // xanh dương / lợi ích nhẹ
  | 'danger'      // đỏ / nguy hiểm
  | 'empowered'   // tím/nóng, trạng thái mạnh
  | 'aberration'  // hiệu ứng đặc biệt
  | 'stealth';    // trạng thái ẩn

export type HeroPillIcon =
  | 'sword'
  | 'flame'
  | 'shield'
  | 'clock'
  | 'ghost'
  | 'zap'
  | 'sparkle'
  | 'wind'
  | 'eye'
  | 'crosshair'
  | 'users';

export interface HeroStatusPill {
  id: string;               // khoá ổn định, ví dụ 'ronin.swordIntent'
  characterId: CharacterId; // tướng sở hữu
  kind: HeroPillKind;
  label: string;            // chữ chính (giữ nguyên nhãn hiện tại)
  value?: string;           // chuỗi đã format sẵn (số đếm / giây / %)
  detail?: string;          // phụ, vd '· +15% TỐC'
  tone: HeroPillTone;       // ngữ nghĩa
  cssClass?: string;        // override class chính xác hiện tại, nếu có
  icon: HeroPillIcon;
  priority: number;         // thứ tự hiển thị tăng dần
}
```

### 2.2 Thay đổi trên `HudSnapshot`

- Thêm `statusPills: HeroStatusPill[];`
- Đánh dấu `@deprecated` toàn bộ field per-hero (chưa xoá ở Phase 1). Danh sách chính xác:
  - Ronin: `src/game/types.ts:557-561`
  - Alkone: `src/game/types.ts:562-572`
  - Denrai: `src/game/types.ts:573-582`
  - ChinD: `src/game/types.ts:583-594`
  - Aether: `src/game/types.ts:595-598`
  - Kazetsu: `src/game/types.ts:599-603`
  - G-Nyx: `src/game/types.ts:604-611`
  - Juraen: `src/game/types.ts:612-624`
  - Mujinkafu: `src/game/types.ts:647-656`
  - Takayo: `src/game/types.ts:657-661`
  - Oceanor: `src/game/types.ts:662-665`
  - Huyiyang: `src/game/types.ts:666-673`
  - Kensei: `src/game/types.ts:674-677`
  - Chronos: `src/game/types.ts:678-682`
  - Nagozae: `src/game/types.ts:683-686`
  - ZhiMing: `src/game/types.ts:687-698`
  - TFuneon: `src/game/types.ts:699-709`
- **Giữ nguyên** các field mode `duel*` (dòng 625–636) và `pvpLocal*` (dòng 637–646) — ngoài phạm vi đợt này.

### 2.3 Luồng dữ liệu đích

```mermaid
flowchart TD
  A[engine emitHud] --> B[buildStatusPills]
  B --> C[HudSnapshot.statusPills]
  C --> D[NewHeroStatusPills render chung]
  C --> E[App buff-strip render chung]
  F[types.ts HeroStatusPill] --> B
  G[hero controllers va private fields] --> B
```

---

## 3. Quy tắc an toàn bắt buộc

1. `src/game/engine.ts` (12.562 dòng) và `src/App.tsx` (2.496 dòng) là **VÙNG ĐỎ**: chỉ sửa bằng **Bản Vá Tìm & Thay Thế**, cấm xuất lại cả file.
2. `src/game/types.ts`, `src/game/features/hudDefaults.ts`, `src/components/NewHeroStatusPills.tsx` là **VÙNG XANH**: sửa/tạo được trọn file.
3. Không đổi nhãn hiển thị (chữ trên pill) — chỉ đổi cách truyền. Nếu nghi ngờ, giữ nguyên chuỗi cũ.
4. Chạy `npm run build` (`tsc -b && vite build`) sau mỗi file, phải ra `✓ built` xanh.
5. Sau mỗi phase: mở game test 3 mode `Survival`, `Boss Rush`, `Training` xác nhận pill hiện đúng, HUD nút bấm không lỗi.
6. Không đụng logic combat, không đổi số cân bằng.

---

## 4. PHASE 1 — Kênh pill mới (giữ nguyên hành vi, chưa xoá field phẳng)

### Bước 1a — `src/game/types.ts` (Vùng Xanh, sửa trọn file)

1. Thêm `HeroPillKind`, `HeroPillTone`, `HeroPillIcon`, `HeroStatusPill` (copy Section 2.1).
2. Trong `HudSnapshot`, thêm `statusPills: HeroStatusPill[];` ngay trước khối per-hero.
3. Thêm chú thích `/** @deprecated migrate to statusPills */` lên từng field per-hero (chưa xoá).
4. Chạy `npm run build`.

### Bước 1b — `src/game/features/hudDefaults.ts` (Vùng Xanh)

1. Thêm `statusPills: [],` vào `INITIAL_HUD` (đặt cạnh các field cũ, vd sau `dodgeMaxCooldown`).
2. Giữ nguyên các field per-hero cũ (chưa xoá).
3. Chạy `npm run build`.

### Bước 1c — `src/game/engine.ts`: thêm `buildStatusPills()` (Vùng Đỏ, bản vá)

Thêm method mới (đặt cạnh `emitHud`, trước dòng `src/game/engine.ts:13037`):

```ts
private buildStatusPills(): HeroStatusPill[] {
  const pills: HeroStatusPill[] = [];
  // Gọi theo từng nhóm tướng, điều kiện đúng như nhãn cũ (xem bảng Section 5).
  // Mẫu:
  if (this.characterId === 'ronin' && this.roninSwordIntent > 0) {
    pills.push({
      id: 'ronin.swordIntent',
      characterId: 'ronin',
      kind: 'stack',
      label: 'KIẾM Ý',
      value: `${this.roninSwordIntent}/5`,
      tone: 'default',
      cssClass: 'sword-intent',
      icon: 'flame',
      priority: 10,
    });
  }
  // ... đầy đủ theo bảng Section 5
  return pills.sort((a, b) => a.priority - b.priority);
}
```

Quy tắc:
- Đọc đúng các field/controller mà `emitHud` hiện đang đọc (xem Section 5 cột "Nguồn đọc").
- Format `value` bằng chuỗi sẵn (engine đã có sẵn các `Number(...toFixed(1))`).
- `priority` giữ đúng thứ tự hiển thị hiện tại: tướng gốc theo thứ tự buff-strip, wave theo thứ tự trong `NewHeroStatusPills.tsx`.

### Bước 1d — `src/game/engine.ts`: nối pill vào snapshot (Vùng Đỏ, bản vá)

Trong `emitHud`, thêm 1 dòng vào object truyền cho `onHudUpdate` (đặt sau `dodgeMaxCooldown`, trước khối per-hero tại dòng 13089):

```ts
statusPills: this.buildStatusPills(),
```

**Chưa xoá khối per-hero (dòng 13089–13257) ở bước này.** Chạy `npm run build`.

### Bước 1e — `src/components/NewHeroStatusPills.tsx` (Vùng Xanh, viết lại trọn file)

Viết lại thành render chung:

```tsx
import { Clock, Crosshair, Eye, Flame, Ghost, Shield, Sparkles, Swords, Users, Wind, Zap } from 'lucide-react';
import { HeroPillIcon, HudSnapshot } from '../game/types';

const ICONS: Record<HeroPillIcon, typeof Flame> = {
  sword: Swords, flame: Flame, shield: Shield, clock: Clock, ghost: Ghost,
  zap: Zap, sparkle: Sparkles, wind: Wind, eye: Eye, crosshair: Crosshair, users: Users,
};

function pillClass(pill: HudSnapshot['statusPills'][number]): string {
  if (pill.cssClass) return `buff-pill ${pill.cssClass}`;
  const toneClass: Record<string, string> = {
    default: '', buff: 'empowered', danger: 'venom-danger',
    empowered: 'empowered', aberration: 'aberration', stealth: 'stealth',
  };
  return `buff-pill ${toneClass[pill.tone]}`.trim();
}

export function NewHeroStatusPills({ hud }: { hud: HudSnapshot }) {
  return (
    <>
      {hud.statusPills.map((pill) => {
        const Icon = ICONS[pill.icon] ?? Sparkles;
        return (
          <div key={pill.id} className={pillClass(pill)}>
            <Icon size={14} /> {pill.label}
            {pill.value ? ` ${pill.value}` : ''}
            {pill.detail ? ` ${pill.detail}` : ''}
          </div>
        );
      })}
    </>
  );
}
```

**Lưu ý quan trọng:** chữ hiển thị phải khớp y hệt nhãn cũ. Nếu một pill cũ có điều kiện lồng nhau phức tạp (vd TFuneon stance), engine phải tự chọn `label` + `value` + `detail` + `tone`/`cssClass` trước khi đẩy pill — component chỉ render, KHÔNG chứa logic điều kiện.

### Bước 1f — `src/App.tsx`: thay buff-strip (Vùng Đỏ, bản vá)

1. Tìm khối `<div className="buff-strip font-display">` (bắt đầu `src/App.tsx:824`).
2. Thay toàn bộ phần JSX điều kiện per-hero bên trong bằng:

```tsx
<div className="buff-strip font-display">
  {hud.statusPills.map((pill) => {
    const Icon = PILL_ICONS[pill.icon] ?? Sparkles;
    return (
      <div key={pill.id} className={pillClass(pill)}>
        <Icon size={14} /> {pill.label}
        {pill.value ? ` ${pill.value}` : ''}
        {pill.detail ? ` ${pill.detail}` : ''}
      </div>
    );
  })}
</div>
```

3. Đặt `PILL_ICONS` và `pillClass` là helper dùng chung (có thể export từ `NewHeroStatusPills.tsx` hoặc tạo `src/components/heroStatusPillRender.tsx` riêng — khuyến nghị tạo file riêng để cả `App.tsx` và `NewHeroStatusPills.tsx` cùng import).
4. **Chú ý:** `App.tsx` còn đọc field per-hero ở các chỗ KHÁC (đồng hồ coin `denrai*` quanh dòng 800–820, nhãn nút kỹ năng quanh dòng 1616–1993). **Chưa đụng các chỗ đó ở Phase 1** — vì field phẳng vẫn còn nên code cũ vẫn chạy.
5. Chạy `npm run build`.

### Bước 1g — Kiểm chứng Phase 1

- `npm run build` xanh.
- Test 3 mode: pill của từng tướng hiện đúng và đúng thứ tự; không có pill thừa/thiếu.
- So sánh với bản cũ bằng mắt: nhãn, màu, icon giữ nguyên.

---

## 5. BẢNG MIGRATION CHUẨN (dùng cho `buildStatusPills`)

> Cột "Nguồn đọc" là field/controller mà `emitHud` đang đọc (xem `src/game/engine.ts:13089-13257`). Cột "Điều kiện" và "label" khớp với `App.tsx` buff-strip và `NewHeroStatusPills.tsx`. **Giữ nguyên chuỗi chữ.**

### 5.1 Tướng gốc (hiện trong `App.tsx` buff-strip)

| id | Nguồn đọc | Điều kiện | label | value | detail | tone | cssClass | icon | prio |
|---|---|---|---|---|---|---|---|---|---|
| ronin.swordIntent | `this.roninSwordIntent` | `> 0` | `KIẾM Ý` | `X/5` | — | default | `sword-intent` | flame | 10 |
| ronin.dmgResist | `this.roninDmgResistTimer` | `> 0` | `-20% ST NHẬN` | `(Xs)` | — | default | `resist` | shield | 11 |
| alkone.bloodRage | `this.alkoneBloodRageTimer`, `this.alkoneRageStacks` | `> 0` | `HUYẾT NỘ` | `(Xs)` | `NỘ n/6` hoặc `NỘ n 🔥 100% CRIT` khi `>= 6` | empowered | `blood-rage` | flame | 20 |
| alkone.basicStrikes | `this.alkoneBasicStrikes` | `bloodRage <= 0 && > 0` | `NHỊP DAO` | `n/5` | — | default | `daggers` | sword | 21 |
| alkone.daggers | `this.triangleDaggers.length`, `this.alkoneDaggersCollected`, `maxDaggerTimer` | `> 0` | `PHI ĐAO` | `c/3` | `(Xs) · [R] TỐC BIẾN` | default | `daggers` | zap | 22 |
| alkone.stabReady | `this.alkonePrimedStabTimer` | `> 0` | `CLICK / J · CHÍCH CƯỜNG HÓA` | — | — | empowered | `stab-ready` | sword | 23 |
| denrai.stealth | `this.denraiStealthTimer` | `> 0` | `TÀNG HÌNH` | `(Xs)` | — | stealth | `stealth` | eye | 30 |
| chind.aberrant | `this.isChindAberration()` | true | `DỊ THỂ · +15% ST · -10% CD` | — | — | aberration | `aberration` | sparkle | 40 |
| chind.aimE | `this.player.state === 'chindAimE'`, `this.chindAimTimer` | aiming | `RADAR` | `(Xs)` | `CLICK/E PHÓNG XÍCH` | aberration | `chind-radar` | crosshair | 41 |
| chind.substitute | `this.chindSubstituteTimer` | `> 0` | `THẾ THÂN` | `(Xs)` | — | default | `sakura-sub` | shield | 42 |
| chind.swordMode | `this.characterId === 'chind' && this.sakuraPetals.length > 0` | true | `HOA ANH ĐÀO` | `(n)` | `[LMB] CRIT · [RMB] BIẾN HOA` + ` · [F] GỌI HOA` nếu recall | default | `sakura-sword` | sword | 43 |
| chind.bleed | `this.chindMarks.getMaxMarks()`, `this.enemies...combatWeakenTimer` | `bleed>0 \|\| weakened>0` | `VẾT CẮT n/7` + `m ĐỊCH SUY YẾU -30%` | — | — | danger/empowered khi bleed>=5 | `venom-danger`/`empowered` | flame | 44 |
| aether.beam | `this.aetherBeamTimer` | `> 0` | `LÔI QUANG 360°` | `(Xs)` | `GIỮ LMB XOAY` | aberration | `aberration` | zap | 50 |
| aether.storm | `this.aetherStormTimer`, `this.aetherAltitudeMeters` | `> 0` | `BÃO SÉT` | `(Xs)` | `Xm · [W/S] BAY` | aberration | `aberration` | sparkle | 51 |
| kazetsu.wind | `this.kazetsu.wind`, `this.kazetsu.primedTimer` | luôn khi là kazetsu | `PHONG LỰC n/100` hoặc `PHONG KHAI (Xs)` | — | `(+8% TỐC)` khi wind>=50; `ĐÁNH PHÓNG LỐC` khi primed | empowered/buff | `empowered`/`resist` | wind | 60 |
| kazetsu.storm | `this.kazetsu.isStormActive()` | true | `CUỒNG PHONG CỬU THIÊN` | — | — | empowered | `empowered` | sparkle | 61 |
| kazetsu.postQ | `this.kazetsu.postQSpeedTimer` | `> 0` | `HẬU PHONG · +15% TỐC` | `(Xs)` | — | default | `resist` | wind | 62 |
| gnyx.puppet | `this.gnyx.puppetHp/Max`, `this.gnyx.puppetRespawnTimer`, `this.gnyx.mode` | luôn khi là gnyx | `RỐI` hoặc `RỐI TÁI SINH` | `(Xs)` khi respawn; `hp/max HP` | `GIỮ CHỖ/THEO [R]` | danger khi respawn, empowered khi hold | `venom-danger`/`empowered`/`resist` | users | 70 |
| gnyx.chain | `this.gnyx.chainPullTimer` | `> 0` | `CHUYỀN CHỈ` | `(Xs)` | `[E] MIỄN CD (+30%)` | empowered | `empowered` | zap | 71 |
| gnyx.stage | `this.gnyx.stageTimer`, `this.gnyx.linkedEnemyIds.size` | `> 0` | `SÂN KHẤU RỐI` | `(Xs)` | `n ĐỊCH (LAN 62%)` | aberration | `aberration` | sparkle | 72 |
| juraen.form | `this.juraen.form/hasLance/ammo/maxAmmo/heat/overheatTimer` | luôn khi là juraen | `THƯƠNG`/`PHÁO`/`DAO (MẤT GIÁO)` | — | `ĐẠN a/b · NHIỆT n%` + phụ theo trạng thái | danger khi mất giáo/quá nhiệt, empowered khi heat>=60 | `venom-danger`/`empowered`/`resist` | crosshair | 80 |
| juraen.aimE | `this.juraen.aimingE` | true | `CLICK BỔ NHÀO (150 ST + CHOÁNG 1s)` | — | — | empowered | `empowered` | crosshair | 81 |
| juraen.aimQ | `this.juraen.aimingQ`, `this.juraen.aimQTimer` | true | `PHI GIÁO` | `(Xs)` | `CLICK/Q PHI (HEADSHOT TẤT SÁT)` | aberration | `aberration` | flame | 82 |
| mujinkafu.mana | `this.mujinkafu.mana/maxMana` | luôn khi là mujinkafu | `MANA n/100` | — | phụ theo drawing/perf-sheathe | danger khi mana<14 | `venom-danger`/`resist` | zap | 90 |

> Các pill Mujinkafu còn lại (TotalMarks, PerfectSheathe, Afterimage, DrawingQ + DrawStrokes/Intersections) đang hiển thị ở phần dưới `App.tsx` buff-strip — **đọc tiếp phần chưa liệt kê quanh `src/App.tsx:1013+`** và thêm vào bảng theo cùng khuôn mẫu (giữ nguyên chữ).

### 5.2 Tướng Wave 1+2 (hiện trong `NewHeroStatusPills.tsx`)

| id | Nguồn đọc (controller) | Điều kiện | label/value/detail (giữ nguyên) | tone | cssClass | icon | prio |
|---|---|---|---|---|---|---|---|
| takayo.robot | `this.takayo.robotTimer` | `> 0` | `ROBOT (Xs) · +60 GIÁP · +55% ST · [E] TÊN LỬA` | aberration | `aberration` | shield | 100 |
| takayo.missile | `this.takayo.missileChannelTimer` | `> 0` | `TÊN LỬA NGỰC (Xs) · DI CHUỘT NGẮM` | empowered | `empowered` | flame | 101 |
| takayo.vision | `this.takayo.visionTimer` | `> 0 && robotTimer <= 0` | `TẦM NHÌN +20% (Xs) · n ĐỊCH GIẢM ATK` | default | `resist` | sparkle | 102 |
| oceanor.shark | `this.oceanor.isSharkActive()`, `getSharkPhase()` | active | `CÁ MẬP TRẮNG LAO TỚI (250% ATK)` hoặc `KÉO ĐỊCH → ĐINH BA & SÉT` | empowered | `empowered` | flame | 110 |
| oceanor.soaked | `this.oceanor.getSoakedCount()` | `> 0` | `THỦY ẤN: n ĐỊCH (+15% ST E)` | default | `resist` | zap | 111 |
| huyiyang.charge | `this.huyiyang.chargeStanceActive`, `chargePower`, `getChargeMode()` | charging | `CĂN LỰC n% (TRỜI/NGANG) · THẢ NÉM \| RMB/ESC HỦY` | aberration | `aberration` | flame | 120 |
| huyiyang.throw | `throwCount`, `getPowderTargetsCount()` | `!charging` | `PHÁO ĐỎ n/2 · NGÒI NỔ: m ĐỊCH` hoặc `TAM LIÊN PHÁO SẴN SÀNG (3 PHÁO)` | empowered/other | `empowered`/`resist` | flame | 121 |
| huyiyang.ult | `isUltActive()`, `getUltMode()` | active | `LONG PHÁO CÔNG PHÁ` hoặc `PHÁO HOA CỬU THIÊN` | aberration | `aberration` | sparkle | 122 |
| kensei.domain | `this.kensei.domainTimer` | `> 0` | `KIẾM VỰC (Xs) · PARRY 0.4s · ẢO ẢNH KIẾM` | aberration | `aberration` | sword | 130 |
| kensei.qi | `qiStacks`, `isParryActive()` | `>0 \|\| parry` | `TUYỆT PHẢN · CHẶN 100% ST` hoặc `KIẾM KHÍ n/3 (+35% ST)` | empowered/other | `empowered`/`resist` | shield | 131 |
| chronos.timestop | `this.chronos.timeStopTimer`, `getTotalStoredDamage()` | `> 0` | `ĐÓNG BĂNG (Xs) · TÍCH TRỮ n ST (+25%)` | aberration | `aberration` | clock | 140 |
| chronos.ghost | `getPastSnapshot()`, `getRewindHealPreview()` | ghost ready && !timestop | `BÓNG 3.5s · [E] TUA VỀ (+n HP)` | empowered/other | `empowered`/`resist` | clock | 141 |
| nagozae.clone | `getCloneCount()`, `isSwapReady()` | luôn khi là nagozae | `BÓNG n/3 · [E] HOÁN VỊ NỔ` hoặc `PHÂN THÂN n/3 (45% ST)` | empowered/other | `empowered`/`resist` | ghost | 150 |
| nagozae.ult | `isUltActive()` | active | `BÁCH ẢNH LOẠN TRẢM (6 NHÁT X)` | aberration | `aberration` | sparkle | 151 |
| zhiming.drawQ | `drawingQ`, `drawTimer`, `drawStyleBonus` | drawing | `VẼ RỒNG (Xs) · +n% · [R/RMB] PHÓNG` | aberration | `aberration` | flame | 160 |
| zhiming.dragon | `greatDragon.active` | active | `LONG ĐẠO CỬU THIÊN` | aberration | `aberration` | flame | 161 |
| zhiming.drunk | `drunkTimer` | `> 0` | `TÚY KIẾM (Xs) · +28% TĐ · [E] THỔI LỬA` | empowered | `empowered` | flame | 162 |
| zhiming.hangover | `hangoverTimer` | `> 0` | `NGẤM RƯỢU (Xs) · -30% TỐC` | danger | `venom-danger` | sparkle | 163 |
| zhiming.fireWine | `getWineTargetCount()`, `getFireTargetCount()`, `getMaxFireStacks()`, `breathTimer`, `breathEmpowered` | `!drawingQ` | `TỬU HỎA CỰC ĐẠI (+65% ST)` / `PHUN LỬA ĐẠO · QUÉT CHUỘT` / `TỬU ĐỘC n · HỎA ĐẠO m/6 (+m*12%) · [NHẢY+E]` | empowered/other | `empowered`/`resist` | flame | 164 |
| tfuneon.smg | `smgActive`, `smgHeat` | active | `TIỂU LIÊN Q · NHIỆT n% (+20% XUYÊN GIÁP)` | aberration | `aberration` | flame | 170 |
| tfuneon.fortify | `isFortifying()`, `rage` | fortifying | `THỦ SWAT (-55% ST · PHẢN 15%) · ỨC CHẾ n/100` | empowered | `empowered` | shield | 171 |
| tfuneon.empowered | `empoweredTimer` | `> 0` | `ỨC CHẾ (Xs) · +30% ST E/Q` | aberration | `aberration` | zap | 172 |
| tfuneon.armor | `armorBuffTimer` | `> 0` | `+25% GIÁP (Xs)` | default | `resist` | shield | 173 |
| tfuneon.stance | `stance`, `ammo`, `maxAmmo`, `reloadTimer`, `rage` | `!smgActive` | `CẬN CHIẾN (-22% ST) · ỨC CHẾ n/100 · [GIỮ E/R]` hoặc `SÚNG TRƯỜNG a/b · ỨC CHẾ n/100 · [GIỮ E/R]` | empowered/other | `empowered`/`resist` | shield | 174 |

> **Lưu ý chung cho bảng:** các cột `value`/`detail` ghi gợi ý; khi triển khai phải copy chuỗi CHÍNH XÁC từ file nguồn (`App.tsx`, `NewHeroStatusPills.tsx`) — không tự bịa chữ.

---

## 6. PHASE 2 — Xoá field phẳng (sau khi pill đã chạy chuẩn)

1. **Kiểm kê toàn bộ reader còn lại** của field per-hero trong `App.tsx` (ngoài buff-strip): đồng hồ coin `denrai*` (~dòng 800–820), nhãn nút kỹ năng (~dòng 1616–1993). Dùng `Ctrl+F` từng tên field để không sót.
2. **Thêm kênh thứ hai nếu cần** — `skillHint` generic cho nhãn nút kỹ năng (tránh để `App.tsx` đọc thẳng field phẳng):
   ```ts
   export interface SkillHintSnapshot {
     basicLabel: string;   // vd 'INF STAB!', 'KHÍ 3/3'
     skillELabel: string;  // vd 'UỐNG RƯỢU' / 'THỔI RƯỢU!'
     skillQLabel: string;  // vd 'BLOOD RAGE' / '15 SWORDS'
     ultReady: boolean;
     ultHighlight: boolean;
     accentHex: string | null;
   }
   ```
   Engine thêm `buildSkillHint(): SkillHintSnapshot` (tập trung logic đang rải trong `App.tsx`), `HudSnapshot` thêm `skillHint: SkillHintSnapshot`.
3. **Migrate từng reader** trong `App.tsx` sang `hud.skillHint` / `hud.statusPills`, xoá nhánh đọc field phẳng.
4. **Chỉ sau khi không còn reader nào**: xoá field per-hero khỏi:
   - `src/game/types.ts` (các dòng Section 2.2)
   - `src/game/features/hudDefaults.ts` (dòng 46–179)
   - `src/game/engine.ts` `emitHud` (dòng 13089–13257)
5. `npm run build` + playtest 3 mode.

---

## 7. PHASE 3 — Game feel (tăng chiều sâu cảm giác)

1. Tạo `src/game/features/gameFeel.ts` (Vùng Xanh mới):
   - Chuẩn hoá 3 tầng đòn: `light` / `heavy` / `finisher` với `hitstop`, `shake`, `flash` mặc định.
   - API: `applyHitFeedback(spec, tone)` gọi `addShake`, `triggerImpactFrame`, `spawnFloatingText`.
2. Đối chiếu `AttackSpec` trong `src/data/attacks/*.json` (đã có `hitstop`/`shake`, vd `src/data/attacks/coreHeroes.json:17-18`) — đảm bảo đòn nặng/kết liễu có giá trị tăng dần rõ rệt, không đồng đều nhàm.
3. Cắm vào `engine.ts` tại nơi xử lý đòn trúng (bản vá mỏng).
4. Chạy `npm run build` + playtest.

## 8. PHASE 4 — Cơ chế đặc trưng chuẩn hoá

1. Tạo `src/game/features/heroIdentity.ts`:
   ```ts
   export interface HeroIdentitySpec {
     characterId: CharacterId;
     resourceName: string;   // 'Kiếm Ý', 'Nhiệt Lưỡi', 'Tửu Độc'
     gain: string;           // cách tạo
     spend: string;          // cách tiêu
     reward: string;         // phần thưởng
     pillId: string;         // liên kết HeroStatusPill.id
   }
   ```
2. Khai báo spec cho từng tướng; engine dùng `HeroIdentitySpec` để sinh pill (đã có hạ tầng Phase 1).
3. Mục tiêu: mỗi tướng trả lời được 1 câu "khác các tướng kia ở chỗ ___".

## 9. PHASE 5 — Đọc địch & slice 3-3-1

1. Rà soát telegraph của quái/Boss trong `src/game/features/enemyAiController.ts` + `src/game/features/enemiesAndBosses.ts`: mỗi quái phải có 2–3 telegraph rõ + 1 "câu trả lời" đúng.
2. Dựng slice 3-3-1: 3 tướng (1 fighter, 1 marksman/mage, 1 assassin/summoner), 3 quái, 1 boss, 3 màn Campaign đầu tiên.
3. Playtest với người ngoài; tiêu chí: "muốn đánh lại vì __", không phải "thắng vì đồ ngon".

---

## 10. Đồng bộ tài liệu cuối

Sau khi xong Phase 1–2 (tối thiểu), cập nhật:

- `GAME_DESIGN_DOC.md` — ghi nhận kiến trúc HUD mới `HeroStatusPill`.
- `docs/GAME_ARCHITECTURE_SPEC.md` — thay mô tả `HudSnapshot` phẳng bằng `statusPills` + `skillHint`.
- `SYSTEM_MAP_FOR_AI.md` — Phần C: thêm mục mô tả `HeroStatusPill` / `heroIdentity.ts` / `gameFeel.ts`; cập nhật dòng mô tả `hudDefaults.ts`.

---

## 11. Checklist nghiệm thu tổng

- [ ] `npm run build` xanh sau mỗi file.
- [ ] `HudSnapshot` không còn field per-hero (sau Phase 2).
- [ ] `NewHeroStatusPills.tsx` và `App.tsx` chỉ render từ `statusPills`, không còn nhánh `hud.<hero>*`.
- [ ] Thêm tướng mới chỉ cần: khai báo pill trong `buildStatusPills()` + (sau này) `HeroIdentitySpec` — không phải thêm field vào `types.ts`/`hudDefaults.ts`/`emitHud`.
- [ ] Survival / Boss Rush / Training chạy đúng, pill hiển thị đúng thứ tự và đủ nội dung.
- [ ] Tài liệu `docs/` + `SYSTEM_MAP_FOR_AI.md` đã đồng bộ.
