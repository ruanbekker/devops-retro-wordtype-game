const API_BASE = "http://192.168.0.50:8000";

let sentences = [
  "kubectl get pods",
  "terraform apply",
  "docker compose up",
  "helm install nginx",
  "aws s3 ls",
  "git push origin main",
  "kubectl describe node",
  "terraform plan"
];

let currentSentence = "";
let score = 0;
let time = 30;
let timer;
let isGameRunning = false;

let streak = 0;
let totalTyped = 0;
let correctTyped = 0;

/* SCREEN CONTROL */
function showScreen(id) {
  document.getElementById("start-screen").classList.add("hidden");
  document.getElementById("game-screen").classList.add("hidden");
  document.getElementById("results-screen").classList.add("hidden");

  document.getElementById(id).classList.remove("hidden");
}

/* START GAME */
function startGame() {
  let name = document.getElementById("name").value;

  if (!name) {
    alert("Enter your name first!");
    return;
  }

  showScreen("game-screen");

  score = 0;
  time = 30;
  streak = 0;
  totalTyped = 0;
  correctTyped = 0;
  isGameRunning = true;

  updateUI();

  let input = document.getElementById("input");
  input.value = "";
  input.disabled = false;
  input.focus();

  nextSentence();

  timer = setInterval(() => {
    time--;
    updateUI();

    if (time <= 0) {
      endGame();
    }
  }, 1000);

  // force focus (important)
  setTimeout(() => {
    input.focus();
  }, 50);
}

/* UPDATE UI */
function updateUI() {
  document.getElementById("score").innerText = score;
  document.getElementById("time").innerText = time;
  document.getElementById("streak").innerText = streak;
}

/* NEXT SENTENCE */
function nextSentence() {
  currentSentence = sentences[Math.floor(Math.random() * sentences.length)];
  document.getElementById("input").value = "";
  renderSentence("");
}

/* RENDER TYPING */
function renderSentence(input) {
  let display = "";

  for (let i = 0; i < currentSentence.length; i++) {
    if (i < input.length) {
      if (input[i] === currentSentence[i]) {
        display += `<span style="color:green">${currentSentence[i]}</span>`;
        correctTyped++;
      } else {
        display += `<span style="color:red">${currentSentence[i]}</span>`;
      }
      totalTyped++;
    } else {
      display += currentSentence[i];
    }
  }

  document.getElementById("sentence").innerHTML = display;
}

/* TYPING */
function checkTyping() {
  if (!isGameRunning) return;

  let input = document.getElementById("input").value;

  renderSentence(input);

  if (input === currentSentence) {
    streak++;

    let multiplier = 1 + (streak * 0.1);
    score += Math.floor(multiplier);

    document.getElementById("score").classList.add("pop");
    setTimeout(() => {
      document.getElementById("score").classList.remove("pop");
    }, 200);

    nextSentence();
    updateUI();
  }
}

/* RANK SYSTEM */
function getRank(score) {
  if (score < 10) return ["Bronze", "rank-bronze"];
  if (score < 20) return ["Silver", "rank-silver"];
  if (score < 30) return ["Gold", "rank-gold"];
  return ["Elite", "rank-elite"];
}

/* END GAME */
function endGame() {
  isGameRunning = false;
  clearInterval(timer);

  let name = document.getElementById("name").value;

  let accuracy = totalTyped > 0
    ? Math.round((correctTyped / totalTyped) * 100)
    : 0;

  let wpm = Math.round(score * 2);

  let [rank, rankClass] = getRank(score);

  fetch(`${API_BASE}/score`, {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({name, score})
  })
  .then(() => {
    document.getElementById("final-score").innerHTML = `
      Score: ${score}<br>
      WPM: ${wpm}<br>
      Accuracy: ${accuracy}%<br>
      Streak: ${streak}
    `;

    document.getElementById("rank").innerHTML = `
      Rank: <span class="${rankClass}">${rank}</span>
    `;

    loadLeaderboard(name);

    showScreen("results-screen");
  });
}

/* LEADERBOARD */
function loadLeaderboard(currentPlayer) {
  fetch(`${API_BASE}/leaderboard`)
    .then(res => res.json())
    .then(data => {
      let html = data.map((row, i) => {
        let highlight = row[0] === currentPlayer ? "style='background:yellow'" : "";
        return `<p ${highlight}>#${i+1} ${row[2]} ${row[0]} - ${row[1]}</p>`;
      }).join("");

      document.getElementById("leaderboard").innerHTML = html;
    });

  fetch(`${API_BASE}/leaderboard/daily`)
    .then(res => res.json())
    .then(data => {
      let html = data.map((row, i) => {
        let highlight = row[0] === currentPlayer ? "style='background:yellow'" : "";
        return `<p ${highlight}>#${i+1} ${row[2]} ${row[0]} - ${row[1]}</p>`;
      }).join("");

      document.getElementById("leaderboard-daily").innerHTML = html;
    });
}

/* HELPERS */
function handleNameEnter(e) {
  if (e.key === "Enter") {
    startGame();
  }
}



/* BACK */
function goToStart() {
  showScreen("start-screen");
  setTimeout(() => {
    document.getElementById("name").focus();
  }, 50);
}
