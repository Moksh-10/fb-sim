import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildMatchReplay, matches } from '../src/matches.mts';
import { assessPass, comparisonPosition, indexOf, passFromMoment, pointOnPass } from '../src/match-lab.mts';
import { stateAt } from '../src/tactics.mts';

test('a defender moved into De Bruyne’s passing lane cuts out the pass without editing history', () => {
  const replay = buildMatchReplay(matches['city-madrid-2023']);
  const moment = passFromMoment(replay,1);
  assert.equal(moment.holder,'h:7');
  assert.equal(moment.suggested,'h:10');
  const original = assessPass(moment.lineup,moment.holder,moment.suggested);
  assert.equal(original.interceptor,undefined);
  const edited = structuredClone(moment.lineup);
  const defender = original.nearestDefender;
  assert.ok(defender);
  Object.assign(edited.o[indexOf(defender)],pointOnPass(original,.5));
  const changed = assessPass(edited,moment.holder,moment.suggested);
  assert.equal(changed.interceptor,defender);
  assert.ok(changed.completion > 0 && changed.completion < .5);
  assert.deepEqual(pointOnPass(changed,1),pointOnPass(changed,changed.completion));
  assert.deepEqual(assessPass(moment.lineup,moment.holder,moment.suggested),original);
});

test('a branch captures the scrubbed frame, and both clips reach their own end together', () => {
  const short = buildMatchReplay(matches['city-madrid-2023']);
  const long = buildMatchReplay(matches['inter-barca-2025']);
  const fraction = .5;
  const at = comparisonPosition(short,fraction);
  assert.equal(at,1.5);
  assert.equal(comparisonPosition(long,fraction),4);
  assert.deepEqual(passFromMoment(short,at).lineup.h,stateAt(short,at).h);
  for (const clip of [short,long]) {
    const end = comparisonPosition(clip,1);
    assert.equal(end,clip.routes.length);
    assert.ok(passFromMoment(clip,end).targets.length);
  }
});
