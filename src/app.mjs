import { createLiveLab, replayOpening } from './live-ui.mjs';
import { createMatchLab } from './match-lab-ui.mjs';
import { matches, buildMatchReplay } from './matches.mts';
import { createAnalysis } from './analysis-ui.mjs';
import { formations, styles, makeFormation, buildReplay, stateAt } from './tactics.mts';

const $ = id => document.getElementById(id);
const pitch = $('pitch');
const canvas = $('ink');
const context = canvas.getContext('2d');
const phaseDuration = 2.4;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
let type, key, preset, replay, pressure, width, position, edits, playing = false;
let match;
let previousSandbox = 'gegenpress';
let animation, previousTime, lastPhase = -1, drag, selected, fieldSize;
let placing = false;
let liveOpen = false;
const pieces = new Map();
const matchLab = createMatchLab();
const liveLab = createLiveLab();
const analysis = createAnalysis({
  frameAt: at => stateAt(replay,at),
  seek,draw,stop,
  scenario: () => preset.title+' · pressure '+pressure+'% · width '+width+'%',
  showBoard: () => {
    $('board').focus({preventScroll:true});
    $('board').scrollIntoView({block:'start'});
  }
});

function makeButton(label,handler) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click',handler);
  return button;
}

function populateLibrary() {
  for (const [category, entries] of [['styles',styles],['formations',formations],['matches',matches]]) {
    const optionGroup = document.createElement('optgroup');
    optionGroup.label = {styles:'Playing styles',formations:'Formations',matches:'Famous games'}[category];
    const underdogs = document.createElement('optgroup');
    underdogs.label = 'Underdog classics';
    for (const [id,entry] of Object.entries(entries)) {
      const historic = category === 'matches';
      const label = historic ? entry.short : entry.title ?? id.replaceAll('-','–');
      const options = historic && entry.upset ? underdogs : optionGroup;
      options.append(new Option(historic ? label+' '+entry.date.slice(-4) : label,id));
      const button = makeButton(label, () => selectPreset(category,id));
      const icon = document.createElement('span');
      icon.className = 'library-icon';
      icon.setAttribute('aria-hidden','true');
      icon.textContent = entry.icon ?? '⠿';
      if (historic) {
        const metadata = document.createElement('small');
        metadata.textContent = entry.date.slice(-4)+' · '+entry.score+' · '+entry.theme;
        button.append(metadata);
      } else button.prepend(icon);
      button.className = historic ? 'library-item archive-item' : 'library-item';
      button.dataset.key = id;
      $(historic ? 'match-list' : category).append(button);
    }
    $('tactic-picker').append(optionGroup);
    if (underdogs.childElementCount) $('tactic-picker').append(underdogs);
  }
}

function selectPreset(category,id) {
  if (id !== key) load(category,id,{},true);
}

