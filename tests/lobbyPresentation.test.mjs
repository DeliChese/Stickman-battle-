import assert from 'node:assert/strict';
import test from 'node:test';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { sound } from '../src/game/audio.ts';

test('lobby frames one hero, widens for preview, then restores the combat arena', (t) => {
  const muted = sound.muted;
  sound.muted = true;
  t.after(() => { sound.muted = muted; });
  t.mock.method(sound, 'setBgmScene', () => {});
  const game = new StickmanGameEngine({}, () => {});
  game.returnToLobby();
  const art = {
    texture: { width: 1920, height: 1080 },
    scale: { set(value) { this.value = value; } },
    position: { set() {} },
  };
  game.lobbyArt = art;
  for (const [width, height] of [[1100, 720], [1280, 720], [1440, 900]]) {
    game.app = { screen: { width, height } };
    game.updateCamera(3);
    assert.equal(game.arena.root.renderable, false);
    assert.equal(art.visible, true);
    assert.ok(art.scale.value * art.texture.height >= height);
    assert.equal(game.enemies[0].renderer.container.visible, false);
    assert.equal(game.world.position.x, width / 2);
    const soloZoom = game.world.scale.x;
    game.setShowcaseMode(true);
    game.updateCamera(3);
    assert.equal(game.world.position.x, width * 0.26);
    assert.ok(game.world.scale.x < soloZoom);
    game.setShowcaseMode(false);
    game.lobbyIdleTimer = 0;
    game.updateCamera(3);
    assert.equal(game.enemies[0].renderer.container.visible, true);
    assert.ok(game.world.scale.x < soloZoom);
    game.lobbyIdleTimer = 2;
  }
  game.mode = 'training';
  game.startGame();
  game.updateCamera(1 / 60);
  assert.equal(art.visible, false);
  assert.equal(game.arena.root.renderable, true);
  assert.ok(game.world.scale.x <= 1.1);
  game.returnToLobby();
  game.updateCamera(3);
  assert.equal(art.visible, true);
  assert.equal(game.enemies[0].renderer.container.visible, false);
});
