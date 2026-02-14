const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game constants
const TILE_SIZE = 20;
const ROWS = canvas.height / TILE_SIZE;
const COLS = canvas.width / TILE_SIZE;

// Game states
let gameRunning = false;
let gamePaused = false;
let score = 0;
let lives = 3;
let level = 1;

// Game objects
let pacman;
let ghosts = [];
let maze;
let pellets = [];

// Input handling
const keys = {};
document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    // Prevent default arrow key scrolling
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

// Initialize game buttons
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('pauseBtn').addEventListener('click', togglePause);

// Pacman class
class Pacman {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.nextX = x;
        this.nextY = y;
        this.direction = 'right';
        this.nextDirection = 'right';
        this.radius = TILE_SIZE / 2 - 2;
        this.mouthAngle = 0;
        this.speed = 1;
    }

    update() {
        // Check for direction change
        if (keys['ArrowLeft']) this.nextDirection = 'left';
        if (keys['ArrowRight']) this.nextDirection = 'right';
        if (keys['ArrowUp']) this.nextDirection = 'up';
        if (keys['ArrowDown']) this.nextDirection = 'down';

        // Try to move in next direction
        let nextNextX = this.nextX;
        let nextNextY = this.nextY;

        switch (this.nextDirection) {
            case 'left':
                nextNextX -= this.speed;
                break;
            case 'right':
                nextNextX += this.speed;
                break;
            case 'up':
                nextNextY -= this.speed;
                break;
            case 'down':
                nextNextY += this.speed;
                break;
        }

        if (!this.isTileWall(nextNextX, nextNextY)) {
            this.direction = this.nextDirection;
            this.nextX = nextNextX;
            this.nextY = nextNextY;
        } else {
            // Try to continue in current direction
            switch (this.direction) {
                case 'left':
                    nextNextX = this.nextX - this.speed;
                    nextNextY = this.nextY;
                    break;
                case 'right':
                    nextNextX = this.nextX + this.speed;
                    nextNextY = this.nextY;
                    break;
                case 'up':
                    nextNextX = this.nextX;
                    nextNextY = this.nextY - this.speed;
                    break;
                case 'down':
                    nextNextX = this.nextX;
                    nextNextY = this.nextY + this.speed;
                    break;
            }

            if (!this.isTileWall(nextNextX, nextNextY)) {
                this.nextX = nextNextX;
                this.nextY = nextNextY;
            }
        }

        this.x = this.nextX;
        this.y = this.nextY;

        // Wrap around edges
        if (this.x < 0) this.x = canvas.width;
        if (this.x > canvas.width) this.x = 0;

        // Check pellet collision
        this.eatPellets();

        // Update mouth animation
        this.mouthAngle += 0.1;
    }

    isTileWall(x, y) {
        const tileX = Math.floor((x + TILE_SIZE / 2) / TILE_SIZE);
        const tileY = Math.floor((y + TILE_SIZE / 2) / TILE_SIZE);

        if (tileX < 0 || tileX >= COLS || tileY < 0 || tileY >= ROWS) {
            return false; // Allow wrapping at edges
        }

        return maze[tileY][tileX] === 1;
    }

    eatPellets() {
        for (let i = pellets.length - 1; i >= 0; i--) {
            const pellet = pellets[i];
            const dx = this.x - pellet.x;
            const dy = this.y - pellet.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < TILE_SIZE / 2) {
                pellets.splice(i, 1);
                score += 10;
                document.getElementById('score').textContent = score;
            }
        }
    }

    draw() {
        const mouthOpen = Math.abs(Math.sin(this.mouthAngle)) * 0.3;

        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        
        let startAngle = 0;
        let endAngle = Math.PI * 2;

        switch (this.direction) {
            case 'right':
                startAngle = -Math.PI / 4 + mouthOpen;
                endAngle = Math.PI / 4 - mouthOpen;
                break;
            case 'left':
                startAngle = Math.PI - Math.PI / 4 + mouthOpen;
                endAngle = Math.PI + Math.PI / 4 - mouthOpen;
                break;
            case 'up':
                startAngle = -Math.PI / 2 - Math.PI / 4 + mouthOpen;
                endAngle = -Math.PI / 2 + Math.PI / 4 - mouthOpen;
                break;
            case 'down':
                startAngle = Math.PI / 2 - Math.PI / 4 + mouthOpen;
                endAngle = Math.PI / 2 + Math.PI / 4 - mouthOpen;
                break;
        }

        ctx.arc(this.x, this.y, this.radius, startAngle, endAngle);
        ctx.lineTo(this.x, this.y);
        ctx.fill();

        // Draw eye
        ctx.fillStyle = '#000';
        const eyeOffsetX = Math.cos(startAngle + (endAngle - startAngle) / 2) * (this.radius / 2);
        const eyeOffsetY = Math.sin(startAngle + (endAngle - startAngle) / 2) * (this.radius / 2);
        ctx.fillRect(this.x + eyeOffsetX - 1, this.y + eyeOffsetY - 1, 2, 2);
    }
}