function load(category,id,settings = {},recordNavigation = false) {
  matchLab.close();
  stop();
  analysis.cancelProbe();
  type = category;
  key = id;
  match = type === 'matches' ? matches[key] : undefined;
  if (!match) previousSandbox = key;
  preset = match ? {...match,shape:match.shapes[0],phases:match.scenes.map(scene=>[scene.title,scene.note])} :
    type === 'styles' ? styles[key] : makeFormation(key);
  pressure = match ? undefined : settings.pressure ?? preset.pressure;
  width = match ? undefined : settings.width ?? preset.width;
  edits = match ? {} : settings.edits ?? {};
  updateMatchChrome();
  position = 0;
  selected = undefined;
  placing = false;
  lastPhase = -1;
  $('tactic-picker').value = key;
  $('position').max = 100*(preset.phases.length-1);
  $('title').textContent = preset.title;
  $('description').textContent = preset.description;
  $('shape-tag').textContent = preset.shape.replaceAll('-','–');
  $('shape-tag').hidden = type === 'formations' || !!match;
  for (const button of document.querySelectorAll('.library-item')) {
    button.setAttribute('aria-current',String(button.dataset.key === key));
  }
  if (!match) {
    $('pressure').value = pressure;
    $('width').value = width;
  }
  $('phase-tabs').replaceChildren(...preset.phases.map(([title],index) => {
    const item = document.createElement('li');
    const button = makeButton(title, () => seek(index));
    const number = document.createElement('span');
    number.className = 'phase-index';
    if (!match) number.setAttribute('aria-hidden','true');
    else number.classList.add('phase-clock');
    number.textContent = match ? match.scenes[index].clock : index+1;
    button.prepend(number);
    item.append(button);
    return item;
  }));
  rebuild();
  $('pieces').replaceChildren();
  pieces.clear();
  const picker = $('player-picker');
  picker.replaceChildren(new Option('Choose player',''));
  for (const team of ['h','o']) {
    const group = document.createElement('optgroup');
    group.label = teamLabel(team);
    replay.steps[0][team].forEach((spot,index) => {
      const id = team+':'+index;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'piece '+(team === 'h' ? 'home' : 'away');
      button.textContent = String(index+1);
      button.title = spot.name ?? spot.role;
      group.append(new Option(spot.name ?? (index+1)+' · '+spot.role,id));
      button.setAttribute('aria-label',spot.name ? spot.name+' · '+group.label :
        (match ? group.label : team === 'h' ? 'Your' : 'Opponent')+' '+spot.role+' '+(index+1));
      if (spot.name) {
        const label = document.createElement('span');
        label.className = 'featured-player';
        label.textContent = spot.name;
        label.setAttribute('aria-hidden','true');
        button.append(label);
      }
      button.addEventListener('pointerdown',event => startDrag(event,id,button));
      button.addEventListener('pointermove',moveDrag);
      button.addEventListener('lostpointercapture',event => {
        if (drag?.pointerId === event.pointerId) {
          drag = undefined;
          syncUrl();
        }
      });
      button.addEventListener('click',() => {
        if (placing || analysis.isProbing()) return;
        selected = id;
        draw();
      });
      button.addEventListener('keydown',event => keyboardMove(event,id));
      pieces.set(id,button);
      $('pieces').append(button);
    });
    picker.append(group);
  }
  draw();
  syncUrl(recordNavigation);
}

function presetCategory(id) {
  if (Object.hasOwn(matches,id)) return 'matches';
  return Object.hasOwn(formations,id) ? 'formations' : 'styles';
}

function teamLabel(team) {
  if (match) return team === 'h' ? match.home : match.away;
  return team === 'h' ? 'Your team' : 'Opponent';
}

function searchTerms(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{Mark}/gu,'').replace(/ø/g,'o')
    .replace(/[^a-z0-9]+/g,' ').trim();
}

function filterMatches() {
  const tokens = searchTerms($('match-search').value).split(' ');
  const upset = $('upsets-only').checked;
  let count = 0;
  for (const item of $('match-list').children) {
    const entry = matches[item.dataset.key];
    const haystack = searchTerms([entry.title,entry.short,entry.date,entry.stage,entry.theme,entry.tactic,entry.response].join(' '));
    item.hidden = (upset && !entry.upset) || !tokens.every(token => haystack.includes(token));
    if (!item.hidden) count++;
  }
  $('match-count').textContent = count+' '+(count === 1 ? 'game' : 'games');
  $('match-empty').hidden = count !== 0;
}

