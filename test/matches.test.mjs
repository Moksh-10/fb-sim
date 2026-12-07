import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildMatchReplay, matches } from '../src/matches.mts';
import { stateAt, styles } from '../src/tactics.mts';

test('each archived match has a playable and sourced reconstruction', () => {
  for (const [id,match] of Object.entries(matches)) {
    const replay = buildMatchReplay(match);
    assert.equal(replay.steps.length,match.scenes.length,id);
    assert.equal(replay.routes.length,replay.steps.length-1,id);
    assert.ok(match.sources.length && match.sources.every(([,url]) => /^https:\/\/www\.(uefa|fifa)\.com\//.test(url)),id);
    assert.ok(Object.hasOwn(styles,match.sandbox),id);
    for (let i=0;i<=replay.routes.length*8;i++) {
      const {h,o,ball} = stateAt(replay,i/8);
      assert.equal(h.length,11,id);
      assert.equal(o.length,11,id);
      assert.ok([ball,...h,...o].every(({x,y})=>x>=0 && x<=100 && y>=0 && y<=100),id);
    }
  }
});

test('Inter’s late equaliser and extra-time winner reach the goal line', () => {
  const replay = buildMatchReplay(matches['inter-barca-2025']);
  assert.deepEqual(stateAt(replay,2).ball,{x:100,y:50});
  assert.deepEqual(stateAt(replay,replay.routes.length).ball,{x:100,y:50});
});

test('Ajax’s Bernabéu upset and Barça’s win over Bayern are in the archive', () => {
  assert.equal(matches['ajax-madrid-2019'].score,'4–1');
  assert.equal(matches['ajax-madrid-2019'].upset,true);
  assert.equal(matches['barca-bayern-2024'].score,'4–1');
  assert.ok(!Object.hasOwn(matches,'bayern-barca-2020'));
});
