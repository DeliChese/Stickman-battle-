import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Crosshair,
  Flame,
  Shield,
  Sparkles,
  Swords,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { CHARACTER_DEFINITIONS } from '../game/classes';
import { CharacterId, HudSnapshot } from '../game/types';

const HERO_AOV_Q_LABELS: Record<CharacterId, string> = {
  ronin: 'VẠN KIẾM',
  alkone: 'HUYẾT NỘ',
  denrai: 'HIGH NOON',
  chind: 'ANH ĐÀO',
  aether: 'BÃO SÉT',
  kazetsu: 'CUỒNG PHONG',
  gnyx: 'RỐI MA',
  juraen: 'PHI GIÁO',
  mujinkafu: 'VÔ HÌNH',
  takayo: 'ROBOT',
  oceanor: 'CÁ MẬP',
  huyiyang: 'LONG PHÁO',
  kensei: 'KIẾM VỰC',
  chronos: 'ĐÓNG BĂNG',
  nagozae: 'BÁCH ẢNH',
  zhiming: 'CỰ LONG',
  tfuneon: 'ÁP CHẾ/SMG',
  veldris: 'VỆ TINH Q',
};

export interface MobileAovControlsProps {
  hud: HudSnapshot;
  onMove: (x: -1 | 0 | 1, y: -1 | 0 | 1) => void;
  onAim: (dx: number, dy: number, active: boolean) => void;
  onAttack: (aimDx?: number, aimDy?: number) => void;
  onJump: () => void;
  onDodge: (aimDx?: number, aimDy?: number) => void;
  onDeflect: () => void;
  onSkillEDown: (aimDx?: number, aimDy?: number) => void;
  onSkillEUp: (aimDx?: number, aimDy?: number) => void;
  onSkillQ: (aimDx?: number, aimDy?: number) => void;
  onSkillR: () => void;
  onSkillF: () => void;
  onFinisher?: () => void;
}

const JOY_RADIUS = 52;
const AIM_RADIUS = 64;

