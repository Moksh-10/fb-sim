import { other, shotModel, zoneThreat } from './analytics.mts';
import type { PlayerId, Point, Team } from './analytics.mts';
import { formationLineup, formations } from './tactics.mts';

export const FIELD = {length:105,width:68};
export const STEP = 1/30;
const CENTER = {x:52.5,y:34};
const GOAL_HALF_WIDTH = 3.66;
const TEAMS: Team[] = ['h','o'];
const ZERO = {x:0,y:0};

export type Settings = { formation: string; press: number; line: number; width: number; directness: number };
export const matchStyles = {
  balanced:{name:'Balanced',formation:'4-3-3',press:54,line:53,width:57,directness:54},
  press:{name:'Gegenpress',formation:'4-3-3',press:91,line:76,width:50,directness:73},
  possession:{name:'Short passing',formation:'4-3-3',press:66,line:64,width:73,directness:23},
  counter:{name:'Counterattack',formation:'4-2-3-1',press:39,line:33,width:69,directness:92},
  compact:{name:'Low block',formation:'4-4-2',press:25,line:16,width:31,directness:70}
};
export type MatchStyle = keyof typeof matchStyles;
export const startingStyle: Record<Team,MatchStyle> = {h:'balanced',o:'counter'};

export type LivePlayer = {
  id: PlayerId;
  team: Team;
  role: string;
  number: number;
  goalkeeper: boolean;
  pos: Point;
  velocity: Point;
  anchor: Point;
  base: Point;
  adjusted: boolean;
  holdUntil: number;
};
type EventKind = 'kickoff'|'pass'|'shot'|'goal'|'save'|'interception'|'tackle'|'throw'|'corner'|'goalkick'|'offside'|'fulltime';
export type LiveEvent = {
  id: number;
  time: number;
  team: Team;
  kind: EventKind;
  player?: PlayerId;
  target?: PlayerId;
  xg?: number;
  from?: Point;
  to?: Point;
};
export type OpeningFrame = {ball:Point;positions:Partial<Record<PlayerId,Point>>;possessor?:PlayerId};

type RestartKind = 'kickoff'|'throw'|'corner'|'goalkick'|'offside';
type Restart = {kind:RestartKind; team:Team; spot:Point; at:number};
type Kick = {
  kind:'pass'|'shot';
  from: Point;
  to: Point;
  by: PlayerId;
  for?: PlayerId;
  at: number;
  offside?: boolean;
  finalThird?: boolean;
  onTarget?: boolean;
};
const emptyStats = () => ({
  goals:0, possession:0, passes:0, complete:0, finalThird:0, entries:0, interceptions:0,
  tackles:0, shots:0, onTarget:0, xg:0, xag:0, xThreat:0, saves:0, offsides:0, corners:0
});
type Stats = ReturnType<typeof emptyStats>;
type PassOption = {player:LivePlayer;aim:Point;score:number;clearance:number};

const clamp = (value: number,min: number,max: number) => Math.min(max,Math.max(min,value));
const mix = (a: number,b: number,t: number) => a+(b-a)*t;
const length = (p: Point) => Math.hypot(p.x,p.y);
const sub = (a: Point,b: Point): Point => ({x:a.x-b.x,y:a.y-b.y});
const dist = (a: Point,b: Point) => Math.hypot(a.x-b.x,a.y-b.y);
const unit = (p: Point): Point => {
  const d = length(p) || 1;
  return {x:p.x/d,y:p.y/d};
};
const dir = (team: Team) => team === 'h' ? 1 : -1;
const oriented = (team: Team,x: number) => team === 'h' ? x : FIELD.length-x;
const inThird = (team: Team,x: number) => oriented(team,x) >= 70;
const within = (p: Point,margin = .35): Point => ({x:clamp(p.x,margin,105-margin),y:clamp(p.y,margin,68-margin)});
const asPercent = (p: Point): Point => ({x:p.x/1.05,y:p.y/.68});

function laneDistance(p: Point,a: Point,b: Point): number {
  const dx = b.x-a.x, dy = b.y-a.y;
  const t = clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy || 1),0,1);
  return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);
}

