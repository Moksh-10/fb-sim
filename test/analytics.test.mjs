import assert from 'node:assert/strict';
import { test } from 'node:test';
import { styles, formations, makeFormation, buildReplay, stateAt } from '../dist/tactics.mjs';
import { replayEvents, summarize, shotModel, measureShape } from '../dist/analytics.mjs';

function simulate(id,preset,pressure = preset.pressure,width = preset.width) {
  const replay = buildReplay(preset,id,pressure,width);
  const frame = at => stateAt(replay,at);
  return {replay,frame,events:replayEvents(replay,frame)};
}

test('replay totals conserve active possession and remain consistent across presets',() => {
  const presets = [...Object.entries(styles), ...Object.keys(formations).map(id => [id,makeFormation(id)])];
  for (const [id,preset] of presets) {
    for (const pressure of [0,preset.pressure,100]) for (const width of [0,preset.width,100]) {
      const {replay,frame,events} = simulate(id,preset,pressure,width);
      assert.deepEqual(events,replayEvents(replay,frame));
      const total = summarize(events,replay,replay.routes.length);
      const duration = replay.routes.filter(route => route.action !== 'restart').length;
      assert.ok(Math.abs(total.h.possession+total.o.possession-duration) < 1e-9,id);
      for (const team of ['h','o']) {
        const row = total[team];
        assert.ok(Object.values(row).every(value => Number.isFinite(value) && value >= 0));
        assert.ok(row.attempts >= row.complete && row.complete >= row.finalThirdPasses);
        assert.ok(row.xg >= row.xag && row.xg <= row.shots && row.regains >= row.interceptions);
        assert.ok(measureShape(frame(1.2),team).length > 0);
      }
    }
  }
});

test('territory and chance quality differ when both sides attack',() => {
  const {replay,events} = simulate('duel',styles.duel);
  const full = summarize(events,replay,7);
  const first = summarize(events,replay,3);
  assert.ok(full.h.xg > full.o.xg && full.o.xg > 0);
  assert.deepEqual([full.h.finalThirdPasses,full.o.finalThirdPasses],[1,3]);
  assert.ok(full.o.xag > 0);
  assert.equal(first.o.xg,0);
});

test('shot location and body part affect the chance estimate',() => {
  const {frame} = simulate('duel',styles.duel);
  const shape = frame(0);
  const central = {x:90,y:50};
  const near = shotModel('h',central,shape).xg;
  assert.ok(near > shotModel('h',{x:70,y:50},shape).xg);
  assert.ok(near > shotModel('h',{x:90,y:80},shape).xg);
  assert.ok(near > shotModel('h',central,shape,'header').xg);
});
