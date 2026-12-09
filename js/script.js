const canvas = document.querySelector("#jogo-canvas");
const context = canvas.getContext("2d");
const scoreDisplay = document.querySelector("#pontos");
const starsDisplay = document.querySelector("#estrelas");
const recordDisplay = document.querySelector("#recorde");
const startButton = document.querySelector("#comecar");
const startScreen = document.querySelector("#tela-inicial");
const screenCallout = document.querySelector("#chamada-tela");
const screenTitle = document.querySelector("#titulo-tela");
const screenText = document.querySelector("#texto-tela");

const jumpDuration = 0.78;
const slideDuration = 0.68;
const obstacles = [];
const stars = [];
let canvasWidth = 0;
let canvasHeight = 0;
let running = false;
let lane = 1;
let jumpTime = 0;
let slideTime = 0;
let elapsed = 0;
let distance = 0;
let score = 0;
let starCount = 0;
let bestScore = 0;
let spawnTimer = 0;
let roadOffset = 0;
let lastFrame = 0;

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  const pixelRatio = window.devicePixelRatio || 1;
  canvasWidth = bounds.width;
  canvasHeight = bounds.height;
  canvas.width = Math.round(canvasWidth * pixelRatio);
  canvas.height = Math.round(canvasHeight * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  drawScene();
}

function roadAt(depth) {
  const horizon = canvasHeight * 0.19;
  const ground = canvasHeight * 0.94;
  const progress = Math.max(0, Math.min(1, depth));
  const roadWidth = canvasWidth * (0.36 + progress * 0.58);

  return {
    y: horizon + (ground - horizon) * progress,
    left: (canvasWidth - roadWidth) / 2,
    width: roadWidth,
  };
}

function laneCenter(laneIndex, depth) {
  const road = roadAt(depth);
  return road.left + road.width * (laneIndex + 0.5) / 3;
}

function updateScore() {
  score = Math.floor(distance / 8) + starCount * 50;
  scoreDisplay.textContent = String(score);
  starsDisplay.textContent = String(starCount);
  recordDisplay.textContent = String(Math.max(bestScore, score));
}

function showGameOver() {
  running = false;
  bestScore = Math.max(bestScore, score);
  recordDisplay.textContent = String(bestScore);
  screenCallout.textContent = "FIM DE JOGO";
  screenTitle.textContent = "Boa corrida!";
  screenText.textContent = `Você fez ${score} pontos e pegou ${starCount} ${starCount === 1 ? "estrela" : "estrelas"}. Quer tentar de novo?`;
  startButton.textContent = "Correr de novo";
  startScreen.hidden = false;
}

function startGame() {
  obstacles.length = 0;
  stars.length = 0;
  lane = 1;
  jumpTime = 0;
  slideTime = 0;
  elapsed = 0;
  distance = 0;
  score = 0;
  starCount = 0;
  spawnTimer = 0;
  roadOffset = 0;
  lastFrame = 0;
  running = true;
  startScreen.hidden = true;
  updateScore();
  requestAnimationFrame(gameLoop);
}

function performAction(action) {
  if (!running) {
    return;
  }

  if (action === "esquerda") {
    lane = Math.max(0, lane - 1);
  } else if (action === "direita") {
    lane = Math.min(2, lane + 1);
  } else if (action === "salto" && jumpTime === 0 && slideTime === 0) {
    jumpTime = jumpDuration;
  } else if (action === "deslize" && slideTime === 0 && jumpTime === 0) {
    slideTime = slideDuration;
  }
}

function spawnObjects() {
  const objectLane = Math.floor(Math.random() * 3);

  if (Math.random() < 0.35) {
    for (let index = 0; index < 3; index += 1) {
      stars.push({ lane: objectLane, depth: -index * 0.12 });
    }
    return;
  }

  const kinds = ["crate", "barrier", "sign"];
  obstacles.push({
    lane: objectLane,
    depth: 0,
    kind: kinds[Math.floor(Math.random() * kinds.length)],
  });
}

