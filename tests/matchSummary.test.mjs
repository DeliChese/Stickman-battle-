import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MatchSummaryTracker,
  classifySkillBucket,
  formatMatchDuration,
} from '../src/game/features/matchSummary.ts';
import { healLivingFighter } from '../src/game/features/revivalRules.ts';

test('classifySkillBucket maps attack states and Vietnamese tags to accurate buckets', () => {
  assert.equal(classifySkillBucket('attack1'), 'basic');
  assert.equal(classifySkillBucket('roninSlash'), 'basic');
  assert.equal(classifySkillBucket('skillE'), 'skillE');
  assert.equal(classifySkillBucket('airSkillE'), 'skillE');
  assert.equal(classifySkillBucket('moutteDash'), 'skillE');
  assert.equal(classifySkillBucket('Sư Điểu [Q]'), 'skillQ');
  assert.equal(classifySkillBucket('skillQ'), 'skillQ');
  assert.equal(classifySkillBucket('takayoRobot'), 'skillQ');
  assert.equal(classifySkillBucket('veldrisOrbital'), 'skillQ');
  assert.equal(classifySkillBucket('deflect'), 'skillSpecial');
  assert.equal(classifySkillBucket('finisher'), 'skillSpecial');
  assert.equal(classifySkillBucket('PHẢN ĐÒN [R]'), 'skillSpecial');
  assert.equal(classifySkillBucket('wallcrash'), 'passiveProc');
  assert.equal(classifySkillBucket('CHẢY MÁU'), 'passiveProc');
  assert.equal(classifySkillBucket('bleedDot'), 'passiveProc');
  assert.equal(classifySkillBucket('sakuraPetal'), 'passiveProc');
});

test('MatchSummaryTracker computes total damage, skill DPS breakdown, shares, and healing', () => {
  const tracker = new MatchSummaryTracker();
  tracker.tick(10);
  tracker.recordDamage(300, 'basic');
  tracker.recordDamage(200, 'basic');
  tracker.recordDamage(400, 'skillE');
  tracker.recordDamage(600, 'skillQ');
  tracker.recordHeal(180);
  tracker.recordDamageTaken(250);

  // Ignore invalid inputs
  tracker.recordDamage(0, 'basic');
  tracker.recordDamage(-50, 'skillQ');
  tracker.recordDamage(Number.NaN, 'skillE');
  tracker.recordHeal(-20);

  const snap = tracker.buildSnapshot({
    basic: 'Đánh thường',
    skillE: '[E] Lướt Điện',
    skillQ: '[Q] Sư Điểu',
  });

  assert.equal(snap.durationSec, 10);
  assert.equal(snap.totalDamageDealt, 1500);
  assert.equal(snap.overallDps, 150);
  assert.equal(snap.healingReceived, 180);
  assert.equal(snap.damageTaken, 250);
  assert.equal(snap.peakBurstDamage, 600);

  // Sorted descending by damage
  assert.equal(snap.skillBreakdown[0].key, 'skillQ');
  assert.equal(snap.skillBreakdown[0].dps, 60);
  assert.equal(snap.skillBreakdown[0].sharePct, 40);
  assert.equal(snap.skillBreakdown[0].label, '[Q] Sư Điểu');

  assert.equal(snap.skillBreakdown[1].key, 'basic');
  assert.equal(snap.skillBreakdown[1].damage, 500);
  assert.equal(snap.skillBreakdown[1].hits, 2);
  assert.equal(snap.skillBreakdown[1].dps, 50);

  assert.equal(snap.skillBreakdown[2].key, 'skillE');
  assert.equal(snap.skillBreakdown[2].dps, 40);

  const shareSum = snap.skillBreakdown.reduce((sum, item) => sum + item.sharePct, 0);
  assert.ok(Math.abs(shareSum - 100) < 0.2, `Expected sharePct sum ~100, got ${shareSum}`);
});

test('MatchSummaryTracker compacts long match timelines and preserves final totals', () => {
  const tracker = new MatchSummaryTracker();
  for (let sec = 0; sec < 180; sec += 5) {
    tracker.recordDamage(100, 'basic');
    tracker.recordHeal(15);
    tracker.tick(5);
  }
  const snap = tracker.buildSnapshot();
  assert.equal(snap.totalDamageDealt, 3600);
  assert.equal(snap.healingReceived, 540);
  assert.ok(snap.timeline.length <= 26, `Expected compacted timeline, got ${snap.timeline.length}`);
  const last = snap.timeline[snap.timeline.length - 1];
  assert.equal(last.damageTotal, 3600);
  assert.equal(last.healingTotal, 540);
});

test('MatchSummaryTracker reset clears all telemetry and handles empty match safely', () => {
  const tracker = new MatchSummaryTracker();
  tracker.tick(12);
  tracker.recordDamage(800, 'skillQ');
  tracker.recordHeal(120);
  tracker.reset();

  const empty = tracker.buildSnapshot();
  assert.equal(empty.totalDamageDealt, 0);
  assert.equal(empty.overallDps, 0);
  assert.equal(empty.healingReceived, 0);
  assert.equal(empty.durationSec, 1);
  assert.equal(empty.peakBurstDamage, 0);
});

test('healLivingFighter returns exact non-overhealed HP delta', () => {
  const hero = { hp: 80, maxHp: 100, state: 'idle' };
  assert.equal(healLivingFighter(hero, 50), 20);
  assert.equal(hero.hp, 100);
  assert.equal(healLivingFighter(hero, 30), 0);

  const dead = { hp: 0, maxHp: 100, state: 'death' };
  assert.equal(healLivingFighter(dead, 50), 0);
  assert.equal(dead.hp, 0);
});

test('formatMatchDuration formats minutes and padded seconds', () => {
  assert.equal(formatMatchDuration(0), '0:00');
  assert.equal(formatMatchDuration(7), '0:07');
  assert.equal(formatMatchDuration(65), '1:05');
  assert.equal(formatMatchDuration(180), '3:00');
});
