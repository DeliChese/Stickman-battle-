# Hướng Dẫn Thả File Âm Thanh (`public/audio/`)

Bạn chỉ cần kéo thả file `.mp3` (hoặc `.wav` / `.ogg`) vào đúng thư mục và tên file dưới đây — **game sẽ tự động ưu tiên phát file thật của bạn** (âm thanh chưa có file sẽ tự dùng bộ tổng hợp Web Audio riêng của từng tướng).

Game tải và giải mã SFX trong `public/audio/sfx/` cùng các biến thể khai báo trong `tracks.json` khi khởi động. Nhạc sảnh được ưu tiên trước nhạc trận và nhạc Boss. Trình duyệt cho phép phát nhạc sau thao tác đầu tiên như chạm, bấm hoặc nhấn phím. Khi phát hành, thêm file vào `public/audio/` trước khi chạy `npm run build` để danh sách SFX tải trước có đủ file mới.

> **Tự động ngắt khi hết chiêu:** Âm thanh đòn đánh / kỹ năng dài sẽ tự động fade-out và ngắt gọn ngay khi chiêu kết thúc, bị choáng/ngã hoặc thoát về Lobby.

---

## 1. Nhiều Nhạc Nền (BGM) & Nhiều Biến Thể Âm Thanh (SFX Variants)

### Cách 1 — Thả file theo số thứ tự (Không cần sửa file gì)
- **Nhạc nền (`public/audio/bgm/`):** Game tự quét và phát ngẫu nhiên các file theo mẫu:
  - Lobby: `lobby.mp3`, `lobby_1.mp3`..`lobby_5.mp3` (hoặc `lobby1.mp3`..`lobby5.mp3`)
  - Đấu trường thường: `battle.mp3`, `battle_1.mp3`..`battle_5.mp3`
  - Gặp Boss: `boss.mp3`, `boss_1.mp3`..`boss_5.mp3`
  - 1v1 Duel (tùy chọn): `duel.mp3`, `duel_1.mp3`..`duel_5.mp3` (mặc định dùng chung `battle`)
- **Âm thanh chiêu thức nhiều biến thể (`public/audio/sfx/`):** Thêm hậu tố `_2`, `_3` (VD: `ronin/slash_1_2.mp3`, `denrai/shoot_2.mp3`, `common/hit_light_2.mp3`) — mỗi lần ra chiêu game sẽ tự đảo ngẫu nhiên!

### Cách 2 — Khai báo tên file tùy ý trong `public/audio/bgm/tracks.json`
Bạn có thể liệt kê bất kỳ tên file nào trong `tracks.json`:
```json
{
  "bgm": {
    "lobby": ["lobby .mp3", "chill_night.mp3"],
    "battle": ["battle .mp3", "arena_rock.mp3"],
    "boss": ["boss .mp3", "final_boss.mp3"],
    "duel": ["battle .mp3", "duel_theme.mp3"]
  },
  "sfxVariants": {
    "ronin/slash_1": ["ronin/slash_1.mp3", "ronin/slash_katana_alt.mp3"]
  }
}
```

---

## 2. Cấu Trúc Thư Mục SFX Riêng Từng Nhân Vật