function updateGame(delta) {
  elapsed += delta;
  distance += delta * (190 + Math.min(elapsed * 5, 120));
  roadOffset = (roadOffset + delta * (0.35 + elapsed * 0.006)) % 1;
  spawnTimer += delta;
  jumpTime = Math.max(0, jumpTime - delta);
  slideTime = Math.max(0, slideTime - delta);

  const spawnInterval = Math.max(0.62, 1.18 - elapsed * 0.009);
  if (spawnTimer >= spawnInterval) {
    spawnTimer -= spawnInterval;
    spawnObjects();
  }

  const objectSpeed = delta * (0.42 + Math.min(elapsed * 0.003, 0.18));
  for (const obstacle of obstacles) {
    obstacle.depth += objectSpeed;
  }
  for (const star of stars) {
    star.depth += objectSpeed;
  }

  for (let index = stars.length - 1; index >= 0; index -= 1) {
    const star = stars[index];
    if (star.lane === lane && star.depth >= 0.82 && star.depth <= 0.98) {
      starCount += 1;
      stars.splice(index, 1);
    } else if (star.depth > 1.08) {
      stars.splice(index, 1);
    }
  }

  for (const obstacle of obstacles) {
    if (obstacle.lane !== lane || obstacle.depth < 0.86 || obstacle.depth > 0.96) {
      continue;
    }

    const cleared = obstacle.kind === "barrier"
      ? jumpTime > 0.12
      : obstacle.kind === "sign"
        ? slideTime > 0.12
        : false;

    if (!cleared) {
      updateScore();
      showGameOver();
      return;
    }
  }

  for (let index = obstacles.length - 1; index >= 0; index -= 1) {
    if (obstacles[index].depth > 1.08) {
      obstacles.splice(index, 1);
    }
  }

  updateScore();
}

function drawCity() {
  const horizon = canvasHeight * 0.19;
  const buildingColors = ["#202448", "#252849", "#1d2345", "#29264d"];

  for (let side = 0; side < 2; side += 1) {
    for (let index = 0; index < 7; index += 1) {
      const width = canvasWidth * (0.035 + (index % 3) * 0.012);
      const height = canvasHeight * (0.12 + ((index * 7) % 13) / 100);
      const offset = index * canvasWidth * 0.065;
      const x = side === 0 ? offset : canvasWidth - offset - width;
      const y = horizon - height;

      context.fillStyle = buildingColors[index % buildingColors.length];
      context.fillRect(x, y, width, height);
      context.fillStyle = "rgb(117 241 222 / 25%)";
      for (let row = 0; row < 3; row += 1) {
        context.fillRect(x + width * 0.24, y + 9 + row * 12, 3, 5);
        context.fillRect(x + width * 0.62, y + 9 + row * 12, 3, 5);
      }
    }
  }
}

function drawRoad() {
  const top = roadAt(0);
  const bottom = roadAt(1);
  const horizon = canvasHeight * 0.19;

  const sky = context.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, "#19183d");
  sky.addColorStop(1, "#45406f");
  context.fillStyle = sky;
  context.fillRect(0, 0, canvasWidth, canvasHeight);
  drawCity();

  context.beginPath();
  context.moveTo(top.left, top.y);
  context.lineTo(top.left + top.width, top.y);
  context.lineTo(bottom.left + bottom.width, bottom.y);
  context.lineTo(bottom.left, bottom.y);
  context.closePath();
  const asphalt = context.createLinearGradient(0, horizon, 0, bottom.y);
  asphalt.addColorStop(0, "#343754");
  asphalt.addColorStop(1, "#171b31");
  context.fillStyle = asphalt;
  context.fill();

  context.strokeStyle = "#75f1de";
  context.shadowColor = "#75f1de";
  context.shadowBlur = 12;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(top.left, top.y);
  context.lineTo(bottom.left, bottom.y);
  context.moveTo(top.left + top.width, top.y);
  context.lineTo(bottom.left + bottom.width, bottom.y);
  context.stroke();
  context.shadowBlur = 0;

  for (let index = 0; index < 2; index += 1) {
    for (let segment = 0; segment < 12; segment += 1) {
      const depth = ((segment / 12) + roadOffset) % 1;
      const nextDepth = Math.min(1, depth + 0.035);
      const start = roadAt(depth);
      const end = roadAt(nextDepth);
      const fraction = (index + 1) / 3;

      context.strokeStyle = `rgba(208, 219, 255, ${0.22 + depth * 0.42})`;
      context.lineWidth = 1 + depth * 2;
      context.beginPath();
      context.moveTo(start.left + start.width * fraction, start.y);
      context.lineTo(end.left + end.width * fraction, end.y);
      context.stroke();
    }
  }
}

