import { measureShape, replayEvents, shotModel, summarize, zoneThreat } from './analytics.mts';

const $ = id => document.getElementById(id);
const percent = (value,total) => total > 0 ? (100*value/total).toFixed(0)+'%' : '—';
const rate = (value,total) => total > 0 ? (value/total).toFixed(2) : '—';
const number = value => String(value);
const decimal = value => value.toFixed(2);
const distance = value => value.toFixed(1)+' m';
const on = selector => Array.from(document.querySelectorAll(selector));
const labels = {h:'Your team',o:'Opponent'};
const period = 2.4;
const metric = (label,definition,value) => ({label,definition,value});

const groups = [
  ['Chance creation',[
    metric('Expected goals (xG)','Sum of estimated scoring probabilities for recorded shots.',r=>decimal(r.xg)),
    metric('Expected assists (xA)','Sum of estimated assist likelihoods from completed passes, using pass arrival location, defensive context and forward gain.',r=>decimal(r.xa)),
    metric('xG assisted (xAG)','The xG of shots created directly by a completed pass.',r=>decimal(r.xag)),
    metric('Shots','Attempts recorded when a modeled attacking move finishes with the ball in the final third.',r=>number(r.shots)),
    metric('Shots in the box','Shots taken inside the penalty area.',r=>number(r.boxShots)),
    metric('xG per shot','Mean expected goals per shot.',r=>rate(r.xg,r.shots)),
    metric('Shot assists','Completed passes that directly set up a shot.',r=>number(r.shotAssists)),
    metric('Penalty-area entries','Completed passes and carries from outside into the box.',r=>number(r.boxEntries))
  ]],
  ['Possession and progression',[
    metric('Possession share','Share of active replay time assigned to each ball carrier. Resets between possessions are excluded.',(r,o)=>percent(r.possession,r.possession+o.possession)),
    metric('Field tilt','Share of the two teams’ completed passes starting and ending inside their respective attacking thirds.',(r,o)=>percent(r.finalThirdPasses,r.finalThirdPasses+o.finalThirdPasses)),
    metric('Final-third passes','Completed passes starting and ending in the attacking third.',r=>number(r.finalThirdPasses)),
    metric('Final-third entries','Completed passes and carries crossing into the attacking third.',r=>number(r.finalThirdEntries)),
    metric('Pass completion','Completed passes as a share of attempts.',r=>percent(r.complete,r.attempts)),
    metric('Completed passes','Completed passes out of all attempts.',r=>r.complete+' / '+r.attempts),
    metric('Expected pass completion (xPass)','Average modeled completion chance, based on pass length and opponents near the lane.',r=>percent(r.expectedComplete,r.attempts)),
    metric('Progressive passes','Completed forward passes that move at least 10 m closer to goal.',r=>number(r.progressivePasses)),
    metric('Progressive carries','Carries that move forward and at least 10 m closer to goal.',r=>number(r.progressiveCarries)),
    metric('Line-breaking passes','Completed passes advancing at least eight pitch units and bypassing at least three opponents by depth.',r=>number(r.lineBreaks)),
    metric('Switches of play','Completed passes covering at least 32 m laterally.',r=>number(r.switches)),
    metric('Expected threat gained (xT proxy)','Positive changes in a hand-shaped positional threat grid from completed passes and carries.',r=>decimal(r.threat))
  ]],
  ['Pressing and defending',[
    metric('Pressures','Fresh encounters within 4 m of the opposition ball location, sampled eight times per replay leg.',r=>number(r.pressures)),
    metric('Pressures in opponent half','Pressure events in the attacking half.',r=>number(r.highPressures)),
    metric('Interceptions','Passes cut out before reaching the intended player.',r=>number(r.interceptions)),
    metric('Possession regains','Interceptions and modeled pressing recoveries.',r=>number(r.regains)),
    metric('High regains','Regains in the attacking third.',r=>number(r.highRegains)),
    metric('PPDA (model)','Opposition pass attempts divided by interceptions and pressing regains in the area starting 40% up the defending team’s pitch.',r=>rate(r.ppdaPasses,r.ppdaActions))
  ]],
  ['Team shape at cursor',[
    metric('Team width','Lateral distance between the widest outfield players.',(_r,_o,shape)=>distance(shape.width)),
    metric('Team length','Distance between deepest and furthest outfield players along the pitch.',(_r,_o,shape)=>distance(shape.length)),
    metric('Deepest outfield player','Distance upfield from the team’s own goal line.',(_r,_o,shape)=>distance(shape.depth))
  ]]
];