function orderedLineup(formation: string,team: Team) {
  return formationLineup(formation,team === 'o').map((p,index) => {
    const x = index ? p.x*1.05 : (team === 'h' ? 4 : 101);
    return {role:p.role,base:{x,y:p.y*.68}};
  });
}

export class LiveMatch {
  readonly duration: number;
  readonly seed: number;
  readonly settings: Record<Team,Settings>;
  readonly players: Record<Team,LivePlayer[]>;
  readonly stats: Record<Team,Stats> = {h:emptyStats(),o:emptyStats()};
  readonly events: LiveEvent[] = [];
  time = 0;
  finished = false;
  ball: Point = {...CENTER};
  ballVelocity: Point = {...ZERO};
  owner?: LivePlayer;
  restart?: Restart;
  latestKick?: Kick;
  private lastTouch: Team = 'h';
  private flight?: Kick;
  private randomState: number;
  private nextDecision = 0;
  private protectedUntil = 0;
  private openSince = 0;
  private eventId = 0;
  private lastPass?: {by:PlayerId; to:PlayerId; at:number};
  private defending?: Team;
  private transitionAt = 0;

  constructor({
    seed = 17,duration = 300,settings = {},anchors = {},frame
  }: {
    seed?:number;duration?:number;settings?:Partial<Record<Team,Partial<Settings>>>;
    anchors?:Partial<Record<PlayerId,Point>>;frame?:OpeningFrame;
  } = {}) {
    this.seed = seed >>> 0;
    this.randomState = this.seed || 1;
    this.duration = Math.max(STEP,duration);
    this.settings = {
      h:{...matchStyles.balanced,...settings.h},o:{...matchStyles.counter,...settings.o}
    };
    this.players = {h:this.makeTeam('h'),o:this.makeTeam('o')};
    for (const team of TEAMS) for (const player of this.players[team]) {
      const spot = anchors[player.id];
      if (spot) {
        player.anchor = within(spot);
        player.pos = {...player.anchor};
        player.adjusted = true;
      }
    }
    if (frame) {
      for (const side of TEAMS) for (const player of this.players[side]) {
        const position = frame.positions[player.id];
        if (position) player.pos = within(position);
      }
      const owner = [...this.players.h,...this.players.o].find(player=>player.id===frame.possessor);
      if (owner && dist(owner.pos,frame.ball)<=2) this.control(owner);
      else this.ball = within(frame.ball);
    } else this.kickoff('h');
  }

  fork(): LiveMatch {
    // Cloning the entire graph preserves the owner reference, RNG state and event order.
    return Object.assign(new LiveMatch({seed:this.seed,duration:this.duration}),structuredClone(this));
  }

  private random(): number {
    let state = this.randomState;
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    this.randomState = state >>> 0;
    return this.randomState/4294967296;
  }

  private makeTeam(team: Team): LivePlayer[] {
    const formation = this.settings[team].formation;
    if (!Object.hasOwn(formations,formation)) throw new Error('Unknown formation');
    return orderedLineup(formation,team).map(({role,base},index) => ({
      id:`${team}:${index}`,team,role,number:index+1,goalkeeper:index===0,
      pos:{...base},anchor:{...base},base,velocity:{...ZERO},adjusted:false,holdUntil:0
    }));
  }

  configure(team: Team,changes: Partial<Settings>): void {
    const configuration = this.settings[team];
    for (const key of ['press','line','width','directness'] as const) {
      const value = changes[key];
      if (value !== undefined && Number.isFinite(value)) configuration[key] = clamp(value,0,100);
    }
    const formation = changes.formation;
    if (formation === undefined || formation === configuration.formation || !Object.hasOwn(formations,formation)) return;
    configuration.formation = formation;
    const prior = this.players[team];
    const replacement = this.makeTeam(team);
    for (const [index,player] of replacement.entries()) {
      const existing = prior[index];
      if (!existing) continue;
      player.pos = existing.pos;
      player.velocity = existing.velocity;
    }
    this.players[team] = replacement;
    if (this.owner?.team === team) {
      this.owner = replacement.find(player=>player.id===this.owner?.id);
      if (!this.owner) this.openSince = this.time;
    }
  }

