import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LiveMatch, STEP, FIELD, matchStyles } from '../src/live-engine.mts';
import { buildMatchReplay, matches } from '../src/matches.mts';
import { stateAt } from '../src/tactics.mts';

function play(match,seconds) {
  for (let i=0;i<Math.ceil(seconds/STEP) && !match.finished;i++) match.tick();
  return match;
}

test('players generate football events autonomously and seeded runs reproduce them',()=>{
  const left = play(new LiveMatch({seed:17,duration:130}),130);
  const right = play(new LiveMatch({seed:17,duration:130}),130);
  assert.equal(left.finished,true);
  assert.deepEqual(left.stats,right.stats);
  assert.deepEqual(left.events,right.events);
  assert.deepEqual(left.players,right.players);
  for (const event of ['pass','shot','interception','save','goal','kickoff','fulltime']) {
    assert.ok(left.events.some(value=>value.kind===event),event);
  }
  for (const team of ['h','o']) {
    const totals = left.stats[team];
    assert.ok(totals.complete<=totals.passes);
    assert.ok(totals.onTarget<=totals.shots);
    assert.ok(totals.finalThird<=totals.complete);
    assert.ok(totals.xg<=totals.shots);
  }
  assert.ok(left.stats.h.possession+left.stats.o.possession<=left.duration);
});

test('moving a player and changing tactics produce a different match from the same state',()=>{
  const original = play(new LiveMatch({seed:17}),8);
  const control = original.fork();
  const branch = original.fork();
  const player = branch.players.h[8];
  const from = {...player.pos};
  branch.reposition(player.id,{x:80,y:59});
  assert.deepEqual(branch.players.h[8].anchor,{x:80,y:59});
  assert.deepEqual(original.players.h[8].pos,from);
  play(branch,36);
  play(control,36);
  play(original,36);
  assert.deepEqual(original.events,control.events);
  assert.deepEqual(original.ball,control.ball);
  assert.notDeepEqual(branch.events,control.events);

  const aggressive = control.fork();
  aggressive.configure('o',matchStyles.press);
  const unchanged = control.fork();
  play(aggressive,45);
  play(unchanged,45);
  assert.notDeepEqual(aggressive.stats,unchanged.stats);
  assert.equal(aggressive.players.o.length,11);
  for (const side of ['h','o']) for (const {pos} of aggressive.players[side]) {
    assert.ok(pos.x>=0 && pos.x<=FIELD.length && pos.y>=0 && pos.y<=FIELD.width);
  }
});

test('a historical freeze frame starts ongoing play from the archived ball and lineups',()=>{
  const historic = matches['ajax-madrid-2019'];
  const state = stateAt(buildMatchReplay(historic),1);
  const convert = ({x,y})=>({x:x*1.05,y:y*.68});
  const positions = {};
  for (const team of ['h','o']) state[team].forEach((player,index)=>{positions[team+':'+index]=convert(player);});
  const start = new LiveMatch({
    settings:{h:{formation:historic.shapes[0]},o:{formation:historic.shapes[1]}},
    frame:{positions,ball:convert(state.ball),possessor:state.carrier}
  });
  assert.equal(start.owner?.id,state.carrier);
  assert.deepEqual(start.ball,convert(state.ball));
  play(start,12);
  assert.notDeepEqual(start.ball,convert(state.ball));
  assert.ok(start.events.some(event=>event.kind==='pass'||event.kind==='shot'));
});

test('observing pass options leaves the match and random stream untouched',()=>{
  const match = new LiveMatch({seed:17});
  const quiet = match.fork();
  let observed = false;
  for (let i=0;i<18/STEP;i++) {
    match.tick();
    quiet.tick();
    const options = match.passOptions();
    observed ||= options.length>0;
    assert.ok(options.length<=3 && options.every(option=>option.clearance>=0));
  }
  assert.ok(observed);
  assert.deepEqual(match.events,quiet.events);
  assert.deepEqual(match.players,quiet.players);
});