function updateMatchChrome() {
  const historical = !!match;
  for (const id of ['sandbox-library','conditions','analysis','analysis-jump','live-readout','pitch-layer']) $(id).hidden = historical;
  for (const id of ['match-library','match-meta','match-scoreboard','match-actions','match-brief','match-sources']) $(id).hidden = !historical;
  $('show-matches').setAttribute('aria-pressed',String(historical));
  if (historical && ![...$('match-list').children].some(item=>item.dataset.key===key&&!item.hidden)) {
    $('match-search').value = '';
    if (!match.upset) $('upsets-only').checked = false;
  }
  $('show-sandbox').setAttribute('aria-pressed',String(!historical));
  $('sequence-title').textContent = historical ? 'Match timeline' : 'Replay phases';
  $('board').classList.toggle('match-board',historical);
  $('legend-home').textContent = teamLabel('h');
  $('legend-away').textContent = teamLabel('o');
  if (!historical) return;
  $('pitch-layer').value = 'none';
  $('match-meta').textContent = match.date+' · '+match.stage;
  $('match-home').textContent = match.home;
  $('match-away').textContent = match.away;
  $('match-score').textContent = match.score;
  $('match-score').setAttribute('aria-label','Final score '+match.score);
  $('match-result').textContent = match.result ?? '';
  $('match-result').hidden = !match.result;
  $('match-tactic').textContent = match.tactic;
  $('match-response').textContent = match.response;
  $('match-source-list').replaceChildren(...match.sources.map(([title,url])=>{
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = url;
    link.textContent = title;
    item.append(link);
    return item;
  }));
  filterMatches();
}

function rebuild() {
  if (match) {
    replay = buildMatchReplay(match);
    return;
  }
  replay = buildReplay(preset, type === 'styles' ? key : '', pressure, width, edits);
  analysis.rebuild(replay);
  for (const [id,value] of [['pressure',pressure],['width',width]]) {
    $(id+'-val').textContent = value+'%';
    $(id).setAttribute('aria-valuetext',value+'%');
  }
}

function place(element,spot) {
  element.style.left = (5+spot.x*.9)+'%';
  element.style.top = (6+spot.y*.88)+'%';
}

function paintPath(route) {
  if (!fieldSize) return;
  const {width:w,height:h} = fieldSize;
  const ratio = Math.min(window.devicePixelRatio || 1,2);
  const pixelWidth = Math.round(w*ratio), pixelHeight = Math.round(h*ratio);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  context.setTransform(ratio,0,0,ratio,0,0);
  context.clearRect(0,0,w,h);
  const point = ({x,y}) => [w*(.05+x*.009),h*(.06+y*.0088)];
  if (!match) analysis.paint(context,point,w,h);
  if (route.action === 'restart' || $('paths').getAttribute('aria-pressed') !== 'true' || $('pitch-layer').value !== 'none' || analysis.isProbing()) return;
  const [x,y] = point(route.from);
  const [endX,endY] = point(route.end);
  const angle = Math.atan2(endY-y,endX-x);
  context.strokeStyle = route.receiver[0] === 'h' ? '#e3fbac' : '#ffc2a9';
  context.lineWidth = 2;
  if (Math.hypot(endX-x,endY-y) < 11) {
    context.setLineDash([3,4]);
    context.beginPath();
    context.arc(x,y,19,0,Math.PI*2);
    context.stroke();
    return;
  }
  context.setLineDash([5,5]);
  context.beginPath();
  context.moveTo(x,y);
  context.lineTo(endX,endY);
  context.stroke();
  context.setLineDash([]);
  context.beginPath();
  context.moveTo(endX-8*Math.cos(angle-.55),endY-8*Math.sin(angle-.55));
  context.lineTo(endX,endY);
  context.lineTo(endX-8*Math.cos(angle+.55),endY-8*Math.sin(angle+.55));
  context.stroke();
}

const feedback = {
  intercepted:'A player reached the passing lane first and intercepted the ball.',
  escaped:'The opponent escaped the first wave of pressure and found an outlet.',
  regained:'Your team regained the ball with a close presser and nearby support.'
};

function setText(element,text) {
  if (element.textContent !== text) element.textContent = text;
}

