import { matches, buildMatchReplay } from './matches.mts';
import { stateAt } from './tactics.mts';
import { assessPass, comparisonPosition, indexOf, passFromMoment, pointOnPass, teamOf } from './match-lab.mts';

const $ = id => document.getElementById(id);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
const fieldLeft = .05;
const fieldTop = .06;
const fieldWidth = .9;
const fieldHeight = .88;

function element(tag,className,text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function locate(node,spot) {
  node.style.left = (fieldLeft*100+spot.x*fieldWidth)+'%';
  node.style.top = (fieldTop*100+spot.y*fieldHeight)+'%';
}

function buildBoard(pitch,onDrag) {
  const field = document.querySelector('#pitch .field').cloneNode(true);
  const ink = element('canvas');
  ink.setAttribute('aria-hidden','true');
  const ball = element('span','ball');
  ball.setAttribute('aria-hidden','true');
  const layer = element('div','mini-players');
  pitch.append(field,ink,layer,ball);
  const context = ink.getContext('2d');
  const markers = new Map();
  let size, current, drag;

  function render() {
    if (!current) return;
    const {shape,spot,paths,selected} = current;
    for (const [id,marker] of markers) {
      const player = shape[teamOf(id)][indexOf(id)];
      locate(marker,player);
      marker.classList.toggle('selected',id === selected);
      if (onDrag) marker.setAttribute('aria-pressed',String(id === selected));
    }
    locate(ball,spot);
    if (!size || !context) return;
    const {width,height} = size;
    const ratio = Math.min(devicePixelRatio || 1,2);
    const w = Math.round(width*ratio), h = Math.round(height*ratio);
    if (ink.width !== w || ink.height !== h) {
      ink.width = w;
      ink.height = h;
    }
    context.setTransform(ratio,0,0,ratio,0,0);
    context.clearRect(0,0,width,height);
    const point = p => [width*(fieldLeft+p.x*fieldWidth/100),height*(fieldTop+p.y*fieldHeight/100)];
    for (const path of paths) {
      const [x0,y0] = point(path.from), [x1,y1] = point(path.to);
      context.strokeStyle = path.color;
      context.lineWidth = path.dashed ? 1.5 : 2.5;
      context.setLineDash(path.dashed ? [4,5] : []);
      context.beginPath();
      context.moveTo(x0,y0);
      context.lineTo(x1,y1);
      context.stroke();
      if (path.stop) {
        context.setLineDash([]);
        context.beginPath();
        context.arc(x1,y1,6,0,2*Math.PI);
        context.stroke();
      }
    }
  }

  function initialize(lineup) {
    markers.clear();
    layer.replaceChildren();
    for (const team of ['h','o']) lineup[team].forEach((player,index) => {
      const id = team+':'+index;
      const marker = element(onDrag ? 'button' : 'span','piece '+(team === 'h' ? 'home' : 'away'),String(index+1));
      if (player.name) {
        const label = element('span','featured-player',player.name);
        label.setAttribute('aria-hidden','true');
        marker.append(label);
      }
      if (onDrag) {
        marker.type = 'button';
        marker.setAttribute('aria-label',(team === 'h' ? 'Lime' : 'Coral')+' '+(player.name || player.role+' '+(index+1)));
        marker.addEventListener('click',() => onDrag(id));
        marker.addEventListener('pointerdown',event => {
          if (event.button !== 0 || drag) return;
          const start = {...current.shape[team][index]};
          drag = {id,pointer:event.pointerId,x:event.clientX,y:event.clientY,start};
          marker.setPointerCapture(event.pointerId);
          onDrag(id);
        });
        marker.addEventListener('pointermove',event => {
          if (drag?.pointer !== event.pointerId || !size) return;
          const dx = (event.clientX-drag.x)*100/(size.width*fieldWidth);
          const dy = (event.clientY-drag.y)*100/(size.height*fieldHeight);
          onDrag(id,{x:drag.start.x+dx,y:drag.start.y+dy});
        });
        marker.addEventListener('lostpointercapture',() => { drag = undefined; });
        marker.addEventListener('keydown',event => {
          const delta = {ArrowLeft:[-3,0],ArrowRight:[3,0],ArrowUp:[0,-3],ArrowDown:[0,3]}[event.key];
          if (!delta) return;
          event.preventDefault();
          const player = current.shape[team][index];
          onDrag(id,{x:player.x+delta[0],y:player.y+delta[1]});
        });
      } else marker.setAttribute('aria-hidden','true');
      markers.set(id,marker);
      layer.append(marker);
    });
  }

  new ResizeObserver(([entry]) => {size = entry.contentRect;render();}).observe(pitch);
  return {
    initialize,
    update(shape,spot,paths,selected) {current = {shape,spot,paths,selected};render();}
  };
}

function playback(draw,button,idle,active) {
  let frame, last, running = false, progress = 0;
  function stop() {
    cancelAnimationFrame(frame);
    running = false;
    button.textContent = idle;
  }
  function seek(fraction) {
    stop();
    progress = fraction;
    draw(progress);
  }
  function toggle(duration) {
    if (running) {stop();return;}
    if (progress >= 1) progress = 0;
    running = true;
    last = undefined;
    button.textContent = active;
    function advance(now) {
      if (last !== undefined) progress = Math.min(1,progress+(now-last)/duration);
      last = now;
      draw(progress,true);
      if (progress >= 1) stop();
      else frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
  }
  return {stop,seek,toggle};
}

const pairings = {
  'barca-united-2009':'barca-united-2011','barca-united-2011':'barca-united-2009',
  'barca-bayern-2024':'barca-psg-2017','barca-psg-2017':'deportivo-milan-2004',
  'ajax-madrid-2019':'sheriff-madrid-2021','sheriff-madrid-2021':'ajax-madrid-2019',
  'deportivo-milan-2004':'barca-psg-2017','porto-united-2004':'leicester-sevilla-2017',
  'leicester-sevilla-2017':'porto-united-2004','monaco-city-2017':'city-madrid-2023',
  'atalanta-liverpool-2024':'bodo-inter-2026','bodo-inter-2026':'atalanta-liverpool-2024',
  'greece-portugal-2004':'iceland-england-2016','iceland-england-2016':'greece-portugal-2004',
  'japan-spain-2022':'saudi-argentina-2022','saudi-argentina-2022':'japan-spain-2022',
  'city-madrid-2023':'city-inter-2023','city-inter-2023':'city-madrid-2023',
  'psg-liverpool-2025':'psg-liverpool-2026','psg-liverpool-2026':'psg-liverpool-2025',
  'psg-inter-2025':'psg-arsenal-2026','psg-arsenal-2026':'psg-inter-2025'
};

export function createMatchLab() {
  let branch, activeView, returnFocus;
  const branchBoard = buildBoard($('experiment-pitch'),editPlayer);
  const passPlayer = playback(drawBranch,$('run-pass'),'Play pass','Pause pass');
  const pair = ['Left game','Right game'].map(createComparisonCard);
  const comparePlayer = playback(drawComparison,$('compare-play'),'Play both','Pause both');

  function show(view,trigger) {
    activeView = view;
    $('replay-workspace').hidden = true;
    $('match-experiment').hidden = view !== 'experiment';
    $('match-comparison').hidden = view !== 'comparison';
    $('share').hidden = true;
    $(view+'-title').focus({preventScroll:true});
    $(view === 'experiment' ? 'match-experiment' : 'match-comparison').scrollIntoView({block:'start'});
    returnFocus = trigger;
  }

  function close(focus = false) {
    if (!activeView) return;
    activeView = undefined;
    passPlayer.stop();
    comparePlayer.stop();
    $('replay-workspace').hidden = false;
    $('match-experiment').hidden = true;
    $('match-comparison').hidden = true;
    $('share').hidden = false;
    if (focus) returnFocus.focus();
  }

  function playerName(id) {
    const team = teamOf(id);
    const player = branch.lineup[team][indexOf(id)];
    return player.name || player.role+' '+(indexOf(id)+1);
  }

  function presentPass(pass,kind) {
    const result = $(kind+'-outcome');
    const label = pass.distance < .01 ? 'Players overlap' :
      pass.interceptor ? 'Cut out by '+playerName(pass.interceptor) : 'Lane open';
    if (result.textContent !== label) result.textContent = label;
    $(kind+'-clearance').textContent = pass.distance.toFixed(1)+' m pass · '+pass.clearance.toFixed(1)+' m clearance';
    $(kind+'-outcome').dataset.blocked = String(!!pass.interceptor);
  }

  function drawBranch(progress,playing = false) {
    if (!branch) return;
    const current = branch.edited;
    const shown = playing && motion.matches && progress < 1 ? 0 : progress;
    const paths = [];
    if ($('original-lane').checked) paths.push({...branch.original,color:'#f7f6e9aa',dashed:true});
    if (current.interceptor) paths.push({...current,color:'#f7a99d',dashed:true});
    paths.push({
      from:current.from,to:pointOnPass(current,1),color:current.interceptor ? '#ff9d83' : '#ddfb83',
      stop:!!current.interceptor
    });
    branchBoard.update(branch.lineup,pointOnPass(current,shown),paths,branch.selected);
  }

  function refreshPass() {
    const target = $('pass-target').value;
    branch.original = assessPass(branch.moment.lineup,branch.moment.holder,target);
    branch.edited = assessPass(branch.lineup,branch.moment.holder,target);
    presentPass(branch.original,'original');
    presentPass(branch.edited,'branch');
    passPlayer.seek(0);
  }

  function editPlayer(id,position) {
    branch.selected = id;
    $('branch-player').value = id;
    if (position) {
      const player = branch.lineup[teamOf(id)][indexOf(id)];
      player.x = clamp(position.x,0,100);
      player.y = clamp(position.y,0,100);
    }
    refreshPass();
  }

  function resetBranch() {
    branch.lineup = structuredClone(branch.moment.lineup);
    $('pass-target').value = branch.moment.suggested;
    editPlayer(branch.defaultDefender);
  }

  function experiment(match,replay,position) {
    const phase = Math.floor(position);
    const moment = passFromMoment(replay,position);
    const team = teamOf(moment.holder);
    const defender = team === 'h' ? 'o' : 'h';
    branch = {moment,lineup:structuredClone(moment.lineup)};
    const baseline = assessPass(moment.lineup,moment.holder,moment.suggested);
    branch.defaultDefender = baseline.interceptor ?? baseline.nearestDefender ?? defender+':1';
    $('experiment-origin').textContent = match.title+' · '+match.scenes[phase].clock+' · '+match.scenes[phase].title;
    $('pass-target').replaceChildren(...moment.targets.map(id => new Option(playerName(id),id)));
    $('branch-player').replaceChildren(...['h','o'].map(side => {
      const group = element('optgroup');
      group.label = side === 'h' ? match.home : match.away;
      group.append(...moment.lineup[side].map((_,i) => new Option(playerName(side+':'+i),side+':'+i)));
      return group;
    }));
    branchBoard.initialize(branch.lineup);
    resetBranch();
    show('experiment',$('branch-moment'));
  }

  function createComparisonCard(label) {
    const card = element('article','card comparison-card');
    const picker = element('select');
    const field = element('div','pitch lab-pitch');
    field.setAttribute('aria-hidden','true');
    const choice = element('label','comparison-choice',label);
    choice.append(picker);
    picker.append(...Object.entries(matches).map(([id,game]) => new Option(game.short+' '+game.date.slice(-4),id)));
    const score = element('p','comparison-score');
    const heading = element('h2');
    const note = element('p','comparison-note');
    const tactic = element('p','comparison-tactic');
    const passage = element('label','comparison-choice','Jump to moment');
    const phasePicker = element('select');
    passage.append(phasePicker);
    card.append(choice,score,field,passage,heading,note,tactic);
    $('comparison-pair').append(card);
    const board = buildBoard(field);
    const result = {picker,score,heading,note,tactic,board,phasePicker};
    picker.addEventListener('change',() => {
      setGame(result,picker.value);
      comparePlayer.seek(0);
    });
    phasePicker.addEventListener('change',() => comparePlayer.seek(Number(phasePicker.value)/result.replay.routes.length));
    return result;
  }

  function setGame(card,id) {
    card.match = matches[id];
    card.replay = buildMatchReplay(card.match);
    card.picker.value = id;
    card.phasePicker.replaceChildren(...card.match.scenes.map((scene,index) => new Option(scene.clock+' · '+scene.title,index)));
    card.score.textContent = card.match.home+' '+card.match.score+' '+card.match.away;
    card.tactic.textContent = card.match.theme+' · '+card.match.description;
    card.phase = undefined;
    card.board.initialize(card.replay.steps[0]);
  }

  function drawComparison(progress,playing = false) {
    $('compare-progress').value = Math.round(progress*1000);
    for (const card of pair) {
      if (!card.replay) continue;
      const at = comparisonPosition(card.replay,progress);
      const phase = Math.min(Math.floor(at+1e-9),card.replay.routes.length);
      const state = stateAt(card.replay,playing && motion.matches ? phase : at);
      const route = state.route;
      const paths = route.action === 'restart' ? [] : [{
        ...route,to:route.end,color:teamOf(route.holder)==='h' ? '#ddfb83' : '#ffad94',dashed:true
      }];
      card.board.update(state,state.ball,paths);
      if (phase === card.phase) continue;
      const scene = card.match.scenes[phase];
      card.phase = phase;
      card.phasePicker.value = phase;
      card.heading.textContent = scene.clock+' · '+scene.title;
      card.note.textContent = scene.note;
    }
  }

  function compare(id) {
    setGame(pair[0],id);
    setGame(pair[1],pairings[id] ?? 'city-madrid-2023');
    comparePlayer.seek(0);
    show('comparison',$('compare-matches'));
  }

  $('close-experiment').addEventListener('click',() => close(true));
  $('close-comparison').addEventListener('click',() => close(true));
  $('pass-target').addEventListener('change',refreshPass);
  $('branch-player').addEventListener('change',event => editPlayer(event.target.value));
  $('original-lane').addEventListener('change',() => passPlayer.seek(0));
  $('reset-branch').addEventListener('click',resetBranch);
  $('run-pass').addEventListener('click',() => passPlayer.toggle(1300));
  for (const button of document.querySelectorAll('[data-nudge]')) button.addEventListener('click',() => {
    const id = branch.selected;
    const player = branch.lineup[teamOf(id)][indexOf(id)];
    const [x,y] = button.dataset.nudge.split(',').map(Number);
    editPlayer(id,{x:player.x+x,y:player.y+y});
  });
  $('compare-progress').addEventListener('input',event => comparePlayer.seek(Number(event.target.value)/1000));
  $('compare-reset').addEventListener('click',() => comparePlayer.seek(0));
  $('compare-play').addEventListener('click',() => comparePlayer.toggle(11000));
  document.addEventListener('keydown',event => {if (event.key === 'Escape' && activeView) close(true);});

  return {experiment,compare,close};
}
