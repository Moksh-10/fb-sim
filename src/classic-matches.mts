import { scene } from './match-data.mts';
import type { Match } from './match-data.mts';

export const classicMatches: Record<string,Match> = {
  'ajax-madrid-2019': {
    title:'Ajax vs Real Madrid',short:'Ajax–Real Madrid',home:'Ajax',away:'Real Madrid',score:'4–1',result:'At the Bernabéu · Ajax win 5–3 on aggregate',upset:true,
    date:'5 Mar 2019',stage:'Champions League round of 16 · Second leg',theme:'False nine and runners beyond',
    description:'Ajax overturn a first-leg defeat and eliminate the holders in Madrid.',
    tactic:'Dušan Tadić linked play from the front and drew defenders toward him. His turn opened the lane for David Neres to run behind for the second goal.',
    response:'Madrid had chances of their own, including Raphaël Varane’s early header off the bar. Ajax’s early goals flipped the tie and made space behind Madrid increasingly valuable.',
    shapes:['4-2-3-1','4-3-3'],featured:{'h:7':'Neres','h:9':'Ziyech','h:10':'Tadić','o:0':'Courtois','o:6':'Casemiro'},
    scenes:[
      scene('18′','Tadić receives between lines','Tadić comes toward the ball while Neres waits to attack the space behind him.','h:10',{'h:10':[60,51],'h:7':[66,27],'o:6':[62,50]}),
      scene('18′','Turn away from pressure','Tadić’s turn changes his angle and frees him to play forward.','h:10',{'h:10':[68,51],'h:7':[77,35],'o:6':[64,53]}),
      scene('18′','Neres runs behind','The pass takes Neres beyond the defensive line and through on Courtois.','h:7',{'h:7':[87,40],'h:10':[71,51],'o:0':[91,45],'o:3':[80,49]}),
      scene('18′','Round the keeper','Neres evades Courtois and puts Ajax two up on the night.','h:7',{'h:7':[94,36]}, {goal:true})
    ],sandbox:'counter',sources:[['UEFA match analysis','https://www.uefa.com/uefachampionsleague/news/024f-0e997c61ce5e-e1f0a3d57fd3-1000--real-madrid-1-4-ajax-champions-league-at-a-glance/']]
  },
  'barca-psg-2017': {
    title:'Barcelona vs Paris Saint-Germain',short:'Barcelona–PSG',home:'Barcelona',away:'PSG',score:'6–1',result:'La Remontada · Barça win 6–5 on aggregate',
    date:'8 Mar 2017',stage:'Champions League round of 16 · Second leg',theme:'Late pressure and blind-side run',
    description:'Barcelona erase a four-goal first-leg deficit at Camp Nou.',
    tactic:'Barcelona kept players high while chasing the tie. In the decisive attack, Neymar lifted the ball back into traffic and Sergi Roberto timed a run behind the defence.',
    response:'Cavani’s away goal left Barça needing three more. Paris still had counterattacking chances, but defending deep late made it difficult to clear the box and move the line out.',
    shapes:['3-5-2','4-3-3'],featured:{'h:4':'Neymar','h:7':'Sergi Roberto','h:9':'Suárez','h:10':'Messi','o:0':'Trapp'},
    scenes:[
      scene('90+5′','Neymar shapes to deliver','The ball is outside a crowded penalty area. Watch Roberto approach from deeper than the forwards.','h:4',{'h:4':[77,34],'h:7':[76,61],'h:9':[88,47],'h:10':[85,56],'o:2':[87,47],'o:3':[87,57]}),
      scene('90+5′','Roberto breaks the line','Neymar lifts the ball into the area as Roberto runs behind the defenders.','h:7',{'h:7':[93,55],'o:0':[96,53]}),
      scene('90+5′','The sixth goal','Roberto reaches the dropping ball and steers it in to settle the tie.','h:7',{'h:7':[94,55]}, {goal:true})
    ],sandbox:'positional',sources:[['UEFA match report','https://www.uefa.com/uefachampionsleague/news/0237-0e966c1b69f6-14f87a701fd9-1000--report-barca-s-historic-comeback/']]
  },
  'deportivo-milan-2004': {
    title:'Deportivo La Coruña vs AC Milan',short:'Deportivo–AC Milan',home:'Deportivo',away:'AC Milan',score:'4–0',result:'Deportivo win 5–4 on aggregate',upset:true,
    date:'7 Apr 2004',stage:'Champions League quarter-final · Second leg',theme:'Wide delivery and late arrival',
    description:'Deportivo turn a 4–1 first-leg defeat into a knockout of the reigning champions.',
    tactic:'Early pressure kept Milan defending repeatedly. Luque’s left-side cross for Valerón showed how a wide surge could create an unmarked central arrival.',
    response:'Milan still threatened through Kaká and Tomasson. Their defenders could not settle after the early opener, and Dida misjudged the cross for the second goal.',
    shapes:['4-2-3-1','4-4-1-1'],featured:{'h:7':'Luque','h:8':'Valerón','h:10':'Pandiani','o:0':'Dida'},
    scenes:[
      scene('35′','Luque gains the outside lane','The wide run stretches Milan toward their right side as Valerón arrives centrally.','h:7',{'h:7':[83,18],'h:8':[80,49],'h:10':[88,57],'o:0':[96,48]}),
      scene('35′','Cross over the keeper','Luque delivers past Dida’s attempted interception.','h:8',{'h:8':[93,47],'o:0':[92,40]}),
      scene('35′','Valerón heads in','An unmarked header makes it 2–0 on the night and keeps the comeback moving.','h:8',{'h:8':[93,47]}, {goal:true})
    ],sandbox:'positional',sources:[['UEFA match report','https://www.uefa.com/uefachampionsleague/news/019c-0e6c12450ff2-294c584e2602-1000--dazzling-depor-ditch-milan/']]
  },
  'porto-united-2004': {
    title:'Porto vs Manchester United',short:'Porto–Man United',home:'Porto',away:'Man United',score:'1–1',result:'At Old Trafford · Porto win 3–2 on aggregate',upset:true,
    date:'9 Mar 2004',stage:'Champions League round of 16 · Second leg',theme:'Attack the second ball',
    description:'Costinha’s late equaliser sends Mourinho’s eventual champions through.',
    tactic:'Porto’s final free-kick creates a second-ball chance. Costinha follows Benni McCarthy’s strike into the box instead of waiting to see if it goes in.',
    response:'United’s first-half goal had put them ahead on away goals. Howard saved the initial shot but could only push it back into play.',
    shapes:['4-3-3','4-4-1-1'],featured:{'h:6':'Costinha','h:9':'McCarthy','o:0':'Howard'},
    scenes:[
      scene('90′','McCarthy takes the free-kick','Costinha starts outside the immediate goalmouth and watches for a rebound.','h:9',{'h:9':[76,48],'h:6':[83,57],'o:0':[96,51]}),
      scene('90′','Howard pushes it out','The save leaves the ball loose near the goalmouth.','o:0',{'o:0':[95,54],'h:6':[91,55]}, {action:'regain'}),
      scene('90′','Costinha reaches the rebound','Costinha follows up as United try to recover from the initial shot.','h:6',{'h:6':[94,55]}, {action:'regain'}),
      scene('90′','Porto go through','The equaliser changes who advances on aggregate.','h:6',{'h:6':[94,55]}, {goal:true})
    ],sandbox:'counter',sources:[['UEFA match report','https://www.uefa.com/uefachampionsleague/news/019b-0e6acce00da4-812948cb2ff3-1000--costinha-turns-tables-on-united/']]
  },
  'monaco-city-2017': {
    title:'Monaco vs Manchester City',short:'Monaco–Man City',home:'Monaco',away:'Man City',score:'3–1',result:'6–6 on aggregate · Monaco advance on away goals',upset:true,
    date:'15 Mar 2017',stage:'Champions League round of 16 · Second leg',theme:'First-time delivery',
    description:'Jardim’s Monaco overturn a 5–3 first-leg deficit.',
    tactic:'Monaco attacked the flanks early. Mendy’s fast delivery for Fabinho made it difficult for City’s midfielders to recover to their own box.',
    response:'City improved after half-time and Sané put them back ahead in the tie. Bakayoko’s later header from a free-kick eventually restored Monaco’s aggregate advantage on away goals.',
    shapes:['4-4-2','4-3-3'],featured:{'h:1':'Mendy','h:5':'Lemar','h:6':'Fabinho','h:10':'Mbappé'},
    scenes:[
      scene('29′','Lemar finds the overlapping full-back','Mendy arrives on the left with Fabinho following up through the middle.','h:5',{'h:5':[72,25],'h:1':[81,17],'h:6':[77,50]}),
      scene('29′','Mendy crosses first time','The quick low delivery reaches the space behind City’s recovering midfield.','h:1',{'h:1':[89,18],'h:6':[86,51],'o:2':[87,42]}),
      scene('29′','Fabinho arrives centrally','The midfielder meets the cutback as the defence faces its own goal.','h:6',{'h:6':[90,51]}),
      scene('29′','Monaco lead two-nil','Fabinho’s finish puts Monaco ahead on away goals at this point.','h:6',{'h:6':[90,51]}, {goal:true})
    ],sandbox:'positional',sources:[['UEFA match report','https://www.uefa.com/uefachampionsleague/news/0237-0e967e0d6c94-b5f0f196f4a2-1000--monaco-edge-through-after-another-thriller-against-city/'],['UEFA match events','https://www.uefa.com/uefachampionsleague/match/2019623--monaco-vs-man-city/events/']]
  },
  'leicester-sevilla-2017': {
    title:'Leicester City vs Sevilla',short:'Leicester–Sevilla',home:'Leicester',away:'Sevilla',score:'2–0',result:'Leicester win 3–2 on aggregate',upset:true,
    date:'14 Mar 2017',stage:'Champions League round of 16 · Second leg',theme:'Pressure and edge-of-box cover',
    description:'Leicester overturn a 2–1 first-leg loss to reach the quarter-finals.',
    tactic:'Leicester pressed from the front and kept players ready for second balls. Albrighton’s strike from the edge of the box shows the value of keeping someone behind the immediate attack.',
    response:'Sevilla could still threaten through Escudero’s long-range effort. Even after Nasri’s dismissal, the visitors won a penalty that Schmeichel saved.',
    shapes:['4-4-1-1','4-2-3-1'],featured:{'h:0':'Schmeichel','h:3':'Morgan','h:5':'Albrighton','h:10':'Vardy'},
    scenes:[
      scene('54′','Hold the edge of the box','Watch Albrighton wait behind the players tying up the back line.','h:8',{'h:8':[88,66],'h:5':[80,46],'h:10':[91,53],'o:2':[87,50]}),
      scene('54′','The ball comes out to Albrighton','The schematic shows the second-ball opportunity outside the initial crowd.','h:5',{'h:5':[84,45],'o:2':[89,50]}),
      scene('54′','Finish from the edge','Albrighton gives Leicester the second goal they need.','h:5',{'h:5':[84,45]}, {goal:true})
    ],sandbox:'gegenpress',sources:[['UEFA match report','https://www.uefa.com/uefachampionsleague/news/0237-0e967bd09ed8-ffcf465c74c2-1000--leicester-storm-back-to-advance-at-expense-of-sevilla/'],['UEFA tactical analysis','https://www.uefa.com/uefachampionsleague/news/0237-0e967c9c88c4-4b6c67594052-1000--how-leicester-s-hounding-paid-off/']]
  },
  'sheriff-madrid-2021': {
    title:'Sheriff Tiraspol vs Real Madrid',short:'Sheriff–Real Madrid',home:'Sheriff',away:'Real Madrid',score:'2–1',result:'At the Santiago Bernabéu',upset:true,
    date:'28 Sep 2021',stage:'Champions League group stage · Madrid',theme:'Long throw and edge-of-box finish',
    description:'The group-stage debutants take three points in Madrid with a 90th-minute winner.',
    tactic:'Adama Traoré chased down Camavinga to win a deep throw. Fernando Costanza threw toward Traoré, who redirected the ball to Sébastien Thill outside the immediate crowd.',
    response:'Madrid dominated the attack for much of the game and Benzema equalised from the spot. When the long throw pinned defenders toward goal, Thill had room to strike.',
    shapes:['4-2-3-1','4-3-3'],featured:{'h:4':'Costanza','h:5':'Thill','h:9':'Traoré','o:7':'Camavinga'},
    scenes:[
      scene('90′','Costanza takes the long throw','Traoré is the target. Thill waits outside the cluster in the box.','h:4',{'h:4':[87,99],'h:9':[92,67],'h:5':[83,60],'o:7':[88,76]}),
      scene('90′','Traoré diverts it back','The touch turns the defence toward its own goal before the ball comes back out.','h:9',{'h:9':[92,66],'h:5':[83,57]}),
      scene('90′','Thill sets for the half-volley','The second ball reaches Thill at the edge of the penalty area.','h:5',{'h:5':[83,57]}),
      scene('90′','Into the far corner','Thill’s left-footed strike wins it.','h:5',{'h:5':[83,57]}, {goal:true})
    ],sandbox:'block',sources:[['UEFA tactical analysis','https://www.uefa.com/uefachampionsleague/news/026e-135ff0f04432-0dad928240a2-1000--how-sheriff-stunned-madrid/']]
  },
  'atalanta-liverpool-2024': {
    title:'Atalanta vs Liverpool',short:'Atalanta–Liverpool',home:'Atalanta',away:'Liverpool',score:'3–0',result:'At Anfield · Quarter-final first leg',upset:true,
    date:'11 Apr 2024',stage:'Europa League quarter-final · First leg',theme:'Man-for-man press and first-time cross',
    description:'Gasperini’s Atalanta disrupt Liverpool’s buildup and turn quick deliveries into goals.',
    tactic:'Atalanta defended high with tight individual assignments. For the second goal, De Ketelaere pulled wide to cross early while Scamacca stayed central.',
    response:'Liverpool had chances after half-time. The quick cross on this move denied their back line time to pick up Scamacca after shifting toward the ball.',
    shapes:['3-5-2','4-3-3'],featured:{'h:9':'De Ketelaere','h:10':'Scamacca'},
    scenes:[
      scene('60′','De Ketelaere peels wide','One striker moves toward the right touchline and the other keeps a central lane.','h:8',{'h:8':[66,71],'h:9':[79,81],'h:10':[80,49]}),
      scene('60′','First-time cross','The ball goes across before Liverpool can fully recover their shape.','h:9',{'h:9':[84,82],'h:10':[89,50],'o:3':[84,63]}),
      scene('60′','Scamacca meets the ball','Scamacca is in position to strike first time.','h:10',{'h:10':[91,50]}),
      scene('60′','Atalanta make it two','Both of Scamacca’s goals come from first-time finishes after right-sided deliveries.','h:10',{'h:10':[91,50]}, {goal:true})
    ],sandbox:'gegenpress',sources:[['UEFA tactical analysis','https://www.uefa.com/uefaeuropaleague/news/028c-1aa2e196ac4d-1e57ac12b25f-1000--swissquote-match-analysis-liverpool-0-3-atalanta/'],['UEFA high-block analysis','https://www.uefa.com/uefaeuropaleague/news/028c-1aa8b95a0bda-bbbf978b7f3f-1000--analysis-atalanta-s-anfield-masterclass/']]
  },
  'bodo-inter-2026': {
    title:'Bodø/Glimt vs Inter',short:'Bodø/Glimt–Inter',home:'Bodø/Glimt',away:'Inter',score:'2–1',result:'At San Siro · Bodø/Glimt win 5–2 on aggregate',upset:true,
    date:'24 Feb 2026',stage:'Champions League knockout play-off · Second leg',theme:'Absorb pressure, take the chance',
    description:'Bodø/Glimt defend a first-leg lead and win again in Milan.',
    tactic:'The Norwegian side absorbed early pressure, then made the most of its openings. Hauge scored from close range before Evjen extended the lead.',
    response:'Inter had 32 attempts to Bodø/Glimt’s seven, and Bastoni eventually scored. The difference in shot volume did not undo the visitors’ two goals.',
    shapes:['4-3-3','3-5-2'],featured:{'h:0':'Haikin','h:7':'Evjen','h:8':'Hauge','o:1':'Bastoni'},
    scenes:[
      scene('Before 58′','Inter occupy the final third','A schematic of the opening pressure: Inter push up and Bodø/Glimt protect the centre.','o:9',{'o:9':[25,46],'o:4':[39,77],'o:8':[36,20],'h:5':[33,39],'h:6':[32,51],'h:7':[34,62]}),
      scene('58′','A chance for Hauge','The diagram advances to Hauge’s close-range opening goal.','h:8',{'h:8':[93,53],'o:0':[96,48]}, {action:'restart'}),
      scene('58′','Bodø/Glimt lead','Hauge converts and widens the gap on aggregate.','h:8',{'h:8':[93,53]}, {goal:true}),
      scene('72′','Evjen gets a second chance','Jump to the second goal. Evjen prepares to strike as Inter defend their box.','h:7',{'h:7':[88,64],'o:0':[97,50]}, {action:'restart'}),
      scene('72′','Inter’s task grows','Evjen’s finish makes it 2–0 on the night before Bastoni pulls one back.','h:7',{'h:7':[88,64]}, {goal:true})
    ],sandbox:'block',sources:[['UEFA match report','https://www.uefa.com/uefachampionsleague/news/02a2-2001549ca2d7-108e41a14d0d-1000--champions-league-highlights-and-round-up-atleti-bodo-glimt/'],['UEFA match statistics','https://www.uefa.com/newsfiles/UCL/2026/2047774_TS.pdf']]
  },
  'greece-portugal-2004': {
    title:'Greece vs Portugal',short:'Greece–Portugal',home:'Greece',away:'Portugal',score:'1–0',result:'Greece win Euro 2004',upset:true,
    date:'4 Jul 2004',stage:'European Championship final · Lisbon',theme:'Set-piece delivery',
    description:'Greece defeat the tournament hosts in the final through one decisive corner.',
    tactic:'Greece kept a disciplined defensive shape. The winner came from a rehearsed type of situation: Basinas’s corner gave Charisteas a chance to attack the ball in the air.',
    response:'Portugal had more of the initiative but conceded from one of Greece’s few attacks. Costinha was close to Charisteas and still lost the aerial duel.',
    shapes:['4-3-3','4-2-3-1'],featured:{'h:6':'Basinas','h:9':'Charisteas','o:5':'Costinha'},
    scenes:[
      scene('57′','Basinas sets the corner','The Greek attackers start away from their eventual contact points.','h:6',{'h:6':[99,98],'h:9':[88,56],'o:5':[91,55]}),
      scene('57′','Charisteas attacks the flight','Charisteas gets to the ball above Costinha near the goalmouth.','h:9',{'h:9':[94,55],'o:5':[94,57],'o:0':[98,48]}),
      scene('57′','Greece take the lead','The header proves enough to win the final.','h:9',{'h:9':[94,55]}, {goal:true})
    ],sandbox:'block',sources:[['UEFA set-piece analysis','https://www.uefa.com/european-qualifiers/news/0253-0d8169e8397e-65c2be8d98d2-1000--ten-great-euro-moments-charisteas-s-header/']]
  },
  'iceland-england-2016': {
    title:'Iceland vs England',short:'Iceland–England',home:'Iceland',away:'England',score:'2–1',result:'Iceland advance to the quarter-finals',upset:true,
    date:'27 Jun 2016',stage:'European Championship round of 16 · Nice',theme:'Long throw and far-post run',
    description:'Iceland answer England’s early penalty almost immediately and go on to win.',
    tactic:'Gunnarsson’s long throw found Árnason for a flick-on. Ragnar Sigurdsson attacked beyond the first duel where England had less cover.',
    response:'England conceded the equaliser shortly after taking the lead. Iceland then scored through Sigthórsson and defended their advantage for the rest of the match.',
    shapes:['4-4-2','4-3-3'],featured:{'h:2':'Árnason','h:3':'Ragnar Sigurdsson','h:6':'Gunnarsson','h:10':'Sigthórsson'},
    scenes:[
      scene('6′','Gunnarsson takes the throw','Iceland put two aerial targets at different depths while England face the delivery.','h:6',{'h:6':[84,100],'h:2':[89,66],'h:3':[88,40]}),
      scene('6′','Árnason flicks it on','The first contact sends the ball beyond the near-side cluster.','h:2',{'h:2':[92,64],'h:3':[93,38],'o:2':[92,62]}),
      scene('6′','Sigurdsson attacks the far side','The second runner reaches the flick as the defence turns.','h:3',{'h:3':[95,40]}),
      scene('6′','Iceland level','Ragnar Sigurdsson cancels out Rooney’s penalty.','h:3',{'h:3':[95,40]}, {goal:true})
    ],sandbox:'block',sources:[['UEFA match report','https://www.uefa.com/uefaeuro/history/news/0253-0d8193ba70fb-40c2e7602d67-1000--iceland-into-euro-2016-quarter-finals-after-stunning-england/']]
  },
  'japan-spain-2022': {
    title:'Japan vs Spain',short:'Japan–Spain',home:'Japan',away:'Spain',score:'2–1',result:'Japan win Group E',upset:true,
    date:'1 Dec 2022',stage:'FIFA World Cup group stage · Al Rayyan',theme:'Far-side recovery and cutback',
    description:'Two goals in three minutes after half-time send Japan past Spain and to the top of the group.',
    tactic:'Half-time substitutes Dōan and Mitoma stretched Spain’s defence across the width of the goalmouth. Tanaka attacked the close-range return ball.',
    response:'Spain had led through Morata. Dōan’s ball across carried beyond their back line, and Mitoma’s recovery near the byline created a new angle before Spain could reset.',
    shapes:['3-5-2','4-3-3'],featured:{'h:4':'Mitoma','h:6':'Tanaka','h:9':'Dōan'},
    scenes:[
      scene('51′','Dōan sends it across','Spain’s back line faces the delivery from its left as Mitoma runs in from the far side.','h:9',{'h:9':[83,76],'h:4':[90,23],'h:6':[85,49],'o:3':[88,61]}),
      scene('51′','Mitoma reaches the byline','Mitoma keeps the ball in and redirects it into the goalmouth.','h:4',{'h:4':[99,32],'h:6':[93,51]}),
      scene('51′','Tanaka attacks the return','Tanaka arrives close to goal before the defence can reorganise.','h:6',{'h:6':[96,51]}),
      scene('51′','Japan turn the game around','Tanaka converts and the goal stands after review.','h:6',{'h:6':[96,51]}, {goal:true})
    ],sandbox:'counter',sources:[['FIFA match analysis','https://www.fifa.com/en/articles/world-cup-upsets-japan-spain-2022']]
  },
  'saudi-argentina-2022': {
    title:'Saudi Arabia vs Argentina',short:'Saudi Arabia–Argentina',home:'Saudi Arabia',away:'Argentina',score:'2–1',upset:true,
    date:'22 Nov 2022',stage:'FIFA World Cup group stage · Lusail',theme:'High line and offside trap',
    description:'Saudi Arabia keep Argentina within reach before scoring twice early in the second half.',
    tactic:'Hervé Renard’s side held a high line and repeatedly caught Argentina offside. Al Shehri equalised, then Al Dawsari created enough space to curl in the winner.',
    response:'Argentina led through Messi’s penalty and threatened runs behind. The high line made timing critical, then Saudi Arabia defended their goal under late pressure.',
    shapes:['4-4-1-1','4-3-3'],featured:{'h:0':'Al Owais','h:5':'Al Dawsari','h:10':'Al Shehri','o:9':'Lautaro Martínez','o:10':'Messi'},
    scenes:[
      scene('First half','Hold a high line','The four Saudi defenders stay together near halfway. The run begins from the shoulder.','o:10',{'o:10':[61,61],'o:9':[48,49],'h:1':[48,19],'h:2':[48,37],'h:3':[48,57],'h:4':[48,79]}),
      scene('First half','Argentina time the run','A schematic of the recurring offside problem: the forward moves beyond the line before a through ball can count.','o:10',{'o:10':[57,60],'o:9':[37,49]}),
      scene('53′','Al Dawsari creates a shooting angle','Jump to the winner. Al Dawsari controls at the edge of the area and works around the defender.','h:5',{'h:5':[85,31],'o:3':[86,37],'o:0':[97,50]}, {action:'restart'}),
      scene('53′','Curl into the far side','The shot gives Saudi Arabia the lead they defend to full time.','h:5',{'h:5':[87,34]}, {goal:true})
    ],sandbox:'block',sources:[['FIFA match report','https://www.fifa.com/en/articles/world-cup-qatar-2022-argentina-v-saudi-arabia-match-report-review-first-game-group-e-result'],['FIFA tactical recap','https://www.fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026/articles/saudi-arabia-four-unforgettable-matches']]
  }
};