  reposition(id: PlayerId,spot:Point): void {
    if (!Number.isFinite(spot.x) || !Number.isFinite(spot.y)) return;
    const team = id[0] === 'h' ? 'h' : 'o';
    const player = this.players[team][Number(id.slice(2))];
    if (!player) return;
    player.pos = within(spot);
    player.anchor = {...player.pos};
    player.velocity = {...ZERO};
    player.adjusted = true;
    player.holdUntil = this.time+1.25;
    if (this.owner === player) this.ball = {...player.pos};
  }

  clearAnchors(team: Team): void {
    for (const p of this.players[team]) {
      p.anchor = {...p.base};
      p.adjusted = false;
      p.holdUntil = this.time;
    }
  }

  private record(event: Omit<LiveEvent,'id'|'time'>) {
    this.events.push({id:++this.eventId,time:this.time,...event});
    if (this.events.length > 250) this.events.shift();
  }

  private kickoff(team: Team) {
    for (const side of TEAMS) for (const player of this.players[side]) {
      const x = oriented(side,player.anchor.x);
      player.pos = within({...player.anchor,x:oriented(side,Math.min(x,49.8))});
      player.velocity = {...ZERO};
      player.holdUntil = 0;
    }
    this.schedule('kickoff',team,CENTER,1.05);
  }

  private schedule(kind:RestartKind,team:Team,spot:Point,delay = .95) {
    this.owner = undefined;
    this.flight = undefined;
    this.ball = {...spot};
    this.ballVelocity = {...ZERO};
    this.restart = {kind,team,spot:{...spot},at:this.time+delay};
  }

  private resume() {
    if (!this.restart) return;
    const {kind,team,spot} = this.restart;
    const players = this.players[team];
    const taker = kind === 'goalkick' ? players[0] :
      players.slice(1).reduce((best,p)=>dist(p.pos,spot)<dist(best.pos,spot)?p:best);
    this.restart = undefined;
    taker.pos = within(spot);
    taker.velocity = {...ZERO};
    this.control(taker);
    this.protectedUntil = this.time+.45;
    if (kind !== 'offside') this.record({kind,team,player:taker.id,from:spot});
    if (kind === 'kickoff' || kind === 'corner' || kind === 'throw' || kind === 'goalkick') {
      const candidate = this.choosePass(taker,true);
      if (candidate) this.pass(taker,candidate.player,candidate.aim,kind !== 'kickoff');
    }
  }

  tick(): void {
    if (this.finished) return;
    this.time = Math.min(this.duration,this.time+STEP);
    if (this.time+1e-8 >= this.duration) {
      this.time = this.duration;
      this.finished = true;
      this.record({kind:'fulltime',team:this.lastTouch});
      return;
    }
    if (this.restart) {
      if (this.time >= this.restart.at) this.resume();
      return;
    }
    const team = this.owner?.team ?? this.flightTeam();
    if (team) this.stats[team].possession += STEP;
    this.movePlayers();
    if (this.owner) {
      const player = this.owner;
      this.ball = {...player.pos};
      this.tryTackle(player);
      if (this.owner === player && this.time >= this.nextDecision) this.decide(player);
    } else this.updateFlight();
  }

  private flightTeam(): Team | undefined {
    return this.flight ? (this.flight.by[0] === 'h' ? 'h' : 'o') : undefined;
  }

  private pressureRank(team: Team,point: Point): LivePlayer[] {
    return this.players[team].filter(p => !p.goalkeeper)
      .map(p => ({p,score:dist(p.pos,point)+(p.anchor.x < 29 && team === 'h' || p.anchor.x > 76 && team === 'o' ? 2 : 0)}))
      .sort((a,b)=>a.score-b.score)
      .map(({p})=>p);
  }

