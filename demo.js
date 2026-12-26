class Demo {
    constructor(game) {
        this.game = game;

        this.moves = [
            ["a","r",1],["a","r",0],["a","r",1],["a","r",1],["d","d",2],["d","d",1],["d","d",2],["m","l",2],["c","u",2],["c","u",2],["e","l",1],["d","d",0],["a","u",2],["a","u",1],["a","u",1],["a","u",2],["m","r",2],["m","r",2],["a","r",0],["b","d",1],["b","d",1],["e","l",2],["d","d",1],["i","l",1],["d","d",2],["m","l",1],["c","u",0],["m","l",2],["e","l",2],["i","l",1],["i","l",2],["b","u",1],["b","u",2],["m","r",2],["i","l",2],["d","d",1],["d","d",0],["e","l",2],["e","l",2],["c","d",0],["d","d",2],["d","d",2],["e","l",2],["d","d",0],["d","d",0],["m","l",1],["m","l",2],["c","u",2],["a","l",1],["a","l",1],["d","d",1],["c","d",1],["a","r",0],["a","r",1],["b","d",1],["e","r",0],["e","r",0],["e","r",2],["a","d",2],["e","r",2],["d","u",2],["m","l",1],["m","l",0],["m","l",1],["d","u",0],["i","l",2],["c","u",1],["b","d",1],["d","u",0],["e","l",0],["a","u",1],["i","r",2],["b","u",1],["c","d",2],["a","r",1],["a","d",2],["a","d",2],["a","l",1],["a","l",1],["i","r",0],["b","u",0],["m","r",1],["d","d",0],["e","l",1],["i","r",0],["i","r",0],["d","d",2],["a","l",1],["d","d",0],["d","d",2],["e","l",0],["m","r",1],["i","l",2],["c","d",2],["a","r",1],["a","d",1],["a","d",1],["m","l",0],["d","d",1],["e","r",1],["e","r",2],["b","u",2],["e","r",2],["b","u",0],["e","r",0],["a","d",0],["a","d",1],["a","d",0],["e","r",0],["a","l",1],["d","u",1],["d","u",1],["d","u",2],["m","r",1],["i","l",1],["i","l",1],["i","l",0],["c","d",2],["b","d",0],["i","l",2],["e","l",0],["e","l",1],["b","d",1],["e","l",2],["e","l",2],["b","d",2],["a","l",2],["a","l",0],["a","l",0],["b","u",1],["m","r",0],["m","r",2],["b","u",2],["i","r",2],["b","u",0],["a","u",0],["d","d",0],["m","r",2],["c","d",0],["m","l",1],["m","l",1],["c","d",1],["c","d",0],["c","d",1],["a","r",0],["d","d",1],["d","d",2],["d","d",0],["d","d",0],["a","r",1],["a","r",0],["a","d",0],["e","l",2],["d","d",2],["m","r",1],["m","r",1],["d","d",0],["b","d",2],["b","d",0],["e","r",1],["a","d",0],["a","l",2],["d","u",1],["m","l",2],["d","u",1],["d","u",2],["i","l",1],["i","l",1],["i","l",1],["e","r",0],["m","r",0],["b","u",0],["c","u",1],["i","r",2],["i","l",2],["i","r",0],["i","r",2],["a","d",2],["a","d",2],["a","d",2],["m","l",0],["m","l",1],["m","l",2],["d","u",0],["i","l",0],["i","l",0],["b","u",1],["a","r",0],["a","r",2],["b","d",1],["b","d",1],["b","d",2],["m","l",2],["d","u",1],["d","u",1],["e","r",0],["c","d",2],["d","u",2],["d","u",1],["d","u",0],["a","d",1],["a","d",0],["a","r",1],["b","d",2],["b","d",1],["b","d",0],["a","r",2],["c","d",2],["c","d",1],["c","d",2],["e","r",2],["c","d",1],["e","l",1],["a","r",1],["a","r",0],["a","r",0],["b","d",0],["e","l",1],["b","d",1],["a","d",1],["a","r",0],["a","r",2],["a","r",0],["b","d",1],["b","d",1],["b","d",2],["e","r",0],["i","r",2],["m","l",2],["m","l",0],["m","l",2],["b","d",1],["b","d",0],["d","u",2],["e","l",0]
        ];
        this.length = this.moves.length;
        this.index;
        this.color;

        this.delay = 1200;
        this.intervalId;
        this.moveTimeout;
        this.running = 0;
    }

    /**
     * Start demo
     */
    start() {
        this.game.reset();
        this.game.demoBox.classList.remove('hidden');
        this.game.demoButton.classList.add('hidden');
        this.game.stopDemoButton.classList.remove('hidden');

        const move = () => {
            if (this.game.landscapeMobile.matches) {
                return;
            }

            if (this.index === this.length) {
                this.stop();
                return false;
            }

            const [cell, direction, color] = this.moves[this.index];

            this.showArrow(cell, direction);
            if (freeze) {
                this.stop();
                return false;
            }
            this.moveTimeout = setTimeout(() => {
                if (this.game.landscapeMobile.matches) {
                    return;
                }

                this.color = color;
                this.index++;
                this.game.moveTiles(cell, direction);
            }, 300);
        };

        this.index = 0;
        this.running = 1;

        move();

        this.intervalId = setInterval(
            move,
            this.delay
        );
    }

    /**
     * Stop demo
     */
    stop() {
        this.running = 0;
        clearInterval(this.intervalId);
        clearTimeout(this.moveTimeout);

        this.game.demoButton.classList.remove('hidden');
        this.game.stopDemoButton.classList.add('hidden');
    }

    /**
     * Show direction arrow
     */
    showArrow(cell, direction) {
        const arrow = document.getElementById(direction);
        const {row, column} = this.game.cells[cell];
        arrow.style.setProperty('--arrow-track', direction === 'l' || direction === 'r' ? row : column);
        arrow.classList.add(cell);

        if (!freeze) {
            setTimeout(
                () => {
                    arrow.classList.remove(cell);
                },
                600
            );
        }
    }

    /**
     * Save moves from Game
     */
    saveMove(cell, direction, color) {
        cell = Demo.cellDirectionMap[cell][direction];
        this.moves.push([cell, direction, color]);
    }
}

