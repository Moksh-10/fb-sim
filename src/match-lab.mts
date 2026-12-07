import { meters } from './analytics.mts';
import type { PlayerId, Point, Shape, Team } from './analytics.mts';
import { stateAt } from './tactics.mts';
import type { Replay } from './tactics.mts';

export const teamOf = (player: PlayerId): Team => player.startsWith('h:') ? 'h' : 'o';
export const indexOf = (player: PlayerId) => Number(player.slice(2));

type Pass = {
  from: Point;
  to: Point;
  distance: number;
  clearance: number;
  completion: number;
  interceptor?: PlayerId;
  nearestDefender?: PlayerId;
};

export function passFromMoment(replay: Replay,position: number) {
  const frame = stateAt(replay,position);
  const outgoing = replay.routes[Math.floor(position)];
  const holder = frame.carrier;
  const team = teamOf(holder);
  const lineup = {h:frame.h,o:frame.o};
  const from = lineup[team][indexOf(holder)];
  const targets = lineup[team].map((_,index): PlayerId => `${team}:${index}`).filter(id => id !== holder);
  const suggested = outgoing?.action === 'pass' && teamOf(outgoing.intended) === team && outgoing.intended !== holder
    ? outgoing.intended
    : targets.reduce((best,id) => meters(from,lineup[team][indexOf(id)]) < meters(from,lineup[team][indexOf(best)]) ? id : best);
  return {holder,targets,suggested,lineup};
}

// A grounded ball is cut out when it enters a defender's reach. The defenders
// keep their frozen positions so the test isolates the change in spacing.
export function assessPass(shape: Shape,holder: PlayerId,target: PlayerId): Pass {
  const team = teamOf(holder);
  const from = shape[team][indexOf(holder)];
  const to = shape[team][indexOf(target)];
  const opponent = team === 'h' ? 'o' : 'h';
  const distance = meters(from,to);
  if (distance === 0) return {from,to,distance,clearance:0,completion:0};
  const dx = (to.x-from.x)*1.05;
  const dy = (to.y-from.y)*.68;
  let clearance = Infinity;
  let completion = 1;
  let interceptor: PlayerId | undefined;
  let nearestDefender: PlayerId | undefined;
  for (const [index,defender] of shape[opponent].entries()) {
    const x = (defender.x-from.x)*1.05;
    const y = (defender.y-from.y)*.68;
    const along = (x*dx+y*dy)/distance;
    const side = Math.abs(x*dy-y*dx)/distance;
    const id: PlayerId = `${opponent}:${index}`;
    const gap = Math.hypot(side,along-Math.max(0,Math.min(distance,along)));
    if (gap < clearance) {
      clearance = gap;
      nearestDefender = id;
    }
    const reach = index === 0 ? 1.3 : 1.9;
    if (side > reach) continue;
    const radius = Math.sqrt(reach**2-side**2);
    if (along+radius <= 0 || along-radius >= distance) continue;
    const contact = Math.max(0,along-radius)/distance;
    if (contact < completion) {
      completion = contact;
      interceptor = id;
    }
  }
  return {from,to,distance,clearance,completion,interceptor,nearestDefender};
}

export function pointOnPass(pass: Pass,progress: number): Point {
  const fraction = Math.min(pass.completion,Math.max(0,progress));
  return {x:pass.from.x+(pass.to.x-pass.from.x)*fraction,y:pass.from.y+(pass.to.y-pass.from.y)*fraction};
}

export function comparisonPosition(replay: Replay,progress: number): number {
  return Math.min(1,Math.max(0,progress))*replay.routes.length;
}
