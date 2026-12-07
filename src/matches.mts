import { classicMatches } from './classic-matches.mts';
import { scene } from './match-data.mts';
import type { Match, Scene } from './match-data.mts';
import { formationLineup } from './tactics.mts';
import type { Replay } from './tactics.mts';
import type { PlayerId, Point, Team } from './analytics.mts';

export const matches: Record<string,Match> = {
  ...classicMatches,
  'barca-united-2009': {
    title:'Barcelona vs Manchester United',short:'Barcelona–Man United',home:'Barcelona',away:'Man United',score:'2–0',
    date:'27 May 2009',stage:'Champions League final · Rome',theme:'False nine',
    description:'How Guardiola’s front three changed the match after United’s strong opening.',
    tactic:'Messi moved inside and Eto’o could receive from the right. Iniesta’s carry drew attention before he released Eto’o for the opener.',
    response:'United started with pressure and direct attacks. As Barcelona established possession, the front players had fewer chances to attack from high recoveries.',
    shapes:['4-3-3','4-3-3'],featured:{'h:5':'Iniesta','h:9':'Messi','h:10':'Eto’o','o:2':'Vidić'},
    scenes:[
      scene('10′','Iniesta carries','Watch Iniesta advance from the left interior channel while Eto’o remains available on the right.','h:5',{'h:5':[61,45],'h:9':[67,51],'h:10':[76,76],'o:2':[79,62]}),
      scene('10′','Release Eto’o','The pass takes the ball into the right side of the penalty area.','h:10',{'h:10':[85,68],'o:2':[88,60],'o:0':[96,51]}),
      scene('10′','Cut inside Vidić','Eto’o turns inward to create his shooting angle and beats Van der Sar.','h:10',{'h:10':[91,59],'o:2':[89,66]}, {goal:true})
    ],sandbox:'tiki',sources:[['UEFA match history','https://www.uefa.com/uefachampionsleague/news/025e-0f99c8c33134-1c75e5b7a6c3-1000--classics-2009-final/']]
  },
  'barca-united-2011': {
    title:'Barcelona vs Manchester United',short:'Barcelona–Man United',home:'Barcelona',away:'Man United',score:'3–1',
    date:'28 May 2011',stage:'Champions League final · Wembley',theme:'Third-man space',
    description:'Messi’s deep reception exposes the space between United’s midfield and defence.',
    tactic:'Wide forwards threatened the back line while Messi dropped into central pockets. The midfield could keep finding a spare player through short combinations.',
    response:'United equalised through Rooney. Following Messi out of the back line could expose the space behind it, while staying deep gave him time to turn.',
    shapes:['4-3-3','4-4-1-1'],featured:{'h:5':'Iniesta','h:7':'Xavi','h:9':'Messi','h:8':'Villa','h:10':'Pedro','o:9':'Rooney'},
    scenes:[
      scene('54′','Hold the width','Pedro and Villa stay wide as Messi looks for space in front of the centre-backs.','h:5',{'h:5':[66,34],'h:9':[69,50],'h:8':[80,16],'h:10':[80,84]}),
      scene('54′','Messi receives centrally','A central reception lets Messi face the back line, with support behind him.','h:9',{'h:9':[74,49],'o:6':[70,41],'o:7':[70,61],'o:2':[85,43],'o:3':[85,58]}),
      scene('54′','Shoot from the pocket','Messi strikes from outside the area to put Barcelona back ahead.','h:9',{'h:9':[78,48]}, {goal:true})
    ],sandbox:'tiki',sources:[
      ['UEFA match history','https://www.uefa.com/uefachampionsleague/news/025d-0f7f9500b15e-f0e6e7aec729-1000--champions-league-classics-barcelona-3-1-manchester-united-/'],
      ['UEFA technical report','https://www.uefa.com/multimediafiles/download/technicalreport/competitions/ucl/01/68/34/73/1683473_download.pdf#page=15']
    ]
  },
  'city-madrid-2023': {
    title:'Manchester City vs Real Madrid',short:'Man City–Real Madrid',home:'Man City',away:'Real Madrid',score:'4–0',result:'5–1 on aggregate',
    date:'17 May 2023',stage:'Champions League semi-final · Second leg',theme:'Box midfield',
    description:'City pin Madrid back, then open the inside-right channel for Bernardo Silva.',
    tactic:'Stones joined Rodri in midfield in possession. City’s wide players stretched Madrid and the interior players could receive inside the full-backs.',
    response:'Madrid looked for Kroos to help circulate and switch play. City’s pressure and compact rest defence limited their chances to advance, particularly before half-time.',
    shapes:['4-3-3','4-3-3'],featured:{'h:3':'Stones','h:6':'Rodri','h:7':'De Bruyne','h:10':'Bernardo','o:6':'Kroos'},
    scenes:[
      scene('23′','Stones steps up','Stones and Rodri offer central support behind the attacking line.','h:6',{'h:3':[51,62],'h:6':[53,40],'h:7':[71,60],'h:10':[76,83],'o:6':[68,51]}),
      scene('23′','De Bruyne finds the lane','De Bruyne receives centrally enough to see Bernardo’s inside-right run.','h:7',{'h:7':[75,60],'h:10':[86,67],'o:1':[84,78],'o:2':[85,55]}),
      scene('23′','Bernardo runs inside','The pass goes between defenders and Bernardo receives in the area.','h:10',{'h:10':[89,59],'o:1':[86,74]}),
      scene('23′','Break the deadlock','Bernardo opens the scoring and City build on their first-half control.','h:10',{'h:10':[89,59]}, {goal:true})
    ],sandbox:'positional',sources:[['UEFA tactical analysis','https://www.uefa.com/uefachampionsleague/news/0281-180d619da997-c0a9d363f3eb-1000--in-the-zone-man-city-4-0-real-madrid-performance-analysis/']]
  },
  'city-inter-2023': {
    title:'Manchester City vs Inter',short:'Man City–Inter',home:'Man City',away:'Inter',score:'1–0',result:'City complete the treble',
    date:'10 Jun 2023',stage:'Champions League final · Istanbul',theme:'Late midfield run',
    description:'Inter’s marking slows City down. A late Rodri run decides the treble final.',
    tactic:'Akanji carried forward until Bastoni stepped out. Bernardo Silva moved into the vacated channel and pulled the ball back toward Rodri.',
    response:'Inter’s outside centre-backs stepped into midfield and a midfielder tracked Rodri. The opening came when City played around a centre-back who had left the line.',
    shapes:['4-2-3-1','3-5-2'],featured:{'h:4':'Akanji','h:5':'Rodri','h:9':'Bernardo','o:1':'Bastoni'},
    scenes:[
      scene('68′','Akanji carries','Akanji advances with room as Rodri waits behind the play.','h:4',{'h:4':[68,68],'h:5':[68,47],'h:9':[75,74],'o:1':[84,70]}),
      scene('68′','Bastoni steps out','Bernardo attacks the channel as Bastoni leaves the back line to meet Akanji.','h:4',{'h:4':[76,67],'h:9':[89,73],'o:1':[79,67]}),
      scene('68′','Bernardo cuts it back','Watch Rodri arrive late toward the cutback rather than occupying the box early.','h:9',{'h:9':[94,70],'h:5':[84,48]}),
      scene('68′','Rodri arrives','Rodri meets the loose cutback first time.','h:5',{'h:5':[87,46]}),
      scene('68′','Treble sealed','The low finish goes through the bodies between Rodri and goal.','h:5',{'h:5':[87,46]}, {goal:true})
    ],sandbox:'positional',sources:[['UEFA tactical analysis','https://www.uefa.com/uefachampionsleague/news/0282-183fa8a707c0-4056c043e3d1-1000--in-the-zone-man-city-1-0-inter-performance-analysis/']]
  },
  'barca-bayern-2024': {
    title:'Barcelona vs Bayern Munich',short:'Barcelona–Bayern',home:'Barcelona',away:'Bayern',score:'4–1',
    date:'23 Oct 2024',stage:'Champions League league phase · Barcelona',theme:'Breaking man-marking',
    description:'Flick’s Barcelona use opposite movements to send Raphinha through against Bayern.',
    tactic:'Lewandowski dropped toward the ball with Kim following. Fermín and Raphinha swapped lanes, giving Fermín room to release Raphinha behind the high line.',
    response:'Bayern’s man-oriented press followed players away from their starting positions. That made the space behind more valuable once Barcelona played through a marker.',
    shapes:['4-2-3-1','4-2-3-1'],featured:{'h:7':'Raphinha','h:8':'Fermín','h:10':'Lewandowski','o:2':'Kim','o:3':'Upamecano','o:0':'Neuer'},
    scenes:[
      scene('1′','Lewandowski comes short','Kim follows Lewandowski away from the defensive line. Raphinha and Fermín begin to exchange lanes.','h:10',{'h:10':[47,49],'o:2':[51,49],'o:3':[59,39],'h:8':[53,41],'h:7':[56,27]}),
      scene('1′','Fermín turns free','Fermín has time to play forward while Raphinha runs the other way.','h:8',{'h:8':[59,35],'h:7':[71,49],'o:3':[63,40]}),
      scene('1′','Raphinha runs behind','The pass gets Raphinha through with only Neuer ahead of him.','h:7',{'h:7':[87,43],'o:0':[91,49]}),
      scene('1′','Round Neuer','Raphinha goes around the goalkeeper to open the scoring.','h:7',{'h:7':[94,38]}, {goal:true})
    ],sandbox:'counter',sources:[['UEFA tactical analysis','https://www.uefa.com/uefachampionsleague/news/0292-1c2b0150736d-ab0846cbfde8-1000--in-the-zone-how-barcelona-overcame-bayern-s-marking-in-imp/']]
  },
  'inter-barca-2025': {
    title:'Inter vs Barcelona',short:'Inter–Barcelona',home:'Inter',away:'Barcelona',score:'4–3',result:'After extra time · 7–6 on aggregate',
    date:'6 May 2025',stage:'Champions League semi-final · Second leg',theme:'Late equaliser and winner',
    description:'Acerbi forces extra time in the 93rd minute. Inter then turn a direct restart into Frattesi’s winner.',
    tactic:'Dumfries supplied Acerbi for 3–3. In extra time, a long Sommer restart, Taremi’s flick and Thuram’s strength turned the play into a cutback for Frattesi.',
    response:'Flick’s Barcelona recovered from 2–0 and led late. Inter kept a wide crossing outlet and a direct route around the press when central buildup was difficult.',
    shapes:['3-5-2','4-2-3-1'],featured:{'h:0':'Sommer','h:2':'Acerbi','h:6':'Frattesi','h:8':'Dumfries','h:9':'Thuram','h:10':'Taremi','o:3':'Araújo'},
    scenes:[
      scene('90+3′','Dumfries reaches the right','The wide outlet gets in position to deliver as Acerbi joins the attack.','h:8',{'h:8':[90,76],'h:2':[86,45]}),
      scene('90+3′','Acerbi attacks the cross','A centre-back arriving in the box gives Inter an extra target at the crucial moment.','h:2',{'h:2':[93,47]}),
      scene('90+3′','Equaliser','Acerbi’s finish forces extra time.','h:2',{'h:2':[93,47]}, {goal:true}),
      scene('99′','Sommer goes long','New passage of play. Taremi is the target for Sommer’s restart.','h:0',{'h:2':[25,46],'h:8':[57,81],'h:10':[66,64],'h:9':[71,73],'o:3':[73,63]}, {action:'restart'}),
      scene('99′','Taremi flicks on','Taremi extends the direct ball toward Thuram.','h:10',{'h:10':[72,62],'h:9':[76,70]}),
      scene('99′','Thuram turns the defender','Thuram protects the ball, gets around Araújo and finds a cutback.','h:9',{'h:9':[91,74],'o:3':[88,70],'h:10':[86,55]}),
      scene('99′','Taremi lays it off','The cutback reaches Taremi, who sets Frattesi.','h:10',{'h:10':[86,55],'h:6':[86,45]}),
      scene('99′','Frattesi pauses','Frattesi takes a touch to find a shooting lane around the defender.','h:6',{'h:6':[88,46]}),
      scene('99′','Inter win it','Frattesi finds the bottom corner.','h:6',{'h:6':[88,46]}, {goal:true})
    ],sandbox:'counter',sources:[['UEFA tactical analysis','https://www.uefa.com/uefachampionsleague/news/0299-1db33d9cfb3a-7984a434e6fb-1000--in-the-zone-unpicking-inters-remarkable-semifinal-win-against-barcelona/']]
  },
  'psg-liverpool-2025': {
    title:'Paris Saint-Germain vs Liverpool',short:'PSG–Liverpool',home:'PSG',away:'Liverpool',score:'1–0',result:'At Anfield · 1–1 aggregate · PSG win 4–1 on penalties',
    date:'11 Mar 2025',stage:'Champions League round of 16 · Second leg',theme:'Transition and run beyond',
    description:'Paris overturn the first-leg deficit at Anfield, then hold out through Liverpool’s pressure.',
    tactic:'Dembélé and Barcola combined on the break. Barcola’s ball back across the goalmouth led to Dembélé’s 12th-minute goal.',
    response:'Liverpool threatened, including from set pieces. Donnarumma kept the score level on aggregate and saved two penalties in the shootout.',
    shapes:['4-3-3','4-2-3-1'],featured:{'h:0':'Donnarumma','h:9':'Dembélé','h:10':'Barcola','o:3':'Konaté','o:0':'Alisson'},
    scenes:[
      scene('12′','Dembélé breaks forward','Dembélé drives at a retreating line with Barcola opening a lane on the right.','h:9',{'h:9':[66,48],'h:10':[76,77],'o:3':[82,58]}),
      scene('12′','Release Barcola','Barcola has room to play back across the goalmouth as Dembélé keeps running.','h:10',{'h:10':[91,68],'h:9':[91,53],'o:3':[92,57]}),
      scene('12′','Follow the cross','The ball runs loose in front of goal and Dembélé is there to finish.','h:9',{'h:9':[96,51],'o:0':[95,61]}),
      scene('12′','Level on aggregate','Paris take the lead in the second leg. The tie eventually goes to penalties.','h:9',{'h:9':[96,51]}, {goal:true})
    ],sandbox:'counter',sources:[['UEFA tactical analysis','https://www.uefa.com/uefachampionsleague/news/0297-1d42adad4f58-c405ce567f72-1000--in-the-zone-how-paris-passed-anfield-test-against-liverpool/']]
  },
  'psg-inter-2025': {
    title:'Paris Saint-Germain vs Inter',short:'PSG–Inter',home:'PSG',away:'Inter',score:'5–0',result:'PSG’s first European Cup',
    date:'31 May 2025',stage:'Champions League final · Munich',theme:'Rotations and third-man runs',
    description:'The move for Hakimi’s opener shows how Paris unpicked Inter’s five-player back line.',
    tactic:'Vitinha released Doué and Hakimi arrived inside to finish the square pass. The threat came from an arriving full-back and mobile forwards occupying defenders.',
    response:'Inter’s wing-backs and centre-backs had to pass runners between them. The central arrival happened while the defence was reacting to the ball and Doué’s run.',
    shapes:['4-3-3','3-5-2'],featured:{'h:4':'Hakimi','h:6':'Vitinha','h:10':'Doué','h:9':'Dembélé'},
    scenes:[
      scene('12′','Vitinha looks forward','Doué moves into a pocket while Hakimi starts outside the defensive line.','h:6',{'h:6':[71,45],'h:10':[82,58],'h:4':[76,81]}),
      scene('12′','Doué receives','Vitinha’s pass opens a route into the box. Watch Hakimi run inside.','h:10',{'h:10':[90,56],'h:4':[91,63],'o:2':[87,55]}),
      scene('12′','Hakimi arrives','Doué squares the ball for the arriving full-back.','h:4',{'h:4':[94,54],'o:0':[96,45]}),
      scene('12′','Finish close in','Hakimi puts Paris in front in Munich.','h:4',{'h:4':[94,54]}, {goal:true})
    ],sandbox:'positional',sources:[['UEFA final report','https://www.uefa.com/uefachampionsleague/news/0299-1de417608530-15b01ff7b150-1000/']]
  },
  'psg-liverpool-2026': {
    title:'Paris Saint-Germain vs Liverpool',short:'PSG–Liverpool',home:'PSG',away:'Liverpool',score:'2–0',result:'At Anfield · 4–0 on aggregate',
    date:'14 Apr 2026',stage:'Champions League quarter-final · Second leg',theme:'Survive pressure, attack the space',
    description:'Liverpool raised the pressure after half-time. Paris scored twice in that half through Dembélé.',
    tactic:'Paris survived a spell of high pressure before Dembélé scored at 72 and 90+1. This sequence illustrates the risk Liverpool accepted by sending numbers forward.',
    response:'Liverpool created volume in the second half, outshooting Paris 17–4 according to UEFA. That pressure did not produce a goal, and commitment upfield exposed space.',
    shapes:['4-3-3','4-2-3-1'],featured:{'h:9':'Dembélé','h:8':'Kvaratskhelia','o:0':'Liverpool GK'},
    scenes:[
      scene('2nd half','Liverpool squeeze up','Illustration of Liverpool committing numbers higher while chasing the tie.','o:8',{'o:8':[34,43],'o:10':[28,52],'o:2':[55,40],'o:3':[55,57],'h:9':[57,50]}),
      scene('72′','Paris find an outlet','A schematic transition into space ahead of Liverpool’s recovering line.','h:8',{'h:8':[65,30],'h:9':[74,49],'o:2':[64,44],'o:3':[64,62]}, {action:'restart'}),
      scene('72′','Dembélé attacks centrally','Focus on the space in front of Dembélé rather than a tracked pass sequence.','h:9',{'h:9':[80,48]}),
      scene('72′','Paris score first','Dembélé scores the first of his two second-half goals.','h:9',{'h:9':[80,48]}, {goal:true})
    ],sandbox:'counter',sources:[
      ['UEFA match report','https://www.uefa.com/uefachampionsleague/news/02a4-2063cfaada30-e20b2f715a8e-1000--liverpool-0-2-paris-saint-germain-agg-0-4-highlights-ousm/'],
      ['UEFA match statistics','https://www.uefa.com/newsfiles/UCL/2026/2048069_TS.pdf']
    ]
  },
  'psg-arsenal-2026': {
    title:'Paris Saint-Germain vs Arsenal',short:'PSG–Arsenal',home:'PSG',away:'Arsenal',score:'1–1',result:'PSG win 4–3 on penalties · Back-to-back titles',
    date:'30 May 2026',stage:'Champions League final · Budapest',theme:'Attacking a compact block',
    description:'Arsenal limit Paris’s open-play chances. The holders draw level from the spot and win the shootout.',
    tactic:'Paris circulated against a compact block and used width to isolate defenders. The equaliser came from Dembélé’s penalty after Kvaratskhelia won it.',
    response:'Arsenal led early through Havertz and defended in numbers. UEFA’s observers credited their organisation for limiting clear Paris openings.',
    shapes:['4-3-3','4-4-1-1'],featured:{'h:8':'Kvaratskhelia','h:9':'Dembélé','h:6':'Vitinha','o:10':'Havertz'},
    scenes:[
      scene('6′','Arsenal take the lead','Havertz runs clear after Arsenal press a clearance and finishes from an angle.','o:10',{'o:10':[12,64],'h:0':[5,54]}),
      scene('6′','Paris must chase','The early lead changes the game state. Arsenal can defend space and threaten in transition.','o:10',{'o:10':[12,64]}, {goal:true}),
      scene('2nd half','Paris test the left side','This schematic shows wide circulation against Arsenal’s compact block.','h:6',{'h:6':[72,42],'h:8':[82,20],'o:4':[86,25],'o:5':[80,30]}, {action:'restart'}),
      scene('65′','Kvaratskhelia wins a penalty','Paris turn a wide threat into a penalty opportunity.','h:8',{'h:8':[89,34],'o:4':[90,38]}),
      scene('65′','Dembélé from the spot','Restart at the penalty spot. Paris equalise and eventually win the shootout.','h:9',{'h:9':[89.5,50],'o:0':[99,50]}, {action:'restart'}),
      scene('65′','Level in Budapest','Dembélé converts. The shootout decides Paris’s second straight title.','h:9',{'h:9':[89.5,50]}, {goal:true})
    ],sandbox:'positional',sources:[
      ['UEFA final report','https://www.uefa.com/news-media/news/02a5-20c02e59f219-15e92acdc717-1000/'],
      ['UEFA analysis of Arsenal’s plan','https://www.uefa.com/uefachampionsleague/news/02a6-20c41e4fd671-1e117c841bab-1000--champions-league-performance-insights-the-arsenal-plan-that-almost-stopped-paris/']
    ]
  }
};