function draw(at = position) {
  if (!replay) return;
  const state = stateAt(replay,at);
  for (const [id,button] of pieces) {
    place(button,state[id[0]][Number(id.slice(2))]);
    button.classList.toggle('selected',selected === id);
    button.setAttribute('aria-pressed',String(selected === id));
  }
  const ball = $('ball');
  place(ball,state.ball);
  ball.classList.toggle('at-feet',state[state.carrier[0]][Number(state.carrier.slice(2))] === state.ball);
  if (!match) analysis.render(state,at);
  paintPath(state.route);
  const phase = Math.floor(at);
  if (phase !== lastPhase) {
    $('phase-note').textContent = preset.phases[phase][1];
    Array.from($('phase-tabs').querySelectorAll('button')).forEach((button,index) => {
      if (index === phase) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    });
    lastPhase = phase;
  }
  const currentTeam = teamLabel(state.carrier[0]);
  setText($('possession'),currentTeam);
  setText($('possession-note'),feedback[state.result] ?? 'Current ball carrier');
  setText($('replay-status'),preset.phases[phase][0]+'. '+currentTeam+' has possession. '+(feedback[state.result] ?? ''));
  $('spread').textContent = state.spread.toFixed(1)+' m';
  $('nearest').textContent = state.nearest.toFixed(1)+' m';
  const picker = $('player-picker');
  if (picker.value !== (selected ?? '')) picker.value = selected ?? '';
  const mover = $('place-player');
  mover.hidden = !!match || !selected;
  mover.setAttribute('aria-pressed',String(placing));
  setText(mover,placing ? 'Cancel' : 'Place player');
  pitch.classList.toggle('placing',placing);
  const selectedLabel = selected ? pieces.get(selected).getAttribute('aria-label') : '';
  setText($('player-instructions'),match ? (selectedLabel || 'Tactical reconstruction · '+match.scenes[phase].clock) : analysis.isProbing() ? 'Choose a shot location on the pitch.' : placing ? 'Choose a spot on the pitch for '+selectedLabel.toLowerCase()+'.' :
    analysis.shotSummary() || (selected ? selectedLabel+' selected.' : 'Drag a marker or choose a player.'));
  $('position').value = Math.round(at*100);
  const replayTime = match ? match.scenes[phase].clock : (at*phaseDuration).toFixed(1)+'s';
  $('position').setAttribute('aria-valuetext',match ? replayTime+', '+preset.phases[phase][0] : replayTime);
  $('time').textContent = replayTime;
}

function seek(value) {
  stop();
  placing = false;
  position = clamp(value,0,preset.phases.length-1);
  draw();
}

function renderPlayButton() {
  $('play').innerHTML = playing ? '<span aria-hidden="true">Ⅱ</span> Pause' : '<span aria-hidden="true">▶</span> Play';
}

function stop() {
  if (!playing) return;
  playing = false;
  cancelAnimationFrame(animation);
  renderPlayButton();
}

function frame(time) {
  if (!playing) return;
  if (previousTime !== undefined) {
    position = Math.min(preset.phases.length-1,position+(time-previousTime)*Number($('speed').value)/(phaseDuration*1000));
  }
  previousTime = time;
  const visiblePosition = reducedMotion.matches ? Math.floor(position) : position;
  if (!reducedMotion.matches || visiblePosition !== lastPhase) draw(visiblePosition);
  if (position >= preset.phases.length-1) stop();
  else animation = requestAnimationFrame(frame);
}

function togglePlayback() {
  if (playing) {
    stop();
    return;
  }
  if (position >= preset.phases.length-1) position = 0;
  placing = false;
  playing = true;
  previousTime = undefined;
  renderPlayButton();
  animation = requestAnimationFrame(frame);
}

function changePlayer(id,x,y) {
  edits[id] = [clamp(x,-48,48),clamp(y,-48,48)].map(value => Math.round(value*10)/10);
  rebuild();
  draw();
}

function startDrag(event,id,button) {
  if (match || event.button !== 0) return;
  if (placing || drag || analysis.isProbing()) return;
  stop();
  selected = id;
  drag = {id,pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,offset:edits[id] ?? [0,0]};
  button.setPointerCapture(event.pointerId);
  draw();
}

function moveDrag(event) {
  if (!drag || drag.pointerId !== event.pointerId) return;
  const [x,y] = drag.offset;
  changePlayer(drag.id,x+(event.clientX-drag.startX)/(pitch.clientWidth*.009),y+(event.clientY-drag.startY)/(pitch.clientHeight*.0088));
}