export function MobileAovControls({
  hud,
  onMove,
  onAim,
  onAttack,
  onJump,
  onDodge,
  onDeflect,
  onSkillEDown,
  onSkillEUp,
  onSkillQ,
  onSkillR,
  onSkillF,
  onFinisher,
}: MobileAovControlsProps) {
  const activeChar = CHARACTER_DEFINITIONS[hud.characterId];
  const accent = activeChar.accentHex;

  // Left Analog Joystick state
  const joyPointerId = useRef<number | null>(null);
  const joyOrigin = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastMoveRef = useRef<{ x: -1 | 0 | 1; y: -1 | 0 | 1 }>({ x: 0, y: 0 });
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  // Right Attack Hold-Repeat state
  const atkPointerId = useRef<number | null>(null);
  const atkInterval = useRef<number | null>(null);
  const [atkPressed, setAtkPressed] = useState(false);

  // Skill E & Q Drag-to-Aim state
  const aimPointerId = useRef<number | null>(null);
  const aimKindRef = useRef<'E' | 'Q' | null>(null);
  const aimStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const aimVecRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const [aimState, setAimState] = useState<{
    kind: 'E' | 'Q' | null;
    dx: number;
    dy: number;
    cancelling: boolean;
  }>({ kind: null, dx: 0, dy: 0, cancelling: false });

  // Keep latest callbacks in refs so unmount cleanup NEVER fires on 50ms HUD re-renders!
  const onMoveRef = useRef(onMove);
  const onAimRef = useRef(onAim);
  onMoveRef.current = onMove;
  onAimRef.current = onAim;

  useEffect(() => {
    return () => {
      if (atkInterval.current !== null) {
        window.clearInterval(atkInterval.current);
      }
      onMoveRef.current(0, 0);
      onAimRef.current(0, 0, false);
    };
  }, []);

  const emitMove = (nx: number, ny: number) => {
    const mx: -1 | 0 | 1 = nx < -0.22 ? -1 : nx > 0.22 ? 1 : 0;
    const my: -1 | 0 | 1 = ny < -0.52 ? -1 : ny > 0.52 ? 1 : 0;
    if (mx !== lastMoveRef.current.x || my !== lastMoveRef.current.y) {
      lastMoveRef.current = { x: mx, y: my };
      onMove(mx, my);
    }
  };

  // --- Joystick Pointer Handlers ---
  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerId.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    joyOrigin.current = {
      x: rect.left + rect.width * 0.5,
      y: rect.top + rect.height * 0.5,
    };
    updateJoyPosition(e.clientX, e.clientY);
  };

  const updateJoyPosition = (clientX: number, clientY: number) => {
    const rawDx = clientX - joyOrigin.current.x;
    const rawDy = clientY - joyOrigin.current.y;
    const dist = Math.hypot(rawDx, rawDy);
    const clamped = Math.min(JOY_RADIUS, dist);
    const angle = Math.atan2(rawDy, rawDx);
    const kx = dist > 1 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 1 ? Math.sin(angle) * clamped : 0;
    setJoyKnob({ x: kx, y: ky, active: true });
    emitMove(kx / JOY_RADIUS, ky / JOY_RADIUS);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerId.current) return;
    e.preventDefault();
    updateJoyPosition(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerId.current) return;
    e.preventDefault();
    joyPointerId.current = null;
    setJoyKnob({ x: 0, y: 0, active: false });
    emitMove(0, 0);
  };

  // --- Attack Button Handlers (Tap + Hold Rapid Combo!) ---
  const stopAttackHold = () => {
    atkPointerId.current = null;
    setAtkPressed(false);
    if (atkInterval.current !== null) {
      window.clearInterval(atkInterval.current);
      atkInterval.current = null;
    }
  };

  const handleAtkDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    atkPointerId.current = e.pointerId;
    setAtkPressed(true);
    onAttack();
    if (atkInterval.current !== null) window.clearInterval(atkInterval.current);
    atkInterval.current = window.setInterval(() => {
      onAttack();
    }, 175);
  };

  const handleAtkUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== atkPointerId.current) return;
    e.preventDefault();
    stopAttackHold();
  };

  // --- Skill E & Q Drag-to-Aim Handlers (AOV Skill Wheel!) ---
  const isHoldEHero = hud.characterId === 'gnyx' || hud.characterId === 'tfuneon';

  const handleSkillDown = (kind: 'E' | 'Q', e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (aimPointerId.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    aimPointerId.current = e.pointerId;
    aimKindRef.current = kind;
    aimStartRef.current = { x: e.clientX, y: e.clientY };
    aimVecRef.current = { dx: 0, dy: 0 };
    setAimState({ kind, dx: 0, dy: 0, cancelling: false });

    // For Hold-E heroes (G-Nyx Throw / TFuneon Shield Fortify), trigger Down immediately!
    if (kind === 'E' && isHoldEHero) {
      onSkillEDown(0, 0);
    } else {
      onAim(0, 0, true);
    }
  };

  const handleSkillMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== aimPointerId.current || !aimKindRef.current) return;
    e.preventDefault();
    const rawDx = e.clientX - aimStartRef.current.x;
    const rawDy = e.clientY - aimStartRef.current.y;
    const dist = Math.hypot(rawDx, rawDy);
    const clamped = Math.min(AIM_RADIUS, dist);
    const angle = Math.atan2(rawDy, rawDx);
    const kx = dist > 1 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 1 ? Math.sin(angle) * clamped : 0;
    const nx = kx / AIM_RADIUS;
    const ny = ky / AIM_RADIUS;
    aimVecRef.current = { dx: nx, dy: ny };

    // Drag far up-right near the cancel badge to cancel aim (non-hold heroes)
    const cancelling = !isHoldEHero && rawDy < -88 && rawDx > 15;
    setAimState({ kind: aimKindRef.current, dx: kx, dy: ky, cancelling });
    if (!cancelling) {
      onAim(nx, ny, true);
    } else {
      onAim(0, 0, false);
    }
  };

  const handleSkillUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== aimPointerId.current) return;
    e.preventDefault();
    const kind = aimKindRef.current;
    const { dx, dy } = aimVecRef.current;
    const wasCancelling = aimState.cancelling;

    aimPointerId.current = null;
    aimKindRef.current = null;
    setAimState({ kind: null, dx: 0, dy: 0, cancelling: false });
    onAim(0, 0, false);

    if (kind === 'E') {
      if (isHoldEHero) {
        onSkillEUp(dx, dy);
      } else if (!wasCancelling) {
        onSkillEDown(dx, dy);
      }
    } else if (kind === 'Q' && !wasCancelling) {
      onSkillQ(dx, dy);
    }
  };

  const { mobile: mobileHint } = hud.skillHint;
  const rSkillMeta = mobileHint.rButton;
  const ultReady = hud.skillHint.ultReady;
  const energyDeg = Math.round((hud.energy / Math.max(1, hud.maxEnergy)) * 360);
  const eReady = hud.skillECooldown <= 0;
  const dodgeReady = hud.dodgeCooldown <= 0;
  const deflectReady = hud.deflectCooldown <= 0;
  const eLabel = mobileHint.eLabel;
  const qLabel = HERO_AOV_Q_LABELS[hud.characterId];
  const atkLabel = mobileHint.atkLabel;

  return (
    <div className="aov-controls-layer">
      {/* Freehand Drawing Helper Hint for Mujinkafu / ZhiMing Q */}
      {mobileHint.drawHintSubject && (
        <div className="aov-draw-hint font-display">
          ✍ VUỐT TRỰC TIẾP LÊN MÀN HÌNH ĐỂ VẼ {mobileHint.drawHintSubject}!
        </div>
      )}

      {/* Cancel Aim Badge (appears when aiming E/Q like AOV!) */}
      {aimState.kind && !isHoldEHero && (
        <div className={`aov-cancel-zone font-display ${aimState.cancelling ? 'active' : ''}`}>
          <X size={18} />
          <span>{aimState.cancelling ? 'THẢ ĐỂ HỦY' : 'KÉO LÊN ĐỂ HỦY'}</span>
        </div>
      )}

      {/* LEFT SIDE: AOV Analog Virtual Joystick */}
      <div
        className={`aov-joy-zone ${joyKnob.active ? 'active' : ''}`}
        onPointerDown={handleJoyDown}
        onPointerMove={handleJoyMove}
        onPointerUp={handleJoyUp}
        onPointerCancel={handleJoyUp}
      >
        <div className="aov-joy-base">
          <div className="aov-joy-ring" />
          <div className="aov-joy-arrows font-display">
            <span className={joyKnob.x < -14 ? 'lit' : ''}>◀</span>
            <span className={joyKnob.x > 14 ? 'lit' : ''}>▶</span>
          </div>
          {mobileHint.flyJoystick && (
            <div className="aov-joy-fly-tag font-display">▲▼ BAY</div>
          )}
          <div
            className="aov-joy-knob"
            style={{
              transform: `translate3d(${joyKnob.x}px, ${joyKnob.y}px, 0)`,
              borderColor: accent,
              boxShadow: joyKnob.active ? `0 0 22px ${accent}` : undefined,
            }}
          />
        </div>
      </div>

      {/* RIGHT SIDE: AOV Curved Skill Fan (Quạt Chiêu Liên Quân Mobile) */}
      <div className="aov-right-wheel">
        {/* Cinematic Finisher Execution Button when Target is Marked */}
        {hud.finisherReady && !hud.finisherActive && onFinisher && (
          <button
            type="button"
            className="aov-btn aov-btn-finisher font-display"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onFinisher();
            }}
          >
            <Crosshair size={18} />
            <span>KẾT LIỄU</span>
          </button>
        )}

        {/* Contextual [R] Button */}
        {rSkillMeta && (
          <button
            type="button"
            className={`aov-btn aov-btn-r font-display ${rSkillMeta.ready ? 'ready' : ''}`}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onSkillR();
            }}
          >
            <Sparkles size={15} />
            <span>{rSkillMeta.cd > 0 ? `${rSkillMeta.cd}s` : rSkillMeta.label}</span>
          </button>
        )}

        {/* Contextual [F] Extra Button (e.g. ChinD Petal Recall) */}
        {mobileHint.fButton && (
          <button
            type="button"
            className={`aov-btn aov-btn-f font-display ${mobileHint.fButton.ready ? 'ready' : ''}`}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onSkillF();
            }}
          >
            <span>{mobileHint.fButton.label}</span>
          </button>
        )}

        {/* Jump Button (Upper-Right) */}
        <button
          type="button"
          className="aov-btn aov-btn-jump font-display"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onJump();
          }}
        >
          <ArrowUp size={20} />
          <span>NHẢY</span>
        </button>

        {/* Skill Q — Ultimate (Upper-Left of Curved Arc) */}
        <button
          type="button"
          className={`aov-btn aov-btn-q font-display ${ultReady ? 'ult-ready' : ''} ${
            aimState.kind === 'Q' ? 'aiming' : ''
          }`}
          style={{
            background: ultReady
              ? `radial-gradient(circle, ${accent}55, rgba(180, 83, 9, 0.92))`
              : `conic-gradient(#facc15 ${energyDeg}deg, rgba(15, 23, 42, 0.88) ${energyDeg}deg)`,
          }}
          onPointerDown={(e) => handleSkillDown('Q', e)}
          onPointerMove={handleSkillMove}
          onPointerUp={handleSkillUp}
          onPointerCancel={handleSkillUp}
        >
          <div className="aov-btn-inner">
            <Flame size={20} color={ultReady ? '#fef08a' : '#94a3b8'} />
            <span className="aov-btn-label">
              {hud.skillQCooldown > 0 ? `${hud.skillQCooldown}s` : ultReady ? qLabel : `${hud.energy}%`}
            </span>
          </div>
          {aimState.kind === 'Q' && (
            <div
              className="aov-aim-pip"
              style={{ transform: `translate3d(${aimState.dx * 0.45}px, ${aimState.dy * 0.45}px, 0)` }}
            />
          )}
        </button>

        {/* Skill E — Signature Skill (Middle-Left of Curved Arc, Drag-to-Aim / Hold) */}
        <button
          type="button"
          className={`aov-btn aov-btn-e font-display ${eReady ? 'ready' : 'cooling'} ${
            aimState.kind === 'E' ? 'aiming' : ''
          }`}
          style={{ borderColor: eReady ? accent : 'rgba(148, 163, 184, 0.35)' }}
          onPointerDown={(e) => handleSkillDown('E', e)}
          onPointerMove={handleSkillMove}
          onPointerUp={handleSkillUp}
          onPointerCancel={handleSkillUp}
        >
          <Zap size={20} color={eReady ? accent : '#64748b'} />
          <span className="aov-btn-label">
            {hud.skillECooldown > 0 ? `${hud.skillECooldown}s` : eLabel}
          </span>
          {aimState.kind === 'E' && (
            <div
              className="aov-aim-pip"
              style={{ transform: `translate3d(${aimState.dx * 0.45}px, ${aimState.dy * 0.45}px, 0)` }}
            />
          )}
        </button>

        {/* Dodge / Flicker (Bottom-Left of Attack, like AOV Talent!) */}
        <button
          type="button"
          className={`aov-btn aov-btn-dodge font-display ${dodgeReady ? 'ready' : 'cooling'}`}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDodge();
          }}
        >
          {hud.characterId === 'tfuneon' ? <Shield size={18} /> : <Wind size={18} />}
          <span className="aov-btn-label">
            {hud.dodgeCooldown > 0 ? `${hud.dodgeCooldown}s` : mobileHint.dodgeLabel}
          </span>
        </button>

        {/* Active Deflect / Parry (Left of Dodge — crisp gold highlight when active or counter-crit ready!) */}
        <button
          type="button"
          className={`aov-btn aov-btn-deflect font-display ${
            hud.deflectActive || hud.counterCritTimer > 0
              ? 'ult-ready'
              : deflectReady
              ? 'ready'
              : 'cooling'
          }`}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDeflect();
          }}
        >
          <Shield size={18} color={hud.deflectActive || hud.counterCritTimer > 0 ? '#fef08a' : '#facc15'} />
          <span className="aov-btn-label">
            {hud.counterCritTimer > 0
              ? 'CRIT!'
              : hud.deflectCooldown > 0
              ? `${hud.deflectCooldown.toFixed(1)}s`
              : 'PHẢN'}
          </span>
        </button>

        {/* Big Primary Attack Button (Bottom-Right Corner — Iconic AOV Layout!) */}
        <button
          type="button"
          className={`aov-btn aov-btn-atk font-display ${atkPressed ? 'pressed' : ''}`}
          style={{
            borderColor: accent,
            boxShadow: atkPressed
              ? `0 0 34px ${accent}, inset 0 0 22px ${accent}88`
              : `0 0 22px ${accent}55`,
          }}
          onPointerDown={handleAtkDown}
          onPointerUp={handleAtkUp}
          onPointerCancel={handleAtkUp}
        >
          {hud.characterId === 'denrai' ? (
            <Crosshair size={30} color={accent} />
          ) : (
            <Swords size={30} color={accent} />
          )}
          <span className="aov-atk-text">{atkLabel}</span>
        </button>
      </div>
    </div>
  );
}
