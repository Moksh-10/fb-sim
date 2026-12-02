const teamOf = (id) => id[0] === 'h' ? 'h' : 'o';
// Coordinates use percentages of a 105 m by 68 m pitch.
export const formations = {
    '4-3-3': {
        rows: [[23, 'LB CB CB RB'], [47, 'LCM DM RCM'], [71, 'LW ST RW']],
        description: 'Two wide forwards stretch the back line while three midfielders create passing triangles.',
        note: 'The holding midfielder offers a route out when the wide forward is marked.'
    },
    '4-4-1': {
        rows: [[21, 'LB CB CB RB'], [42, 'LM CM CM RM'], [66, 'ST']],
        description: 'Rehearse a ten-player recovery shape with two lines of four and one forward.',
        note: 'Keep the far-side midfielder tucked in. One forward has to screen both center-backs.'
    },
    '4-4-1-1': {
        rows: [[23, 'LB CB CB RB'], [44, 'LM CM CM RM'], [60, 'SS'], [75, 'ST']],
        description: 'Two banks of four support a striker with a second forward operating between the lines.',
        note: 'Look for the second striker dropping into a pocket before the wide midfielder goes forward.'
    },
    '4-2-1-2-1': {
        rows: [[22, 'LB CB CB RB'], [41, 'LDM RDM'], [54, 'AM'], [66, 'LAM RAM'], [79, 'ST']],
        description: 'Two deeper midfielders support three narrow creators behind a central striker.',
        note: 'The narrow attacking midfielders leave a lane for a fullback to overlap.'
    },
    '4-2-3-1': {
        rows: [[23, 'LB CB CB RB'], [41, 'LDM RDM'], [64, 'LW AM RW'], [79, 'ST']],
        description: 'A double pivot protects the center while a line of three supports the striker.',
        note: 'One pivot can offer for the ball while the other protects against a turnover.'
    },
    '3-5-2': {
        rows: [[23, 'LCB CB RCB'], [47, 'LWB LCM DM RCM RWB'], [73, 'LS RS']],
        description: 'Three center-backs free up two wing-backs to supply width around a central midfield three.',
        note: 'The wing-back on the ball side pushes on as the outside center-back offers cover.'
    }
};
export const styles = {
    duel: {
        title: 'Attack and response', icon: '⇄', shape: '4-2-3-1', pressure: 40, width: 65,
        description: 'Study two possessions back to back. Your team builds through midfield, then the opponent tests your low block.',
        phases: [
            ['Set the lanes', 'Your team prepares to build out.'],
            ['Find the pivot', 'The pivot draws a defender away from the forward lanes.'],
            ['Receive on the flank', 'The wide player becomes a forward option.'],
            ['Finish the home move', 'Inspect the chance and the pass that set it up.'],
            ['Start the opposition move', 'A fresh possession begins with the opponent against your low block.'],
            ['Find the front two', 'The opponent plays forward as your defensive line adjusts.'],
            ['Combine in the final third', 'The front two exchange passes inside your defensive third.'],
            ['Finish the away move', 'Compare the opposition chance against your earlier shot.']
        ]
    },
    gegenpress: {
        title: 'Gegenpressing', icon: 'ϟ', shape: '4-3-3', pressure: 55, width: 60,
        description: 'Win the ball back immediately after losing it. Close the exits together and attack before the opposition resets.',
        phases: [
            ['Lose possession', 'The opponent collects a loose ball. The nearest forward closes in while teammates take away short options.'],
            ['Close the exits', 'The press converges. Tighten team width to bring supporting players closer to the ball.'],
            ['Play after the press', 'A successful regain opens an early outlet. A missed press gives the opponent room to escape.'],
            ['Finish the sequence', 'Look at the space between your players and how much room the ball carrier has.']
        ],
        route: ['o:4', 'o:4', 'h:9', 'h:10'],
        moves: [0, .75, .55, .15], advance: [0, 3, 8, 13]
    },
    tiki: {
        title: 'Tiki-taka', icon: '△', shape: '4-3-3', pressure: 45, width: 66,
        description: 'Use short passes and supporting angles to move the opposition and open a lane through midfield.',
        phases: [
            ['Build a triangle', 'The center-back starts with two midfield outlets. Look at the angles between the three players.'],
            ['Draw the pressure', 'The first midfield pass invites an opponent forward and creates space behind them.'],
            ['Find the third player', 'A supporting midfielder receives on a different line. More pressure can close the passing lane.'],
            ['Break a line', 'The forward checks toward the ball to make the next short pass available.']
        ],
        route: ['h:3', 'h:6', 'h:8', 'h:9'],
        moves: [0, .16, .2, .11], advance: [0, 3, 6, 9]
    },
    counter: {
        title: 'Counterattack', icon: '»', shape: '4-4-1-1', pressure: 50, width: 72,
        description: 'Attack the space behind an advanced opponent with an early forward pass or a run into a channel.',
        phases: [
            ['Recover deep', 'A center-back has the ball as the opponent commits players ahead of it.'],
            ['Find the outlet', 'The first pass looks for a midfielder facing upfield.'],
            ['Release the runner', 'A longer pass tests the space behind the opponent’s advanced line.'],
            ['Support the break', 'The wide runner can carry into space or switch the ball to the other flank.']
        ],
        route: ['h:3', 'h:6', 'h:7', 'h:8'],
        moves: [0, .05, .06, .03], advance: [0, 4, 13, 23]
    },
    block: {
        title: 'Low block', icon: '▰', shape: '4-4-1-1', pressure: 35, width: 38,
        description: 'Defend deep with compact lines, protect central space, and make the opponent play around the block.',
        phases: [
            ['Protect the middle', 'Two lines settle close to their own box and leave the opponent room outside.'],
            ['Shift together', 'The ball moves wide. The block slides to that side while the far side tucks in.'],
            ['Deny the return pass', 'The next pass heads back toward the center. Drag a midfielder into the lane to try cutting it out.'],
            ['Reset the block', 'As play switches sides, the defense shifts across and keeps numbers between the ball and goal.']
        ],
        route: ['o:7', 'o:5', 'o:8', 'o:10'],
        moves: [0, .25, .24, .22], advance: [-8, -9, -8, -8]
    },
    positional: {
        title: 'Positional play', icon: '⊞', shape: '4-2-3-1', pressure: 50, width: 77,
        description: 'Occupy different lanes and depths to stretch the defense and create a free player between the lines.',
        phases: [
            ['Set the lanes', 'Wide players hold the touchlines while the pivots make themselves available from the back.'],
            ['Attract a midfielder', 'The pivot receives and draws pressure away from the attacking midfielder.'],
            ['Find the free player', 'A wide player receives between lines if the passing lane stays open.'],
            ['Find the striker', 'The striker can move toward the ball once the defense has shifted to the flank.']
        ],
        route: ['h:3', 'h:5', 'h:7', 'h:10'],
        moves: [0, .08, .13, .04], advance: [0, 4, 8, 10]
    }
};
export function makeFormation(key) {
    const entry = formations[key];
    const forwardCount = entry.rows[entry.rows.length - 1][1].split(' ').length;
    const base = places(entry.rows);
    const slots = entry.rows[0][1].split(' ').length;
    return {
        title: key.replaceAll('-', '–'), shape: key, pressure: 45, width: 60,
        description: entry.description,
        phases: [
            ['Set the shape', 'See how the lines are spaced at kickoff. Move a player to try a different passing angle.'],
            ['Play out from the back', 'The goalkeeper finds a defender as the opposition moves up.'],
            ['Connect through midfield', entry.note],
            ['Find the forward', 'Try raising opponent pressure or adjusting the starting positions to change the outcome.']
        ],
        route: ['h:0', 'h:2', `h:${slots + 1}`, `h:${base.length - Math.ceil(forwardCount / 2)}`],
        moves: [0, .06, .1, .07], advance: [0, 3, 7, 11]
    };
}
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const mix = (a, b, t) => a + (b - a) * t;
const meterDistance = (a, b) => Math.hypot((a.x - b.x) * 1.05, (a.y - b.y) * .68);
const awayRows = [[23, 'LB CB CB RB'], [45, 'LM CM CM RM'], [68, 'CF ST']];
function places(rows) {
    return [{ role: 'GK', x: 10, y: 50 }, ...rows.flatMap(([x, names]) => {
            const roles = names.split(' ');
            const spread = roles.length >= 4 ? 70 : roles.length === 3 ? 60 : 29;
            return roles.map((role, i) => ({ role, x, y: roles.length === 1 ? 50 : 50 + spread * (i / (roles.length - 1) - .5) }));
        })];
}
export function buildReplay(preset, style, pressure, width, edits = {}) {
    if (style === 'duel') {
        const attack = buildReplay(styles.positional, 'positional', pressure, width, edits);
        const response = buildReplay({ ...styles.block, shape: preset.shape, route: ['o:5', 'o:9', 'o:10', 'o:9'] }, 'block', pressure, width, edits);
        const holder = attack.routes[attack.routes.length - 1].receiver;
        const receiver = response.routes[0].holder;
        const from = attack.steps[attack.steps.length - 1][teamOf(holder)][Number(holder.slice(2))];
        const end = response.steps[0][teamOf(receiver)][Number(receiver.slice(2))];
        const restart = { action: 'restart', holder, receiver, intended: receiver, from, end, cutoff: 1, result: '' };
        return {
            steps: [...attack.steps, ...response.steps],
            routes: [...attack.routes, restart, ...response.routes],
            shotsAt: [attack.routes.length, attack.routes.length + response.routes.length + 1]
        };
    }
    const home = places(formations[preset.shape].rows);
    const away = places(awayRows);
    if (!preset.route || !preset.moves || !preset.advance)
        throw Error('Missing replay coordinates');
    const { route, moves, advance } = preset;
    const player = (id) => {
        const team = teamOf(id);
        const spot = (team === 'h' ? home : away)[Number(id.slice(2))];
        return team === 'h' ? { x: spot.x, y: spot.y } : { x: 100 - spot.x, y: spot.y };
    };
    const p = pressure / 100;
    const trigger = style === 'gegenpress' ? { x: 64, y: 44 } : null;
    const steps = route.map((id, phase) => {
        const target = trigger ?? player(id);
        const homePlayers = home.map((base, i) => {
            const extra = edits[`h:${i}`] ?? [0, 0];
            const x = base.x + extra[0];
            const y = 50 + (base.y - 50) * (.55 + width * .008) + extra[1];
            if (!i)
                return { ...base, x: clamp(x + advance[phase] * .16, 6, 94), y: clamp(y, 8, 92) };
            const closeness = clamp(1 - meterDistance({ x, y }, target) / 61, 0, 1);
            const press = moves[phase] * closeness;
            return { ...base, x: clamp(mix(x + advance[phase], target.x, press), 6, 94), y: clamp(mix(y, target.y, press), 8, 92) };
        });
        const awayPlayers = away.map((base, i) => {
            const extra = edits[`o:${i}`] ?? [0, 0];
            let x = 100 - base.x + extra[0];
            let y = base.y + extra[1];
            if (i && style === 'block')
                x -= 19;
            if (i && style === 'counter')
                x -= 11;
            if (i && id === 'o:' + i && trigger) {
                x = trigger.x + phase * 2 + extra[0];
                y = trigger.y + phase * 3 + extra[1];
            }
            else if (i) {
                const pull = p * phase * .16 * clamp(1 - meterDistance({ x, y }, target) / 62, 0, 1);
                x = mix(x - p * 8, target.x, pull);
                y = mix(y, target.y, pull);
            }
            return { ...base, x: clamp(x, 6, 94), y: clamp(y, 8, 92) };
        });
        return { h: homePlayers, o: awayPlayers };
    });
    const routes = [];
    const get = (frame, id) => frame[teamOf(id)][Number(id.slice(2))];
    const nearest = (point, team) => team.reduce((best, spot, i) => {
        const distance = meterDistance(point, spot);
        return distance < best.distance ? { index: i, distance } : best;
    }, { index: 0, distance: Infinity });
    let holder = route[0];
    let result = '';
    for (let phase = 1; phase < steps.length; phase++) {
        let receiver = route[phase];
        let intended = receiver;
        let action = holder === receiver ? 'carry' : 'pass';
        const from = get(steps[phase - 1], holder);
        let end = get(steps[phase], receiver);
        let cutoff = 1;
        let contact;
        if (result === 'intercepted' || result === 'escaped') {
            receiver = holder;
            intended = holder;
            action = 'carry';
            end = get(steps[phase], holder);
        }
        else if (style === 'gegenpress' && phase === 2) {
            const carrier = get(steps[phase - 1], holder);
            const chaser = nearest(carrier, steps[phase - 1].h);
            const helpers = steps[phase - 1].h.filter(spot => meterDistance(carrier, spot) < 22).length;
            if (chaser.distance < 14 - p * 8 && helpers >= 2) {
                receiver = `h:${chaser.index}`;
                result = 'regained';
                action = 'regain';
            }
            else {
                receiver = 'o:7';
                result = 'escaped';
                action = 'pass';
            }
            intended = receiver;
            end = get(steps[phase], receiver);
        }
        else if (holder !== receiver) {
            const defending = receiver[0] === 'h' ? 'o' : 'h';
            const reach = defending === 'o' ? 1.5 + p * 4 : 2.6;
            for (const fraction of [.24, .37, .5, .63, .76, .89]) {
                const sample = { x: mix(from.x, end.x, fraction), y: mix(from.y, end.y, fraction) };
                const interceptors = steps[phase][defending].map((spot, i) => ({
                    x: mix(steps[phase - 1][defending][i].x, spot.x, fraction),
                    y: mix(steps[phase - 1][defending][i].y, spot.y, fraction)
                }));
                const defender = nearest(sample, interceptors);
                if (defender.distance < reach) {
                    receiver = `${defending}:${defender.index}`;
                    end = get(steps[phase], receiver);
                    cutoff = fraction;
                    contact = interceptors[defender.index];
                    result = 'intercepted';
                    break;
                }
            }
        }
        routes.push({ action, holder, intended, receiver, cutoff, from, end: contact ?? end, result });
        holder = receiver;
    }
    return { steps, routes };
}
export function stateAt(replay, position) {
    const leg = Math.min(Math.floor(position), replay.routes.length - 1);
    const current = replay.steps[leg];
    const next = replay.steps[leg + 1];
    const progress = position - leg;
    const route = replay.routes[leg];
    const interpolate = (team) => current[team].map((spot, i) => ({
        ...spot, x: mix(spot.x, next[team][i].x, progress), y: mix(spot.y, next[team][i].y, progress)
    }));
    const h = interpolate('h');
    const o = interpolate('o');
    const carrier = progress < route.cutoff ? route.holder : route.receiver;
    let ball = {
        x: mix(route.from.x, route.end.x, Math.min(1, progress / route.cutoff)),
        y: mix(route.from.y, route.end.y, Math.min(1, progress / route.cutoff))
    };
    if (route.action === 'restart' || route.holder === route.receiver || progress >= route.cutoff) {
        const spots = carrier[0] === 'h' ? h : o;
        ball = spots[Number(carrier.slice(2))];
    }
    const outfield = h.slice(1).map(spot => spot.y);
    const spread = (Math.max(...outfield) - Math.min(...outfield)) * .68;
    return {
        h, o, ball, carrier, spread, route,
        nearest: Math.min(...o.map(spot => meterDistance(spot, ball))),
        result: progress >= route.cutoff ? route.result : replay.routes[leg - 1]?.result ?? ''
    };
}
