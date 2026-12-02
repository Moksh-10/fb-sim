import type { Replay } from './tactics.mjs';

export type Team = 'h' | 'o';
export type PlayerId = `${Team}:${number}`;
export type Point = { x: number; y: number };
export type Shape = Record<Team, Point[]>;
type Frame = Shape & { carrier: PlayerId; ball: Point };
export type ShotType = 'foot' | 'header';

export type Shot = {
  from: Point;
  posts: [Point,Point];
  xg: number;
  distance: number;
  angle: number;
  closeDefenders: number;
  blockers: number;
};
type EventBase = { id: string; at: number; team: Team; player: PlayerId; from: Point };
export type MatchEvent =
  | (EventBase & { kind: 'pass'; to: Point; receiver: PlayerId; complete: boolean; xa: number; xp: number; threat: number; progressive: boolean; switches: boolean; lineBreak: boolean })
  | (EventBase & { kind: 'carry'; to: Point; threat: number; progressive: boolean })
  | (EventBase & { kind: 'interception' | 'regain' | 'pressure' })
  | (EventBase & { kind: 'shot'; shot: Shot; assistedBy?: PlayerId });

type Totals = {
  possession: number;
  xg: number;
  xa: number;
  xag: number;
  threat: number;
  shots: number;
  boxShots: number;
  shotAssists: number;
  attempts: number;
  complete: number;
  expectedComplete: number;
  progressivePasses: number;
  progressiveCarries: number;
  lineBreaks: number;
  switches: number;
  finalThirdPasses: number;
  finalThirdEntries: number;
  boxEntries: number;
  pressures: number;
  highPressures: number;
  interceptions: number;
  regains: number;
  highRegains: number;
  ppdaActions: number;
  ppdaPasses: number;
};

export const other = (team: Team): Team => team === 'h' ? 'o' : 'h';
const teamOf = (id: PlayerId): Team => id[0] === 'h' ? 'h' : 'o';
const playerNumber = (id: PlayerId) => Number(id.slice(2));
const upfield = (team: Team, point: Point) => team === 'h' ? point.x : 100-point.x;
const goal = (team: Team): Point => ({x:team === 'h' ? 100 : 0,y:50});
export const meters = (a: Point,b: Point) => Math.hypot((a.x-b.x)*1.05,(a.y-b.y)*.68);
const logistic = (value: number) => 1/(1+Math.exp(-value));
const clip = (n: number,min: number,max: number) => Math.max(min,Math.min(max,n));
const inThird = (team: Team,p: Point) => upfield(team,p) >= 200/3;
const inBox = (team: Team,p: Point) => upfield(team,p) >= 100-16.5/1.05 && Math.abs(p.y-50)*.68 <= 20.16;

// Radius in pitch metres of the nearest point on the passing lane.
function laneDistance(p: Point,from: Point,to: Point): number {
  const dx = (to.x-from.x)*1.05;
  const dy = (to.y-from.y)*.68;
  const t = clip(((p.x-from.x)*1.05*dx+(p.y-from.y)*.68*dy)/(dx*dx+dy*dy || 1),0,1);
  return meters(p,{x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t});
}

export function shotModel(team: Team,from: Point,shape: Shape,body: ShotType = 'foot'): Shot {
  const target = goal(team);
  const halfGoal = 3.66/.68;
  const posts: [Point,Point] = [{x:target.x,y:50-halfGoal},{x:target.x,y:50+halfGoal}];
  const dx = Math.max(.25,Math.abs(target.x-from.x)*1.05);
  const angle = Math.atan2((posts[1].y-from.y)*.68,dx)-Math.atan2((posts[0].y-from.y)*.68,dx);
  const defenders = shape[other(team)].slice(1);
  const closeDefenders = defenders.filter(p => meters(from,p) <= 4).length;
  const blockers = defenders.filter(p => {
    const fraction = (p.x-from.x)/(target.x-from.x);
    return fraction > 0 && fraction <= 1 &&
      p.y >= from.y+(posts[0].y-from.y)*fraction && p.y <= from.y+(posts[1].y-from.y)*fraction;
  }).length;
  const keeper = shape[other(team)][0];
  const keeperDisplacement = keeper && meters(target,keeper) > 15 ? .28 : 0;
  const distance = meters(from,target);
  // Teaching coefficients. This model is not fitted on match outcomes.
  const score = -.9+2.8*angle-.085*distance-.36*closeDefenders-.48*blockers+keeperDisplacement-(body==='header' ? .74 : 0);
  return {from,posts,xg:clip(logistic(score),.005,.96),distance,angle:angle*180/Math.PI,closeDefenders,blockers};
}

