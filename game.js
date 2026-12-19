const freeze = false;

const gameRules = {
    rows: 6,
    columns: 4,
    colorCount: 3,
    minimumGroupSize: 8,
    scoreHitsPerLevel: 5,
    difficultySteps: 8
};

// Keep the original color indices for saved games and the recorded demo.
const tilePalette = [
    'white', 'red', 'blue', '#218739', '#ffcc32', '#aa36bf', '#21b5b5', '#f48827'
];
const directions = {l: [0, -1], r: [0, 1], u: [-1, 0], d: [1, 0]};
const legacyStorageKey = 'game:4,4,3,5,15';

function validateGameRules(rules) {
    const bounds = {
        rows: [4, 16],
        columns: [4, 8],
        colorCount: [1, tilePalette.length],
        minimumGroupSize: [1, rules.rows * rules.columns],
        scoreHitsPerLevel: [1, Number.MAX_SAFE_INTEGER],
        difficultySteps: [2, Number.MAX_SAFE_INTEGER]
    };

    for (const [name, [min, max]] of Object.entries(bounds)) {
        const value = rules[name];
        if (!Number.isInteger(value) || value < min || value > max) {
            throw new RangeError(`${name} must be an integer from ${min} through ${max} (received ${value}).`);
        }
    }
    if (rules.difficultySteps % 2 !== 0) {
        throw new RangeError('difficultySteps must be even so the middle level has equal odds.');
    }
}

class Game {
    constructor(rules) {
        this.rules = rules;
        const {rows, columns, colorCount, minimumGroupSize, scoreHitsPerLevel} = rules;
        this.storageKey = 'game:' + [rows, columns, colorCount, minimumGroupSize, scoreHitsPerLevel].join(',');
        this.grid = document.getElementById('grid');
        this.tileBox = document.getElementById('tile-box');

        this.scoreBox = document.getElementById('score-box');
        this.scoreDisplay = document.getElementById('score');
        this.bestDisplay = document.getElementById('best');

        this.newGameButton = document.getElementById('new-game');
        this.demoButton = document.getElementById('demo-game');
        this.stopDemoButton = document.getElementById('stop-demo-game');

        this.gameOverBox = document.getElementById('game-over-box');

        this.demoBox = document.getElementById('demo-box');
        this.demo = null;

        // Mapping tiles to cells
        this.tiles;
        // Remaining supply used to weight random tile colors.
        this.colorPool;

        this.score;
        // Count each scoring swipe once.
        this.scoreHits;
        // The best score ever
        this.best = 0;
        // game-over flag
        this.gameOver;
        // Moving tiles is blocked
        this.blockMove;
        // Cell key and coordinates where a swipe/drag started
        this.touchStartParams = {cell: null, x: null, y: null};

        this.demo = new Demo(this);

        this.createGrid();
        document.getElementById('minimum-group-size').textContent = minimumGroupSize;
        this.reset();
        this.restoreState();
        this.bindEvents();
    }

    createGrid() {
        const {rows, columns} = this.rules;
        const gameBox = this.grid.parentElement;
        gameBox.style.setProperty('--rows', rows);
        gameBox.style.setProperty('--columns', columns);

        this.cells = {};
        this.board = Array.from({length: rows}, (_, row) =>
            Array.from({length: columns}, (_, column) => {
                // The old keys name the upper-left 4 × 4 cells in any ruleset.
                const key = row < 4 && column < 4
                    ? 'abcdefghijklmnop'[row * 4 + column]
                    : `cell-${row}-${column}`;
                const cell = {key, row, column};
                this.cells[key] = cell;
                const element = document.createElement('div');
                element.className = 'cell';
                element.dataset.cell = key;
                this.grid.appendChild(element);
                return cell;
            })
        );
    }

    /**
     * Reset all properties to its default values
     * @returns {undefined}
     */
    reset() {
        clearTimeout(this.clearAnimation);
        this.clearAnimation = null;
        this.gameOverBox.classList.remove('game-over');
        this.demoBox.classList.add('hidden');

        while (this.tileBox.firstChild) {
            this.tileBox.removeChild(this.tileBox.firstChild);
        }

        this.tiles = Object.fromEntries(Object.keys(this.cells).map(key => [key, null]));

        this.score = 0;
        const {rows, columns, colorCount} = this.rules;
        const colorSupply = Math.max(10, Math.ceil(rows * columns / colorCount));
        this.colorPool = Array(colorCount).fill(colorSupply);
        this.updateScoreDisplay();
        this.gameOver = false;
        this.blockMove = false;
        this.scoreHits = 0;
    }