// Ghost class
class Ghost {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.colour = color;
        this.radius = TILE_SIZE / 2 - 2;
        this.speed = 0.7;
        this.moveCounter = 0;
        this.moveInterval = 30 + Math.random() * 40;
        this.direction = Math.floor(Math.random() * 4);
    }

    update() {
        this.moveCounter++;

        if (this.moveCounter > this.moveInterval) {
            this.moveCounter = 0;
            this.moveInterval = 30 + Math.random() * 40;
            this.direction = Math.floor(Math.random() * 4);
        }

        let nextX = this.x;
        let nextY = this.y;

        switch (this.direction) {
            case 0: nextX -= this.speed; break; // left
            case 1: nextX += this.speed; break; // right
            case 2: nextY -= this.speed; break; // up
            case 3: nextY += this.speed; break; // down
        }

        // Check collision with walls
        if (!this.isTileWall(nextX, nextY)) {
            this.x = nextX;
            this.y = nextY;
        } else {
            this.direction = Math.floor(Math.random() * 4);
        }

        // Wrap around edges
        if (this.x < 0) this.x = canvas.width;
        if (this.x > canvas.width) this.x = 0;
    }

    isTileWall(x, y) {
        const tileX = Math.floor((x + TILE_SIZE / 2) / TILE_SIZE);
        const tileY = Math.floor((y + TILE_SIZE / 2) / TILE_SIZE);

        if (tileX < 0 || tileX >= COLS || tileY < 0 || tileY >= ROWS) {
            return false;
        }

        return maze[tileY][tileX] === 1;
    }

    draw() {
        // Draw ghost body
        ctx.fillStyle = this.colour;
        
        // Head
        ctx.beginPath();
        ctx.arc(this.x, this.y - 2, this.radius, Math.PI, 0);
        ctx.lineTo(this.x + this.radius, this.y + this.radius - 2);
        ctx.lineTo(this.x - this.radius, this.y + this.radius - 2);
        ctx.fill();

        // Body
        ctx.fillRect(this.x - this.radius, this.y - 2, TILE_SIZE - 4, this.radius + 2);

        // Bottom wave
        const waveSize = 3;
        const waveCount = 2;
        for (let i = 0; i < waveCount; i++) {
            ctx.beginPath();
            const startX = this.x - this.radius + i * (TILE_SIZE - 4) / waveCount;
            const endX = startX + (TILE_SIZE - 4) / waveCount;
            ctx.moveTo(startX, this.y + this.radius - 2);
            ctx.quadraticCurveTo(
                (startX + endX) / 2,
                this.y + this.radius + waveSize - 2,
                endX,
                this.y + this.radius - 2
            );
            ctx.stroke();
        }

        // Eyes
        ctx.fillStyle = '#fff';
        ctx.fillRect(this.x - 5, this.y - 5, 3, 3);
        ctx.fillRect(this.x + 2, this.y - 5, 3, 3);
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x - 4, this.y - 4, 2, 2);
        ctx.fillRect(this.x + 3, this.y - 4, 2, 2);
    }
}

// Initialize maze (1 = wall, 0 = path)
function initMaze() {
    maze = [
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
        [1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,1],
        [1,0,1,1,0,1,1,1,1,0,1,0,1,1,1,1,0,1,1,0,1],
        [1,0,1,1,0,1,1,1,1,0,1,0,1,1,1,1,0,1,1,0,1],
        [1,0,1,1,0,1,1,1,1,0,1,0,1,1,1,1,0,1,1,0,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [1,0,1,1,0,1,0,1,1,1,1,1,1,0,1,0,1,1,0,1,1],
        [1,0,0,0,0,1,0,0,0,0,1,0,0,0,1,0,0,0,0,0,1],
        [1,1,1,1,0,1,1,1,1,0,1,0,1,1,1,1,1,1,1,0,1],
        [1,1,1,1,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [1,1,1,1,0,1,0,1,1,0,1,0,1,1,1,1,1,1,1,1,1],
        [1,0,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,0,1],
        [1,0,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,0,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ];
}

// Initialize pellets
function initPellets() {
    pellets = [];
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            if (maze[row][col] === 0 && !(row === 1 && col === 1) && !(row === 1 && col === 2)) {
                pellets.push({
                    x: col * TILE_SIZE + TILE_SIZE / 2,
                    y: row * TILE_SIZE + TILE_SIZE / 2,
                    radius: 2
                });
            }
        }
    }
}

// Draw maze
function drawMaze() {
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            if (maze[row][col] === 1) {
                ctx.fillStyle = '#0066ff';
                ctx.fillRect(col * TILE_SIZE, row * TILE_SIZE, TILE_SIZE, TILE_SIZE);
                ctx.strokeStyle = '#0088ff';
                ctx.strokeRect(col * TILE_SIZE, row * TILE_SIZE, TILE_SIZE, TILE_SIZE);
            }
        }
    }
}