  private movePlayers() {
    const carrier = this.owner;
    const possessing = carrier?.team ?? this.flightTeam();
    const loose = !carrier;
    const resting = loose && !this.flight;
    const looseBallTarget = within({x:this.ball.x+this.ballVelocity.x*.24,y:this.ball.y+this.ballVelocity.y*.24});
    const chasePoint = this.flight?.kind === 'pass' ? within(this.flight.to) : looseBallTarget;
    for (const team of TEAMS) {
      const settings = this.settings[team];
      const defending = !!possessing && team !== possessing;
      const signed = dir(team);
      const nearest = defending || loose ? this.pressureRank(team,loose ? chasePoint : this.ball) : [];
      const pressers = Math.floor(settings.press/28)+1;
      const canCounterpress = this.defending === team && this.time-this.transitionAt < 3 && settings.press >= 68;
      for (const p of this.players[team]) {
        if (this.time < p.holdUntil && p !== carrier) continue;
        const rank = nearest.indexOf(p);
        let speed = p.goalkeeper ? 4.5 : 5.8;
        let target: Point;
        if (p === carrier) {
          speed = p.goalkeeper ? 3 : 5.25;
          target = this.dribbleTarget(p);
        } else if (p.goalkeeper) {
          target = this.keeperTarget(team,defending,resting);
          if (this.flight?.kind === 'shot' && defending) speed = 7.6;
        } else if (this.flight?.for === p.id) {
          speed = 7.15;
          target = chasePoint;
        } else if (loose && rank < (resting ? 2 : 1) && rank >= 0 &&
          (resting || this.flight?.kind === 'pass' && dist(p.pos,chasePoint) < 14)) {
          speed = 6.8;
          target = resting ? looseBallTarget : chasePoint;
        } else if (carrier && defending && rank >= 0 && rank < pressers &&
          (rank === 0 && dist(p.pos,this.ball) < 22+settings.press*.15 ||
            dist(p.pos,this.ball) < 9+settings.press*.17 || canCounterpress && dist(p.pos,this.ball) < 28)) {
          speed = 6.3+settings.press*.012;
          target = rank === 0 ? {...this.ball} :
            {x:this.ball.x+signed*3,y:this.ball.y+(p.anchor.y < this.ball.y ? -1 : 1)*(rank+1)*2.5};
        } else {
          target = this.formationTarget(p,defending);
        }
        this.movePlayer(p,within(target),speed);
      }
    }
  }

  private formationTarget(p: LivePlayer,defending: boolean): Point {
    const {width,line,directness} = this.settings[p.team];
    const signed = dir(p.team);
    const x = oriented(p.team,p.anchor.x);
    const ballX = oriented(p.team,this.ball.x);
    const adjustment = p.adjusted ? .58 : 1;
    const shift = (ballX-52.5)*(defending ? .45 : .48)+(line-50)*.22+(defending ? -7 : 4);
    let desiredX = x+shift*adjustment;
    if (!defending && x > 60) {
      const opposition = this.players[other(p.team)].map(rival=>oriented(p.team,rival.pos.x)).sort((a,b)=>b-a);
      const limit = Math.max(ballX+3,opposition[1] ?? 100);
      desiredX = Math.min(desiredX+(directness-50)*.09,limit-1.7);
    }
    const spread = .62+width*.008;
    const desiredY = 34+(p.anchor.y-34)*(p.adjusted ? mix(1,spread,.4) : spread)
      +(this.ball.y-34)*(defending ? .21 : .15)*adjustment;
    return {x:oriented(p.team,clamp(desiredX,8,97)),y:desiredY};
  }

  private keeperTarget(team: Team,defending: boolean,resting: boolean): Point {
    const x = oriented(team,this.ball.x);
    if ((resting || defending && this.flight?.kind === 'pass') && x < 12 && Math.abs(this.ball.y-34)<18) {
      return this.ball;
    }
    if (this.flight?.kind === 'shot' && defending) {
      const goalY = this.flight.to.y;
      return {x:oriented(team,1.7),y:clamp(goalY,29.1,38.9)};
    }
    return {x:oriented(team,clamp(3+x*.065,3,8)),y:clamp(34+(this.ball.y-34)*.25,25,43)};
  }

  private dribbleTarget(player: LivePlayer): Point {
    const signed = dir(player.team);
    if (player.goalkeeper) return {x:player.pos.x+signed*2,y:mix(player.pos.y,34,.6)};
    const enemies = this.players[other(player.team)].filter(p => !p.goalkeeper);
    const nearest = enemies.reduce((best,p)=>dist(p.pos,player.pos)<dist(best.pos,player.pos)?p:best);
    const distance = dist(nearest.pos,player.pos);
    const ahead = (nearest.pos.x-player.pos.x)*signed > -1;
    const dodge = distance < 8 && ahead
      ? (player.pos.y < nearest.pos.y ? -1 : 1)*clamp(8-distance,0,5)*1.8 : 0;
    const middle = mix(player.pos.y,34,.32);
    return {x:player.pos.x+signed*10,y:clamp(middle+dodge,3.5,64.5)};
  }