    readSave() {
        const savedGame = localStorage.getItem(this.storageKey);
        if (savedGame !== null) {
            return this.parseSave(savedGame) || {};
        }
        if (this.storageKey !== legacyStorageKey) {
            return {};
        }

        return {
            tiles: this.parseSave(localStorage.getItem('tiles')),
            colorPool: this.parseSave(localStorage.getItem('colorPool')),
            gameOver: localStorage.getItem('gameOver') === 'true',
            score: Number(localStorage.getItem('score')),
            best: Number(localStorage.getItem('best')),
            scoreHits: Number(localStorage.getItem('scoreHits'))
        };
    }

    parseSave(value) {
        try {
            return JSON.parse(value);
        } catch {
            return null;
        }
    }

    restoreState() {
        const {tiles, colorPool, gameOver, score, best, scoreHits} = this.readSave();
        if (Array.isArray(tiles)) {
            for (const tile of tiles) {
                if (tile && Object.hasOwn(this.cells, tile.cell) && this.tiles[tile.cell] === null &&
                    Number.isInteger(tile.color) && tile.color >= 0 && tile.color < this.rules.colorCount) {
                    this.tiles[tile.cell] = new Tile(this.cells[tile.cell], tile.color, this.tileBox);
                }
            }
        }
        if (Array.isArray(colorPool) && colorPool.length === this.rules.colorCount &&
            colorPool.every(count => Number.isSafeInteger(count))) {
            this.colorPool = colorPool;
        }

        this.best = Number.isSafeInteger(best) && best >= 0 ? best : 0;
        this.bestDisplay.textContent = this.best;
        this.score = Number.isSafeInteger(score) && score >= 0 ? score : 0;
        this.scoreHits = Number.isSafeInteger(scoreHits) && scoreHits >= 0 ? scoreHits : 0;
        this.gameOver = gameOver === true;
        this.gameOverBox.classList.toggle('game-over', this.gameOver);
        this.updateScoreDisplay();
    }

    restoreStateBest() {
        const {best} = this.readSave();
        this.best = Number.isSafeInteger(best) && best >= 0 ? best : 0;
        this.bestDisplay.textContent = this.best;
    }

    saveState() {
        if (this.demo.running) {
            return;
        }
        const tiles = [];
        for (const tile of Object.values(this.tiles)) {
            if (tile) {
                tiles.push({cell: tile.cell.key, color: tile.color});
            }
        }
        localStorage.setItem(this.storageKey, JSON.stringify({
            tiles,
            score: this.score,
            best: this.best,
            gameOver: this.gameOver,
            scoreHits: this.scoreHits,
            colorPool: this.colorPool
        }));
    }

    /**
     * Bind DOM events
     * @returns {undefined}
     */
    bindEvents() {
        // NEW GAME button
        this.newGameButton.onclick = () => {
            this.newGame();
        };

        // DEMO button
        this.demoButton.onclick = () => {
            this.demo.start();
        };

        // STOP DEMO button
        this.stopDemoButton.onclick = () => {
            this.demo.stop();
            this.reset();
            this.restoreState();
        };


        // TOUCH EVENTS

        this.ms = window.navigator.msPointerEnabled;
        let touchStartEvent, touchMoveEvent, touchEndEvent;

        if (this.ms) {
            touchStartEvent = "MSPointerDown";
            touchMoveEvent = "MSPointerMove";
            touchEndEvent = "MSPointerUp";
        } else {
            touchStartEvent = "touchstart";
            touchMoveEvent = "touchmove";
            touchEndEvent = "touchend";
        }

        // Grid
        this.grid.addEventListener(touchStartEvent, (event) => {
            this.touchStartHandler(event, 1);
        });
        this.grid.addEventListener(touchMoveEvent, (event) => {
            event.preventDefault();
        });
        this.grid.addEventListener(touchEndEvent, (event) => {
            this.touchEndHandler(event);
        });

        // Tiles
        this.tileBox.addEventListener(touchStartEvent, (event) => {
            this.touchStartHandler(event, 0);
        });
        this.tileBox.addEventListener(touchMoveEvent, (event) => {
            event.preventDefault();
        });
        this.tileBox.addEventListener(touchEndEvent, (event) => {
            this.touchEndHandler(event);
        });


        // MOUSE EVENTS

        document.addEventListener('mousedown', () => {
            this.touchStartParams.cell = null;
        });
        document.addEventListener('mouseup', () => {
            this.touchStartParams.cell = null;
            this.blockMove = false;
        });

        // Grid
        this.grid.addEventListener('mousedown', (event) => {
            this.mouseDownHandler(event, 1);
        });
        this.grid.addEventListener('mouseup', (event) => {
            this.mouseUpHandler(event);
        });

        // Tiles
        this.tileBox.addEventListener('mousedown', (event) => {
            this.mouseDownHandler(event, 0);
        });
        this.tileBox.addEventListener('mouseup', (event) => {
            this.mouseUpHandler(event);
        });
    }

