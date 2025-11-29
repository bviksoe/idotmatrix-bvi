// Thanks to ChatGPT and a bit of vibe-coding for this one :)

/* --- CONFIG --- */
const GRID_SIZE = 32;
const NUM_FLAKES = 15;
const DURATION = 1.5 * 60;  // in sec

/* --- DATA STRUCTURES --- */
let flakes = [ ];      // moving flakes: {x, y, vy, drift}
let oldFlakes = [ ];   // previous flake positions
let ground = [ ];      // set of "x,y"
let newOnGround = [ ]; // set of "x,y"

/* --- SCENE MANAGEMENT --- */
const startTime = new Date();

/* --- FLAKE CREATION --- */
function newFlake (maxY = 5) {
  return {
    x: Math.random() * GRID_SIZE,     // floating horizontal position
    y: Math.floor(Math.random() * Math.random() * maxY),
    fy: 0,                            // vertical fractional accumulator
    vy: 5 + Math.random() * 8,        // vertical speed (cells / second)
    drift: 0.2 + Math.random() * 0.8  // wind drift responsiveness
  };
}

function toXY (f) {
  return (Math.floor(f.x)) + ',' + f.y;
}

function spawnFlakes () {
  while (flakes.length < NUM_FLAKES)
    flakes.push(newFlake(32));
  oldFlakes = structuredClone(flakes);
}

/* --- WIND MODEL --- */
let wind = 0;
let gust = 0;
let gustTimer = 0;

function updateWind (dt) {
  // Wind gust decay
  if (gustTimer > 0) {
    gustTimer -= dt;
    if (gustTimer <= 0) 
      gust = 0;
  }

  // Random chance for new gust
  if (gustTimer <= 0 && Math.random() < dt * 0.25) {
    gust = (Math.random() < 0.5 ? -1 : 1) * 2;
    gustTimer = 0.5 + Math.random() * 1.5; // lasts 0.5–2 sec
  }

  // Gentle base wind, occasionally shifts
  if (Math.random() < dt * 0.3) {
    wind = (Math.random() < 0.5) ? 0 : (Math.random() < 0.5 ? -1 : 1);
  }

  return wind + gust;
}

/* --- SIMULATION STEP --- */
let lastTime = performance.now();

let accumulator = 0;
const PHYSICS_DT = 1 / 60;  // fixed physics timestep (seconds)

function physicsStep (dt) {
  const w = updateWind(dt);

  for (let f of flakes) {
    // dt is now fixed => no jumping
    const driftAmount = f.drift * w * dt * 8;
    f.x = (f.x + driftAmount + GRID_SIZE) % GRID_SIZE;

    const cellX = Math.floor(f.x);

    f.fy += f.vy * dt;

    while (f.fy >= 1) {
      f.fy -= 1;

      const newY = f.y + 1;
      const belowBlocked = newY >= GRID_SIZE 
        || ground.includes(cellX + "," + newY);

      if (belowBlocked) {
        if (newY < GRID_SIZE) {
          const leftCell = (cellX - 1 + GRID_SIZE) % GRID_SIZE;
          const rightCell = (cellX + 1) % GRID_SIZE;

          const downLeftFree = !ground.includes(leftCell + "," + newY);
          const downRightFree = !ground.includes(rightCell + "," + newY);

          if (downLeftFree || downRightFree) {
            let chosen =
              downLeftFree && downRightFree
                ? (Math.random() < 0.5 ? leftCell : rightCell)
                : (downLeftFree ? leftCell : rightCell);

            f.x = chosen + 0.5;
            f.y = newY;
            continue;
          }
        }

        ground.push(cellX + "," + f.y);
        newOnGround.push(cellX + "," + f.y);
        Object.assign(f, newFlake(5));
        break;
      }

      f.y = newY;
    }
  }
}

/* --- DRAWING --- */
async function draw () {
  const SPAN_LEN = 15;
  const newPos = flakes.map(toXY);
  for (let i = 0, odd = 0; i < flakes.length; i += SPAN_LEN, odd++) {
    const span = flakes.slice(i, i + SPAN_LEN);
    const clearPos = [ ], drawPos = [ ];
    for (let x = i; x < i + span.length; x++) {
      const oldPos = toXY(oldFlakes[x]);
      if (!ground.includes(oldPos) && !newPos.includes(oldPos))
        clearPos.push(oldPos);
      drawPos.push(newPos[x]);
    }
    await execute('draw-pixels', { coords: clearPos, color: 'black', withoutResponse: true, responseDelay: 0 });
    await execute('draw-pixels', { coords: drawPos, color: (odd % 2) == 0 ? 'white' : 'darkgrey', withoutResponse: true });
  }

  oldFlakes = structuredClone(flakes);

  let duration = 0.08;

  if (newOnGround.length > 0) {
    await execute('draw-pixels', { coords: newOnGround, color: 'lightgray', withoutResponse: true, responseDelay: 0 });
    newOnGround = [ ];
    duration -= 0.01;
  }

  await execute('sleep', { duration });
}

async function loop (t) {
  let dt = (t - lastTime) / 1000;
  lastTime = t;

  // Cap dt (avoid enormous catches)
  if (dt > 0.25) dt = 0.25;

  accumulator += dt;

  while (accumulator >= PHYSICS_DT) {
    physicsStep(PHYSICS_DT);
    accumulator -= PHYSICS_DT;
  }

  await draw();
}

/* --- LOOP --- */
spawnFlakes();

await execute('clear-screen', { color: 'black' });

// Warmup...
for (let i = 0; i < 10; i++)
  await draw();

while (true) {
  if (+new Date() - +startTime > DURATION * 1000)
    break;
  let t = performance.now();
  await loop(t);
}

