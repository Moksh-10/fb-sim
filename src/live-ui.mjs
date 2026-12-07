import { FIELD, LiveMatch, STEP, matchStyles } from './live-engine.mts';
import { formations } from './tactics.mts';

const $ = id => document.getElementById(id);
const TEAMS = ['h','o'];
const matchLength = 300;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const controls = [
  ['press','Pressing','How many players commit to closing the ball'],
  ['line','Defensive line','How high the team holds its shape'],
  ['width','Width','How far apart the wide players stay'],
  ['directness','Directness','Preference for earlier and longer forward passes']
];
const share = (value,total) => total ? Math.round(value/total*100)+'%' : '—';
const count = n => String(n);
const decimal = n => n.toFixed(2);
const statistics = [
  ['Possession',(r,o)=>share(r.possession,r.possession+o.possession)],
  ['Expected goals (xG)',r=>decimal(r.xg)],
  ['xG assisted',r=>decimal(r.xag)],
  ['Shots / on target',r=>r.shots+' / '+r.onTarget],
  ['Pass completion',r=>share(r.complete,r.passes)],
  ['Completed passes',r=>count(r.complete)],
  ['Field tilt',(r,o)=>share(r.finalThird,r.finalThird+o.finalThird)],
  ['Final-third entries',r=>count(r.entries)],
  ['Expected threat gained',r=>decimal(r.xThreat)],
  ['Tackles / interceptions',r=>r.tackles+' / '+r.interceptions],
  ['Offsides / corners',r=>r.offsides+' / '+r.corners]
];
const eventLabels = {
  kickoff:'Kick-off',pass:'Pass',shot:'Shot',goal:'Goal',save:'Save',interception:'Interception',
  tackle:'Tackle',throw:'Throw-in',corner:'Corner',goalkick:'Goal kick',offside:'Offside',fulltime:'Full time'
};
const field = {left:.05,top:.06,w:.9,h:.88};
const initialLabels = {h:'Your team',o:'Opponent'};

const make = (tag,className,text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
};

const clock = time => {
  const seconds = Math.floor(time+1e-8);
  return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
};

const set = (id,text) => {
  const node = $(id);
  if (node.textContent !== text) node.textContent = text;
};

const playerID = (team,index) => team+':'+index;

