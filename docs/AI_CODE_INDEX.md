# AI Code Index — Tọa Độ Nhanh Vùng Mã Nóng

> Tự sinh bởi `npm run ai:index`. Dùng để nhảy thẳng tới đúng dòng trong file lớn thay vì đọc toàn file.

## 1. `src/game/engine.ts` (19812 dòng — đọc theo khoảng dòng)

| Dòng | Vùng / Hàm mốc |
| ---: | :--- |
| L1018 | Public Lobby & UI Controls |
| L1033 | EconomyState facade & Progression methods |
| L3097 | Mobile AOV (Liên Quân Mobile) Virtual Controls API |
| L4498 | clearProjectiles & Wave-0 legacy reset |
| L4949 | resetRun (match lifecycle reset) |
| L6724 | Input Handling |
| L7113 | Player Actions |
| L10600 | Main Step |
| L10602 | step() fixed-timestep simulation loop |
| L13139 | Wave-0 Hero Module Host Adapters & Delegators (Ronin, Alkone, Denrai, ChinD, Aether) |
| L16468 | applyHit() combat damage pipeline |
| L17359 | Enemy AI |
| L17933 | Camera & Screen Flash |
| L19574 | emitHud() lazy 27-hero HUD snapshot |

## 2. Mô-đun CSS theo miền (`src/index.css` nhập theo đúng thứ tự)

| Tệp | Số dòng | Phạm vi |
| :--- | ---: | :--- |
| `src/styles/01-base-and-lobby.css` | 325 | ALL-IN-ONE LIVE LOBBY |
| `src/styles/02-combat-hud.css` | 304 | LIVE COMBAT HUD |
| `src/styles/03-hero-vault.css` | 800 | SLIM LOBBY HERO CARD & HERO VAULT MODAL |
| `src/styles/04-armory-and-shop.css` | 1056 | 3-COLUMN ARMORY OVERLAY (LIVE STAGE + PREVIEW DIFF) |
| `src/styles/05-pvp-and-expedition.css` | 1575 | LOCAL REALTIME PVP ROOM HUB & MINI-LOL BLIND PICK |
| `src/styles/06-campaign-and-radial-armory.css` | 2289 | FULLSCREEN 5-MAP × 15-STAGE CAMPAIGN MAP PAGE (100vw × 100vh) |
| `src/styles/07-bestiary-and-cinematics.css` | 1137 | SỔ TAY KẺ ĐỊCH & BOSS (BESTIARY) |
| `src/styles/08-progression-coop-and-charts.css` | 1135 | EMERALDS, SHARDS & 5-LEVEL HERO PROGRESSION |

## 3. Top tệp lớn cần đọc từng đoạn (tránh nạp nguyên file)

| Tệp | Dòng | Kích thước |
| :--- | ---: | ---: |
| `src/game/engine.ts` | 19812 | 808.6 KB |
| `src/game/rig.ts` | 2789 | 81.1 KB |
| `src/game/audio.ts` | 2527 | 89.4 KB |
| `src/components/ArmoryOverlay.tsx` | 2366 | 97.4 KB |
| `src/styles/06-campaign-and-radial-armory.css` | 2289 | 42.1 KB |
| `src/App.tsx` | 2216 | 95.1 KB |
| `src/data/attacks/coreHeroes.json` | 2064 | 44.8 KB |
| `src/game/features/duelAi.ts` | 1997 | 73.7 KB |
