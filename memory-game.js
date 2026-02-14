// Game variables
let gameStarted = false;
let gameEnded = false;
let cards = [];
let flippedCards = [];
let matchedPairs = 0;
let tries = 0;
let timerInterval = null;
let elapsedTime = 0;

// Animal emojis (8 pairs)
const animals = ['🐱', '🐶', '🦁', '🐯', '🐼', '🦊', '🐻', '🐘'];

// DOM elements
const gameGrid = document.getElementById('gameGrid');
const startBtn = document.getElementById('startBtn');
const resetBtn = document.getElementById('resetBtn');
const gameStatus = document.getElementById('gameStatus');
const timerDisplay = document.getElementById('timer');
const triesDisplay = document.getElementById('tries');
const matchesDisplay = document.getElementById('matches');
const leaderboardList = document.getElementById('leaderboardList');

// Leaderboard
class Leaderboard {
    constructor() {
        this.scores = this.loadScores();
    }

    loadScores() {
        const stored = localStorage.getItem('memoryGameScores');
        return stored ? JSON.parse(stored) : [];
    }

    saveScores() {
        localStorage.setItem('memoryGameScores', JSON.stringify(this.scores.slice(0, 10)));
    }

    addScore(tries, time) {
        const score = {
            tries: tries,
            time: time,
            date: new Date().toLocaleDateString(),
            timeStr: this.formatTime(time)
        };

        this.scores.push(score);
        this.scores.sort((a, b) => {
            if (a.tries === b.tries) {
                return a.time - b.time;
            }
            return a.tries - b.tries;
        });
        this.scores = this.scores.slice(0, 10);
        this.saveScores();
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    getScores() {
        return this.scores;
    }
}

const leaderboard = new Leaderboard();

// Card class
class Card {
    constructor(emoji, index) {
        this.emoji = emoji;
        this.index = index;
        this.flipped = false;
        this.matched = false;
        this.element = null;
    }

    createElement() {
        const div = document.createElement('div');
        div.className = 'card';
        div.id = `card-${this.index}`;
        div.innerHTML = this.flipped || this.matched ? this.emoji : '?';
        div.addEventListener('click', () => this.toggleFlip());
        this.element = div;
        return div;
    }

    toggleFlip() {
        if (!gameStarted || gameEnded || this.matched || this.flipped) return;
        if (flippedCards.length >= 2) return;

        this.flipped = true;
        this.element.classList.add('flipped');
        this.element.innerHTML = this.emoji;
        flippedCards.push(this);

        if (flippedCards.length === 2) {
            checkMatch();
        }
    }

    setMatched() {
        this.matched = true;
        this.element.classList.add('matched');
    }

    reset() {
        this.flipped = false;
        this.element.classList.remove('flipped');
        this.element.innerHTML = '?';
    }

    updateDisplay() {
        if (this.matched) {
            this.element.innerHTML = this.emoji;
        } else if (this.flipped) {
            this.element.innerHTML = this.emoji;
        } else {
            this.element.innerHTML = '?';
        }
    }
}

// Check if two cards match
function checkMatch() {
    tries++;
    triesDisplay.textContent = tries;

    const [card1, card2] = flippedCards;

    if (card1.emoji === card2.emoji) {
        // Match found!
        card1.setMatched();
        card2.setMatched();
        matchedPairs++;
        matchesDisplay.textContent = `${matchedPairs}/8`;
        gameStatus.textContent = '✨ Match found!';
        flippedCards = [];

        if (matchedPairs === 8) {
            endGame();
        }
    } else {
        // No match
        gameStatus.textContent = '❌ No match, try again!';
        setTimeout(() => {
            card1.reset();
            card2.reset();
            card1.updateDisplay();
            card2.updateDisplay();
            flippedCards = [];
            gameStatus.textContent = '';
        }, 1000);
    }
}

// Start timer
function startTimer() {
    elapsedTime = 0;
    timerInterval = setInterval(() => {
        elapsedTime++;
        const mins = Math.floor(elapsedTime / 60);
        const secs = elapsedTime % 60;
        timerDisplay.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
    }, 1000);
}

// Stop timer
function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
    }
}

// Initialize game
function initGame() {
    gameGrid.innerHTML = '';
    cards = [];
    flippedCards = [];
    matchedPairs = 0;
    tries = 0;
    elapsedTime = 0;
    gameEnded = false;

    // Create pairs of cards
    const shuffledAnimals = [...animals, ...animals].sort(() => Math.random() - 0.5);

    shuffledAnimals.forEach((emoji, index) => {
        const card = new Card(emoji, index);
        cards.push(card);
        gameGrid.appendChild(card.createElement());
    });

    triesDisplay.textContent = '0';
    matchesDisplay.textContent = '0/8';
    gameStatus.textContent = 'Game started! Good luck! 🍀';

    setTimeout(() => {
        gameStatus.textContent = '';
    }, 2000);
}

// Start game
function startGame() {
    if (!gameStarted) {
        gameStarted = true;
        initGame();
        startTimer();
    }
}

// End game
function endGame() {
    gameStarted = false;
    gameEnded = true;
    stopTimer();

    gameStatus.textContent = `🎉 You won! Tries: ${tries} | Time: ${leaderboard.formatTime(elapsedTime)}`;

    // Add to leaderboard
    leaderboard.addScore(tries, elapsedTime);
    updateLeaderboardDisplay();

    startBtn.textContent = '🎮 Play Again';
}

// Reset game
function resetGame() {
    gameStarted = false;
    gameEnded = false;
    stopTimer();
    initGame();
    startTimer();
}

// Update leaderboard display
function updateLeaderboardDisplay() {
    const scores = leaderboard.getScores();

    if (scores.length === 0) {
        leaderboardList.innerHTML = '<p class="empty-list">No scores yet. Start playing!</p>';
        return;
    }

    leaderboardList.innerHTML = scores.map((score, index) => `
        <div class="leaderboard-item">
            <div class="leaderboard-rank">#${index + 1}</div>
            <div class="leaderboard-info">
                <div class="leaderboard-name">Game ${index + 1}</div>
                <div class="leaderboard-stats">${score.date}</div>
            </div>
            <div class="leaderboard-score">
                <div>${score.tries} tries</div>
                <div>⏱️ ${score.timeStr}</div>
            </div>
        </div>
    `).join('');
}

// Event listeners
startBtn.addEventListener('click', () => {
    if (!gameStarted && !gameEnded) {
        startGame();
        startBtn.textContent = '🎮 Game Running...';
        startBtn.disabled = true;
    } else if (gameEnded) {
        startBtn.textContent = '🎮 Starting...';
        startBtn.disabled = true;
        setTimeout(() => {
            startGame();
            startBtn.textContent = '🎮 Game Running...';
        }, 300);
    }
});

resetBtn.addEventListener('click', () => {
    if (gameStarted || gameEnded) {
        stopTimer();
        resetGame();
        startBtn.textContent = '🎮 Start Game';
        startBtn.disabled = false;
        gameStatus.textContent = 'Game reset! Ready to start?';
        setTimeout(() => {
            gameStatus.textContent = '';
        }, 2000);
    }
});

// Initialize leaderboard display on load
updateLeaderboardDisplay();

// Initial message
gameStatus.textContent = 'Click "Start Game" to begin! 🎮';