function keyboardMove(event,id) {
  const delta = {ArrowUp:[0,-2],ArrowDown:[0,2],ArrowLeft:[-2,0],ArrowRight:[2,0]}[event.key];
  if (match || !delta) return;
  event.preventDefault();
  stop();
  placing = false;
  selected = id;
  const [x,y] = edits[id] ?? [0,0];
  changePlayer(id,x+delta[0],y+delta[1]);
  syncUrl();
}

function syncUrl(recordNavigation = false) {
  const url = new URL(location.href);
  url.searchParams.set('example',key);
  for (const [name,value] of [['pressure',pressure],['width',width]]) {
    if (value !== preset[name]) url.searchParams.set(name,value);
    else url.searchParams.delete(name);
  }
  if (Object.keys(edits).length) url.searchParams.set('players',JSON.stringify(edits));
  else url.searchParams.delete('players');
  if (url.href === location.href) return;
  if (recordNavigation === true) history.pushState(null,'',url);
  else history.replaceState(null,'',url);
}

function initialSettings() {
  const params = new URLSearchParams(location.search);
  const id = params.get('example') ?? 'gegenpress';
  const settings = {};
  for (const name of ['pressure','width']) {
    const value = params.get(name);
    if (value !== null && /^\d{1,3}$/.test(value)) settings[name] = clamp(Number(value),0,100);
  }
  try {
    const players = JSON.parse(params.get('players'));
    if (players && typeof players === 'object') {
      settings.edits = Object.fromEntries(Object.entries(players).filter(([id,coords]) =>
        /^[ho]:(?:[0-9]|10)$/.test(id) && Array.isArray(coords) && coords.length === 2 &&
          coords.every(value => Number.isFinite(value) && Math.abs(value) <= 48)));
    }
  } catch {
    // Invalid shared player edits fall back to preset positions.
  }
  if (Object.hasOwn(matches,id)) return ['matches',id,settings];
  if (Object.hasOwn(formations,id)) return ['formations',id,settings];
  return ['styles',Object.hasOwn(styles,id) ? id : 'gegenpress',settings];
}