const teamOf = (id: PlayerId): Team => id.startsWith('h:') ? 'h' : 'o';
const indexOf = (id: PlayerId) => Number(id.slice(2));

export function buildMatchReplay(match: Match): Replay {
  const lineup = {h:formationLineup(match.shapes[0]),o:formationLineup(match.shapes[1],true)};
  const positions: Scene['positions'] = {};
  const steps = match.scenes.map(({positions:changed}) => {
    Object.assign(positions,changed);
    const teamAt = (team: Team) => lineup[team].map((player,index) => {
      const id: PlayerId = `${team}:${index}`;
      const [x,y] = positions[id] ?? [player.x,player.y];
      return {...player,x,y,name:match.featured[id]};
    });
    return {h:teamAt('h'),o:teamAt('o')};
  });
  const spot = (i: number,id: PlayerId): Point => steps[i][teamOf(id)][indexOf(id)];
  const routes = match.scenes.slice(1).map((to,i): Replay['routes'][number] => {
    const holder = match.scenes[i].carrier;
    const receiver = to.carrier;
    const ballTo = to.goal ? {x:teamOf(holder)==='h'?100:0,y:50} : undefined;
    return {
      action:to.action ?? (holder === receiver ? 'carry' : 'pass'),
      holder,receiver,intended:receiver,from:spot(i,holder),end:ballTo ?? spot(i+1,receiver),
      cutoff:1,result:'',ballTo
    };
  });
  return {steps,routes};
}