export function createLiveLab() {
  const pitch = $('live-pitch');
  const canvas = $('live-ink');
  const context = canvas.getContext('2d');
  pitch.prepend(document.querySelector('#pitch .field').cloneNode(true));
  const slots = new Map();
  const readings = new Map();
  const statRows = [];
  const comparisonRows = [
    ['Expected goals',r=>decimal(r.xg)],
    ['Pass completion',r=>share(r.complete,r.passes)],
    ['Field tilt',(r,o)=>share(r.finalThird,r.finalThird+o.finalThird)]
  ].map(([label,format])=>{
    const field = make('div');
    const value = make('strong');
    field.append(make('span',null,label),value);
    $('live-control-metrics').append(field);
    return {format,value};
  });
  let match, origin, baseline, drag, selected, inspected, size;
  let labels = {...initialLabels};
  let historicalNames = {};
  let team = 'h';
  let visible = false;
  let playing = false;
  let frame, previous, carry = 0, lastPaint = 0;
  let checkpoints = [], nextCheckpoint = 1, statsAt = -1, eventSignature = '';
  let restartSeed = 17;

  for (const [key,label,hint] of controls) {
    const container = make('div','slider');
    const caption = make('label',null,label);
    const annotation = make('span','live-reading');
    const slider = make('input');
    caption.htmlFor = 'live-'+key;
    slider.id = caption.htmlFor;
    slider.type = 'range';
    slider.min = 0;
    slider.max = 100;
    slider.title = hint;
    annotation.setAttribute('aria-hidden','true');
    container.append(caption,annotation,slider);
    $('live-tactical-inputs').append(container);
    slider.addEventListener('input',()=>{
      match.configure(team,{[key]:Number(slider.value)});
      updateTactics();
    });
    readings.set(key,{slider,annotation});
  }
  $('live-style').append(new Option('Custom','custom'),...Object.entries(matchStyles).map(([key,style])=>new Option(style.name,key)));
  $('live-formation').append(...Object.keys(formations).map(key=>new Option(key.replaceAll('-','–'),key)));
  for (const [label,format] of statistics) {
    const tr = make('tr');
    const th = make('th',null,label);
    th.scope = 'row';
    const home = make('td'), away = make('td');
    tr.append(th,home,away);
    $('live-stats-body').append(tr);
    statRows.push({format,home,away});
  }

  function name(id) {
    const p = getPlayer(id);
    return historicalNames[id] || (p ? p.role+' '+p.number : 'Player '+(Number(id.slice(2))+1));
  }

  function getPlayer(id) {
    if (!id) return undefined;
    return match.players[id[0]][Number(id.slice(2))];
  }

  function updateTactics() {
    for (const side of TEAMS) {
      const button = side === 'h' ? $('coach-home') : $('coach-away');
      button.setAttribute('aria-pressed',String(side === team));
      button.textContent = labels[side];
    }
    const config = match.settings[team];
    $('live-formation').value = config.formation;
    const matchedStyle = Object.entries(matchStyles).find(([,style]) =>
      controls.every(([key])=>style[key]===config[key]));
    $('live-style').value = matchedStyle?.[0] ?? 'custom';
    for (const [key,{slider,annotation}] of readings) {
      slider.value = config[key];
      annotation.textContent = config[key]+'%';
      slider.setAttribute('aria-valuetext',config[key]+'%');
    }
  }

  function cancel(removeBaseline = false) {
    pause();
    inspected = undefined;
    selected = undefined;
    drag = undefined;
    if (removeBaseline) baseline = undefined;
  }

  function rebuildPlayerControls() {
    slots.clear();
    $('live-pieces').replaceChildren();
    const picker = $('live-player');
    picker.replaceChildren(new Option('Select player',''));
    for (const side of TEAMS) {
      const group = make('optgroup');
      group.label = labels[side];
      for (const player of match.players[side]) {
        const {id,number} = player;
        group.append(new Option(name(id),id));
        const button = make('button','piece live-piece '+(side === 'h'?'home':'away'),String(number));
        button.type = 'button';
        button.title = name(id);
        button.setAttribute('aria-label',name(id)+' · '+labels[side]);
        button.addEventListener('pointerdown',event=>{
          if (event.button!==0 || drag) return;
          pause();
          selected = id;
          const p = getPlayer(id);
          drag = {id,pointer:event.pointerId,x:event.clientX,y:event.clientY,start:{...p.pos}};
          button.setPointerCapture(event.pointerId);
          render();
        });
        button.addEventListener('pointermove',event=>{
          if (drag?.pointer !== event.pointerId || !size) return;
          move(id,{
            x:drag.start.x+(event.clientX-drag.x)*FIELD.length/(size.width*field.w),
            y:drag.start.y+(event.clientY-drag.y)*FIELD.width/(size.height*field.h)
          });
        });
        button.addEventListener('lostpointercapture',()=>{drag=undefined;});
        button.addEventListener('click',()=>{
          selected = id;
          render();
        });
        button.addEventListener('keydown',event=>{
          const delta = {ArrowLeft:[-3,0],ArrowUp:[0,-3],ArrowDown:[0,3],ArrowRight:[3,0]}[event.key];
          if (!delta) return;
          event.preventDefault();
          nudge(id,delta);
        });
        slots.set(id,button);
        $('live-pieces').append(button);
      }
      picker.append(group);
    }
  }

  function move(id,spot) {
    selected = id;
    if (match.finished) return;
    match.reposition(id,spot);
    render();
  }

  function nudge(id,[dx,dy]) {
    pause();
    const player = getPlayer(id);
    if (player) move(id,{x:player.pos.x+dx,y:player.pos.y+dy});
  }

  function percent(point) {
    return [field.left+point.x/FIELD.length*field.w,field.top+point.y/FIELD.width*field.h];
  }

  function put(node,spot) {
    const [x,y] = percent(spot);
    node.style.left = x*100+'%';
    node.style.top = y*100+'%';
  }

  function drawPath() {
    if (!context || !size) return;
    const ratio = Math.min(devicePixelRatio || 1,2);
    const {width,height} = size;
    if (canvas.width !== Math.round(width*ratio) || canvas.height !== Math.round(height*ratio)) {
      canvas.width = Math.round(width*ratio);
      canvas.height = Math.round(height*ratio);
    }
    context.setTransform(ratio,0,0,ratio,0,0);
    context.clearRect(0,0,width,height);
    function path(from,to,color,dashed) {
      const [x0,y0] = percent(from),[x1,y1] = percent(to);
      context.lineWidth = dashed ? 1.65 : 2;
      context.strokeStyle = color;
      context.setLineDash(dashed ? [4,5] : []);
      context.beginPath();
      context.moveTo(x0*width,y0*height);
      context.lineTo(x1*width,y1*height);
      context.stroke();
    }
    const showLanes = $('live-lanes').checked;
    $('live-lane-note').hidden = !showLanes;
    if (showLanes) {
      const options = match.passOptions();
      set('live-lane-note',options.length ? 'Current options · '+options.map(option=>
        name(option.player)+' '+option.clearance.toFixed(1)+' m clear').join(' · ') :
        'Passing lanes appear when a player has the ball.');
      for (const option of options) path(option.from,option.to,option.clearance<2.9?'#ffb38f':'#ddf78f',true);
    }
    const player = getPlayer(selected);
    if (player?.adjusted) path(player.pos,player.anchor,'#f8e8a4',true);
    if (!$('live-paths').checked) return;
    if (inspected?.from && inspected.to) {
      path(inspected.from,inspected.to,'#fcf4b8',false);
      return;
    }
    const kick = match.latestKick;
    if (kick && !match.restart && match.time-kick.at<2.8) {
      path(kick.from,kick.to,kick.kind === 'shot' ? '#ffeea4' : '#e4efdcac',kick.kind !== 'shot');
    }
  }

  function ballState() {
    if (inspected) return 'Reviewing '+eventLabels[inspected.kind].toLowerCase()+' · '+clock(inspected.time);
    if (match.finished) return 'Full time';
    if (match.restart) return eventLabels[match.restart.kind]+' · '+labels[match.restart.team];
    if (match.owner) return labels[match.owner.team]+' · '+name(match.owner.id)+' on the ball';
    return 'Ball in motion';
  }

  function updateScore() {
    set('live-score',match.stats.h.goals+'–'+match.stats.o.goals);
    set('live-time',clock(match.time));
    set('live-ball-state',ballState());
    $('live-play').disabled = match.finished;
    $('live-step').disabled = match.finished;
    $('live-rewind').disabled = match.time < 1;
    const p = getPlayer(selected);
    const picker = $('live-player');
    if (picker.value !== (selected ?? '')) picker.value = selected ?? '';
    for (const button of document.querySelectorAll('[data-live-nudge]')) button.disabled = !p || match.finished;
    set('live-board-hint',p ? name(p.id)+' · '+labels[p.team]+(p.adjusted?' · custom position':' selected') :
      'Drag a player to change their position and the area they return to.');
  }

  function writeCell(node,text) {
    if (node.textContent !== text) node.textContent = text;
  }

  function renderStats() {
    for (const {format,home,away} of statRows) {
      writeCell(home,format(match.stats.h,match.stats.o));
      writeCell(away,format(match.stats.o,match.stats.h));
    }
    $('live-control-panel').hidden = !baseline;
    $('live-fork').textContent = baseline ? 'Clear control' : 'Start control run';
    $('live-fork').setAttribute('aria-pressed',String(!!baseline));
    if (baseline) {
      const control = baseline.match.stats;
      const diff = match.stats.h.xg-control.h.xg;
      const change = (diff > .0049 ? '+' : '')+diff.toFixed(2);
      set('live-control-note','Control forked at '+clock(baseline.time)+' · Score '+control.h.goals+'–'+control.o.goals+
        ' · '+labels.h+' xG difference '+change);
      for (const {format,value} of comparisonRows) {
        writeCell(value,format(match.stats.h,match.stats.o)+' vs '+format(control.h,control.o));
      }
    }
  }

  function renderEvents() {
    const filter = $('live-event-filter').value;
    const events = match.events.filter(e=>filter==='all'||!['pass','tackle','interception','goalkick','throw'].includes(e.kind)).slice(-12).reverse();
    const signature = events.map(e=>e.id).join(',')+'/'+(inspected?.id ?? '');
    if (signature === eventSignature) return;
    eventSignature = signature;
    $('live-events-empty').hidden = events.length !== 0;
    $('live-events').replaceChildren(...events.map(event=>{
      const li = make('li');
      const content = make('div','live-log-row');
      const label = eventLabels[event.kind]+(event.xg === undefined?'':' · '+event.xg.toFixed(2)+' xG');
      content.append(make('time',null,clock(event.time)),make('span','live-event-name',label),
        make('span','live-event-team',event.kind==='fulltime'?'Match':labels[event.team]));
      if (event.from && event.to) {
        const button = make('button','live-event-button');
        button.type = 'button';
        button.setAttribute('aria-pressed',String(inspected?.id===event.id));
        button.append(content);
        button.addEventListener('click',()=>{
          pause();
          inspected = inspected?.id===event.id ? undefined : event;
          render();
        });
        li.append(button);
      } else li.append(content);
      return li;
    }));
  }

  function render(force = true) {
    if (!match || !visible) return;
    for (const side of TEAMS) for (const player of match.players[side]) {
      const marker = slots.get(player.id);
      put(marker,player.pos);
      marker.classList.toggle('selected',player.id===selected);
      marker.classList.toggle('has-ball',player===match.owner);
      marker.setAttribute('aria-pressed',String(player.id===selected));
    }
    put($('live-ball'),match.ball);
    $('live-ball').classList.toggle('at-feet',!!match.owner);
    drawPath();
    updateScore();
    if (force || Math.floor(match.time*4)!==statsAt) {
      statsAt = Math.floor(match.time*4);
      renderStats();
      renderEvents();
    }
  }

  function pause() {
    playing = false;
    previous = undefined;
    carry = 0;
    cancelAnimationFrame(frame);
    $('live-play').textContent = 'Play match';
  }

  function tick() {
    match.tick();
    baseline?.match.tick();
    if (match.time+1e-8 >= nextCheckpoint && !match.finished) {
      checkpoints.push(match.fork());
      if (checkpoints.length > 13) checkpoints.shift();
      nextCheckpoint += 1;
    }
  }

  function advance(now) {
    if (!playing) return;
    if (previous !== undefined) carry += Math.min((now-previous)/1000,.14)*Number($('live-speed').value);
    previous = now;
    const count = Math.min(20,Math.floor(carry/STEP));
    for (let i=0;i<count && !match.finished;i++) tick();
    carry -= count*STEP;
    if (!reducedMotion.matches || now-lastPaint>120 || match.finished) {
      lastPaint = now;
      render(false);
    }
    if (match.finished) pause();
    else frame = requestAnimationFrame(advance);
  }

  function play() {
    if (playing) {
      pause();
      return;
    }
    if (match.finished) return;
    playing = true;
    inspected = undefined;
    $('live-play').textContent = 'Pause';
    frame = requestAnimationFrame(advance);
  }

  function setMatch(next) {
    match = next;
    checkpoints = [match.fork()];
    nextCheckpoint = Math.floor(match.time)+1;
    statsAt = -1;
    eventSignature = '';
    rebuildPlayerControls();
    updateTactics();
    render();
  }

  function rewind() {
    if (!match.time) return;
    cancel(true);
    const cursor = Math.max(0,match.time-10);
    const saved = checkpoints.slice().reverse().find(item=>item.time<=cursor+1e-8) ?? checkpoints[0];
    const keep = checkpoints.filter(item=>item.time<saved.time);
    setMatch(saved.fork());
    checkpoints.unshift(...keep);
  }

  function restart() {
    cancel(true);
    const seed = Math.max(1,Math.min(4294967295,Math.floor(Number($('live-seed').value)||17)));
    $('live-seed').value = seed;
    restartSeed = seed;
    const settings = match?.settings;
    const anchors = {};
    if (match) for (const side of TEAMS) for (const p of match.players[side]) if (p.adjusted) anchors[p.id] = p.anchor;
    const opening = origin ? {...origin.frame,positions:{...origin.frame.positions,...anchors}} : undefined;
    setMatch(new LiveMatch({seed,duration:matchLength,settings,anchors,frame:opening}));
  }

  function writeLabels() {
    $('live-home-name').querySelector('b').textContent = labels.h;
    $('live-away-name').querySelector('b').textContent = labels.o;
    set('live-stats-home',labels.h);
    set('live-stats-away',labels.o);
  }

  function open(scenario) {
    visible = true;
    if (scenario) {
      cancel(true);
      origin = scenario;
      labels = scenario.labels;
      historicalNames = {...scenario.names};
      writeLabels();
      set('live-origin','Live continuation from '+scenario.description+'. Tactical changes affect what happens next.');
      const settings = {h:{formation:scenario.shapes[0]},o:{formation:scenario.shapes[1]}};
      setMatch(new LiveMatch({seed:restartSeed,duration:matchLength,settings,frame:scenario.frame}));
    } else if (!match || origin) {
      cancel(true);
      origin = undefined;
      labels = {...initialLabels};
      historicalNames = {};
      writeLabels();
      set('live-origin','Coach two autonomous teams. Change their shape or move a player and see how play responds.');
      setMatch(new LiveMatch({seed:restartSeed,duration:matchLength}));
    } else render();
  }

  function hide() {
    visible = false;
    pause();
  }

  function applyTactics(changes) {
    const prior = match.settings[team].formation;
    match.configure(team,changes);
    if (prior!==match.settings[team].formation) {
      for (const id of Object.keys(historicalNames)) if (id[0]===team) delete historicalNames[id];
      if (!getPlayer(selected)) selected = undefined;
      rebuildPlayerControls();
    }
    updateTactics();
    render();
  }

  for (const side of TEAMS) $(side==='h'?'coach-home':'coach-away').addEventListener('click',()=>{
    team = side;
    updateTactics();
  });
  $('live-style').addEventListener('change',event=>{
    const style = matchStyles[event.target.value];
    if (style) applyTactics(style);
  });
  $('live-formation').addEventListener('change',event=>applyTactics({formation:event.target.value}));
  $('live-clear').addEventListener('click',()=>{
    match.clearAnchors(team);
    render();
  });
  $('live-player').addEventListener('change',event=>{
    selected = event.target.value || undefined;
    render();
  });
  for (const button of document.querySelectorAll('[data-live-nudge]')) button.addEventListener('click',()=>{
    nudge(selected,button.dataset.liveNudge.split(',').map(Number));
  });
  $('live-play').addEventListener('click',play);
  $('live-step').addEventListener('click',()=>{
    pause();
    inspected = undefined;
    for (let i=0;i<Math.round(1/STEP) && !match.finished;i++) tick();
    render();
  });
  $('live-rewind').addEventListener('click',rewind);
  $('live-restart').addEventListener('click',restart);
  $('live-paths').addEventListener('change',()=>render());
  $('live-lanes').addEventListener('change',()=>render());
  $('live-fork').addEventListener('click',()=>{
    baseline = baseline ? undefined : {match:match.fork(),time:match.time};
    render();
  });
  $('live-event-filter').addEventListener('change',()=>{
    inspected = undefined;
    render();
  });
  new ResizeObserver(([entry])=>{
    size = entry.contentRect;
    render();
  }).observe(pitch);
  document.addEventListener('visibilitychange',()=>{if (document.hidden && playing) pause();});

  return {open,hide};
}

export function replayOpening(match,state,clockLabel) {
  const position = point => ({x:point.x*1.05,y:point.y*.68});
  const positions = {};
  for (const side of TEAMS) state[side].forEach((p,index)=>{positions[playerID(side,index)] = position(p);});
  return {
    labels:{h:match.home,o:match.away},names:match.featured,shapes:match.shapes,
    description:match.short+' · '+clockLabel,
    frame:{positions,ball:position(state.ball),possessor:state.carrier}
  };
}
