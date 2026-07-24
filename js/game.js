/**
 * Sweet Catch Party! - Main Game Logic
 */

const SWEET_TYPES = [
  { id: 'strawberry', name: 'いちごショート', icon: '🍓', score: 150, feverFill: 8, speed: 2.2, size: 38 },
  { id: 'donut', name: 'ピンクドーナツ', icon: '🍩', score: 100, feverFill: 6, speed: 2.0, size: 36 },
  { id: 'cupcake', name: 'カップケーキ', icon: '🧁', score: 120, feverFill: 7, speed: 2.1, size: 36 },
  { id: 'candy', name: 'ほしキャンディ', icon: '🍬', score: 80, feverFill: 14, speed: 2.5, size: 32 },
  { id: 'icecream', name: 'ソフトクリーム', icon: '🍦', score: 200, feverFill: 10, speed: 2.4, size: 40 },
  { id: 'macaron', name: 'カラフルマカロン', icon: '🍡', score: 180, feverFill: 9, speed: 2.3, size: 34 },
  { id: 'golden_strawberry', name: 'きんのいちご', icon: '🌟', score: 500, feverFill: 25, speed: 3.0, size: 44, special: true },
  { id: 'magnet', name: 'じしゃく', icon: '🧲', score: 50, feverFill: 5, speed: 2.0, size: 36, type: 'powerup', effect: 'magnet' },
  { id: 'balloon', name: 'ふうせん', icon: '🎈', score: 50, feverFill: 5, speed: 1.6, size: 38, type: 'powerup', effect: 'balloon' },
  { id: 'shield', name: 'キャンディシールド', icon: '🛡️', score: 50, feverFill: 5, speed: 2.0, size: 36, type: 'powerup', effect: 'shield' },
  { id: 'ice', name: 'おじゃま氷', icon: '🧊', score: 0, feverFill: 0, speed: 2.6, size: 40, type: 'obstacle' }
];

class SweetCatchGame {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    
    this.width = 800;
    this.height = 600;

    // Game state
    this.state = 'START'; // START, PLAYING, PAUSED, GAMEOVER
    this.score = 0;
    this.highScore = parseInt(localStorage.getItem('sweet_catch_highscore') || '0', 10);
    this.hearts = 3;
    this.maxHearts = 3;
    this.combo = 0;
    this.maxCombo = 0;
    this.feverMeter = 0; // 0 to 100
    this.isFeverActive = false;
    this.feverTimer = 0;

    // Active power-up timers
    this.powerups = {
      magnet: 0,
      balloon: 0,
      shield: false
    };

    // Collection Book storage
    this.collection = JSON.parse(localStorage.getItem('sweet_catch_collection') || '{}');

    // Selected Character ('bunny', 'cat', 'bear')
    this.selectedChar = 'bunny';

    // Player Object
    this.player = {
      x: 400,
      y: 510,
      targetX: 400,
      width: 90,
      height: 75,
      speed: 12,
      expression: 'normal',
      expressionTimer: 0
    };

    // Falling Objects
    this.items = [];
    this.spawnTimer = 0;
    this.spawnInterval = 55; // frames

    // Controls
    this.keys = {};

    this.initUI();
    this.initEvents();
    this.initCollectionGrid();
    