export function zoneThreat(team: Team,p: Point): number {
  const length = Math.min(15,Math.floor(upfield(team,p)*.16))/15;
  const lane = Math.min(11,Math.floor(p.y*.12));
  return .005+.24*length**4*(1-.65*Math.abs(5.5-lane)/5.5);
}

function progression(team: Team,from: Point,to: Point) {
  const improvement = meters(from,goal(team))-meters(to,goal(team));
  return {
    threat: Math.max(0,zoneThreat(team,to)-zoneThreat(team,from)),
    progressive: improvement >= 10 && upfield(team,to) > upfield(team,from)
  };
}

export function replayEvents(replay: Replay,frameAt: (at: number) => Frame): MatchEvent[] {
  const events: MatchEvent[] = [];
  const finalTime = replay.routes.length;
  const add = (event: MatchEvent) => events.push(event);

  for (const [index,route] of replay.routes.entries()) {
    const at = index+route.cutoff;
    const start = frameAt(index);
    const team = teamOf(route.holder);
    const from = route.from;
    if (route.action === 'restart') continue;
    const id = 'move-'+index;
    if (route.action === 'regain') {
      add({id,kind:'regain',at,team:teamOf(route.receiver),player:route.receiver,from:route.end});
      continue;
    }
    if (route.action === 'carry') {
      if (meters(from,route.end) >= 2) {
        add({id,kind:'carry',at,team,player:route.holder,from,to:route.end,...progression(team,from,route.end)});
      }
      continue;
    }
    const intended = replay.steps[index+1][team][playerNumber(route.intended)];
    const complete = teamOf(route.receiver) === team;
    const arrival = replay.steps[index+1];
    const opponents = start[other(team)].slice(1);
    const crowdedLane = opponents.filter(p => laneDistance(p,from,intended) < 3).length;
    const passDistance = meters(from,intended);
    const xp = clip(logistic(3.1-.05*passDistance-.63*crowdedLane),.05,.99);
    const to = complete ? route.end : intended;
    const direction = upfield(team,to)-upfield(team,from);
    const xa = complete ? shotModel(team,to,arrival).xg*(.48+Math.min(.27,Math.max(0,direction)*.012)) : 0;
    add({
      id,kind:'pass',at,team,player:route.holder,from,to,receiver:route.intended,complete,xa,xp,
      ...progression(team,from,to),
      switches: Math.abs(from.y-to.y)*.68 >= 32,
      lineBreak: direction >= 8 && opponents.filter(p => upfield(team,p)>upfield(team,from) && upfield(team,p)<upfield(team,to)).length >= 3
    });
    if (!complete) {
      add({id:'intercept-'+index,kind:'interception',at,team:other(team),player:route.receiver,from:route.end});
    }
  }

  // Register a fresh pressure when a defender comes within four metres of a carrier.
  let active = new Set<PlayerId>();
  for (let sample = 0; sample <= finalTime*8; sample++) {
    const at = sample/8;
    if (replay.routes[Math.floor(at)]?.action === 'restart') {
      active.clear();
      continue;
    }
    const state = frameAt(at);
    const defending = other(teamOf(state.carrier));
    const next = new Set<PlayerId>();
    state[defending].forEach((spot,index) => {
      if (!index || meters(spot,state.ball)>4) return;
      const player: PlayerId = `${defending}:${index}`;
      next.add(player);
      if (!active.has(player)) add({id:'pressure-'+sample+'-'+index,kind:'pressure',at,team:defending,player,from:state.ball});
    });
    active = next;
  }

  for (const marker of replay.shotsAt ?? [finalTime]) {
    const last = frameAt(marker);
    const team = teamOf(last.carrier);
    if (!inThird(team,last.ball)) continue;
    const previous = events.slice().reverse().find(event => event.at <= marker && event.kind !== 'pressure' && event.kind !== 'shot');
    const assistedBy = previous?.kind === 'pass' && previous.complete && previous.receiver === last.carrier
      ? previous.player : undefined;
    add({id:'shot-'+marker,kind:'shot',at:marker,team,player:last.carrier,from:last.ball,
      shot:shotModel(team,last.ball,last),assistedBy});
  }
  return events.sort((a,b) => a.at-b.at);
}

