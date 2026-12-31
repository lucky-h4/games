// Sim mode missions: short jobs with a briefing and up to three stars. Each one is only data and a few hooks, and sim.js does the flying.
// g is the game (see `game` in sim.js), m is this attempt's own notes, dt is seconds.
//   start(g, m)  put the plane somewhere          tick(g, m, dt)  every moment, on the ground too     step(g, m, dt)  every moment in the air
//   at(g, m)     where the arrow points           say(g, m)       the line under the arrow            landed / aboard (g, m, stars, port)
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, by = (t, three, two) => t <= three ? 3 : t <= two ? 2 : 1;
/* the low road round Sunny Island, all of it over water */
export const LOW = [[-1500, 6900], [-3300, 4300], [-4500, 1500], [-4300, -1400], [-3000, -3900], [-200, -4900], [2500, -3900], [4300, -1500]];
export const MISSIONS = [
  { id: 'mail', name: 'Island post', plane: 'Propeller', three: 285, two: 390,
    brief: 'The post for Palm Bay is on board. Take off, follow the arrow across the water and land on their runway.',
    goals: ['Land at Palm Bay', 'Do it in under 6:30', 'A good landing in under 4:45'],
    start(g) { g.onRunway(g.PORTS[0]); g.hint('throttle'); }, at: g => g.PORTS[1], say: (g, m) => `Post for Palm Bay, ${mmss(m.t)}`,
    landed(g, m, st, port, how) { if (port !== g.PORTS[1]) { g.toast(`This is ${port.name}. The post is for Palm Bay!`, 3200); return; } g.finish(st > 1 && m.t <= this.three ? 3 : m.t <= this.two ? 2 : 1, `Post delivered in ${mmss(m.t)}. ${how}`); } },
  { id: 'show', name: 'Air display', plane: 'Red Arrow', limit: 150,
    brief: 'The crowd is waiting at Sunny Island and your smoke is on. You have two and a half minutes to show them everything.',
    goals: ['One loop: pull back and keep pulling', 'Two rolls: hold the yoke right over', 'One low, fast pass along the runway'],
    start(g, m) { g.inAir(0, 420, 5200, 0, 185); g.smoke(4); Object.assign(m, { loop: 0, roll: 0, pass: 0, low: 0 }); g.toast('Smoke on! Go!', 1800); }, at: g => ({ ...g.PORTS[0], name: 'The crowd' }),
    say: (g, m) => `Loop ${m.loop ? '✓' : '–'}  Rolls ${Math.min(m.roll, 2)}/2  Low pass ${m.pass ? '✓' : '–'}  ${mmss(Math.max(0, 150 - m.t))}`,
    step(g, m, dt) {
      const { S, B } = g; if (B.event === 'loop') m.loop = 1; if (B.event === 'roll') m.roll++; const [a, b] = g.local(g.PORTS[0], S.x, S.z), low = Math.abs(a) < 110 && Math.abs(b) < 1400 && S.y < 115 && B.ias > 140; m.low = low ? m.low + dt : 0; if (m.low > 2.5 && !m.pass) { m.pass = 1; g.snd.win(); g.toast('What a pass! The crowd is cheering', 2000); }
      const n = m.loop + (m.roll > 1) + m.pass; if (n === 3 && !m.end) m.end = m.t + 1.6; if (m.end && m.t > m.end || m.t > this.limit) g.finish(n, n === 3 ? `The whole display in ${mmss(m.t)}. The crowd went wild!` : `Time’s up. ${[['a loop', m.loop], ['two rolls', m.roll > 1], ['a low pass', m.pass]].filter(q => !q[1]).map(q => q[0]).join(' and ')} still to show them.`);
    } },
  { id: 'low', name: 'Under the radar', plane: 'F-117', gates: 1,
    brief: 'Radar can only see you above 500 feet. Fly the stealth jet through eight gates, low over the sea, without being spotted.',
    goals: ['Get to the end', 'At least 6 gates, spotted once at most', 'All 8 gates and never spotted'],
    start(g, m) { const [x, z] = LOW[0], [u, v] = LOW[1], yaw = Math.atan2(x - u, z - v); g.inAir(x + Math.sin(yaw) * 1500, 90, z + Math.cos(yaw) * 1500, yaw, 170); LOW.forEach(([a, b], i) => { const p = LOW[i - 1] || [x + Math.sin(yaw), z + Math.cos(yaw)], n = LOW[i + 1] || [2 * a - p[0], 2 * b - p[1]]; g.gate(a, 84, b, Math.atan2(p[0] - n[0], p[1] - n[1]), 78); }); Object.assign(m, { seen: 0, eye: 0 }); g.toast('Stay below 500 feet', 2400); },
    say: (g, m) => m.eye > .05 ? `RADAR ${'■'.repeat(Math.ceil(m.eye * 5))}${'□'.repeat(5 - Math.ceil(m.eye * 5))}  GET LOWER!` : `Hidden. Spotted ${m.seen} ${m.seen === 1 ? 'time' : 'times'}`, hot: (g, m) => m.eye > .05,
    step(g, m, dt) { const up = g.S.y > 152; if (up && m.eye < .05) g.beep(); m.eye = Math.max(0, Math.min(1, m.eye + (up ? dt / 4 : -dt / 2))); if (m.eye >= 1) { m.seen++; m.eye = 0; g.snd.no(); g.toast('SPOTTED! They saw you on radar', 2000); } if (g.goal >= 8) g.finish(g.hits === 8 && !m.seen ? 3 : g.hits >= 6 && m.seen < 2 ? 2 : 1, `${g.hits} of 8 gates, ${m.seen ? `spotted ${m.seen === 1 ? 'once' : m.seen + ' times'}` : 'and nobody knew you were there'}.`); } },
  { id: 'trap', name: 'Home before dark', plane: 'F-14', time: 'Sunset', gates: 1,
    brief: 'The sun is going down. Launch from the ship, follow the gates once round, and catch a wire before dark.',
    goals: ['Land back on the ship', 'No more than two gates missed', 'Every gate, and catch a wire first time'],
    start(g, m) { m.bolt = 0; g.onCat(); for (let i = 0; i < 8; i++) g.gate(0, 0, 0, 0, i < 5 ? 125 : [52, 44, 36][i - 5]); this.move(g); g.toast('Throttle all the way up to launch!', 3600); },
    move(g) { const s = g.ship, H = Math.PI / 2; [[0, -1700, 150, 0], [-1500, -3300, 210, 1], [-3000, -1200, 230, 2], [-3000, 2300, 230, 2], [-1650, 4500, 215, 3]].forEach(([a, b, y, k], i) => { const o = g.gates[i], [x, z] = g.fromShip(a / 1.1, b / 1.1); o.position.set(x, y, z); o.rotation.y = s.a + k * H; }); [2900, 1850, 900].forEach((d, i) => { const o = g.gates[5 + i], [x, z] = g.slot(0, d); o.position.set(x, g.shipY(d), z); o.rotation.y = s.a + g.STRIP; }); },
    at: g => ({ x: g.ship.x, z: g.ship.z, name: 'Ship' }), say: (g, m) => g.goal > 4 && !g.S.ground ? `${g.S.gear ? '' : 'GEAR  '}${g.S.flaps ? '' : 'FLAPS  '}${g.S.hook ? '' : 'HOOK  '}${g.S.gear && g.S.flaps && g.S.hook ? 'Ready to land' : 'down!'}` : 'Once round, then land', hot: g => g.goal > 4 && !g.S.ground && !(g.S.gear && g.S.flaps && g.S.hook),
    tick(g, m) { const on = g.S.deck && !g.S.cat && !g.S.trap && !g.S.landed && g.B.v > 30; if (on && !m.on) m.bolt++; m.on = on; },
    aboard(g, m, st, how) { const miss = 8 - g.hits; g.finish(!miss && !m.bolt ? 3 : miss < 3 ? 2 : 1, `${how} ${miss ? `${miss} ${miss === 1 ? 'gate' : 'gates'} missed.` : 'Every gate, too.'}`); } },
  { id: 'escort', name: 'Silent airliner', plane: 'Typhoon', three: 150, two: 220,
    brief: 'SCRAMBLE! An airliner has stopped answering its radio. Catch it up, fly beside it and make sure everyone is all right.',
    goals: ['Fly beside it for five seconds', 'Do it in under 3:40', 'Do it in under 2:30'],
    start(g, m) { g.onRunway(g.PORTS[0]); m.a = Math.PI; m.near = 0; m.rock = 0; this.fly(g, m, 0); g.toast('Scramble! Throttle up, past MIL', 2600); },
    fly(g, m, dt) { const R = 24000, v = 185; m.a += v / R * dt; m.f = { x: R + Math.cos(m.a) * R, y: 4000, z: -6500 + Math.sin(m.a) * R, yaw: Math.PI - m.a, v, bank: -.07 + (m.rock ? Math.sin(m.rock * 5) * .5 : 0) }; g.airliner(m.f); }, at: (g, m) => ({ x: m.f.x, z: m.f.z, name: `Airliner, ${g.S.y < m.f.y - 120 ? 'climb' : g.S.y > m.f.y + 120 ? 'go down' : 'same height'}` }),
    say: (g, m) => m.rock ? 'They’re waving back!' : m.near ? `Hold it there ${'■'.repeat(Math.ceil(m.near))}${'□'.repeat(5 - Math.ceil(m.near))}` : `Airliner not answering, ${mmss(m.t)}`,
    tick(g, m, dt) { this.fly(g, m, dt); if (m.rock && (m.rock += dt) > 3.2) g.finish(by(m.done, this.three, this.two), `You reached them in ${mmss(m.done)}. Their radio had broken. They rocked their wings to say thank you.`); },
    step(g, m, dt) {
      const { S, B } = g, f = m.f, d = Math.hypot(f.x - S.x, f.y - S.y, f.z - S.z), c = Math.cos(f.yaw), q = Math.sin(f.yaw), dx = f.x - S.x, dz = f.z - S.z, ahead = -dx * q - dz * c;
      if (d < 5000) { if (!m.said) { m.said = 1; g.toast('Nearly there. The autothrottle is matching their speed. Steer up beside them', 3200); } const go = f.v + (d < 500 ? Math.max(-32, Math.min(45, ahead * .12)) : Math.min(200, d * .06)); B.v += (go - B.v) * (1 - Math.exp(-dt * (d < 1200 ? 1.2 : .5))); S.thr += (B.hold(g.P, S, B.v) - S.thr) * Math.min(1, dt * 2); g.syncUI(); }
      if (!m.rock) { m.near = d < 210 ? m.near + dt : Math.max(0, m.near - dt * .5); if (m.near >= 5) { m.done = m.t; m.rock = .01; m.near = 5; g.snd.win(); } }
    } },
  { id: 'mach', name: 'Mach 2 before lunch', plane: 'Concorde', three: 190, two: 270,
    brief: 'A hundred passengers, all out over the sea. Light the afterburners, climb as you speed up, and take them to Mach 2.',
    goals: ['Reach Mach 2', 'Do it in under 4:30', 'Do it in under 3:10'],
    start(g) { g.inAir(0, 9000, 70000, 0, 278); g.toast('Push past MIL, and climb!', 3000); }, at: () => null, say: (g, m) => `Mach ${g.B.M.toFixed(2)} of 2.00, ${mmss(m.t)}`,
    step(g, m) { if (g.B.M >= 2) g.finish(by(m.t, this.three, this.two), `Mach 2 in ${mmss(m.t)}, at ${(Math.round(g.S.y * 3.28084 / 1000) * 1000).toLocaleString('en-GB')} feet. Lunch is served!`); } },
];
