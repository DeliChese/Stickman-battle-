import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, ChevronRight, FastForward, Shield, Skull, Sparkles } from 'lucide-react';
import { useI18n } from '../i18n/I18nProvider';
import { useHeroPortraits } from '../hooks/useHeroPortraits';
import { CHARACTER_DEFINITIONS } from '../game/classes';
import { sound } from '../game/audio';
import {
  HERO_FACTION_BY_ID,
  resolveStorySceneLines,
  type StorySceneDef,
} from '../game/features/storyCatalog';
import type { CharacterId } from '../game/types';
import './storyDialogue.css';

interface StoryDialogueOverlayProps {
  scene: StorySceneDef;
  heroId: CharacterId;
  onComplete: () => void;
}

export function StoryDialogueOverlay({ scene, heroId, onComplete }: StoryDialogueOverlayProps) {
  const { locale, t } = useI18n();
  const portraitIds = useMemo(() => [heroId], [heroId]);
  const portraits = useHeroPortraits(portraitIds);
  const lines = useMemo(
    () => resolveStorySceneLines(scene, heroId, locale),
    [scene, heroId, locale]
  );

  const [lineIndex, setLineIndex] = useState(0);
  const [typedLen, setTypedLen] = useState(0);

  const activeLine = lines[lineIndex] ?? lines[0];
  const fullText = activeLine?.text ?? '';
  const isTyping = typedLen < fullText.length;
  const isLastLine = lineIndex >= lines.length - 1;
  const heroDef = CHARACTER_DEFINITIONS[heroId];
  const heroPortrait = portraits.get(heroId);
  const factionLabel = t(`factions.${HERO_FACTION_BY_ID[heroId]}.name`);

  // Reset cursor when scene changes
  useEffect(() => {
    setLineIndex(0);
    setTypedLen(0);
  }, [scene.id]);

  // Dialogue BGM ducking + scene open SFX (pure Web Audio SFX, NO TTS)
  useEffect(() => {
    sound.setDialogueDucking(true);
    sound.playStorySceneOpen();
    return () => {
      sound.setDialogueDucking(false);
    };
  }, [scene.id]);

  // Dread / whisper / abyss roar SFX on ominous Boss & enemy NPC lines
  useEffect(() => {
    if (!activeLine?.sfx) return;
    if (activeLine.sfx === 'dread') sound.playBossDread();
    else if (activeLine.sfx === 'whisper') sound.playEnemyWhisper();
    else if (activeLine.sfx === 'roar') sound.playAbyssRoar();
  }, [scene.id, lineIndex, activeLine?.sfx]);

  // Typewriter progression with speaker-toned blips
  useEffect(() => {
    if (!activeLine || typedLen >= fullText.length) return;
    const timer = window.setTimeout(() => {
      const next = Math.min(fullText.length, typedLen + 2);
      setTypedLen(next);
      const ch = fullText[next - 1] ?? '';
      if (ch.trim() && next % 4 === 0) {
        const blipSpeaker =
          activeLine.speaker === 'hero'
            ? 'hero'
            : activeLine.speaker === 'eclipse'
            ? 'eclipse'
            : activeLine.speaker === 'boss' || activeLine.speaker === 'elite'
            ? 'boss'
            : 'narrator';
        sound.playStoryBlip(blipSpeaker);
      }
    }, 26);
    return () => window.clearTimeout(timer);
  }, [activeLine, fullText, typedLen]);

  const handleSkip = useCallback(() => {
    sound.playStorySkip();
    onComplete();
  }, [onComplete]);

  const handleAdvance = useCallback(() => {
    if (isTyping) {
      setTypedLen(fullText.length);
      sound.playStoryAdvance();
      return;
    }
    if (isLastLine) {
      sound.playStoryAdvance();
      onComplete();
      return;
    }
    sound.playStoryAdvance();
    setLineIndex((i) => i + 1);
    setTypedLen(0);
  }, [isTyping, fullText.length, isLastLine, onComplete]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleAdvance();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleAdvance, handleSkip]);

  if (!activeLine) return null;

  const leftActive = activeLine.side === 'left';
  const rightActive = activeLine.side === 'right';
  const speakerAccent =
    activeLine.speaker === 'hero' ? heroDef.accentHex : scene.accentHex;
  const visibleText = fullText.slice(0, typedLen);

  return (
    <div
      className={`story-ov ${activeLine.shake ? 'is-shaking' : ''} ${activeLine.sfx ? 'is-dread' : ''}`}
      style={{ '--story-accent': speakerAccent } as React.CSSProperties}
      role="dialog"
      aria-modal="true"
      aria-label={t(scene.titleKey)}
    >
      <div className="story-top-bar">
        <div className="story-scene-tag font-display">
          <BookOpen size={14} color={scene.accentHex} />
          <span>{t(scene.titleKey)}</span>
        </div>
        <button type="button" className="story-skip-btn font-display" onClick={handleSkip}>
          <FastForward size={14} /> {t('common.skip')}
        </button>
      </div>

      <div className="story-stage">
        <div className="story-portraits">
          <div className={`story-portrait-slot ${leftActive ? 'active' : ''}`}>
            {heroPortrait ? (
              <img src={heroPortrait} alt={heroDef.name} className="story-portrait-img" />
            ) : (
              <div className="story-portrait-crest">
                <Sparkles size={26} color={heroDef.accentHex} />
              </div>
            )}
            <div className="story-portrait-meta">
              <strong className="font-display">{heroDef.name}</strong>
              <span>{factionLabel}</span>
            </div>
          </div>

          <div
            className={`story-portrait-slot ${rightActive ? 'active' : ''} ${
              !rightActive && activeLine.side !== 'right' ? 'empty' : ''
            }`}
          >
            <div className="story-portrait-meta" style={{ textAlign: 'right' }}>
              <strong className="font-display">{activeLine.speakerName}</strong>
              <span>
                {activeLine.speaker === 'elite' ? t('battleHub.eliteTitle') : 'Eclipse'}
              </span>
            </div>
            <div className="story-portrait-crest">
              {activeLine.speaker === 'elite' ? <Shield size={26} /> : <Skull size={26} />}
            </div>
          </div>
        </div>

        <div className="story-panel" onClick={handleAdvance}>
          <div className="story-speaker-line">
            <span className="story-speaker-name font-display">{activeLine.speakerName}</span>
            <div className="story-progress-dots" aria-hidden="true">
              {lines.map((_, idx) => (
                <span
                  key={idx}
                  className={`story-progress-dot ${
                    idx < lineIndex ? 'done' : idx === lineIndex ? 'current' : ''
                  }`}
                />
              ))}
            </div>
          </div>

          <p className="story-text">{visibleText || '\u00A0'}</p>

          <div className="story-footer">
            <span>{t('story.hintControls')}</span>
            <button
              type="button"
              className="story-next-btn font-display"
              onClick={(e) => {
                e.stopPropagation();
                handleAdvance();
              }}
            >
              {isLastLine && !isTyping ? t('common.finish') : t('common.next')}
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