const emptyTotals = (): Totals => ({
  possession:0,xg:0,xa:0,xag:0,threat:0,shots:0,boxShots:0,shotAssists:0,attempts:0,complete:0,
  expectedComplete:0,progressivePasses:0,progressiveCarries:0,lineBreaks:0,switches:0,finalThirdPasses:0,
  finalThirdEntries:0,boxEntries:0,pressures:0,highPressures:0,interceptions:0,regains:0,highRegains:0,
  ppdaActions:0,ppdaPasses:0
});

export function summarize(events: MatchEvent[],replay: Replay,through: number) {
  const totals = {h:emptyTotals(),o:emptyTotals()};
  for (const [index,route] of replay.routes.entries()) {
    if (route.action === 'restart') continue;
    const span = clip(through-index,0,1);
    const initial = Math.min(span,route.cutoff);
    totals[teamOf(route.holder)].possession += initial;
    totals[teamOf(route.receiver)].possession += span-initial;
  }
  for (const event of events) {
    if (event.at > through) break;
    const {team,from} = event;
    const row = totals[team];
    if (event.kind === 'pressure') {
      row.pressures++;
      if (upfield(team,from) >= 50) row.highPressures++;
    } else if (event.kind === 'interception' || event.kind === 'regain') {
      if (event.kind === 'interception') row.interceptions++;
      row.regains++;
      if (inThird(team,from)) row.highRegains++;
      if (upfield(team,from) >= 40) row.ppdaActions++;
    } else if (event.kind === 'shot') {
      row.shots++;
      row.xg += event.shot.xg;
      if (inBox(team,from)) row.boxShots++;
      if (event.assistedBy) {
        row.shotAssists++;
        row.xag += event.shot.xg;
      }
    } else if (event.kind === 'pass' || event.kind === 'carry') {
      if (event.kind === 'pass') {
        row.attempts++;
        row.expectedComplete += event.xp;
        if (upfield(other(team),from) >= 40) totals[other(team)].ppdaPasses++;
        if (!event.complete) continue;
        row.complete++;
        row.xa += event.xa;
        if (inThird(team,from) && inThird(team,event.to)) row.finalThirdPasses++;
        if (event.progressive) row.progressivePasses++;
        if (event.lineBreak) row.lineBreaks++;
        if (event.switches) row.switches++;
      } else if (event.progressive) row.progressiveCarries++;
      row.threat += event.threat;
      if (!inThird(team,from) && inThird(team,event.to)) row.finalThirdEntries++;
      if (!inBox(team,from) && inBox(team,event.to)) row.boxEntries++;
    }
  }
  return totals;
}

export function measureShape(shape: Shape, team: Team) {
  const players = shape[team].slice(1);
  const distances = players.map(player => upfield(team,player)*1.05);
  const lateral = players.map(player => player.y*.68);
  const deepest = Math.min(...distances);
  const furthest = Math.max(...distances);
  return {depth:deepest,length:furthest-deepest,width:Math.max(...lateral)-Math.min(...lateral)};
}
