import test from 'node:test';
import assert from 'node:assert/strict';

import { FULL_VI_DICT, FULL_EN_DICT, getLocale, setLocale, t, tx } from '../src/i18n/i18n.ts';
import { hasVietnameseDiacritics } from '../src/i18n/catalogLocalizer.ts';
import { CHARACTER_LIST } from '../src/game/classes.ts';
import { BESTIARY_LIST } from '../src/game/features/bestiaryCatalog.ts';
import { GEAR_CATALOG_LIST, RAINBOW_CARDS, RUNE_CATALOG_LIST } from '../src/game/features/gearCatalog.ts';
import { CIRCUIT_NODES } from '../src/game/features/heroCircuitGrid.ts';
import { ELITE_AFFIX_META } from '../src/game/features/squadAiDirector.ts';
import { BOSS_PROFILES } from '../src/game/features/enemiesAndBosses.ts';

function extractPlaceholders(str) {
  return [...str.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

function collectDisplayStrings(val, out) {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.length > 0) out.push(trimmed);
    return;
  }
  if (Array.isArray(val)) {
    for (const item of val) collectDisplayStrings(item, out);
    return;
  }
  if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) {
      if (k === 'id' || k === 'code' || k === 'accentHex' || k === 'icon' || k === 'slot' || k === 'rarity' || k === 'group' || k === 'palette' || k === 'stats' || k === 'baseStats' || k === 'ratings') continue;
      collectDisplayStrings(v, out);
    }
  }
}

const NATIVE_LANGUAGE_LABEL_KEYS = new Set(['settings.langVi']);

test('merged FULL_VI_DICT and FULL_EN_DICT have 100% key parity, non-empty values, and matching placeholders', () => {
  const viKeys = Object.keys(FULL_VI_DICT).sort();
  const enKeys = Object.keys(FULL_EN_DICT).sort();
  assert.deepEqual(enKeys, viKeys, 'Merged vi and en dictionaries must have identical keys');
  assert.ok(viKeys.length >= 650, `Expected >=650 merged i18n keys, got ${viKeys.length}`);

  for (const key of viKeys) {
    assert.ok(FULL_VI_DICT[key].trim().length > 0, `Empty vi string for ${key}`);
    assert.ok(FULL_EN_DICT[key].trim().length > 0, `Empty en string for ${key}`);
    assert.deepEqual(
      extractPlaceholders(FULL_EN_DICT[key]),
      extractPlaceholders(FULL_VI_DICT[key]),
      `Placeholder mismatch for key "${key}"`
    );
    if (!NATIVE_LANGUAGE_LABEL_KEYS.has(key)) {
      assert.equal(
        hasVietnameseDiacritics(FULL_EN_DICT[key]),
        false,
        `English dictionary key "${key}" still contains Vietnamese diacritics: ${FULL_EN_DICT[key]}`
      );
    }
  }

  assert.equal(t('armory.sellConfirm', { gold: 500 }, 'vi'), 'Bán lấy 500 Xu');
  assert.equal(t('armory.sellConfirm', { gold: 500 }, 'en'), 'Sell for 500 Gold');
});

test('tx() is lossless identity in vi and removes 100% of Vietnamese diacritics in en across all game catalogs', () => {
  const sampleStrings = [];

  assert.equal(CHARACTER_LIST.length, 30);
  for (const hero of CHARACTER_LIST) collectDisplayStrings(hero, sampleStrings);

  assert.equal(BESTIARY_LIST.length, 21);
  for (const entry of BESTIARY_LIST) collectDisplayStrings(entry, sampleStrings);

  for (const boss of BOSS_PROFILES) collectDisplayStrings(boss, sampleStrings);
  for (const affix of Object.values(ELITE_AFFIX_META)) {
    sampleStrings.push(`[TINH ANH · ${affix.label}] Chiến Binh Bóng Đêm`, affix.specialLabel);
  }
  for (const gear of GEAR_CATALOG_LIST) collectDisplayStrings(gear, sampleStrings);
  for (const rune of RUNE_CATALOG_LIST) collectDisplayStrings(rune, sampleStrings);
  for (const card of RAINBOW_CARDS) collectDisplayStrings(card, sampleStrings);
  for (const node of CIRCUIT_NODES) collectDisplayStrings(node, sampleStrings);

  assert.ok(sampleStrings.length >= 1000, `Expected >=1000 real catalog strings, got ${sampleStrings.length}`);

  const prev = getLocale();
  try {
    setLocale('vi');
    for (const s of sampleStrings) {
      assert.equal(tx(s), s, 'tx() in vi locale must preserve original string verbatim');
    }

    setLocale('en');
    const leaks = [];
    for (const s of sampleStrings) {
      const translated = tx(s);
      if (hasVietnameseDiacritics(translated)) {
        leaks.push({ original: s, translated });
      }
    }
    assert.equal(
      leaks.length,
      0,
      `Found ${leaks.length} Vietnamese diacritic leaks in EN mode: ${JSON.stringify(leaks.slice(0, 5))}`
    );

    // Spot-check key curated English translations
    assert.equal(tx('Chiến Binh Bóng Đêm'), 'Shadow Warrior');
    assert.equal(tx('[TINH ANH · Thiết Vệ] Chiến Binh Bóng Đêm'), '[ELITE · Iron Vanguard] Shadow Warrior');
    assert.equal(tx('PHẢN ĐÒN HOÀN HẢO!'), 'PERFECT DEFLECT!');
    assert.equal(tx('Huyết Đao Hành Giả'), 'Crimson Blade Stalker');
  } finally {
    setLocale(prev);
  }
});