function drawStar(star) {
  if (star.depth < 0 || star.depth > 1.04) {
    return;
  }

  const x = laneCenter(star.lane, star.depth);
  const road = roadAt(star.depth);
  const radius = 4 + star.depth * 9;
  const y = road.y - radius * 2;

  context.fillStyle = "#ffda69";
  context.shadowColor = "#ffbf3f";
  context.shadowBlur = 15;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;
  context.fillStyle = "#fff4c4";
  context.beginPath();
  context.arc(x - radius * 0.25, y - radius * 0.25, radius * 0.3, 0, Math.PI * 2);
  context.fill();
}

function drawObstacle(obstacle) {
  if (obstacle.depth < 0 || obstacle.depth > 1.04) {
    return;
  }

  const road = roadAt(obstacle.depth);
  const x = laneCenter(obstacle.lane, obstacle.depth);
  const scale = 0.28 + obstacle.depth * 0.82;
  const width = road.width * 0.2 * scale;
  const height = 48 * scale;
  const base = road.y;

  context.save();
  context.shadowBlur = 12 * scale;

  if (obstacle.kind === "crate") {
    context.shadowColor = "#ff648c";
    context.fillStyle = "#df537e";
    context.fillRect(x - width / 2, base - height, width, height);
    context.fillStyle = "#ff91aa";
    context.beginPath();
    context.moveTo(x - width / 2, base - height);
    context.lineTo(x - width * 0.25, base - height - height * 0.2);
    context.lineTo(x + width * 0.75, base - height - height * 0.2);
    context.lineTo(x + width / 2, base - height);
    context.closePath();
    context.fill();
    context.strokeStyle = "#ffd1dc";
    context.lineWidth = 2 * scale;
    context.beginPath();
    context.moveTo(x - width * 0.25, base - height * 0.72);
    context.lineTo(x + width * 0.25, base - height * 0.28);
    context.moveTo(x + width * 0.25, base - height * 0.72);
    context.lineTo(x - width * 0.25, base - height * 0.28);
    context.stroke();
  } else if (obstacle.kind === "barrier") {
    context.shadowColor = "#ffcb59";
    context.fillStyle = "#ffbd4d";
    context.fillRect(x - width / 2, base - height * 0.68, width, height * 0.38);
    context.fillStyle = "#56445a";
    context.fillRect(x - width * 0.38, base - height * 0.3, width * 0.12, height * 0.3);
    context.fillRect(x + width * 0.26, base - height * 0.3, width * 0.12, height * 0.3);
    context.fillStyle = "#fff0a5";
    context.fillRect(x - width * 0.28, base - height * 0.61, width * 0.15, height * 0.13);
    context.fillRect(x + width * 0.12, base - height * 0.61, width * 0.15, height * 0.13);
  } else {
    context.shadowColor = "#65d9ff";
    context.fillStyle = "#56c9ec";
    context.fillRect(x - width / 2, base - height, width, height * 0.24);
    context.fillRect(x - width / 2, base - height * 0.76, width * 0.14, height * 0.76);
    context.fillRect(x + width * 0.36, base - height * 0.76, width * 0.14, height * 0.76);
    context.fillStyle = "#d2f7ff";
    context.fillRect(x - width * 0.28, base - height * 0.94, width * 0.56, height * 0.08);
  }

  context.restore();
}

