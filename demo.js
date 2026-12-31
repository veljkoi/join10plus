// Direction, zero-based row or column, incoming color, optional hint and pause for a lesson. A null color pulls
// the swipe back without revealing a tile or consuming a turn.
const demoMoves = [
    ['d', 0, 0, 'Swipe a column down.'],
    ['d', 1, 0], ['d', 2, 0], ['d', 3, 0],
    ['r', 2, 0, 'Swipe a row to the right.'],
    ['r', 2, 0], ['r', 6, 2], ['r', 2, 0], ['r', 2, 0],
    ['r', 3, 0, 'Matching tiles join along shared edges.'],
    ['r', 6, 2], ['r', 3, 0], ['r', 3, 0], ['l', 1, 0],
    ['l', 1, 1, 'Join 12 tiles to score 78 points.', true],

    // Build two purple groups on opposite sides of row 5.
    ['r', 0, 1, 'Cleared tiles make room for more.'],
    ['r', 6, 2], ['r', 4, 2], ['r', 0, 2], ['r', 4, 2],
    ['r', 0, 0], ['r', 6, 2], ['r', 4, 2], ['r', 0, 1],
    ['r', 3, 2], ['r', 3, 2], ['r', 0, 0], ['r', 4, 2],
    ['r', 3, 2], ['l', 5, 2],
    ['l', 5, null, 'Preview 12. Drag back to cancel.', true],
    ['r', 3, 2, 'Wait for a bigger group.'],
    ['r', 2, 2], ['r', 2, 2], ['r', 2, 2],
    ['l', 5, 0, 'Now join 16 for 136 points!', true],

    // Fill the remaining spaces without triggering another clear.
    ['u', 2, 2, 'Swipe up to bring a tile in from below.'],
    ['r', 5, 1], ['d', 3, 0], ['l', 4, 1],
    ['l', 1, 2], ['u', 2, 0], ['r', 6, 0], ['d', 3, 2],
    ['u', 1, 1, 'Each swipe adds one tile.'],
    ['r', 1, 2], ['d', 2, 0], ['l', 1, 2],
    ['l', 3, 1], ['u', 1, 0], ['r', 2, 1], ['d', 2, 2],
    ['u', 0, 0, 'Keep clearing groups to make space.'],
    ['r', 4, 0], ['d', 1, 2], ['l', 3, 1],
    ['l', 6, 2], ['u', 0, 0], ['r', 5, 2], ['d', 1, 1],
    ['u', 2, 0, 'A full grid ends the game.'],
    ['r', 3, 1], ['d', 3, 2], ['l', 5, 0]
];

class Demo {
    constructor(game) {
        this.game = game;
        this.running = false;
        this.hand = document.getElementById('swipe');
        this.hint = document.getElementById('demo-hint');
        const {rows, columns, colorCount, minimumGroupSize, scoreHitsPerLevel, difficultySteps} = game.rules;
        game.demoButton.classList.toggle('hidden', !(rows === 7 && columns === 5 &&
            colorCount === 3 && minimumGroupSize === 12 && scoreHitsPerLevel === 5 && difficultySteps === 8));
        document.getElementById('replay').onclick = () => this.start();
    }

    setActive(active) {
        this.running = active;
        this.game.demoButton.classList.toggle('hidden', active);
        this.game.stopDemoButton.classList.toggle('hidden', !active);
        this.game.demoBox.classList.toggle('hidden', !active);
        this.game.scoreBox.classList.toggle('demo', active);
        this.hint.classList.toggle('hidden', !active);
        document.getElementById('rules').classList.toggle('hidden', active);
        document.getElementById('replay').classList.add('hidden');
        this.game.stopDemoButton.textContent = 'Stop demo';
    }

    start() {
        this.game.reset();
        this.setActive(true);
        this.index = 0;
        this.beginSwipe();
    }

    stop() {
        cancelAnimationFrame(this.frame);
        this.setActive(false);
    }

    beginSwipe() {
        const [direction, line, color, hint, lesson] = demoMoves[this.index];
        if (hint) this.hint.textContent = hint;
        const game = this.game;
        const [dy, dx] = directions[direction];
        const row = dx ? line : 3;
        const column = dx ? 2 : line;
        const slide = game.planSlide(game.board[row][column].key, direction);
        const duration = lesson ? 1000 : this.index < 6 ? 1500 : 720;
        const hold = lesson ? 2000 : 0;
        const release = duration * 0.7 + hold + (color === null ? 650 : 0);
        let elapsed = 0;
        let previous = performance.now();
        let committed = false;

        const animate = now => {
            const delta = now - previous;
            previous = now;
            this.frame = requestAnimationFrame(animate);
            if (game.landscapeMobile.matches || document.hidden) return;
            elapsed += Math.min(100, delta);
            if (elapsed < release) {
                const forward = (elapsed / duration - 0.16) / 0.54;
                const backward = (release - elapsed) / 650;
                let progress = Math.max(0, Math.min(1, forward, color === null ? backward : 1));
                if (game.reducedMotion.matches) progress = progress >= 0.5 ? 1 : 0;
                game.positionSlide(slide, progress * 0.8);
                game.previewBadges(slide, slide.progress >= swipeThreshold);
                this.hand.style.setProperty('--x', column + dx * slide.progress);
                this.hand.style.setProperty('--y', row + dy * slide.progress);
                this.hand.style.opacity = Math.min(0.88, elapsed / 100);
                this.hand.style.scale = game.reducedMotion.matches ? 1 : 1 - 0.1 * Math.min(1, elapsed / 120);
                return;
            }
            if (!committed) {
                committed = true;
                if (color === null) {
                    game.previewBadges(slide, false);
                    slide.incoming.element.remove();
                    game.positionSlide(slide, 0);
                } else {
                    game.commitSlide(slide, color);
                }
            }
            this.hand.style.opacity = Math.max(0, 0.88 - (elapsed - release) / 140);
            if (elapsed < release + (lesson ? 2000 : duration * 0.3) ||
                game.slideFrame !== null || game.clearAnimation) return;
            cancelAnimationFrame(this.frame);
            if (++this.index < demoMoves.length) {
                this.beginSwipe();
            } else {
                game.stopDemoButton.textContent = 'Back to game';
                document.getElementById('replay').classList.remove('hidden');
            }
        };
        this.frame = requestAnimationFrame(animate);
    }
}