    /**
     * Start new game
     * @returns {undefined}
     */
    newGame() {
        if (this.demo.running) {
            this.demo.stop();
            this.reset();
            this.restoreStateBest();
        } else {
            this.reset();
        }

        this.saveState();
    }

    /**
     * Save cell and coordinates where the event occurred
     * @param {Object} event Event object
     * @param {Boolean} targetIsGrid Target of the event is the grid
     *                               (false if target is a tile)
     * @returns {undefined}
     */
    touchStartHandler(event, targetIsGrid) {
        if (this.blockMove || this.clearAnimation || this.gameOver) {
            this.touchStartParams.cell = null;
        } else {

            if (targetIsGrid) {
                this.touchStartParams.cell = event.target.dataset.cell;
            } else {
                this.touchStartParams.cell = event.target.closest('.tile')?.dataset.cell;
            }

            if (this.touchStartParams.cell) {
                this.blockMove = true;

                if (this.ms) {
                    this.touchStartParams.x = event.pageX;
                    this.touchStartParams.y = event.pageY;
                } else {
                    this.touchStartParams.x = event.changedTouches[0].clientX;
                    this.touchStartParams.y = event.changedTouches[0].clientY;
                }
            }
        }

        event.preventDefault();
    }

    /**
     * Get new coordinates, get direction and move tiles
     * @param {Object} event Event object
     * @returns {undefined}
     */
    touchEndHandler(event) {
        if (!this.touchStartParams.cell) {

            if ((!this.ms && event.touches.length === 0) || event.targetTouches.length === 0) {
                this.blockMove = false;
            }
            return;
        }

        let x, y;

        if (this.ms) {
            x = event.pageX;
            y = event.pageY;
        } else {
            x = event.changedTouches[0].clientX;
            y = event.changedTouches[0].clientY;
        }

        const dX = x - this.touchStartParams.x;
        const absX = Math.abs(dX);

        const dY = y - this.touchStartParams.y;
        const absY = Math.abs(dY);

        if (Math.max(absX, absY) > 10) {
            const direction = absX > absY ? (dX > 0 ? 'r' : 'l') : (dY > 0 ? 'd' : 'u');
            this.moveTiles(this.touchStartParams.cell, direction);
        } else {
            this.blockMove = false;
        }
    }

    /**
     * Save cell and coordinates where the event occurred
     * @param {Object} event Event object
     * @param {Boolean} targetIsGrid Target of the event is the grid
     *                               (false if target is a tile)
     * @returns {undefined}
     */
    mouseDownHandler(event, targetIsGrid) {
        if (this.blockMove || this.clearAnimation || this.gameOver) {
            this.touchStartParams.cell = null;
        } else {
            event.stopPropagation();

            if (targetIsGrid) {
                this.touchStartParams.cell = event.target.dataset.cell;
            } else {
                this.touchStartParams.cell = event.target.closest('.tile')?.dataset.cell;
            }

            if (this.touchStartParams.cell) {
                this.blockMove = true;
            }

            this.touchStartParams.x = event.clientX;
            this.touchStartParams.y = event.clientY;
        }
    }

    /**
     * Get new coordinates, get direction and move tiles
     * @param {Object} event Event object
     * @returns {undefined}
     */
    mouseUpHandler(event) {
        event.stopPropagation();

        if (!this.touchStartParams.cell) {
            return;
        }

        const dX = event.clientX - this.touchStartParams.x;
        const absX = Math.abs(dX);
        const dY = event.clientY - this.touchStartParams.y;
        const absY = Math.abs(dY);

        if (Math.max(absX, absY) > 10) {
            const direction = absX > absY ? (dX > 0 ? 'r' : 'l') : (dY > 0 ? 'd' : 'u');
            this.moveTiles(this.touchStartParams.cell, direction);
        } else {
            this.blockMove = false;
        }
    }

    moveTiles(key, direction) {
        const {row, column} = this.cells[key];
        const line = direction === 'l' || direction === 'r'
            ? this.board[row]
            : this.board.map(cells => cells[column]);
        const cells = direction === 'r' || direction === 'd' ? line.slice().reverse() : line;
        const [rowStep, columnStep] = directions[direction];
        const movedCells = [];

        for (const cell of cells) {
            const tile = this.tiles[cell.key];
            const neighbor = this.board[cell.row + rowStep]?.[cell.column + columnStep];
            if (tile && neighbor && !this.tiles[neighbor.key]) {
                tile.move(neighbor);
                this.tiles[cell.key] = null;
                this.tiles[neighbor.key] = tile;
                movedCells.push(neighbor);
            }
        }

        const lastCell = cells[cells.length - 1];
        if (this.tiles[lastCell.key]) {
            this.blockMove = false;
            return;
        }

        const color = this.generateRandomColor();
        this.tiles[lastCell.key] = new Tile(lastCell, color, this.tileBox);
        movedCells.push(lastCell);
        this.checkJoinedGroups(movedCells);
        this.gameOver = Object.values(this.tiles).every(tile => tile !== null);
        this.gameOverBox.classList.toggle('game-over', this.gameOver);
        this.saveState();
    }