  private movePlayer(player: LivePlayer,target:Point,speed:number) {
    const toward = sub(target,player.pos);
    const direction = unit(toward);
    const pace = Math.min(speed,length(toward)*2.8);
    player.velocity = {x:mix(player.velocity.x,direction.x*pace,.24),y:mix(player.velocity.y,direction.y*pace,.24)};
    player.pos = within({x:player.pos.x+player.velocity.x*STEP,y:player.pos.y+player.velocity.y*STEP});
  }

  private tryTackle(owner:LivePlayer) {
    if (this.time < this.protectedUntil) return;
    const defending = other(owner.team);
    const opponent = this.players[defending].find(p => !p.goalkeeper && dist(p.pos,owner.pos)<1.6);
    if (!opponent) return;
    const rate = 1.45+this.settings[defending].press*.023;
    if (this.random() >= 1-Math.exp(-rate*STEP)) return;
    this.stats[defending].tackles++;
    this.record({kind:'tackle',team:defending,player:opponent.id,from:opponent.pos});
    this.control(opponent);
  }

  private decide(player:LivePlayer) {
    const {team,pos} = player;
    const distance = Math.hypot(105-oriented(team,pos.x),pos.y-34);
    const angleOpening = Math.abs(pos.y-34);
    const opponents = this.players[other(team)];
    const pressure = Math.min(...opponents.map(rival=>dist(pos,rival.pos)));
    if (!player.goalkeeper && distance < 30 && angleOpening < 22) {
      const scaled = {h:this.players.h.map(p=>asPercent(p.pos)),o:this.players.o.map(p=>asPercent(p.pos))};
      const {xg} = shotModel(team,asPercent(pos),scaled);
      const threshold = .074+(100-this.settings[team].directness)*.00065;
      if (xg > threshold || distance < 18 && pressure < 3.5 || distance < 12) {
        this.shoot(player,xg,pressure);
        return;
      }
    }
    const candidate = this.choosePass(player,false);
    if (candidate && (player.goalkeeper || candidate.score > 7 || pressure < 4 || oriented(team,pos.x) > 94)) {
      this.pass(player,candidate.player,candidate.aim,false);
      return;
    }
    this.nextDecision = this.time+.40+this.random()*.45;
  }

  passOptions() {
    const holder = this.owner;
    if (!holder || this.finished) return [];
    return this.evaluatePasses(holder,false)
      .sort((a,b)=>b.score-a.score)
      .slice(0,3)
      .map(option=>({player:option.player.id,to:option.aim,from:holder.pos,clearance:option.clearance}));
  }

  private choosePass(holder:LivePlayer,restart:boolean) {
    let best: PassOption | undefined;
    for (const option of this.evaluatePasses(holder,restart)) {
      const candidate = {...option,score:option.score+this.random()*2};
      if (!best || candidate.score>best.score) best = candidate;
    }
    return best;
  }