```text
public/audio/
├── bgm/
│   ├── tracks.json            # Danh sách nhạc nền & biến thể SFX (tùy chọn)
│   ├── lobby.mp3              # Nhạc nền sảnh chờ
│   ├── battle.mp3             # Nhạc nền đấu trường thường
│   ├── boss.mp3               # Nhạc nền khi gặp Boss
│   └── duel.mp3               # (Tùy chọn) Nhạc nền riêng 1v1 Duel
└── sfx/
    ├── common/
    │   ├── hit_light.mp3      # Trúng đòn thường
    │   ├── hit_heavy.mp3      # Trúng đòn nặng / Chí mạng
    │   ├── block.mp3          # Địch đỡ đòn (va kim loại)
    │   ├── guard_break.mp3    # Vỡ giáp (Guard Break)
    │   ├── dash.mp3           # Lướt
    │   ├── dodge.mp3          # Né (Dodge / Perfect Dodge)
    │   ├── jump.mp3           # Nhảy
    │   └── ui_click.mp3       # Bấm nút giao diện / Shop / Armory
    ├── ronin/
    │   ├── slash_1.mp3        # Chém katana đòn 1-3
    │   ├── slash_heavy.mp3    # Chém katana đòn 4-5 / X-Cross
    │   ├── skill_e.mp3        # Chiêu E Blazing Pierce / Meteor Dive
    │   ├── sword_summon.mp3   # Chiêu Q triệu hồi kiếm
    │   └── ult_blast.mp3      # Chiêu Q đáp đất nổ sóng choáng
    ├── alkone/
    │   ├── stab.mp3           # Chọc dao cận chiến
    │   ├── dagger_throw.mp3   # Chiêu E ném phi đao
    │   ├── blink.mp3          # Phím R tốc biến phi đao
    │   └── blood_rage.mp3     # Bật chiêu Q Huyết Nộ
    ├── denrai/
    │   ├── shoot.mp3          # Bắn súng lục thường (viên 1-5)
    │   ├── shoot_crit.mp3     # Bắn viên thứ 6 chí mạng / High Noon
    │   ├── coin_toss.mp3      # Chiêu E tung đồng xu
    │   ├── coin_ricochet.mp3  # Bắn trúng góc đồng xu nảy đạn độc
    │   └── high_noon_bell.mp3 # Tiếng chuông Giờ Ngọ khi bật Q
    ├── chind/
    │   ├── chain_whip.mp3     # Quăng / quật dây xích đầu giáo đánh thường
    │   ├── fire_spear.mp3     # Chiêu E phóng xích mũi giáo lửa 10m
    │   ├── sakura_sub.mp3     # Chiêu Q vỡ thành lá hoa anh đào thế thân
    │   ├── petal_slash.mp3    # Tốc biến chém kiếm anh đào trong Q
    │   └── grab_throw.mp3     # Phím R bê đối thủ ném ngã dồn
    ├── aether/
    │   ├── pouch_throw.mp3    # Đánh thường ném Túi Phép
    │   ├── lightning_beam.mp3 # Chiêu E tia sét quét 360° (tự ngắt khi hết chiêu)
    │   ├── staff_slam.mp3     # Chiêu Q cắm trượng mở rộng map
    │   └── thunder_strike.mp3 # Tiếng sét trời giáng
    ├── kazetsu/
    │   ├── wind_slash.mp3     # Chém kiếm gió đòn thường / Lốc Xoáy Phong Khai
    │   ├── wind_dash.mp3      # Chiêu E Ngự Phong Bộ & Thuận Phong
    │   └── typhoon_q.mp3      # Chiêu Q Cuồng Phong Cửu Thiên
    ├── gnyx/
    │   ├── thread_whip.mp3    # Quất roi chỉ & Hình Nhân đánh đồng bộ
    │   ├── puppet_yank.mp3    # Chiêu E Giật Chỉ (Kéo / Ném & Chuyền Chỉ)
    │   └── stage_q.mp3        # Chiêu Q Sân Khấu Rối Ma
    ├── juraen/
    │   ├── lance_thrust.mp3   # Đâm thương cận chiến & phá giáp
    │   ├── dagger_slash.mp3   # Đánh Dao Găm khi bị mất giáo
    │   ├── pressure_shot.mp3  # Bắn Tia Áp Suất & kích nổ Dấu
    │   ├── transform.mp3      # Phím R đổi dạng Thương <-> Pháo
    │   ├── hook_blast.mp3     # Chiêu E Bổ Nhào / Móc Xích
    │   └── twin_cannon_q.mp3  # Chiêu Q Phi Giáo Đoạt Mệnh
    ├── mujinkafu/
    │   ├── void_slash.mp3     # Chém kiếm ẩn siêu nhanh
    │   ├── sheathe_click.mp3  # Phím R Tra Kiếm "tách" kích nổ
    │   ├── void_step_e.mp3    # Chiêu E Hư Không Bộ & cắt về Ảnh Kiếm
    │   └── void_ult_q.mp3     # Chiêu Q Vô Hình Trảm
    ├── takayo/
    │   ├── punch.mp3          # Đấm bốc thủy lực đánh thường
    │   ├── grab_slam.mp3      # Chiêu E Vật Ngã Phá Giáp
    │   ├── missile.mp3        # Luồng đẩy khuỷu tay khi Đấm Tên Lửa
    │   └── robot_roar.mp3     # Biến hình Robot Đại Cỡ (Q)
    ├── oceanor/
    │   ├── trident_slash.mp3  # Quét/đâm Đinh Ba đánh thường
    │   ├── ocean_lightning.mp3# Chiêu E Đinh Ba Lôi Hải
    │   ├── shark_roar.mp3     # Chiêu Q Cá Mập Trắng
    │   └── splash.mp3         # Sóng nước / Xoáy thủy triều
    ├── huyiyang/
    │   ├── cracker_pop.mp3    # Tiếng pháo đỏ nổ
    │   ├── firework_launch.mp3# Phóng Long Pháo (Q)
    │   └── firework_burst.mp3 # Pháo hoa nổ tung
    ├── kensei/
    │   ├── nodachi_slash.mp3  # Chém Trường Đao Nodachi đánh thường
    │   ├── parry_clang.mp3    # Tiếng va đao khi Tuyệt Phản (E)
    │   ├── vacuum_slash.mp3   # Sóng Chân Không phản đòn
    │   └── domain_open.mp3    # Mở Kiếm Vực Ánh Trăng (Q)
    ├── chronos/
    │   ├── sand_cast.mp3      # Bắn Tia Cát Thời Gian
    │   ├── rewind.mp3         # Chiêu E Đảo Ngược Thời Gian
    │   ├── time_stop.mp3      # Chiêu Q Đóng Băng Thời Gian
    │   └── time_shatter.mp3   # Vỡ Dấu Thời Gian
    ├── nagozae/
    │   ├── shadow_slash.mp3   # Chém đoản kiếm Tanto đánh thường
    │   ├── kunai.mp3          # Ném Kunai Bóng
    │   ├── shadow_swap.mp3    # Chiêu E Ảnh Bộ / Hoán Vị
    │   └── shadow_ult.mp3     # Bách Ảnh Loạn Trảm (Q)
    └── zhiming/
        ├── sword_slash.mp3    # Kiếm Cổ Tẩm Rượu đánh thường
        ├── dragon_breath.mp3  # Chiêu E Phun Lửa Đạo
        ├── wine_ignite.mp3    # Phản ứng Tửu Hỏa Bộc Phá
        └── dragon_roar.mp3    # Tiếng gầm Cự Long Lửa (Q)
```

Futugo, Aodawa, Moutte và Achiko nhận các tệp tùy chọn `basic.mp3`, `skill_e.mp3` và `skill_q.mp3` trong `public/audio/<id>/`. Game dùng âm thanh Web Audio có sẵn nếu không có tệp.

## Centone và Boeshoko

Hai thư mục `centone/` và `boeshoko/` dùng các cue `basic`, `skill_e`, `skill_q`, `passive`. Khi thiếu mẫu âm thanh, Web Audio tạo tiếng âm thoa hoặc song côn.