// Draw pellets
function drawPellets() {
    ctx.fillStyle = '#ffb8dcff';
    pellets.forEach(pellet => {
        ctx.beginPath();
        ctx.arc(pellet.x, pellet.y, pellet.radius, 0, Math.PI * 2);
        ctx.fill();
    });
}

// Check collision with ghosts
function checkGhostCollision() {
    ghosts.forEach(ghost => {
        const dx = pacman.x - ghost.x;
        const dy = pacman.y - ghost.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < TILE_SIZE) {
            lives--;
            document.getElementById('lives').textContent = lives;
            
            if (lives <= 0) {
                endGame();
            } else {
                resetPacmanPosition();
            }
        }
    });
}

// Reset pacman position
function resetPacmanPosition() {
    pacman.x = TILE_SIZE * 1 + TILE_SIZE / 2;
    pacman.y = TILE_SIZE * 1 + TILE_SIZE / 2;
    pacman.nextX = pacman.x;
    pacman.nextY = pacman.y;
}

// Game loop
function gameLoop() {
    if (!gameRunning) return;

    if (!gamePaused) {
        // Clear canvas
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Update and draw
        drawMaze();
        drawPellets();

        pacman.update();
        pacman.draw();

        ghosts.forEach(ghost => {
            ghost.update();
            ghost.draw();
        });

        // Check collisions
        checkGhostCollision();

        // Win condition
        if (pellets.length === 0) {
            level++;
            document.getElementById('level').textContent = level;
            initMaze();
            initPellets();
        }
    }

    requestAnimationFrame(gameLoop);
}

// Start game
function startGame() {
    if (!gameRunning) {
        gameRunning = true;
        gamePaused = false;
        score = 0;
        lives = 3;
        level = 1;

        document.getElementById('score').textContent = score;
        document.getElementById('lives').textContent = lives;
        document.getElementById('level').textContent = level;
        document.getElementById('gameStatus').textContent = 'Game Started!';

        initMaze();
        initPellets();

        pacman = new Pacman(TILE_SIZE * 1 + TILE_SIZE / 2, TILE_SIZE * 1 + TILE_SIZE / 2);

        ghosts = [
            new Ghost(TILE_SIZE * 9 + TILE_SIZE / 2, TILE_SIZE * 1 + TILE_SIZE / 2, '#ff0000'),
            new Ghost(TILE_SIZE * 9 + TILE_SIZE / 2, TILE_SIZE * 7 + TILE_SIZE / 2, '#ffb8dcff'),
            new Ghost(TILE_SIZE * 8 + TILE_SIZE / 2, TILE_SIZE * 8 + TILE_SIZE / 2, '#00ffff'),
            new Ghost(TILE_SIZE * 10 + TILE_SIZE / 2, TILE_SIZE * 8 + TILE_SIZE / 2, '#ffb897ff')
        ];

        setTimeout(() => {
            document.getElementById('gameStatus').textContent = '';
        }, 2000);

        gameLoop();
    }
}

// Toggle pause
function togglePause() {
    if (gameRunning) {
        gamePaused = !gamePaused;
        if (gamePaused) {
            document.getElementById('gameStatus').textContent = 'PAUSED';
        } else {
            document.getElementById('gameStatus').textContent = '';
        }
    }
}

// End game
function endGame() {
    gameRunning = false;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = '#ffff00';
    ctx.font = 'bold 30px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 20);
    
    ctx.font = '20px Arial';
    ctx.fillText(`Final Score: ${score}`, canvas.width / 2, canvas.height / 2 + 20);
    
    document.getElementById('gameStatus').textContent = 'Game Over! Click Start to play again.';
}

// Initial draw
ctx.fillStyle = '#000';
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.fillStyle = '#ffff00';
ctx.font = 'bold 24px Arial';
ctx.textAlign = 'center';
ctx.fillText('Click Start to Begin', canvas.width / 2, canvas.height / 2);