$('show-sandbox').addEventListener('click',() => selectPreset(presetCategory(previousSandbox),previousSandbox));
$('show-matches').addEventListener('click',() => {
  if (!match) selectPreset('matches','ajax-madrid-2019');
  else $('match-search').focus();
});
$('match-search').addEventListener('input',filterMatches);
$('upsets-only').addEventListener('change',filterMatches);
$('branch-moment').addEventListener('click',() => {
  if (!match) return;
  stop();
  matchLab.experiment(match,replay,position);
});
$('compare-matches').addEventListener('click',() => {
  if (!match) return;
  stop();
  matchLab.compare(key);
});
$('try-tactic').addEventListener('click',() => {
  if (!match) return;
  selectPreset('styles',match.sandbox);
  $('board').scrollIntoView({block:'start'});
  $('board').focus({preventScroll:true});
});
$('tactic-picker').addEventListener('change',event => {
  const id = event.target.value;
  selectPreset(presetCategory(id),id);
});
$('player-picker').addEventListener('change',event => {
  stop();
  selected = event.target.value || undefined;
  placing = false;
  draw();
});
$('place-player').addEventListener('click',() => {
  analysis.cancelProbe();
  if (placing) {
    placing = false;
  } else {
    seek(0);
    placing = true;
  }
  draw();
});
pitch.addEventListener('click',event => {
  if (match || event.detail === 0) return;
  if (analysis.probe(event)) {
    event.stopPropagation();
    return;
  }
  if (!placing) return;
  event.stopPropagation();
  placing = false;
  const bounds = pitch.getBoundingClientRect();
  const originEdits = {...edits};
  delete originEdits[selected];
  const origin = buildReplay(preset,type === 'styles' ? key : '',pressure,width,originEdits).steps[0];
  const spot = origin[selected[0]][Number(selected.slice(2))];
  const x = ((event.clientX-bounds.left)/bounds.width-.05)/.009;
  const y = ((event.clientY-bounds.top)/bounds.height-.06)/.0088;
  changePlayer(selected,x-spot.x,y-spot.y);
  syncUrl();
  $('place-player').focus();
},true);
for (const id of ['paths','zones']) {
  $(id).addEventListener('click', () => {
    const active = $(id).getAttribute('aria-pressed') === 'true';
    $(id).setAttribute('aria-pressed',String(!active));
    if (id === 'zones') $('zone-grid').hidden = active;
    draw();
  });
}
for (const id of ['pressure','width']) {
  $(id).addEventListener('input', () => {
    if (id === 'pressure') pressure = Number($(id).value);
    else width = Number($(id).value);
    rebuild();
    draw();
  });
  $(id).addEventListener('change',syncUrl);
}
$('position').addEventListener('input',() => seek(Number($('position').value)/100));
$('reset').addEventListener('click',() => seek(0));
$('back').addEventListener('click',() => seek(Math.ceil(position)-1));
$('next').addEventListener('click',() => seek(Math.floor(position)+1));
$('play').addEventListener('click',togglePlayback);
$('restore').addEventListener('click',() => load(type,key));
$('share').addEventListener('click',() => {
  syncUrl();
  $('share-url').value = location.href;
  $('copy').textContent = 'Copy link';
  $('copy-status').textContent = '';
  $('share-dialog').showModal();
});
$('copy').addEventListener('click',async () => {
  try {
    await navigator.clipboard.writeText($('share-url').value);
    $('copy').textContent = 'Copied';
    $('copy-status').textContent = 'Setup link copied.';
  } catch {
    $('share-url').select();
    $('copy-status').textContent = 'Setup link selected. Copy it using your browser.';
  }
});
window.addEventListener('keydown',event => {
  if (event.key === 'Escape' && analysis.isProbing()) {
    analysis.cancelProbe();
    draw();
  }
});
function showLive(open,scenario,record = false) {
  if (open) {
    matchLab.close();
    stop();
    analysis.cancelProbe();
  }
  liveOpen = open;
  document.querySelector('.workspace').classList.toggle('live-view',open);
  $('live-workspace').hidden = !open;
  $('replay-workspace').hidden = open;
  $('share').hidden = open;
  $('header-live').setAttribute('aria-pressed',String(open));
  $('header-library').setAttribute('aria-pressed',String(!open));
  if (open) liveLab.open(scenario);
  else liveLab.hide();
  if (record) {
    const url = new URL(location.href);
    url.searchParams.set('mode',open?'live':'replays');
    url.hash = '';
    if (url.href !== location.href) history.pushState(null,'',url);
    window.scrollTo(0,0);
  }
}

const liveRequested = () => {
  const query = new URLSearchParams(location.search);
  return query.get('mode') === 'live' || !query.has('mode') && !query.has('example');
};
$('header-live').addEventListener('click',() => {if (!liveOpen) showLive(true,undefined,true);});
$('header-library').addEventListener('click',() => {if (liveOpen) showLive(false,undefined,true);});
$('simulate-moment').addEventListener('click',() => {
  if (!match) return;
  const stage = match.scenes[Math.floor(position)];
  showLive(true,replayOpening(match,stateAt(replay,position),stage.clock),true);
});
window.addEventListener('popstate',() => {
  const open = liveRequested();
  if (open) {
    if (!liveOpen) showLive(true);
  } else {
    if (liveOpen) showLive(false);
    load(...initialSettings());
  }
});
new ResizeObserver(([entry]) => {fieldSize = entry.contentRect;draw();}).observe(pitch);
populateLibrary();
const openLiveFirst = liveRequested();
load(...initialSettings());
if (openLiveFirst) {
  const url = new URL(location.href);
  url.searchParams.set('mode','live');
  history.replaceState(null,'',url);
  showLive(true);
}
