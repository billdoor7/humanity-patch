const test = require('node:test');
const assert = require('node:assert/strict');
const Game = require('../dist/rules.js');

function play(state, id, action) {
  assert.equal(Game.apply(state, id, action), true, action + ' on ' + id);
  assert.equal(Game.valid(JSON.parse(JSON.stringify(state))), true, 'save after ' + action);
}

function reject(state, id, action) {
  const before = JSON.stringify(state);
  assert.equal(Game.apply(state, id, action), false, action + ' on ' + id);
  assert.equal(JSON.stringify(state), before, 'invalid moves leave state intact');
}

test('fresh games are independent and start with no rewards', () => {
  const a = Game.fresh(), b = Game.fresh();
  assert.equal(Game, globalThis.Game);
  play(a, 0, 'discover');
  assert.equal(b.statuses[0], 'new');
  assert.equal(b.xp, 0);
  assert.equal(b.week, 1);
  const info = Game.stats(b);
  assert.equal(info.title, 'Concerned Citizen');
  assert.equal(info.level, 1);
  assert.equal(info.patches.length, 3);
  assert.equal(info.achievements.length, 10);
  assert.ok([...info.patches, ...info.achievements].every(b => b.earned === false));
});

test('litter, streetlight and first release', () => {
  const s = Game.fresh();
  reject(s, null, 'advance');
  reject(s, 0, 'fix');
  play(s, 0, 'discover');
  assert.equal(s.xp, 5);
  reject(s, 0, 'discover');
  reject(s, 0, 'report');
  play(s, 0, 'fix');
  assert.equal(s.xp, 20);
  reject(s, 0, 'fix');
  reject(s, null, 'ship');
  play(s, 1, 'discover');
  reject(s, 1, 'report');
  play(s, 1, 'follow');
  assert.equal(s.xp, 25);
  assert.equal(s.statuses[1], 'waiting');
  reject(s, 1, 'verify');
  play(s, null, 'advance');
  assert.equal(s.week, 2);
  assert.equal(s.statuses[1], 'ready');
  reject(s, null, 'advance');
  play(s, 1, 'verify');
  assert.equal(s.xp, 45);
  reject(s, 1, 'verify');
  const info = Game.stats(s);
  assert.equal(info.patches[0].name, 'Coastal Guardian');
  assert.equal(info.patches[0].earned, true);
  assert.equal(info.canShip, true);
  play(s, null, 'ship');
  assert.deepEqual(s.releases, [{ week: 2, ids: [0, 1], version: 'v0.1' }]);
  reject(s, null, 'ship');
  assert.deepEqual(Game.stats(s).unshipped, []);
  play(s, 3, 'discover');
  assert.equal(Game.stats(s).level, 2);
  assert.equal(Game.stats(s).into, 0);
  reject(s, 3, 'follow');
  play(s, 3, 'report');
  assert.equal(s.xp, 60);
  reject(s, 3, 'report');
  play(s, null, 'advance');
  play(s, 3, 'verify');
  play(s, null, 'ship');
  assert.deepEqual(s.releases[1], { week: 3, ids: [3], version: 'v0.2' });
  assert.equal(s.xp, 80);
});

test('one week advances all waiting tickets and leaves other missions alone', () => {
  const s = Game.fresh();
  for (let i = 0; i < 12; i++) play(s, i, 'discover');
  for (const i of [1, 5, 9]) play(s, i, 'follow');
  for (const i of [3, 7, 11]) play(s, i, 'report');
  assert.equal(Game.stats(s).waiting, 6);
  play(s, null, 'advance');
  assert.equal(Game.stats(s).waiting, 0);
  assert.equal(Game.stats(s).ready, 6);
  for (let i = 0; i < 12; i++) {
    assert.equal(s.statuses[i], i % 2 ? 'ready' : 'found');
    play(s, i, i % 2 ? 'verify' : 'fix');
  }
  play(s, null, 'ship');
  const info = Game.stats(s);
  assert.equal(info.done, 12);
  assert.equal(s.xp, 300);
  assert.equal(info.level, 7);
  assert.equal(info.title, 'Neighborhood Intern');
  assert.ok([...info.patches, ...info.achievements].every(b => b.earned === true));
});

test('separate weeks and 11 consecutive releases can be saved', () => {
  const s = Game.fresh();
  for (let i = 0; i < 12; i++) {
    play(s, i, 'discover');
    if (i % 2) {
      play(s, i, i % 4 === 1 ? 'follow' : 'report');
      play(s, null, 'advance');
      play(s, i, 'verify');
    } else play(s, i, 'fix');
    if (i) play(s, null, 'ship');
  }
  assert.equal(s.week, 7);
  assert.equal(s.releases.at(-1).version, 'v0.11');
  assert.equal(Game.stats(s).canShip, false);
});

test('invalid IDs, unknown commands and malformed saves are rejected', () => {
  const s = Game.fresh();
  for (const id of [-1, 12, 0.5, '1', null, undefined, NaN, 'constructor']) reject(s, id, 'discover');
  reject(s, 0, 'constructor');
  for (const id of [0, 2]) {
    play(s, id, 'discover');
    play(s, id, 'fix');
  }
  play(s, null, 'ship');
  const release = s.releases[0];
  for (const bad of [
    null, 3, undefined, {}, { ...s, xp: 0 }, { ...s, week: 2 }, { ...s, statuses: [] },
    { ...s, statuses: new Array(12) }, { ...s, statuses: Array(12).fill('waiting') },
    { ...s, releases: [null] }, { ...s, releases: [{ ...release, version: '<script>' }] },
    { ...s, releases: [{ ...release, week: 7 }] },
    ...[[0, 0], [0, 1], [0], [0, 2, 12], null].map(ids => ({ ...s, releases: [{ ...release, ids }] }))
  ]) {
    assert.equal(Game.valid(bad), false);
    reject(bad, 0, 'discover');
  }
});
