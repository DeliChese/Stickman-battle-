import { useMemo, useState } from 'react';
import { BookOpen, Lock, Play, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nProvider';
import { ALL_STORY_SCENES, type StorySceneDef } from '../game/features/storyCatalog';
import { deriveUnlockedStorySceneIds } from '../game/features/storyProgress';
import type { HudSnapshot } from '../game/types';
import './storyDialogue.css';

interface StoryChronicleModalProps {
  hud: HudSnapshot;
  onReplayScene: (scene: StorySceneDef) => void;
  onClose: () => void;
}

type ChronicleTab = 'act1' | 'act2' | 'elite';

export function StoryChronicleModal({ hud, onReplayScene, onClose }: StoryChronicleModalProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<ChronicleTab>('act1');

  const unlockedIds = useMemo(
    () =>
      deriveUnlockedStorySceneIds(
        hud.storyProgress,
        hud.campaignProgress,
        hud.expansionProgress,
        hud.eliteProgress
      ),
    [hud.storyProgress, hud.campaignProgress, hud.expansionProgress, hud.eliteProgress]
  );

  const visibleScenes = useMemo(
    () =>
      ALL_STORY_SCENES.filter((s) =>
        tab === 'act1'
          ? s.act === 'prologue' || s.act === 'act1'
          : tab === 'act2'
          ? s.act === 'act2'
          : s.act === 'elite'
      ),
    [tab]
  );

  return (
    <div className="chronicle-ov" role="dialog" aria-modal="true" aria-label={t('story.chronicleTitle')}>
      <div className="chronicle-card">
        <header className="chronicle-head">
          <div>
            <h2 className="font-display">
              <BookOpen size={20} color="#fde047" />
              {t('story.chronicleTitle')}
            </h2>
            <p>
              {t('story.chronicleSubtitle', {
                unlocked: unlockedIds.size,
                total: ALL_STORY_SCENES.length,
              })}
            </p>
          </div>
          <button
            type="button"
            className="story-skip-btn"
            aria-label={t('common.close')}
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </header>

        <div className="chronicle-tabs">
          <button
            type="button"
            className={`chronicle-tab font-display ${tab === 'act1' ? 'active' : ''}`}
            onClick={() => setTab('act1')}
          >
            {t('story.tabAct1')}
          </button>
          <button
            type="button"
            className={`chronicle-tab font-display ${tab === 'act2' ? 'active' : ''}`}
            onClick={() => setTab('act2')}
          >
            {t('story.tabAct2')}
          </button>
          <button
            type="button"
            className={`chronicle-tab font-display ${tab === 'elite' ? 'active' : ''}`}
            onClick={() => setTab('elite')}
          >
            {t('story.tabElite')}
          </button>
        </div>

        <div className="chronicle-list">
          {visibleScenes.map((scene) => {
            const unlocked = unlockedIds.has(scene.id);
            return (
              <button
                key={scene.id}
                type="button"
                disabled={!unlocked}
                className={`chronicle-item ${unlocked ? 'unlocked' : 'locked'}`}
                style={{ '--scene-accent': scene.accentHex } as React.CSSProperties}
                onClick={() => unlocked && onReplayScene(scene)}
              >
                <div className="chronicle-item-title font-display">{t(scene.titleKey)}</div>
                <div className="chronicle-item-meta">
                  {unlocked ? (
                    <>
                      <span>{t('common.unlocked')}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: scene.accentHex }}>
                        <Play size={12} fill="currentColor" /> {t('story.replay')}
                      </span>
                    </>
                  ) : (
                    <>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Lock size={12} /> {t('story.lockedHint')}
                      </span>
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