function drawRunner() {
  const groundY = canvasHeight * 0.85;
  const x = laneCenter(lane, 0.82);
  const lift = jumpTime > 0
    ? Math.sin((jumpTime / jumpDuration) * Math.PI) * canvasHeight * 0.13
    : 0;
  const y = groundY - lift;
  const size = Math.max(0.8, canvasHeight / 450);
  const runningPose = Math.sin(elapsed * 17);

  context.fillStyle = "rgb(0 0 0 / 30%)";
  context.beginPath();
  context.ellipse(x, groundY + 13 * size, 22 * size, 7 * size, 0, 0, Math.PI * 2);
  context.fill();

  if (slideTime > 0) {
    context.fillStyle = "#65e6d3";
    context.beginPath();
    context.ellipse(x, y + 5 * size, 27 * size, 12 * size, -0.12, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#ffd0a6";
    context.beginPath();
    context.arc(x + 18 * size, y, 9 * size, 0, Math.PI * 2);
    context.fill();
    return;
  }

  context.lineCap = "round";
  context.strokeStyle = "#75f1de";
  context.lineWidth = 8 * size;
  context.beginPath();
  context.moveTo(x - 5 * size, y + 29 * size);
  context.lineTo(x - (9 + runningPose * 5) * size, y + 44 * size);
  context.moveTo(x + 5 * size, y + 29 * size);
  context.lineTo(x + (9 - runningPose * 5) * size, y + 44 * size);
  context.stroke();

  context.fillStyle = "#3dc9c4";
  context.beginPath();
  context.roundRect(x - 13 * size, y + 2 * size, 26 * size, 31 * size, 9 * size);
  context.fill();
  context.fillStyle = "#ffd0a6";
  context.beginPath();
  context.arc(x, y - 9 * size, 11 * size, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#25294b";
  context.beginPath();
  context.arc(x + 4 * size, y - 10 * size, 1.5 * size, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = "#ffd0a6";
  context.lineWidth = 6 * size;
  context.beginPath();
  context.moveTo(x - 10 * size, y + 9 * size);
  context.lineTo(x - 18 * size, y + (16 - runningPose * 4) * size);
  context.moveTo(x + 10 * size, y + 9 * size);
  context.lineTo(x + 18 * size, y + (16 + runningPose * 4) * size);
  context.stroke();
}

function drawScene() {
  if (!canvasWidth || !canvasHeight) {
    return;
  }

  context.clearRect(0, 0, canvasWidth, canvasHeight);
  drawRoad();
  for (const star of stars) {
    drawStar(star);
  }
  for (const obstacle of obstacles) {
    drawObstacle(obstacle);
  }
  drawRunner();
}

function gameLoop(timestamp) {
  if (!running) {
    return;
  }

  const delta = lastFrame === 0 ? 0.016 : Math.min((timestamp - lastFrame) / 1000, 0.05);
  lastFrame = timestamp;
  updateGame(delta);
  drawScene();

  if (running) {
    requestAnimationFrame(gameLoop);
  }
}

function handleKeydown(event) {
  const key = event.key.toLowerCase();
  const actions = {
    a: "esquerda",
    arrowleft: "esquerda",
    d: "direita",
    arrowright: "direita",
    w: "salto",
    arrowup: "salto",
    " ": "salto",
    s: "deslize",
    arrowdown: "deslize",
  };
  const action = actions[key];

  if (!action) {
    return;
  }

  event.preventDefault();
  if (!event.repeat) {
    performAction(action);
  }
}

startButton.addEventListener("click", startGame);
window.addEventListener("keydown", handleKeydown);
window.addEventListener("resize", resizeCanvas);
document.querySelectorAll("[data-acao]").forEach((button) => {
  button.addEventListener("click", () => performAction(button.dataset.acao));
});

resizeCanvas();
recordDisplay.textContent = String(bestScore);