  private evaluatePasses(holder:LivePlayer,restart:boolean):PassOption[] {
    const {team,pos} = holder;
    const opponents = this.players[other(team)];
    const directness = this.settings[team].directness/100;
    const offsideLine = this.offsideLine(team);
    const near = Math.min(...opponents.map(p=>dist(p.pos,pos)));
    const options: PassOption[] = [];
    for (const player of this.players[team]) {
      if (player === holder || player.goalkeeper && (restart || oriented(team,pos.x)>67)) continue;
      const offsideMargin = restart ? 0 : Math.max(0,oriented(team,player.pos.x)-offsideLine-.15);
      if (offsideMargin > .35+directness*1.55) continue;
      const d = dist(pos,player.pos);
      if (d < 3.4 || d > (restart ? 67 : 33+directness*24)) continue;
      const lead = Math.min(d/24,.85);
      const aim = within({x:player.pos.x+player.velocity.x*lead,y:player.pos.y+player.velocity.y*lead});
      const forward = (aim.x-pos.x)*dir(team);
      const room = Math.min(...opponents.map(rival=>dist(rival.pos,aim)));
      const lane = Math.min(...opponents.map(rival=>laneDistance(rival.pos,pos,aim)));
      const progression = forward*(.39+.69*directness);
      const lengthPenalty = d*(.19-.09*directness);
      const danger = Math.max(0,2.9-lane)*(3.1+(1-directness)*1.3);
      const outlet = near < 4 ? Math.min(room,13)*.36 : 0;
      const returnPenalty = this.lastPass?.to === holder.id && this.lastPass.by === player.id &&
        this.time-this.lastPass.at<5 ? 7 : 0;
      const score = progression+Math.min(room,11)*.66+outlet-lengthPenalty-danger-returnPenalty-offsideMargin*3.8+
        (oriented(team,aim.x)>78 ? 3.6 : 0);
      options.push({player,aim,score,clearance:lane});
    }
    return options;
  }

  private offsideLine(team: Team): number {
    const positions = this.players[other(team)].map(p=>oriented(team,p.pos.x)).sort((a,b)=>b-a);
    return Math.max(52.5,oriented(team,this.ball.x),positions[1] ?? 105);
  }

  private isOffside(team:Team,player:LivePlayer,line = this.offsideLine(team)):boolean {
    return oriented(team,player.pos.x) > line+.15;
  }

  private pass(holder:LivePlayer,target:LivePlayer,aim:Point,offsideExempt:boolean) {
    const {team,pos} = holder;
    const distance = dist(pos,aim);
    const deviation = (this.random()-.5)*(.65+distance*.022);
    const shot = within({x:aim.x,y:aim.y+deviation});
    this.stats[team].passes++;
    this.record({kind:'pass',team,player:holder.id,target:target.id,from:pos,to:shot});
    this.launch({
      kind:'pass',by:holder.id,for:target.id,at:this.time,from:{...pos},to:shot,
      offside:!offsideExempt && this.isOffside(team,target),
      finalThird:inThird(team,pos.x) && inThird(team,shot.x)
    },Math.min(33,13+distance*.48));
  }

  private shoot(player:LivePlayer,xg:number,pressure:number) {
    const {team,pos} = player;
    const goalX = team === 'h' ? 105 : 0;
    const keeper = this.players[other(team)][0];
    const distance = Math.abs(goalX-pos.x);
    const targetEdge = keeper.pos.y < 34 ? 36.75 : 31.25;
    const spread = 2.4+distance*.135+Math.max(0,4-pressure)*.68;
    const targetY = targetEdge+(this.random()+this.random()-1)*spread;
    const aim = {x:goalX,y:targetY};
    const onTarget = Math.abs(targetY-34) <= GOAL_HALF_WIDTH;
    this.stats[team].shots++;
    this.stats[team].xg += xg;
    if (this.lastPass?.to === player.id && this.time-this.lastPass.at < 4) this.stats[team].xag += xg;
    this.record({kind:'shot',team,player:player.id,xg,from:pos,to:aim});
    this.launch({kind:'shot',by:player.id,at:this.time,from:{...pos},to:aim,onTarget},28+this.random()*7);
  }

  private launch(kick:Kick,speed:number) {
    const direction = unit(sub(kick.to,kick.from));
    this.ball = {...kick.from};
    this.ballVelocity = {x:direction.x*speed,y:direction.y*speed};
    this.latestKick = kick;
    this.flight = kick;
    this.owner = undefined;
    this.openSince = this.time;
  }

