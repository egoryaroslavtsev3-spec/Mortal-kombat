class MortalKombatGame {
    constructor() {
        this.initializeElements();
        this.initializeGame();
        this.setupEventListeners();
        this.telegramInit();
    }

    initializeElements() {
        // Экранные элементы
        this.screens = {
            menu: document.getElementById('menu-screen'),
            character: document.getElementById('character-screen'),
            game: document.getElementById('game-screen'),
            pause: document.getElementById('pause-screen'),
            controls: document.getElementById('controls-screen'),
            result: document.getElementById('result-screen')
        };

        // Кнопки меню
        this.buttons = {
            startGame: document.getElementById('start-game'),
            selectCharacter: document.getElementById('select-character'),
            controls: document.getElementById('controls'),
            leaderboard: document.getElementById('leaderboard'),
            backToMenu: document.getElementById('back-to-menu'),
            backFromControls: document.getElementById('back-from-controls')
        };

        // Игровые элементы
        this.playerHealthFill = document.getElementById('player-health-fill');
        this.enemyHealthFill = document.getElementById('enemy-health-fill');
        this.playerName = document.getElementById('player-name');
        this.enemyName = document.getElementById('enemy-name');
        this.timerElement = document.querySelector('.timer');
        this.comboMessage = document.getElementById('combo-message');

        // Результаты
        this.resultTitle = document.getElementById('result-title');
        this.resultMessage = document.getElementById('result-message');
    }

    initializeGame() {
        this.gameState = {
            screen: 'menu',
            player: {
                character: 'scorpion',
                health: 100,
                maxHealth: 100,
                position: 100,
                isBlocking: false,
                combo: 0
            },
            enemy: {
                character: 'subzero',
                health: 100,
                maxHealth: 100,
                position: 300,
                isBlocking: false
            },
            timer: 99,
            gameActive: false,
            hits: 0,
            combos: 0,
            startTime: null
        };

        // Персонажи
        this.characters = {
            scorpion: { name: 'SCORPION', icon: '🔥', color: '#ff4400' },
            subzero: { name: 'SUB-ZERO', icon: '❄️', color: '#00aaff' },
            liukang: { name: 'LIU KANG', icon: '👊', color: '#ffaa00' },
            raiden: { name: 'RAIDEN', icon: '⚡', color: '#aa00ff' }
        };

        this.characterCards = document.querySelectorAll('.character-card');
        this.updateHealthBars();
    }

    telegramInit() {
        if (window.Telegram && Telegram.WebApp) {
            Telegram.WebApp.ready();
            Telegram.WebApp.expand();
            Telegram.WebApp.enableClosingConfirmation();
        }
    }

    setupEventListeners() {
        // Навигация по меню
        this.buttons.startGame.addEventListener('click', () => this.switchScreen('game'));
        this.buttons.selectCharacter.addEventListener('click', () => this.switchScreen('character'));
        this.buttons.controls.addEventListener('click', () => this.switchScreen('controls'));
        this.buttons.backToMenu.addEventListener('click', () => this.switchScreen('menu'));
        this.buttons.backFromControls.addEventListener('click', () => this.switchScreen('menu'));

        // Выбор персонажа
        this.characterCards.forEach(card => {
            card.addEventListener('click', () => this.selectCharacter(card.dataset.character));
        });

        // Игровые кнопки
        document.getElementById('pause-game').addEventListener('click', () => this.pauseGame());
        document.getElementById('quit-game').addEventListener('click', () => this.quitGame());
        document.getElementById('resume-game').addEventListener('click', () => this.resumeGame());
        document.getElementById('restart-game').addEventListener('click', () => this.restartGame());
        document.getElementById('quit-to-menu').addEventListener('click', () => this.quitToMenu());

        // Управление клавиатурой
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('keyup', (e) => this.handleKeyUp(e));
    }

    switchScreen(screenName) {
        // Скрыть все экраны
        Object.values(this.screens).forEach(screen => {
            screen.classList.remove('active');
        });

        // Показать нужный экран
        this.screens[screenName].classList.add('active');
        this.gameState.screen = screenName;

        // Инициализировать игру при переходе на игровой экран
        if (screenName === 'game') {
            this.startGame();
        }
    }

    selectCharacter(character) {
        this.gameState.player.character = character;
        const charData = this.characters[character];
        
        // Обновить отображение персонажа
        this.playerName.textContent = charData.name;
        const playerSprite = document.querySelector('#player-fighter .character-sprite');
        playerSprite.textContent = charData.icon;
        playerSprite.style.color = charData.color;

        // Выбрать случайного противника
        const enemyKeys = Object.keys(this.characters).filter(c => c !== character);
        const randomEnemy = enemyKeys[Math.floor(Math.random() * enemyKeys.length)];
        const enemyData = this.characters[randomEnemy];
        
        this.gameState.enemy.character = randomEnemy;
        this.enemyName.textContent = enemyData.name;
        const enemySprite = document.querySelector('#enemy-fighter .character-sprite');
        enemySprite.textContent = enemyData.icon;
        enemySprite.style.color = enemyData.color;

        // Вернуться в меню
        setTimeout(() => this.switchScreen('menu'), 500);
    }

    startGame() {
        this.gameState.gameActive = true;
        this.gameState.timer = 99;
        this.gameState.player.health = 100;
        this.gameState.enemy.health = 100;
        this.gameState.hits = 0;
        this.gameState.combos = 0;
        this.gameState.startTime = Date.now();
        
        this.updateHealthBars();
        this.startGameLoop();
        this.startAIActions();
    }

    startGameLoop() {
        this.gameLoop = setInterval(() => {
            if (!this.gameState.gameActive) return;

            // Обновить таймер
            if (this.gameState.timer > 0) {
                this.gameState.timer--;
                this.timerElement.textContent = this.gameState.timer;
            } else {
                this.endGame('time');
            }

            // Проверить условия победы
            if (this.gameState.player.health <= 0) {
                this.endGame('enemy');
            } else if (this.gameState.enemy.health <= 0) {
                this.endGame('player');
            }

            // Обновить позиции
            this.updatePositions();
        }, 1000);
    }

    startAIActions() {
        this.aiInterval = setInterval(() => {
            if (!this.gameState.gameActive) return;

            // Случайные действия ИИ
            const actions = ['attack', 'block', 'move'];
            const action = actions[Math.floor(Math.random() * actions.length)];
            
            switch(action) {
                case 'attack':
                    this.enemyAttack();
                    break;
                case 'block':
                    this.enemyBlock();
                    break;
                case 'move':
                    this.enemyMove();
                    break;
            }
        }, 1500);
    }

    handleKeyDown(e) {
        if (!this.gameState.gameActive || this.gameState.screen !== 'game') return;

        switch(e.key.toLowerCase()) {
            case 'a':
                this.movePlayer(-20);
                break;
            case 'd':
                this.movePlayer(20);
                break;
            case ' ':
            case 'w':
                this.playerJump();
                break;
            case 'j':
                this.playerAttack();
                break;
            case 'k':
                this.playerBlock(true);
                break;
            case 'u':
                this.playerSuperAttack();
                break;
            case 'l':
                if (this.gameState.enemy.health < 30) {
                    this.fatality();
                }
                break;
        }
    }

    handleKeyUp(e) {
        if (e.key.toLowerCase() === 'k') {
            this.playerBlock(false);
        }
    }

    movePlayer(distance) {
        const newPos = this.gameState.player.position + distance;
        // Проверка границ арены
        if (newPos >= 50 && newPos <= 350) {
            this.gameState.player.position = newPos;
            this.updatePlayerPosition();
        }
    }

    playerJump() {
        const playerElement = document.getElementById('player-fighter');
        playerElement.style.transition = 'transform 0.3s';
        playerElement.style.transform = 'translateY(-50px)';
        
        setTimeout(() => {
            playerElement.style.transform = 'translateY(0)';
        }, 300);
    }

    playerAttack() {
        if (this.gameState.player.isBlocking) return;

        // Проверка дистанции для удара
        const distance = Math.abs(this.gameState.player.position - this.gameState.enemy.position);
        if (distance < 80) {
            // Удар прошел
            if (!this.gameState.enemy.isBlocking) {
                const damage = 10 + Math.floor(Math.random() * 5);
                this.gameState.enemy.health = Math.max(0, this.gameState.enemy.health - damage);
                this.updateHealthBars();
                this.gameState.hits++;
                
                // Комбо
                this.gameState.player.combo++;
                if (this.gameState.player.combo >= 3) {
                    this.showComboMessage(`COMBO x${this.gameState.player.combo}!`);
                    this.gameState.combos++;
                }
                
                // Анимация удара
                this.animateHit('enemy');
            } else {
                // Блок
                this.showComboMessage('BLOCKED!');
            }
            
            // Анимация атаки игрока
            const playerSprite = document.querySelector('#player-fighter .character-sprite');
            playerSprite.style.transform = 'scale(1.2)';
            setTimeout(() => playerSprite.style.transform = 'scale(1)', 200);
        }
    }

    playerSuperAttack() {
        if (this.gameState.player.health < 30) return;
        
        // Супер атака стоит здоровья
        this.gameState.player.health -= 15;
        
        // Проверка дистанции
        const distance = Math.abs(this.gameState.player.position - this.gameState.enemy.position);
        if (distance < 100) {
            const damage = 25 + Math.floor(Math.random() * 10);
            this.gameState.enemy.health = Math.max(0, this.gameState.enemy.health - damage);
            this.updateHealthBars();
            this.showComboMessage('SUPER ATTACK!');
            this.animateHit('enemy');
        }
        
        this.updateHealthBars();
    }

    playerBlock(blocking) {
        this.gameState.player.isBlocking = blocking;
        const playerSprite = document.querySelector('#player-fighter .character-sprite');
        playerSprite.style.opacity = blocking ? '0.7' : '1';
    }

    enemyAttack() {
        const distance = Math.abs(this.gameState.player.position - this.gameState.enemy.position);
        if (distance < 80 && !this.gameState.enemy.isBlocking) {
            if (!this.gameState.player.isBlocking) {
                const damage = 8 + Math.floor(Math.random() * 4);
                this.gameState.player.health = Math.max(0, this.gameState.player.health - damage);
                this.updateHealthBars();
                this.animateHit('player');
            } else {
                this.showComboMessage('YOU BLOCKED!');
            }
            
            // Анимация атаки врага
            const enemySprite = document.querySelector('#enemy-fighter .character-sprite');
            enemySprite.style.transform = 'scale(1.2)';
            setTimeout(() => enemySprite.style.transform = 'scale(1)', 200);
        }
    }

    enemyBlock() {
        this.gameState.enemy.isBlocking = true;
        const enemySprite = document.querySelector('#enemy-fighter .character-sprite');
        enemySprite.style.opacity = '0.7';
        
        setTimeout(() => {
            this.gameState.enemy.isBlocking = false;
            enemySprite.style.opacity = '1';
        }, 1000);
    }

    enemyMove() {
        const direction = Math.random() > 0.5 ? 20 : -20;
        const newPos = this.gameState.enemy.position + direction;
        if (newPos >= 150 && newPos <= 450) {
            this.gameState.enemy.position = newPos;
            this.updateEnemyPosition();
        }
    }

    fatality() {
        this.gameState.enemy.health = 0;
        this.updateHealthBars();
        this.showComboMessage('FATALITY!');
        
        // Специальная анимация для фаталити
        const enemySprite = document.querySelector('#enemy-fighter .character-sprite');
        enemySprite.style.animation = 'none';
        enemySprite.style.transform = 'rotate(90deg) scale(0.5)';
        enemySprite.style.opacity = '0.5';
        
        setTimeout(() => {
            this.endGame('fatality');
        }, 2000);
    }

    updatePositions() {
        this.updatePlayerPosition();
        this.updateEnemyPosition();
    }

    updatePlayerPosition() {
        const playerElement = document.getElementById('player-fighter');
        playerElement.style.left = this.gameState.player.position + 'px';
    }

    updateEnemyPosition() {
        const enemyElement = document.getElementById('enemy-fighter');
        enemyElement.style.right = (600 - this.gameState.enemy.position) + 'px';
    }

    updateHealthBars() {
        const playerPercent = (this.gameState.player.health / this.gameState.player.maxHealth) * 100;
        const enemyPercent = (this.gameState.enemy.health / this.gameState.enemy.maxHealth) * 100;
        
        this.playerHealthFill.style.width = playerPercent + '%';
        this.enemyHealthFill.style.width = enemyPercent + '%';
        
        // Изменение цвета здоровья
        this.playerHealthFill.style.background = playerPercent > 50 ? 
            'linear-gradient(90deg, #00ff00, #ffff00)' : 
            'linear-gradient(90deg, #ffff00, #ff0000)';
            
        this.enemyHealthFill.style.background = enemyPercent > 50 ? 
            'linear-gradient(90deg, #00ff00, #ffff00)' : 
            'linear-gradient(90deg, #ffff00, #ff0000)';
    }

    animateHit(target) {
        const element = target === 'player' ? 
            document.getElementById('player-fighter') : 
            document.getElementById('enemy-fighter');
        
        element.style.animation = 'hit 0.3s';
        setTimeout(() => {
            element.style.animation = '';
        }, 300);
    }

    showComboMessage(text) {
        this.comboMessage.textContent = text;
        this.comboMessage.style.opacity = '1';
        
        setTimeout(() => {
            this.comboMessage.style.opacity = '0';
        }, 1000);
    }

    pauseGame() {
        this.gameState.gameActive = false;
        clearInterval(this.gameLoop);
        clearInterval(this.aiInterval);
        this.switchScreen('pause');
    }

    resumeGame() {
        this.switchScreen('game');
        this.gameState.gameActive = true;
        this.startGameLoop();
        this.startAIActions();
    }

    restartGame() {
        clearInterval(this.gameLoop);
        clearInterval(this.aiInterval);
        this.startGame();
        this.switchScreen('game');
    }

    quitGame() {
        clearInterval(this.gameLoop);
        clearInterval(this.aiInterval);
        this.switchScreen('result');
        this.showResult('quit');
    }

    quitToMenu() {
        clearInterval(this.gameLoop);
        clearInterval(this.aiInterval);
        this.switchScreen('menu');
    }

    endGame(reason) {
        clearInterval(this.gameLoop);
        clearInterval(this.aiInterval);
        this.gameState.gameActive = false;
        
        setTimeout(() => {
            this.switchScreen('result');
            this.showResult(reason);
        }, 1000);
    }

    showResult(reason) {
        const fightTime = Math.floor((Date.now() - this.gameState.startTime) / 1000);
        const minutes = Math.floor(fightTime / 60);
        const seconds = fightTime % 60;
        
        document.getElementById('fight-time').textContent = 
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        document.getElementById('hit-count').textContent = this.gameState.hits;
        document.getElementById('combo-count').textContent = this.gameState.combos;
        
        switch(reason) {
            case 'player':
                this.resultTitle.textContent = 'YOU WIN!';
                this.resultMessage.innerHTML = '<div class="victory">FLAWLESS VICTORY!</div>';
                break;
            case 'enemy':
                this.resultTitle.textContent = 'YOU LOSE!';
                this.resultMessage.innerHTML = '<div class="defeat">FINISHED!</div>';
                break;
            case 'time':
                this.resultTitle.textContent = 'TIME OVER';
                this.resultMessage.innerHTML = '<div>Draw!</div>';
                break;
            case 'fatality':
                this.resultTitle.textContent = 'FATALITY!';
                this.resultMessage.innerHTML = '<div class="fatality">FATALITY!</div>';
                break;
            case 'quit':
                this.resultTitle.textContent = 'GAME OVER';
                this.resultMessage.innerHTML = '<div>You quit the match</div>';
                break;
        }
        
        // Кнопки реванша
        document.getElementById('rematch').addEventListener('click', () => {
            this.restartGame();
        }, { once: true });
        
        document.getElementById('back-to-menu-result').addEventListener('click', () => {
            this.switchScreen('menu');
        }, { once: true });
    }
}

// Инициализация игры при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    window.game = new MortalKombatGame();
});