Demo.cellDirectionMap = {
    'a': {'l': 'a', 'r': 'a', 'u': 'a', 'd': 'a'},
    'b': {'l': 'a', 'r': 'a', 'u': 'b', 'd': 'b'},
    'c': {'l': 'a', 'r': 'a', 'u': 'c', 'd': 'c'},
    'd': {'l': 'a', 'r': 'a', 'u': 'd', 'd': 'd'},
    'e': {'l': 'e', 'r': 'e', 'u': 'a', 'd': 'a'},
    'f': {'l': 'e', 'r': 'e', 'u': 'b', 'd': 'b'},
    'g': {'l': 'e', 'r': 'e', 'u': 'c', 'd': 'c'},
    'h': {'l': 'e', 'r': 'e', 'u': 'd', 'd': 'd'},
    'i': {'l': 'i', 'r': 'i', 'u': 'a', 'd': 'a'},
    'j': {'l': 'i', 'r': 'i', 'u': 'b', 'd': 'b'},
    'k': {'l': 'i', 'r': 'i', 'u': 'c', 'd': 'c'},
    'l': {'l': 'i', 'r': 'i', 'u': 'd', 'd': 'd'},
    'm': {'l': 'm', 'r': 'm', 'u': 'a', 'd': 'a'},
    'n': {'l': 'm', 'r': 'm', 'u': 'b', 'd': 'b'},
    'o': {'l': 'm', 'r': 'm', 'u': 'c', 'd': 'c'},
    'p': {'l': 'm', 'r': 'm', 'u': 'd', 'd': 'd'}
};
