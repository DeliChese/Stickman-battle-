import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Minimap } from '../src/components/Minimap.tsx';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { defaultGameplayZoom, minimapEnemies } from '../src/game/features/minimap.ts';

const enemy = { id: 1, x: 3500, y: 450, facing: -1, hp: 100, state: 'idle', isBoss: false, archetype: 'striker' };
function fixture(mode) {
  return Object.assign(Object.create(StickmanGameEngine.prototype), {
    mode, minimapVisible: true, enemies: [{ ...enemy }], player: { x: 2000, y: 560, facing: 1 },
    arena: { arenaLeft: 0, arenaRight: 5000, groundY: 560 },
    terrain: { isVoidFloatingMode: () => false, platforms: [] },
    world: { scale: { x: 1 }, position: { x: 640, y: 400 } }, camX: 2500, camY: 400,
    sharedScreen: { width: 1280, height: 720 }, emitHud: () => {},
  });
}

test('minimap follows offscreen PvE, Duel, and authoritative PvP enemies and clears defeated markers', () => {
  for (const mode of ['campaign', 'survival', 'expedition', 'boss_rush', 'duel', 'pvp_local']) {
    const engine = fixture(mode);
    assert.equal(engine.buildMinimap().enemies[0].x, 3500);
    engine.enemies[0].x = 4700;
    engine.enemies[0].facing = 1;
    assert.equal(engine.buildMinimap().enemies[0].x, 4700);
    assert.equal(engine.buildMinimap().enemies[0].facing, 1);
    engine.enemies[0].hp = 0;
    assert.deepEqual(engine.buildMinimap().enemies, []);
  }
  assert.equal(minimapEnemies([{ ...enemy, killed: true }, { ...enemy, state: 'death' }]).length, 0);
});

test('M toggles locally without capturing PvP controls or muting; holding M does not flicker', () => {
  const engine = fixture('pvp_local');
  engine.captureDuel = () => { throw Error('UI toggle must not enter the duel simulation'); };
  engine.toggleMute = () => { throw Error('M must not mute'); };
  engine.handleKeyDown({ code: 'KeyM', repeat: false, target: null });
  assert.equal(engine.minimapVisible, false);
  engine.handleKeyDown({ code: 'KeyM', repeat: true, target: null });
  assert.equal(engine.minimapVisible, false);
  engine.handleKeyDown({ code: 'KeyM', repeat: false, target: null });
  assert.equal(engine.minimapVisible, true);
});

test('void minimap uses remaining moving rocks instead of a fictitious flat floor', () => {
  const engine = fixture('campaign');
  engine.terrain.isVoidFloatingMode = () => true;
  engine.terrain.voidRocks = { rocks: [{ x: 2000, y: 400, width: 200, dipOffset: 5 }] };
  assert.deepEqual(engine.buildMinimap().surfaces, [{ x: 1900, y: 405, width: 200 }]);
  engine.terrain.voidRocks.rocks = [];
  assert.deepEqual(engine.buildMinimap().surfaces, []);
});

test('default view expands world coverage by exactly 15%, including existing skill zooms', () => {
  for (const zoom of [1, 1.04, 0.71, 0.68, 1.32]) {
    assert.ok(Math.abs((1 / defaultGameplayZoom(zoom)) / (1 / zoom) - 1.15) < 1e-10);
  }
});

test('minimap renders enemy vision sectors, player and camera; hidden state provides reopen control', () => {
  const map = fixture('pvp_local').buildMinimap();
  const html = renderToStaticMarkup(createElement(Minimap, { map, onToggle: () => {} }));
  assert.ok(html.includes('HƯỚNG NHÌN'));
  assert.ok(html.includes('<path'));
  assert.ok(html.includes('3500'));
  const hidden = renderToStaticMarkup(createElement(Minimap, { map: { ...map, visible: false }, onToggle: () => {} }));
  assert.ok(hidden.includes('[M]'));
  assert.ok(!hidden.includes('<svg'));
});