    // Start animation loop
    requestAnimationFrame((t) => this.gameLoop(t));
  }

  initUI() {
    this.updateHUD();
    document.getElementById('high-score-display').textContent = `ハイスコア: ${this.highScore}`;
  }

  initEvents() {
    // Character Selector
    const charOptions = document.querySelectorAll('.char-option');
    charOptions.forEach(opt => {
      opt.addEventListener('click', (e) => {
        charOptions.forEach(o => o.classList.remove('selected'));
        opt.classList.add('selected');
        this.selectedChar = opt.dataset.char;
        audioManager.playPop();
      });
    });

    // Buttons
    document.getElementById('btn-start').addEventListener('click', () => this.startGame());
    document.getElementById('btn-pause').addEventListener('click', () => this.togglePause());
    document.getElementById('btn-resume').addEventListener('click', () => this.togglePause());
    document.getElementById('btn-restart-pause').addEventListener('click', () => {
      this.hideModals();
      this.startGame();
    });
    document.getElementById('btn-retry').addEventListener('click', () => {
      this.hideModals();
      this.startGame();
    });

    // Sound toggle
    const soundBtn = document.getElementById('btn-sound');
    soundBtn.addEventListener('click', () => {
      const muted = audioManager.toggleMute();
      soundBtn.textContent = muted ? '🔇' : '🔊';
    });

    // Collection Book Modal Buttons
    const colModal = document.getElementById('modal-collection');
    document.getElementById('btn-collection').addEventListener('click', () => {
      audioManager.playClick();
      this.updateCollectionGrid();
      colModal.classList.remove('hidden');
    });
    document.getElementById('btn-gameover-collection').addEventListener('click', () => {
      audioManager.playClick();
      this.updateCollectionGrid();
      colModal.classList.remove('hidden');
    });
    document.getElementById('btn-close-collection').addEventListener('click', () => {
      audioManager.playClick();
      colModal.classList.add('hidden');
    });

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'KeyP') this.togglePause();
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    // Mouse / Pointer Move
    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.width / rect.width;
      this.player.targetX = (e.clientX - rect.left) * scaleX;
    });

    // Touch Drag
    const handleTouch = (e) => {
      if (e.touches.length > 0) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.width / rect.width;
        this.player.targetX = (e.touches[0].clientX - rect.left) * scaleX;
      }
    };
    this.canvas.addEventListener('touchstart', handleTouch, { passive: true });
    this.canvas.addEventListener('touchmove', handleTouch, { passive: true });
  }

  startGame() {
    audioManager.playClick();
    this.state = 'PLAYING';
    this.score = 0;
    this.hearts = this.maxHearts;
    this.combo = 0;
    this.maxCombo = 0;
    this.feverMeter = 0;
    this.isFeverActive = false;
    this.feverTimer = 0;
    this.items = [];
    this.spawnTimer = 0;
    this.powerups = { magnet: 0, balloon: 0, shield: false };
    this.player.x = 400;
    this.player.targetX = 400;
    this.player.expression = 'normal';

    this.hideModals();
    this.updateHUD();
  }

  togglePause() {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      document.getElementById('modal-pause').classList.remove('hidden');
      audioManager.playClick();
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      document.getElementById('modal-pause').classList.add('hidden');
      audioManager.playClick();
    }
  }

  hideModals() {
    document.querySelectorAll('.modal-overlay').forEach(m => m.classList.add('hidden'));
  }

  updateHUD() {
    document.getElementById('score-val').textContent = this.score;
    
    // Hearts display
    let heartStr = '';
    for (let i = 0; i < this.maxHearts; i++) {
      heartStr += i < this.hearts ? '❤️' : '🤍';
    }
    document.getElementById('hearts-display').textContent = heartStr;

    // Fever fill
    const feverFill = document.getElementById('fever-fill');
    const feverText = document.getElementById('fever-text');
    
    if (this.isFeverActive) {
      feverFill.style.width = `${(this.feverTimer / 480) * 100}%`;
      feverText.textContent = '🌈 FEVER TIME!! 🌈';
    } else {
      feverFill.style.width = `${this.feverMeter}%`;
      feverText.textContent = this.feverMeter >= 100 ? '✨ READY! ✨' : 'FEVER METER';
    }
  }

  gameOver() {
    this.state = 'GAMEOVER';
    audioManager.playGameOver();

    if (this.score > this.highScore) {
      this.highScore = this.score;
      localStorage.setItem('sweet_catch_highscore', this.highScore.toString());
      particleSystem.addTextPopup(400, 200, 'NEW HIGH SCORE!! 🏆', '#fdcb6e', 32);
    }

    document.getElementById('final-score').textContent = this.score;
    document.getElementById('high-score-display').textContent = `ハイスコア: ${this.highScore}`;
    document.getElementById('modal-gameover').classList.remove('hidden');
  }

  spawnItem() {
    let typePool = [...SWEET_TYPES];

    // Filter type probabilities
    let rand = Math.random();
    let selectedType;

    if (this.isFeverActive) {
      // Sweets only during fever (no ice obstacles)
      const sweetsOnly = SWEET_TYPES.filter(t => t.type !== 'obstacle');
      selectedType = sweetsOnly[Math.floor(Math.random() * sweetsOnly.length)];
    } else if (rand < 0.14) { // 14% obstacle
      selectedType = SWEET_TYPES.find(t => t.id === 'ice');
    } else if (rand < 0.22) { // Powerups
      const powerupsOnly = SWEET_TYPES.filter(t => t.type === 'powerup');
      selectedType = powerupsOnly[Math.floor(Math.random() * powerupsOnly.length)];
    } else if (rand < 0.28) { // Special Golden Strawberry
      selectedType = SWEET_TYPES.find(t => t.id === 'golden_strawberry');
    } else { // Normal sweets
      const normals = SWEET_TYPES.filter(t => !t.type && !t.special);
      selectedType = normals[Math.floor(Math.random() * normals.length)];
    }

    this.items.push({
      ...selectedType,
      x: 40 + Math.random() * (this.width - 80),
      y: -40,
      vy: selectedType.speed * (this.powerups.balloon > 0 ? 0.5 : 1.0),
      rotation: (Math.random() - 0.5) * 0.2,
      rotAngle: 0
    });
  }

  update() {
    if (this.state !== 'PLAYING') return;

    // Update Player Movement
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) {
      this.player.targetX -= this.player.speed;
    }
    if (this.keys['ArrowRight'] || this.keys['KeyD']) {
      this.player.targetX += this.player.speed;
    }

    // Clamp Player Target Position
    const halfW = this.player.width / 2;
    this.player.targetX = Math.max(halfW, Math.min(this.width - halfW, this.player.targetX));
    
    // Smooth lerp movement
    this.player.x += (this.player.targetX - this.player.x) * 0.35;

    // Power-up Timers
    if (this.powerups.magnet > 0) this.powerups.magnet--;
    if (this.powerups.balloon > 0) this.powerups.balloon--;

    // Fever Timer
    if (this.isFeverActive) {
      this.feverTimer--;
      particleSystem.addFeverShower(this.width, this.height);

      if (this.feverTimer <= 0) {
        this.isFeverActive = false;
        this.feverMeter = 0;
        this.updateHUD();
      }
    }

    // Expression Timer reset
    if (this.player.expressionTimer > 0) {
      this.player.expressionTimer--;
      if (this.player.expressionTimer <= 0) {
        this.player.expression = 'normal';
      }
    }

    // Spawning Items
    this.spawnTimer++;
    const currentSpawnRate = this.isFeverActive ? 15 : Math.max(25, this.spawnInterval - Math.floor(this.score / 500));
    if (this.spawnTimer >= currentSpawnRate) {
      this.spawnItem();
      this.spawnTimer = 0;
    }

    // Update Items physics & Collision
    const magnetActive = this.powerups.magnet > 0 || this.isFeverActive;

    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];

      // Magnet pull towards player
      if (magnetActive && item.type !== 'obstacle') {
        const dx = this.player.x - item.x;
        const dy = this.player.y - item.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 260) {
          item.x += (dx / dist) * 7.5;
          item.y += (dy / dist) * 7.5;
        }
      }

      item.y += item.vy * (this.powerups.balloon > 0 ? 0.6 : 1.0);
      item.rotAngle += item.rotation;

      // Check collision with Player
      const px = this.player.x;
      const py = this.player.y;
      const dx = Math.abs(item.x - px);
      const dy = Math.abs(item.y - py);

      if (dx < (this.player.width / 2 + item.size / 2) * 0.85 && dy < (this.player.height / 2 + item.size / 2) * 0.85) {
        // Catch item!
        this.handleCatch(item, i);
        continue;
      }

      // Check floor miss
      if (item.y > this.height + 40) {
        this.items.splice(i, 1);
        if (item.type !== 'obstacle' && !item.type && !this.isFeverActive) {
          // Dropped sweet resets combo
          if (this.combo > 3) {
            particleSystem.addTextPopup(this.player.x, this.player.y - 40, 'MISS!', '#b2bec3', 18);
          }
          this.combo = 0;
        }
      }
    }

    // Update Particles
    particleSystem.update(this.width, this.height);
    this.updateHUD();
  }

  handleCatch(item, index) {
    this.items.splice(index, 1);

    // Save to Collection
    if (item.id && item.type !== 'obstacle') {
      this.collection[item.id] = (this.collection[item.id] || 0) + 1;
      localStorage.setItem('sweet_catch_collection', JSON.stringify(this.collection));
    }

    if (item.type === 'obstacle') {
      if (this.powerups.shield) {
        this.powerups.shield = false;
        audioManager.playPop();
        particleSystem.addBurst(this.player.x, this.player.y, 'star', 12, '#74b9ff');
        particleSystem.addTextPopup(this.player.x, this.player.y - 50, 'SHIELD GUARD! 🛡️', '#74b9ff', 22);
      } else {
        this.hearts--;
        this.combo = 0;
        this.player.expression = 'hurt';
        this.player.expressionTimer = 35;
        audioManager.playHurt();
        particleSystem.addBurst(this.player.x, this.player.y, 'star', 10, '#b2bec3');
        particleSystem.addTextPopup(this.player.x, this.player.y - 50, '-1 ❤️', '#ff7675', 24);

        if (this.hearts <= 0) {
          this.gameOver();
        }
      }
      return;
    }

    // Handle Power-ups
    if (item.type === 'powerup') {
      audioManager.playPowerup();
      this.player.expression = 'happy';
      this.player.expressionTimer = 30;

      if (item.effect === 'magnet') {
        this.powerups.magnet = 360; // 6 seconds
        particleSystem.addTextPopup(this.player.x, this.player.y - 60, '🧲 MAGNET!', '#ffeaa7', 26);
      } else if (item.effect === 'balloon') {
        this.powerups.balloon = 420; // 7 seconds
        particleSystem.addTextPopup(this.player.x, this.player.y - 60, '🎈 SLOW MOTION!', '#74b9ff', 26);
      } else if (item.effect === 'shield') {
        this.powerups.shield = true;
        particleSystem.addTextPopup(this.player.x, this.player.y - 60, '🛡️ SHIELD UP!', '#55efc4', 26);
      }
      particleSystem.addBurst(item.x, item.y, 'star', 15, '#fdcb6e');
      return;
    }

    // Normal or Special Sweet Catch
    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;

    let comboMultiplier = 1;
    if (this.combo >= 20) comboMultiplier = 3;
    else if (this.combo >= 10) comboMultiplier = 2;
    else if (this.combo >= 5) comboMultiplier = 1.5;

    if (this.isFeverActive) comboMultiplier *= 2;

    const addedScore = Math.round(item.score * comboMultiplier);
    this.score += addedScore;

    // Fever fill
    if (!this.isFeverActive) {
      this.feverMeter = Math.min(100, this.feverMeter + item.feverFill);
      if (this.feverMeter >= 100) {
        this.isFeverActive = true;
        this.feverTimer = 480; // 8 seconds
        audioManager.playFever();
        particleSystem.addTextPopup(this.width / 2, 180, '🌈 FEVER TIME! 🌈', '#fd79a8', 36);
      }
    }

    // Audio & Expression
    audioManager.playCatch(this.combo);
    this.player.expression = 'happy';
    this.player.expressionTimer = 20;

    // Visual Burst & Floating Score
    const popupText = this.combo > 4 ? `+${addedScore} (x${comboMultiplier}!)` : `+${addedScore}`;
    particleSystem.addTextPopup(item.x, item.y - 20, popupText, item.special ? '#fdcb6e' : '#ff7675', 22);
    particleSystem.addBurst(item.x, item.y, item.special ? 'star' : 'heart', item.special ? 20 : 10);
  }

  draw() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    // Draw background clouds
    particleSystem.drawClouds(this.ctx);

    // Rainbow background glow during fever
    if (this.isFeverActive) {
      const grad = this.ctx.createLinearGradient(0, 0, 0, this.height);
      grad.addColorStop(0, 'rgba(255, 118, 117, 0.15)');
      grad.addColorStop(0.5, 'rgba(253, 203, 110, 0.15)');
      grad.addColorStop(1, 'rgba(116, 185, 255, 0.15)');
      this.ctx.fillStyle = grad;
      this.ctx.fillRect(0, 0, this.width, this.height);
    }

    // Draw Items
    this.items.forEach(item => {
      this.ctx.save();
      this.ctx.translate(item.x, item.y);
      this.ctx.rotate(item.rotAngle);

      // Icon Glow for special items
      if (item.special) {
        this.ctx.shadowColor = '#fdcb6e';
        this.ctx.shadowBlur = 18;
      }

      this.ctx.font = `${item.size}px serif`;
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(item.icon, 0, 0);

      this.ctx.restore();
    });

    // Draw Player Character
    this.drawPlayer();

    // Draw Particles & Floating Text
    particleSystem.draw(this.ctx);
  }

  drawPlayer() {
    const { x, y, width, height, expression } = this.player;

    this.ctx.save();
    this.ctx.translate(x, y);

    // Magnet aura
    if (this.powerups.magnet > 0 || this.isFeverActive) {
      this.ctx.strokeStyle = 'rgba(253, 203, 110, 0.6)';
      this.ctx.lineWidth = 4;
      this.ctx.beginPath();
      this.ctx.arc(0, 0, width * 0.75, 0, Math.PI * 2);
      this.ctx.stroke();
    }

    // Shield aura
    if (this.powerups.shield) {
      this.ctx.fillStyle = 'rgba(85, 239, 196, 0.35)';
      this.ctx.strokeStyle = '#55efc4';
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.arc(0, 0, width * 0.7, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();
    }

    // Character Base Color & Body
    let bodyColor = '#ffffff';
    let earColor = '#ff7675';
    let charIcon = '🐰';

    if (this.selectedChar === 'cat') {
      charIcon = '🐱';
    } else if (this.selectedChar === 'bear') {
      charIcon = '🐻';
    }

    // Render Cute Character Avatar
    this.ctx.font = '68px serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';

    // Wobble bounce effect on catch
    let bounceY = 0;
    if (expression === 'happy') bounceY = -8;
    if (expression === 'hurt') bounceY = 6;

    this.ctx.fillText(charIcon, 0, bounceY);

    // Expression indicator overlay
    if (expression === 'happy') {
      this.ctx.font = '22px "Fredoka", sans-serif';
      this.ctx.fillText('✨', 30, -25 + bounceY);
    } else if (expression === 'hurt') {
      this.ctx.font = '20px "Fredoka", sans-serif';
      this.ctx.fillText('💧', 26, -20 + bounceY);
    }

    // Basket / Bowl at the top
    this.ctx.fillStyle = '#fab1a0';
    this.ctx.strokeStyle = '#ff7675';
    this.ctx.lineWidth = 3;
    this.ctx.beginPath();
    this.ctx.ellipse(0, 20, 42, 12, 0, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.stroke();

    this.ctx.restore();
  }

  initCollectionGrid() {
    this.updateCollectionGrid();
  }

  updateCollectionGrid() {
    const grid = document.getElementById('collection-grid');
    grid.innerHTML = '';

    SWEET_TYPES.filter(t => t.type !== 'obstacle').forEach(item => {
      const count = this.collection[item.id] || 0;
      const isUnlocked = count > 0;

      const slot = document.createElement('div');
      slot.className = `sweet-item-slot ${isUnlocked ? 'unlocked' : ''}`;
      
      slot.innerHTML = `
        <div class="sweet-icon">${isUnlocked ? item.icon : '❓'}</div>
        <div class="sweet-name">${isUnlocked ? item.name : '？？？'}</div>
        <div class="sweet-count">${isUnlocked ? `×${count}` : '未開放'}</div>
      `;

      grid.appendChild(slot);
    });
  }

  gameLoop(timestamp) {
    this.update();
    this.draw();
    requestAnimationFrame((t) => this.gameLoop(t));
  }
}

// Instantiate game when DOM is loaded
window.addEventListener('DOMContentLoaded', () => {
  window.gameInstance = new SweetCatchGame();
});