  private control(player:LivePlayer) {
    const previous = this.lastTouch;
    const flight = this.flight;
    if (flight?.kind === 'pass') {
      if (this.flightTeam() === player.team) {
        if (flight.offside && flight.for === player.id) {
          this.stats[player.team].offsides++;
          this.record({kind:'offside',team:player.team,player:player.id,from:player.pos});
          this.schedule('offside',other(player.team),within(player.pos));
          return;
        }
        const stats = this.stats[player.team];
        stats.complete++;
        if (flight.finalThird) stats.finalThird++;
        if (!inThird(player.team,flight.from.x) && inThird(player.team,player.pos.x)) stats.entries++;
        stats.xThreat += Math.max(0,zoneThreat(player.team,asPercent(player.pos))-zoneThreat(player.team,asPercent(flight.from)));
        this.lastPass = {by:flight.by,to:player.id,at:this.time};
      } else {
        this.stats[player.team].interceptions++;
        this.record({kind:'interception',team:player.team,player:player.id,from:this.ball});
      }
    }
    if (flight?.kind === 'shot' && player.goalkeeper) {
      this.stats[player.team].saves++;
      if (flight.onTarget) this.stats[other(player.team)].onTarget++;
      this.record({kind:'save',team:player.team,player:player.id,from:this.ball});
    }
    if (previous !== player.team) {
      this.lastPass = undefined;
      this.defending = previous;
      this.transitionAt = this.time;
    }
    this.flight = undefined;
    this.owner = player;
    this.lastTouch = player.team;
    this.ballVelocity = {...ZERO};
    this.ball = {...player.pos};
    this.nextDecision = this.time+.28+this.random()*.65;
    this.protectedUntil = this.time+.20;
  }

  private updateFlight() {
    const previous = this.ball;
    this.ball = {x:previous.x+this.ballVelocity.x*STEP,y:previous.y+this.ballVelocity.y*STEP};
    this.ballVelocity = {x:this.ballVelocity.x*.989,y:this.ballVelocity.y*.989};
    const winner = this.contestBall(previous);
    if (winner) {
      if (this.flight?.kind === 'shot' && !winner.goalkeeper) {
        const stoppedTeam = winner.team;
        this.stats[stoppedTeam].interceptions++;
        this.record({kind:'interception',team:stoppedTeam,player:winner.id,from:this.ball});
      }
      this.control(winner);
      return;
    }
    if (this.ball.x < 0 || this.ball.x > 105) {
      this.endLine(previous);
      return;
    }
    if (this.ball.y < 0 || this.ball.y > 68) {
      this.schedule('throw',other(this.lastTouch),{x:this.ball.x,y:this.ball.y<0?.4:67.6});
      return;
    }
    if (length(this.ballVelocity)<.8) {
      this.ballVelocity = {...ZERO};
      this.flight = undefined;
    }
  }

  private contestBall(previous:Point):LivePlayer | undefined {
    let nearest:LivePlayer | undefined;
    let best = Infinity;
    for (const side of TEAMS) for (const player of this.players[side]) {
      const flight = this.flight;
      const elapsed = this.time-(flight?.at ?? this.openSince);
      if (flight?.by === player.id && elapsed < .32) continue;
      if (flight?.kind === 'shot' && this.flightTeam() === side) continue;
      const keeperArea = player.goalkeeper && oriented(side,this.ball.x)<16.5 && Math.abs(this.ball.y-34)<20.16;
      let reach = keeperArea ? 1.63 : player.id === flight?.for ? 1.35 : .96;
      if (flight?.kind === 'shot') reach = keeperArea ? 1.21 : .50;
      const distance = laneDistance(player.pos,previous,this.ball);
      if (distance <= reach && distance/reach < best) {
        nearest = player;
        best = distance/reach;
      }
    }
    return nearest;
  }

  private endLine(previous:Point) {
    const right = this.ball.x>105;
    const crossing = right ? 105 : 0;
    const fraction = (crossing-previous.x)/(this.ball.x-previous.x);
    const y = mix(previous.y,this.ball.y,clamp(fraction,0,1));
    const attacking: Team = right ? 'h' : 'o';
    const defending = other(attacking);
    if (Math.abs(y-34) <= GOAL_HALF_WIDTH) {
      this.stats[attacking].goals++;
      if (this.flight?.kind === 'shot') this.stats[attacking].onTarget++;
      this.record({kind:'goal',team:attacking,player:this.flight?.by,from:previous,to:{x:crossing,y}});
      this.kickoff(defending);
      return;
    }
    if (this.lastTouch === attacking) {
      this.schedule('goalkick',defending,{x:right?99.5:5.5,y:y<34?27:41});
      return;
    }
    this.stats[attacking].corners++;
    this.schedule('corner',attacking,{x:right?104.5:.5,y:y<34?.5:67.5});
  }
}