const keyMetrics = [
  ['Expected goals','xG',(r)=>decimal(r.xg)],
  ['Expected assists','xA',(r)=>decimal(r.xa)],
  ['Field tilt',null,(r,o)=>percent(r.finalThirdPasses,r.finalThirdPasses+o.finalThirdPasses)],
  ['Expected threat gain','xT proxy',(r)=>decimal(r.threat)]
];

function node(tag,className,text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function cells(table,tag,values) {
  const row = table.insertRow();
  values.forEach((value,i)=>{
    const cell = node(Array.isArray(tag) ? tag[i] : tag);
    if (cell.tagName === 'TH') cell.scope = row.parentNode.tagName === 'THEAD' ? 'col' : 'row';
    cell.append(value);
    row.append(cell);
  });
  return row;
}

function textIfChanged(element,value) {
  if (element.textContent !== value) element.textContent = value;
}

export function createAnalysis({frameAt,seek,draw,showBoard,stop,scenario}) {
  let replay, events = [], selectedId, view = 'metrics', at = 0, probeArmed = false, currentFrame;
  let shot, listSignature, aggregateAt, totals, baseline;
  const metricCells = [];
  const headlineCells = [];

  for (const [name,abbr,format] of keyMetrics) {
    const card = node('article','key-metric');
    const title = node('h3',null,name);
    if (abbr) title.append(' ',node('span','metric-abbr',abbr));
    const values = node('div','score-pair');
    const home = node('span','home-score');
    const away = node('span','away-score');
    const hValue = node('strong'), oValue = node('strong');
    const hDelta = node('span','score-delta'), oDelta = node('span','score-delta');
    home.append(node('span',null,'Your team'),hValue,hDelta);
    away.append(node('span',null,'Opponent'),oValue,oDelta);
    values.append(home,away);
    card.append(title,values);
    $('key-metrics').append(card);
    headlineCells.push([format,hValue,oValue,hDelta,oDelta]);
  }
  for (const [title,metrics] of groups) {
    const table = node('table','metric-table');
    table.createCaption().textContent = title;
    cells(table.createTHead(),'th',['Metric','Your team','Opponent']);
    const body = table.createTBody();
    for (const {label,definition,value} of metrics) {
      const explanation = node('details','metric-definition');
      explanation.append(node('summary',null,label),node('p',null,definition));
      const row = cells(body,['th','td','td'],[explanation,'','']);
      metricCells.push([value,row.cells[1],row.cells[2]]);
    }
    $('metric-groups').append(table);
  }

  const limit = () => $('analysis-scope').value === 'full' ? replay.routes.length : at;
  const isShotAssist = event => event.kind === 'pass' && event.complete && events.some(shot =>
    shot.kind === 'shot' && shot.assistedBy === event.player && shot.player === event.receiver &&
    shot.at === event.at && shot.at <= limit());

  function eventName(event) {
    const player = 'No. '+(Number(event.player.slice(2))+1);
    const names = {carry:'Carry',regain:'Pressing regain',interception:'Interception',pressure:'Pressure'};
    if (event.kind === 'shot') return 'Shot · '+decimal(event.shot.xg)+' xG';
    if (event.kind === 'pass') {
      if (!event.complete) return 'Intercepted pass · '+player;
      if (isShotAssist(event)) return 'Shot assist · '+player;
      return (event.progressive ? 'Progressive pass' : 'Completed pass')+' · '+player;
    }
    return names[event.kind]+' · '+player;
  }

  function renderEvents() {
    if (view !== 'events') return;
    const filter = $('event-filter').value;
    const visible = events.filter(event => event.at <= limit() && (
      filter === 'all' ||
      filter === 'chance' && (event.kind === 'shot' || isShotAssist(event)) ||
      filter === 'pass' && ['pass','carry'].includes(event.kind) ||
      filter === 'defence' && ['interception','regain','pressure'].includes(event.kind)
    ));
    const signature = JSON.stringify(visible.map(event => [event.id,eventName(event)]));
    if (signature !== listSignature) {
      listSignature = signature;
      $('event-list').replaceChildren(...visible.map(event => {
        const item = node('li');
        const button = node('button','event-button');
        button.type = 'button';
        button.dataset.event = event.id;
        const club = node('span','event-team '+event.team,labels[event.team]);
        button.append(node('time',null,(event.at*period).toFixed(1)+'s'),node('span','event-title',eventName(event)),club);
        button.addEventListener('click',() => {
          selectedId = event.id;
          $('pitch-layer').value = event.kind === 'shot' ? 'shots' :
            ['pass','carry'].includes(event.kind) ? 'passes' : 'pressure';
          seek(event.at);
          showBoard();
        });
        item.append(button);
        return item;
      }));
    }
    $('event-empty').hidden = visible.length !== 0;
    for (const button of $('event-list').querySelectorAll('button')) {
      button.setAttribute('aria-pressed',String(button.dataset.event === selectedId));
    }
  }

  function renderShot() {
    if (view !== 'shot') return;
    const team = $('shot-team').value;
    const dx = Number($('shot-depth').value);
    const dy = Number($('shot-lateral').value);
    const from = {x:team === 'h' ? 100-dx/1.05 : dx/1.05,y:50+dy/.68};
    shot = shotModel(team,from,currentFrame,$('shot-type').value);
    textIfChanged($('shot-depth-value'),dx+' m');
    textIfChanged($('shot-lateral-value'),dy === 0 ? 'Center' : Math.abs(dy)+' m '+(dy < 0 ? 'up' : 'down'));
    textIfChanged($('shot-readout'),decimal(shot.xg)+' xG · '+distance(shot.distance)+' to goal · '+shot.angle.toFixed(0)+'° opening · '+shot.blockers+' in the shot cone');
  }

  function compareValue(current,reference) {
    if (!baseline || current === '—' || reference === '—') return '';
    const isShare = current.endsWith('%');
    const delta = parseFloat(current)-parseFloat(reference);
    const digits = isShare ? 0 : 2;
    const sign = delta > 0 ? '+' : delta < 0 ? '−' : '';
    return sign+Math.abs(delta).toFixed(digits)+(isShare ? ' pp' : '');
  }

  function updateBaseline() {
    $('pin-baseline').textContent = baseline ? 'Clear baseline' : 'Pin baseline';
    $('pin-baseline').setAttribute('aria-pressed',String(!!baseline));
    $('baseline-note').hidden = !baseline;
    textIfChanged($('baseline-note'),baseline ? 'Compared with '+baseline.title+' · '+baseline.sample : '');
    for (const [format,home,away,hDelta,oDelta] of headlineCells) {
      textIfChanged(hDelta,baseline ? compareValue(home.textContent,format(baseline.totals.h,baseline.totals.o)) : '');
      textIfChanged(oDelta,baseline ? compareValue(away.textContent,format(baseline.totals.o,baseline.totals.h)) : '');
      hDelta.hidden = !hDelta.textContent;
      oDelta.hidden = !oDelta.textContent;
    }
  }

  function render(frame,position) {
    currentFrame = frame;
    at = position;
    const through = limit();
    if (aggregateAt !== through) {
      aggregateAt = through;
      totals = summarize(events,replay,through);
      const count = events.filter(event => event.at <= through).length;
      textIfChanged($('analysis-sample'),(through*period).toFixed(1)+'s · '+count+(count === 1 ? ' simulated event' : ' simulated events'));
      for (const [format,home,away] of headlineCells) {
        textIfChanged(home,format(totals.h,totals.o));
        textIfChanged(away,format(totals.o,totals.h));
      }
      updateBaseline();
    }
    if (view === 'metrics') {
      const homeShape = measureShape(frame,'h'), awayShape = measureShape(frame,'o');
      for (const [format,home,away] of metricCells) {
        textIfChanged(home,format(totals.h,totals.o,homeShape));
        textIfChanged(away,format(totals.o,totals.h,awayShape));
      }
    }
    renderEvents();
    renderShot();
  }

  function rebuild(value) {
    replay = value;
    events = replayEvents(replay,frameAt);
    aggregateAt = undefined;
    listSignature = undefined;
    if (!events.some(event => event.id === selectedId)) selectedId = undefined;
  }

  function probe(event) {
    if (!probeArmed) return false;
    probeArmed = false;
    $('board').classList.remove('shot-placing');
    $('shot-place').textContent = 'Place shot on pitch';
    const pitch = $('pitch').getBoundingClientRect();
    const x = Math.min(100,Math.max(0,((event.clientX-pitch.left)/pitch.width-.05)/.009));
    const y = ((event.clientY-pitch.top)/pitch.height-.06)/.0088;
    $('shot-depth').value = Math.min(60,Math.max(2,Math.round(($('shot-team').value === 'h' ? 100-x : x)*1.05)));
    $('shot-lateral').value = Math.min(33,Math.max(-33,Math.round((y-50)*.68)));
    draw();
    return true;
  }

  function cancelProbe() {
    if (!probeArmed) return;
    probeArmed = false;
    $('board').classList.remove('shot-placing');
    $('shot-place').textContent = 'Place shot on pitch';
  }

  function paint(context,point,w,h) {
    const layer = $('pitch-layer').value;
    const currentEvents = events.filter(event => event.at <= limit());
    if (layer === 'threat') {
      const team = view === 'shot' ? $('shot-team').value : 'h';
      for (let x=0;x<16;x++) for (let y=0;y<12;y++) {
        const [px,py] = point({x:x*100/16,y:y*100/12});
        const value = zoneThreat(team,{x:(x+.5)*100/16,y:(y+.5)*100/12});
        context.fillStyle = 'rgba(224,246,96,'+(value*2.9)+')';
        context.fillRect(px,py,w*.9/16,h*.88/12);
      }
    }
    for (const event of currentEvents) {
      const active = event.id === selectedId;
      const color = event.team === 'h' ? '#e7fb9c' : '#ffae8d';
      const [x,y] = point(event.from);
      if (layer === 'passes' && ['pass','carry'].includes(event.kind)) {
        context.strokeStyle = color;
        context.globalAlpha = active ? 1 : .7;
        context.setLineDash(event.complete === false ? [4,4] : []);
        context.lineWidth = active ? 3 : 2;
        const [endX,endY] = point(event.to);
        const angle = Math.atan2(endY-y,endX-x);
        context.beginPath();
        context.moveTo(x,y);
        context.lineTo(endX,endY);
        context.lineTo(endX-6*Math.cos(angle-.55),endY-6*Math.sin(angle-.55));
        context.moveTo(endX,endY);
        context.lineTo(endX-6*Math.cos(angle+.55),endY-6*Math.sin(angle+.55));
        context.stroke();
        context.setLineDash([]);
        context.globalAlpha = 1;
      }
      if (layer === 'shots' && event.kind === 'shot') {
        paintCone(context,point,event.shot,color);
      }
      if (layer === 'pressure' && ['pressure','regain','interception'].includes(event.kind)) {
        context.strokeStyle = color;
        context.lineWidth = active ? 3 : 1.5;
        context.beginPath();
        context.arc(x,y,event.kind === 'pressure' ? 5 : 9,0,Math.PI*2);
        context.stroke();
      }
    }
    if (view === 'shot' && shot) paintCone(context,point,shot,'#fff6bb');
  }

  for (const button of on('[data-analysis]')) button.addEventListener('click',() => {
    view = button.dataset.analysis;
    if (view === 'shot') stop();
    else cancelProbe();
    for (const item of on('[data-analysis]')) {
      item.setAttribute('aria-pressed',String(item === button));
      $('analysis-'+item.dataset.analysis).hidden = item !== button;
    }
    draw();
  });
  for (const id of ['analysis-scope','event-filter','pitch-layer','shot-team','shot-type']) $(id).addEventListener('change',() => draw());
  for (const id of ['shot-depth','shot-lateral']) $(id).addEventListener('input',() => draw());
  $('pin-baseline').addEventListener('click',() => {
    baseline = baseline ? undefined : {totals,title:scenario(),sample:$('analysis-sample').textContent};
    updateBaseline();
  });
  $('shot-place').addEventListener('click',() => {
    stop();
    probeArmed = true;
    $('board').classList.add('shot-placing');
    $('shot-place').textContent = 'Choose a spot on the pitch';
    draw();
    showBoard();
  });

  return {
    render,rebuild,paint,probe,cancelProbe,isProbing:()=>probeArmed,
    shotSummary:()=>view === 'shot' && shot
      ? 'Shot lab · '+decimal(shot.xg)+' xG · '+distance(shot.distance)+' to goal'
      : ''
  };
}

function paintCone(context,point,shot,color) {
  const [x,y] = point(shot.from);
  const [firstX,firstY] = point(shot.posts[0]);
  const [secondX,secondY] = point(shot.posts[1]);
  context.fillStyle = color;
  context.strokeStyle = color;
  context.lineWidth = 1.5;
  context.globalAlpha = .24;
  context.beginPath();
  context.moveTo(x,y);
  context.lineTo(firstX,firstY);
  context.lineTo(secondX,secondY);
  context.closePath();
  context.fill();
  context.globalAlpha = .85;
  context.stroke();
  context.beginPath();
  context.arc(x,y,5+shot.xg*13,0,Math.PI*2);
  context.fill();
  context.globalAlpha = 1;
}