    generateRandomColor() {
        if (this.demo.running) {
            return this.demo.color;
        }

        const {colorCount, scoreHitsPerLevel, difficultySteps} = this.rules;
        const level = Math.min(difficultySteps, Math.floor(this.scoreHits / scoreHitsPerLevel));
        const midpoint = difficultySteps / 2;
        const bias = (level - midpoint) / midpoint;
        let weights;
        if (bias < 0) {
            // Give each color a base weight so absent colors can still spawn.
            weights = Array(colorCount).fill(1);
            for (const tile of Object.values(this.tiles)) {
                if (tile) {
                    weights[tile.color]++;
                }
            }
        } else {
            weights = this.colorPool.map(count => Math.max(0, count));
        }
        const totalWeight = weights.reduce((total, weight) => total + weight, 0);
        const weightedShare = Math.abs(bias);
        const uniformShare = 1 / colorCount;
        const draw = Math.random();
        let boundary = 0;
        let color = 0;
        for (; color < colorCount - 1; color++) {
            const weightedProbability = totalWeight > 0 ? weights[color] / totalWeight : uniformShare;
            boundary += (1 - weightedShare) * uniformShare + weightedShare * weightedProbability;
            if (draw < boundary) {
                break;
            }
        }
        this.colorPool[color]--;
        return color;
    }

    checkJoinedGroups(movedCells) {
        const visited = new Set();
        const removedTiles = [];
        let points = 0;

        for (const cell of movedCells) {
            if (visited.has(cell)) {
                continue;
            }
            const color = this.tiles[cell.key].color;
            const group = [cell];
            visited.add(cell);
            for (const current of group) {
                for (const [rowStep, columnStep] of Object.values(directions)) {
                    const neighbor = this.board[current.row + rowStep]?.[current.column + columnStep];
                    if (neighbor && !visited.has(neighbor) && this.tiles[neighbor.key]?.color === color) {
                        group.push(neighbor);
                        visited.add(neighbor);
                    }
                }
            }

            if (group.length >= this.rules.minimumGroupSize) {
                points += group.length * (group.length + 1) / 2;
                // Order the point labels from left to right, top to bottom.
                group.sort((first, second) => first.row - second.row || first.column - second.column);
                group.forEach(({key}, index) => {
                    const {element} = this.tiles[key];
                    this.tiles[key] = null;
                    element.firstChild.textContent = index + 1;
                    element.classList.add(freeze ? 'tile-joinedf' : 'tile-joined');
                    removedTiles.push(element);
                });
                if (!this.demo.running) {
                    this.colorPool[color] += group.length;
                }
            }
        }

        if (removedTiles.length === 0) {
            this.blockMove = false;
            return;
        }

        this.score += points;
        this.scoreHits++;
        this.updateScoreDisplay(points);
        this.clearAnimation = setTimeout(() => {
            if (!freeze) {
                removedTiles.forEach(element => element.remove());
            }
            this.clearAnimation = null;
            this.blockMove = false;
        }, 600);
    }

    /**
     * Update Score and Best displays
     * @param {Number} addedScore New score to add
     * @returns {undefined}
     */
    updateScoreDisplay(addedScore) {
        this.scoreDisplay.textContent = this.score;

        if (addedScore) {
            const element = document.createElement('div');
            element.classList.add('new-score');
            if (freeze) {
                element.classList.add('freeze');
            }
            element.textContent = '+' + addedScore;
            this.scoreDisplay.appendChild(element);
        }

        if (this.score > this.best) {
            this.best = this.score;
            this.bestDisplay.textContent = this.best;
        }
    }
}


class Tile {
    constructor(cell, color, tileBox) {
        this.color = color;
        this.element = document.createElement('div');
        this.element.className = 'tile';
        this.element.style.setProperty('--tile-color', tilePalette[color]);
        this.move(cell);

        const innerElement = document.createElement('div');
        innerElement.className = 'tile-inner';
        this.element.appendChild(innerElement);
        tileBox.appendChild(this.element);
    }

    move(cell) {
        this.cell = cell;
        this.element.dataset.cell = cell.key;
        this.element.style.setProperty('--row', cell.row);
        this.element.style.setProperty('--column', cell.column);
    }
}

try {
    validateGameRules(gameRules);
} catch (error) {
    const message = document.getElementById('configuration-error');
    message.textContent = error.message;
    message.classList.remove('hidden');
    throw error;
}
new Game(gameRules);
