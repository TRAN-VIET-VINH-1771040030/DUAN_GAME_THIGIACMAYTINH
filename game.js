// ==================== Hệ thống âm thanh ====================
class SoundManager {
    constructor() {
        this.music = null;
        this.collectSound = null;
        this.deathSound = null;
        this.jumpSound = null;
        this.checkpointSound = null;
        this.levelCompleteSound = null;
        
        this.musicEnabled = true;
        this.sfxEnabled = true;
        
        this.initSounds();
    }
    
    initSounds() {
        // Nhạc nền
        this.music = new Audio('assets/sounds/darren_hirst-gamer-music-140-bpm-355954.mp3');
        this.music.loop = true;
        this.music.volume = 0.5;
        
        // Hiệu ứng âm thanh
        this.collectSound = new Audio('assets/sounds/blendertimer-bounce-8111.mp3');
        this.deathSound = new Audio('assets/sounds/blendertimer-bounce-8111.mp3');
        this.jumpSound = new Audio('assets/sounds/blendertimer-bounce-8111.mp3');
        this.checkpointSound = new Audio('assets/sounds/blendertimer-bounce-8111.mp3');
        this.levelCompleteSound = new Audio('assets/sounds/blendertimer-bounce-8111.mp3');
        
        // Cài đặt volume cho từng sound
        this.collectSound.volume = 0.6;
        this.deathSound.volume = 0.7;
        this.jumpSound.volume = 0.4;
        this.checkpointSound.volume = 0.5;
        this.levelCompleteSound.volume = 0.8;
    }
    
    startMusic() {
        if (this.musicEnabled && this.music) {
            this.music.play().catch(e => console.log("Audio play failed:", e));
        }
    }
    
    stopMusic() {
        if (this.music) {
            this.music.pause();
            this.music.currentTime = 0;
        }
    }
    
    playCollect() {
        if (this.sfxEnabled && this.collectSound) {
            this.collectSound.currentTime = 0;
            this.collectSound.play().catch(e => console.log("Audio play failed:", e));
        }
    }
    
    playDeath() {
        if (this.sfxEnabled && this.deathSound) {
            this.deathSound.currentTime = 0;
            this.deathSound.play().catch(e => console.log("Audio play failed:", e));
        }
    }
    
    playJump() {
        if (this.sfxEnabled && this.jumpSound) {
            this.jumpSound.currentTime = 0;
            this.jumpSound.play().catch(e => console.log("Audio play failed:", e));
        }
    }
    
    playCheckpoint() {
        if (this.sfxEnabled && this.checkpointSound) {
            this.checkpointSound.currentTime = 0;
            this.checkpointSound.play().catch(e => console.log("Audio play failed:", e));
        }
    }
    
    playLevelComplete() {
        if (this.sfxEnabled && this.levelCompleteSound) {
            this.levelCompleteSound.currentTime = 0;
            this.levelCompleteSound.play().catch(e => console.log("Audio play failed:", e));
        }
    }
    
    toggleMusic() {
        this.musicEnabled = !this.musicEnabled;
        if (this.musicEnabled) {
            this.startMusic();
        } else {
            this.stopMusic();
        }
        return this.musicEnabled;
    }
    
    toggleSfx() {
        this.sfxEnabled = !this.sfxEnabled;
        return this.sfxEnabled;
    }
}

// ==================== Hand Gesture Controller ====================
class HandGestureController {
    constructor(onGesture, onLevelGesture, onGameControl, onExitGesture, onNextLevelGesture) {
        this.onGesture = onGesture;
        this.onLevelGesture = onLevelGesture;
        this.onGameControl = onGameControl;
        this.onExitGesture = onExitGesture;
        this.onNextLevelGesture = onNextLevelGesture;
        
        this.videoElement = document.getElementById('webcam');
        this.hintElement = document.getElementById('gestureHint');
        
        this.leftThumbUp = false;
        this.rightThumbUp = false;
        this.anyIndexUp = false;
        this.fingerCount = 0;
        this.exitDetected = false;
        this.threeFingersDetected = false;
        this.threeFingersSent = false;
        this.threeFingersHoldCounter = 0;
        this.threeFingersRequiredFrames = 10;
        
        this.lastLeft = false;
        this.lastRight = false;
        this.lastUp = false;
        
        this.frameSkip = 0;
        this.processingFrame = false;
        this.lastProcessTime = 0;
        this.minFrameTime = 33;
        
        this.initMediaPipe();
    }
    
    initMediaPipe() {
        const hands = new Hands({
            locateFile: (file) => {
                return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
            }
        });
        
        hands.setOptions({
            maxNumHands: 2,
            modelComplexity: 0,
            minDetectionConfidence: 0.6,
            minTrackingConfidence: 0.6
        });
        
        hands.onResults((results) => this.onHandResults(results));
        
        const camera = new Camera(this.videoElement, {
            onFrame: async () => {
                this.frameSkip++;
                if (this.frameSkip % 2 !== 0) return;
                
                const now = Date.now();
                if (now - this.lastProcessTime < this.minFrameTime) return;
                this.lastProcessTime = now;
                
                if (!this.processingFrame) {
                    this.processingFrame = true;
                    await hands.send({image: this.videoElement});
                    this.processingFrame = false;
                }
            },
            width: 480,
            height: 360
        });
        camera.start().then(() => {
            if (this.hintElement) this.hintElement.innerText = "✅ Webcam sẵn sàng! Dùng cử chỉ tay để điều khiển khi chơi.";
        }).catch(err => {
            console.error("Camera error:", err);
            if (this.hintElement) this.hintElement.innerText = "⚠️ Không thể mở webcam. Vẫn dùng bàn phím.";
        });
    }
    
    onHandResults(results) {
        this.leftThumbUp = false;
        this.rightThumbUp = false;
        this.anyIndexUp = false;
        this.fingerCount = 0;
        this.exitDetected = false;
        
        if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
            this.sendGameControl(false, false, false);
            this.resetThreeFingersState();
            return;
        }
        
        let leftHand = null, rightHand = null;
        for (let i = 0; i < results.multiHandLandmarks.length; i++) {
            const landmarks = results.multiHandLandmarks[i];
            const handedness = results.multiHandedness[i].label;
            if (handedness === 'Left') leftHand = landmarks;
            else if (handedness === 'Right') rightHand = landmarks;
        }
        
        const isFingerUp = (landmarks, tipIdx, pipIdx, mcpIdx) => {
            return landmarks[tipIdx].y < landmarks[pipIdx].y - 0.02 && 
                   landmarks[tipIdx].y < landmarks[mcpIdx].y - 0.02;
        };
        
        const isThumbUp = (landmarks, isRight) => {
            const thumbTip = landmarks[4];
            const thumbIP = landmarks[3];
            const thumbMCP = landmarks[2];
            const threshold = 0.02;
            if (isRight) {
                return thumbTip.x < thumbIP.x - threshold && thumbTip.x < thumbMCP.x - threshold;
            } else {
                return thumbTip.x > thumbIP.x + threshold && thumbTip.x > thumbMCP.x + threshold;
            }
        };
        
        let totalFingers = 0;
        
        const processHand = (landmarks, isRight) => {
            if (!landmarks) return 0;
            let fingers = 0;
            if (isThumbUp(landmarks, isRight)) {
                fingers++;
                if (isRight) this.rightThumbUp = true;
                else this.leftThumbUp = true;
            }
            if (isFingerUp(landmarks, 8, 7, 6)) {
                fingers++;
                this.anyIndexUp = true;
            }
            if (isFingerUp(landmarks, 12, 11, 10)) fingers++;
            if (isFingerUp(landmarks, 16, 15, 14)) fingers++;
            if (isFingerUp(landmarks, 20, 19, 18)) fingers++;
            return fingers;
        };
        
        totalFingers += processHand(leftHand, false);
        totalFingers += processHand(rightHand, true);
        this.fingerCount = totalFingers;
        
        const hasOneHand = (leftHand !== null && rightHand === null) || (leftHand === null && rightHand !== null);
        
        if (hasOneHand && totalFingers === 3 && !this.threeFingersSent) {
            this.threeFingersHoldCounter++;
            
            if (this.threeFingersHoldCounter >= this.threeFingersRequiredFrames && !this.threeFingersDetected) {
                this.threeFingersDetected = true;
                if (this.hintElement) this.hintElement.innerText = "🎯 GIỮ 3 NGÓN ĐỂ QUA MÀN...";
            }
        } else {
            if (this.threeFingersDetected && !this.threeFingersSent) {
                this.threeFingersSent = true;
                if (this.onNextLevelGesture) this.onNextLevelGesture();
                if (this.hintElement) this.hintElement.innerText = "✅ QUA MÀN!";
                setTimeout(() => {
                    if (this.hintElement && this.hintElement.innerText === "✅ QUA MÀN!") {
                        this.updateHint();
                    }
                }, 1000);
            }
            this.resetThreeFingersState();
        }
        
        if (leftHand && rightHand && this.anyIndexUp) {
            const leftIndexTip = leftHand[8];
            const rightIndexTip = rightHand[8];
            const leftIndexMcp = leftHand[5];
            const rightIndexMcp = rightHand[5];
            const dx = leftIndexTip.x - rightIndexTip.x;
            const dy = leftIndexTip.y - rightIndexTip.y;
            const dist = Math.hypot(dx, dy);
            const crossCondition = (leftIndexTip.y < rightIndexTip.y && leftIndexMcp.y > rightIndexMcp.y) ||
                                   (leftIndexTip.y > rightIndexTip.y && leftIndexMcp.y < rightIndexMcp.y);
            if (dist < 0.08 && crossCondition) {
                this.exitDetected = true;
            }
        }
        
        this.sendGameControl(this.leftThumbUp, this.rightThumbUp, this.anyIndexUp);
        
        if (this.onGesture) this.onGesture(this.fingerCount);
        if (this.onLevelGesture) this.onLevelGesture(this.fingerCount);
        if (this.exitDetected && this.onExitGesture) this.onExitGesture();
        
        this.updateHint();
    }
    
    resetThreeFingersState() {
        this.threeFingersHoldCounter = 0;
        this.threeFingersDetected = false;
    }
    
    sendGameControl(left, right, up) {
        if (left !== this.lastLeft || right !== this.lastRight || up !== this.lastUp) {
            if (this.onGameControl) this.onGameControl(left, right, up);
            this.lastLeft = left;
            this.lastRight = right;
            this.lastUp = up;
        }
    }
    
    updateHint() {
        if (!this.hintElement) return;
        let text = "🎮 ";
        if (this.leftThumbUp) text += "⬅️ ";
        if (this.rightThumbUp) text += "➡️ ";
        if (this.anyIndexUp) text += "⬆️ ";
        if (this.exitDetected) text += "❌ THOÁT ";
        if (this.threeFingersDetected) text += "🎯 GIỮ 3 NGÓN... ";
        else if (this.fingerCount === 3 && this.threeFingersHoldCounter > 0) 
            text += `🎯 3 NGÓN (${Math.floor(this.threeFingersHoldCounter / 3)}/${Math.floor(this.threeFingersRequiredFrames / 3)}) `;
        if (this.fingerCount > 0 && !this.leftThumbUp && !this.rightThumbUp && !this.anyIndexUp && this.fingerCount !== 3) 
            text += `${this.fingerCount} ngón `;
        if (text === "🎮 ") text = "🎮 Đưa tay vào khung hình để điều khiển";
        this.hintElement.innerText = text;
    }
}

// ==================== Tile Class ====================
class Tile {
    static isSolid(tile) {
        return ['B', 'F', 'D', 'P', 'O', '%', 'S', 'I', '#'].includes(tile);
    }
    static isPickable(tile) {
        return ['C', 'L', 'R', 'E', '+', '-', '=', '$', '0'].includes(tile);
    }
    static isLethal(tile) {
        return ['T', 'Y'].includes(tile);
    }
}
Tile.size = 67;
Tile.ballSize = 67;

// ==================== Sprite Class ====================
class Sprite {
    constructor(i, j, sw, sh) {
        this.size = 40;
        this.sw = sw || this.size;
        this.sh = sh || this.size;
        this.sx = i;
        this.sy = j;
        this.dw = this.sw * (Tile.size / this.size);
        this.dh = this.sh * (Tile.size / this.size);
        if (!Sprite.image) {
            Sprite.image = new Image();
            Sprite.image.src = 'assets/tile/spritesheet.png';
        }
        this.cachedCanvas = null;
    }
    draw(ctx, x, y) {
        if (Sprite.image.complete && Sprite.image.naturalWidth > 0) {
            ctx.drawImage(Sprite.image, this.sx, this.sy, this.sw, this.sh, x, y, this.dw, this.dh);
        } else {
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(x, y, this.dw, this.dh);
        }
    }
}

// ==================== Input Class ====================
class Input {
    constructor() {
        this.down = {};
        this.up = {};
        this.pressed = {};
        this.keys = {};
        this.keymap = {
            32: 'space',
            37: 'left',
            38: 'up',
            39: 'right',
            40: 'down'
        };
        for (let code in this.keymap) {
            const key = this.keymap[code];
            this.keys[key] = { hold: false, pulse: false };
        }
        window.addEventListener('keydown', this.handler.bind(this));
        window.addEventListener('keyup', this.handler.bind(this));
        
        this.gestureLeft = false;
        this.gestureRight = false;
        this.gestureUp = false;
        this.gestureUpSent = false;
    }

    handler(e) {
        const key = this.keymap[e.which];
        if (!key) return true;
        if (e.type === 'keydown') {
            if (!this.pressed[key]) {
                this.pressed[key] = true;
                this.down[key] = true;
            }
        }
        if (e.type === 'keyup') {
            this.pressed[key] = false;
            this.up[key] = true;
        }
        return false;
    }

    update() {
        this.handleGestureInput();
        for (let code in this.keymap) {
            let key = this.keymap[code];
            let up = this.up[key];
            let down = this.down[key];
            this.keys[key].pulse = down;
            if (down && up) {
                this.keys[key].hold = true;
                this.down[key] = false;
            }
            if (down && !up) {
                this.keys[key].hold = true;
                this.down[key] = false;
            }
            if (!down && up) {
                this.keys[key].hold = false;
                this.up[key] = false;
            }
        }
    }
    
    handleGestureInput() {
        if (this.gestureLeft) {
            if (!this.pressed['left']) {
                this.pressed['left'] = true;
                this.down['left'] = true;
            }
        } else {
            if (this.pressed['left']) {
                this.pressed['left'] = false;
                this.up['left'] = true;
            }
        }
        if (this.gestureRight) {
            if (!this.pressed['right']) {
                this.pressed['right'] = true;
                this.down['right'] = true;
            }
        } else {
            if (this.pressed['right']) {
                this.pressed['right'] = false;
                this.up['right'] = true;
            }
        }
        if (this.gestureUp && !this.gestureUpSent) {
            if (!this.pressed['up']) {
                this.pressed['up'] = true;
                this.down['up'] = true;
                this.gestureUpSent = true;
            }
        } else if (!this.gestureUp && this.gestureUpSent) {
            if (this.pressed['up']) {
                this.pressed['up'] = false;
                this.up['up'] = true;
                this.gestureUpSent = false;
            }
        }
    }
    
    setGesture(left, right, up) {
        this.gestureLeft = left;
        this.gestureRight = right;
        this.gestureUp = up;
    }

    clear() {
        for (let code in this.keymap) {
            let key = this.keymap[code];
            this.keys[key] = { hold: false, pulse: false };
        }
        this.gestureLeft = false;
        this.gestureRight = false;
        this.gestureUp = false;
        this.gestureUpSent = false;
    }
}

// ==================== Entity Class ====================
class Entity {
    constructor(game, x, y) {
        this.game = game;
        this.x = x;
        this.y = y;
    }
    draw() { }
    update() { }
    kill() { return false; }
    getCorners() {
        const offset = 1;
        const xs = [this.x + offset, this.x + this.width - offset];
        const ys = [this.y, this.y + this.height - offset];
        const corners = [];
        for (let i = 0; i < ys.length; i++) {
            for (let j = 0; j < xs.length; j++) {
                corners.push([xs[j], ys[i]]);
            }
        }
        return corners;
    }
    getTouchedTiles() {
        const touchedTiles = [];
        const corners = this.getCorners();
        for (let i = 0; i < corners.length; i++) {
            touchedTiles.push({
                x: corners[i][0],
                y: corners[i][1],
                tile: this.game.level.getTile(corners[i][0], corners[i][1])
            });
        }
        return touchedTiles;
    }
    clipped(direction) {
        const tiles = this.getTouchedTiles();
        for (let i = 0; i < tiles.length; i++) {
            if (tiles[i].tile === 'P' || tiles[i].tile === 'O') {
                this.game.isBig = true;
            } else if (tiles[i].tile === 'D' || tiles[i].tile === '%') {
                this.game.isBig = false;
            } else if (tiles[i].tile === 'I') {
                this.game.canBounce = true;
            }
        }
        const mapping = {
            up: [tiles[0].tile, tiles[1].tile],
            down: [tiles[2].tile, tiles[3].tile],
            left: [tiles[0].tile, tiles[2].tile],
            right: [tiles[1].tile, tiles[3].tile]
        };
        if (this.game.isBig && this.game.floatUp && (mapping.up[0] === 'B' || mapping.up[1] === 'B')) {
            this.game.floatUp = false;
        } else if (!this.game.floatUp && (mapping.up[0] != 'B' && mapping.up[1] != 'B')) {
            this.game.floatUp = true;
        }
        return mapping[direction].map(Tile.isSolid).reduce((acc, cur) => acc || cur);
    }
    static pointInRect(x, y, rect) {
        return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
    }
    pointCollison(x, y) {
        return Entity.pointInRect(x, y, this);
    }
    hasCollided(entity) {
        return (this.x < entity.x + entity.width &&
            this.x + this.width > entity.x &&
            this.y < entity.y + entity.height &&
            this.y + this.height > entity.y);
    }
}

// ==================== Enemy Class ====================
class Enemy extends Entity {
    constructor(game, x, y, d, dist) {
        super(game, x, y);
        this.width = Tile.size * 2;
        this.height = Tile.size * 2;
        this.sprite = 'throne';
        this.vel = 1;
        this.directionY = 1;
        this.directionX = 1;
        this.sideways = d;
        if (this.sideways === 1) {
            this.distance = dist;
        } else {
            this.distance = 4;
        }
        this.orgY = this.y;
        this.orgX = this.x;
        this.destY = (this.y + Tile.size * this.distance);
        this.destX = (this.x + Tile.size * this.distance);
    }
    move() {
        if (!this.sideways) {
            if (this.y < this.destY && this.directionY === 1) {
                this.y += this.vel;
                if (this.y === this.destY) this.directionY = 0;
            } else if (this.y > this.orgY && this.directionY === 0) {
                this.y -= this.vel;
                if (this.y === this.orgY) this.directionY = 1;
            }
        } else {
            if (this.x < this.destX && this.directionX === 1) {
                this.x += this.vel;
                if (this.x === this.destX) this.directionX = 0;
            } else if (this.x > this.orgX && this.directionX === 0) {
                this.x -= this.vel;
                if (this.x === this.orgX) this.directionX = 1;
            }
        }
    }
    update() {
        this.move();
        for (let i = 0; i < this.game.level.entities.length; i++) {
            let entity = this.game.level.entities[i];
            if (entity instanceof Player) {
                if (this.hasCollided(entity)) {
                    entity.kill();
                    return;
                }
            }
        }
    }
    draw() {
        this.game.canvas.drawSprite(this.x, this.y, this.sprite);
    }
}

// ==================== Player Class ====================
class Player extends Entity {
    constructor(game, position) {
        super(game, position.x * Tile.ballSize, position.y * Tile.ballSize);
        this.width = Tile.ballSize;
        this.height = Tile.ballSize;
        this.direction = 1;
        this.velY = 0;
        this.isJumping = false;
        this.t = 0;
        this.dead = false;
        this.passedAllRings = false;
        this.sprite = 'ball';
        this.inWater = false;
        this.lastJumpPlayed = false;
    }
    update() {
        const { keys } = this.game.input;
        const vel = 10;
        if (this.game.isBig === true) {
            this.sprite = 'bigball';
            this.width = Tile.ballSize;
            this.height = Tile.ballSize;
        } else {
            this.sprite = 'ball';
            Tile.ballSize = Tile.size;
            this.width = Tile.ballSize;
            this.height = Tile.ballSize;
        }
        
        if (this.game.isBig && this.inWater) {
            if (this.velY > -3) {
                this.velY -= 0.3;
            }
            if (this.y > this.waterSurfaceY) {
                this.y = this.waterSurfaceY;
                this.velY = 0;
                this.isJumping = false;
            }
        }
        
        if (keys.up.hold) {
            if (!this.isJumping && this.canJump()) {
                this.t = 5;
                this.isJumping = true;
                this.velY = vel;
                // Phát âm thanh nhảy
                if (this.game.soundManager) {
                    this.game.soundManager.playJump();
                }
                if (!this.game.canBounce) {
                    if (this.game.isBig) {
                        this.jumpGoal = this.y - 6.6 * Tile.ballSize;
                    } else {
                        this.jumpGoal = this.y - 4.4 * Tile.ballSize;
                    }
                } else {
                    this.jumpGoal = this.y - 9 * Tile.ballSize;
                }
            }
        }
        if (!this.isJumping && !this.canJump()) {
            this.y += this.velY;
            this.velY += 0.2;
            if (this.velY >= vel) this.velY = vel;
            this.adjustFall();
        }
        if (this.isJumping) {
            this.y -= this.velY;
            this.velY -= 0.01;
            if (this.y <= this.jumpGoal) {
                this.game.canBounce = false;
                this.y = this.jumpGoal;
                this.isJumping = false;
                this.velY = 0;
            }
            this.adjustJump();
        }
        if (keys.right.hold) {
            this.x += vel;
            this.direction = -1;
            this.adjustWalk('right');
        }
        if (keys.left.hold) {
            this.x -= vel;
            this.direction = -1;
            this.adjustWalk('left');
        }
        this.touchTiles();
    }
    canJump() {
        this.y++;
        const ret = this.clipped('down');
        this.y--;
        return ret;
    }
    adjustWalk(direction) {
        if (this.clipped(direction)) {
            if (direction === 'left') this.x += this.width - 1;
            this.x = Tile.ballSize * Math.floor(this.x / Tile.ballSize);
            if (direction === 'right') return (this.x += Tile.ballSize - this.width);
        } else {
            if (this.canJump()) this.t++;
        }
    }
    adjustJump() {
        if (this.clipped('up')) {
            this.y += Tile.ballSize;
            this.y = Tile.ballSize * Math.floor(this.y / Tile.ballSize);
            this.isJumping = false;
            this.velY = 0;
            this.game.canBounce = false;
        }
    }
    adjustFall() {
        if (this.clipped('down')) {
            this.y = Tile.ballSize * Math.floor(this.y / Tile.ballSize);
        }
    }
    draw() {
        this.game.canvas.drawSprite(this.x, this.y, this.sprite);
    }
    respawn() {
        this.dead = false;
        this.x = this.game.checkpoint.x;
        this.y = this.game.checkpoint.y;
        if (this.game.checkpoint.big === true) {
            this.game.isBig = true;
        } else {
            this.game.isBig = false;
        }
        this.game.canvas.drawSprite(this.x, this.y, this.sprite);
        this.game.canvas.setScroll(this.x);
        this.inWater = false;
    }
    touchTiles() {
        const tiles = this.getTouchedTiles();
        let isInWater = false;
        let waterY = null;
        
        for (let tile of tiles) {
            if (Tile.isLethal(tile.tile)) {
                this.kill();
                return;
            }
            if (Tile.isPickable(tile.tile)) {
                if (tile.tile === 'C') {
                    this.game.score += 500;
                    this.game.level.clearTile(tile.x, tile.y, 'A');
                    this.game.checkpoint = { x: tile.x, y: tile.y, big: this.game.isBig };
                    // Phát âm thanh checkpoint
                    if (this.game.soundManager) {
                        this.game.soundManager.playCheckpoint();
                    }
                }
                if (tile.tile === 'L') {
                    this.game.lives++;
                    this.game.score += 1000;
                    this.game.level.clearTile(tile.x, tile.y);
                    // Phát âm thanh thu thập
                    if (this.game.soundManager) {
                        this.game.soundManager.playCollect();
                    }
                }
                if (tile.tile === 'R' || tile.tile === '+' || tile.tile === 'E' || tile.tile === '-') {
                    this.game.score += 250;
                    this.game.level.ringsCollected++;
                    // Phát âm thanh thu thập vòng
                    if (this.game.soundManager) {
                        this.game.soundManager.playCollect();
                    }
                    if (tile.tile === 'R') {
                        this.game.level.clearTile(tile.x, tile.y, 'Q');
                        this.game.level.clearTile(tile.x, tile.y + Tile.size, '*');
                    } else if (tile.tile === '+') {
                        this.game.level.clearTile(tile.x, tile.y - Tile.size, 'Q');
                        this.game.level.clearTile(tile.x, tile.y, '*');
                    } else if (tile.tile === 'E') {
                        this.game.level.clearTile(tile.x, tile.y, 'W');
                        this.game.level.clearTile(tile.x + Tile.size, tile.y, '*');
                    } else if (tile.tile === '-') {
                        this.game.level.clearTile(tile.x - Tile.size, tile.y, 'W');
                        this.game.level.clearTile(tile.x, tile.y, '*');
                    }
                }
                if ((tile.tile === '=' || tile.tile === '$') && this.passedAllRings === true) {
                    this.game.score += (1000 + this.game.lives * 500);
                    // Phát âm thanh hoàn thành màn
                    if (this.game.soundManager) {
                        this.game.soundManager.playLevelComplete();
                    }
                    if (this.game.lives >= 3 && this.passedAllRings) {
                        this.game.stars = 3;
                    } else if (this.game.lives >= 2 && this.game.score >= 4000) {
                        this.game.stars = 2;
                    } else {
                        this.game.stars = 1;
                    }
                    if (this.game.gameData[this.game.currentLevel].stars < this.game.stars) {
                        this.game.gameData[this.game.currentLevel].stars = this.game.stars;
                    }
                    if (this.game.currentLevel < this.game.lastLevel - 1) {
                        this.game.gameData[this.game.currentLevel + 1].locked = false;
                    }
                    this.game.saveGameData();
                    this.game.levelComplete = true;
                }
                if (tile.tile === '0') {
                    if (this.game.isBig === true) {
                        isInWater = true;
                        waterY = tile.y - Tile.size;
                        this.game.floatUp = true;
                    }
                }
            }
        }
        
        if (isInWater) {
            this.inWater = true;
            this.waterSurfaceY = waterY;
        } else {
            this.inWater = false;
        }
    }
    kill() {
        if (!this.dead) {
            this.dead = true;
            this.game.lives--;
            // Phát âm thanh chết
            if (this.game.soundManager) {
                this.game.soundManager.playDeath();
            }
            if (this.game.currentLevel === 1 || this.game.currentLevel === 2) {
                this.game.isBig = true;
                this.game.checkpoint.big = true;
            } else {
                this.game.isBig = false;
                this.game.checkpoint.big = false;
            }
            this.respawn();
        }
    }
}

// ==================== Canvas Class ====================
class Canvas {
    constructor(containerId, options) {
        this.canvas = document.createElement('canvas');
        this.container = document.getElementById(containerId);
        this.options = options || {};
        this.canvas.width = this.options.width || 960;
        this.canvas.height = this.options.height || 540;
        this.container.appendChild(this.canvas);
        this.ctx = this.canvas.getContext('2d');
        this.gbarLife = new Image();
        this.gbarLife.src = 'assets/tile/gbar_life.png';
        this.gbarRing = new Image();
        this.gbarRing.src = 'assets/tile/gbar_ring.png';
        this.gbarCanvas = document.createElement('canvas');
        this.canvas.insertAdjacentElement('afterend', this.gbarCanvas);
        this.gbarCtx = this.gbarCanvas.getContext('2d');
        this.gbarCanvas.width = 945;
        this.gbarCanvas.height = 60;
        this.gbarCanvas.classList.add('gbar');
        this.view = { x: 0, y: 0, width: this.canvas.width, height: this.canvas.height };
        this.sprites = {
            ball: new Sprite(99, 1),
            bigball: new Sprite(1, 1, 54, 54),
            throne: new Sprite(309, 1, 80, 80),
            B: new Sprite(85, 165),
            T: new Sprite(891, 1),
            Y: new Sprite(1, 165),
            P: new Sprite(559, 1),
            O: new Sprite(601, 1),
            S: new Sprite(517, 1),
            D: new Sprite(225, 1),
            '%': new Sprite(267, 1),
            C: new Sprite(141, 1),
            A: new Sprite(183, 1),
            L: new Sprite(391, 1),
            pop: new Sprite(58, 1),
            Z: new Sprite(127, 165),
            V: new Sprite(169, 165),
            X: new Sprite(211, 165),
            N: new Sprite(253, 165),
            I: new Sprite(43, 165),
            G: new Sprite(1, 83, 80, 80),
            '=': new Sprite(802, 83, 80, 80),
            R: new Sprite(849, 1, 40, 80),
            E: new Sprite(767, 1, 80, 40),
            Q: new Sprite(725, 1, 40, 80),
            W: new Sprite(643, 1, 80, 40),
            '0': new Sprite(295, 165),
            '6': new Sprite(475, 1),
            '7': new Sprite(433, 1),
        };
    }
    setScroll(dx, dy) { this.view.x = dx; this.view.y = dy; }
    drawTile(tile, i, j) {
        let x = i * Tile.size;
        let y = j * Tile.size;
        if (this.sprites[tile]) {
            this.drawSprite(x, y, tile);
            return;
        }
        this.ctx.fillStyle = '#51DAFE';
        if (tile === '-' || tile === '+' || tile === '#' || tile === '*' || tile === '$') return;
        else this.ctx.fillRect(x - this.view.x, y - this.view.y, Tile.size, Tile.size);
    }
    drawSprite(x, y, sprite) {
        this.sprites[sprite].draw(this.ctx, x - this.view.x, y - this.view.y);
    }
    clear() { this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); }
}

// ==================== LevelMap Class ====================
class LevelMap {
    constructor(level) {
        const maps = [
            {
                player: { x: 2, y: 1 },
                tiles: [
                    'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
                    'BB   BBBBBB          BBB         BB         BBB                  BBB      BB  L   BB               BB         BB',
                    'BB   BBBBBB          BBB         R          BB                    BB      BB      BB               BB         BB',
                    'BB   BBBBBB   BB     BBB         +          BB         C          BB  BB  BB  BB  BB  BB           BB         BB',
                    'BB   BBBBBB   BB     BBB  BBBB  BBBB  BBBB  BB                    BB  BB  BB  BB  BB  BB       BBE-BBE-BB     BB',
                    'BB       R    BB          BB     BB     BB                            BB  R   BB  R   BB    BBTBB  C   BBTBB  G#',
                    'BB       +    BB T        BB  T     T   BB        T  T   T   T        BB  +   BB  +   BB    BBBBB      BBBBB  ##',
                    'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'
                ],
                rings: 6
            },
            {
                player: { x: 9, y: 15 },
                tiles: [
                    '                                                                                                              BBBBBBBBBBBBBBBBBBBBBBBB',
                    '                                                                                                              BBC                   BB',
                    '                                                                                                              BB          R         BB',
                    '                                                                                                              BB          +         BB',
                    '                                                                                                              BBBBBBBBBBBBBB        BB',
                    '                                                                                                              BB                    G#',
                    '                                                                                                              BB                    ##',
                    '                                                                                                              BB   BBBBBBBBBBBBBBBBBBB',
                    '                                                                                                              BB                    BB',
                    '                                                                                                              BB                    BB',
                    '                                                                                                              BBBB      BB  BB      BB',
                    '                                                                                                              BBC      BB    BB     BB',
                    '                                                                                                              BB      BB      BB    BB',
                    '                                                                                                              BB     BB   T    BB   BB',
                    'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBE-BB',
                    'BB                    R   BB      BB     R                        BB        C           BB         BB         R   BB         BB     BB',
                    'BB                    +   BB      BB     +                        BB                    BB         BB         +   BB         BB     BB',
                    'BB             BBBBBBBBB  BB  BB         BBBBB                    BB          XZ        BB         R          BB  BB    BB   BB  BBBBB',
                    'BB             BB     BB  BB  BB         BBBBB                    BB       XBBZ         BB         +          BB  BB  BBBB          BB',
                    'BB             BB L           BB         BBBBB                    R       XBBBBZ        R          BB         BB      L BB          BB',
                    'BB           T BB             BBP        BBBBB                    +      XBBBBBBZ       +          BB         BB        BB        T BB',
                    'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBDDDDDDDDDBBBBBBBBBBBBBBBBBBBBBBBB'
                ],
                rings: 8,
                enemies: [
                    { x: 2, y: 15, d: 0 }, { x: 4, y: 15, d: 0 }, { x: 49, y: 15, d: 0 },
                    { x: 55, y: 15, d: 0 }, { x: 61, y: 15, d: 0 }, { x: 93, y: 15, d: 0 }
                ]
            },
            {
                player: { x: 99, y: 22 },
                tiles: [
                    '                      BBBBBBBBBBBBBBBBBBBBBBBB                                                                                        ',
                    '                      BBBBN              BBBBB                                                                                        ',
                    '                      BBBB               BBBBB                                                                                        ',
                    '                      BBG#               BBBBB                                                                                        ',
                    '                      BB##               BBBBB                                                                                        ',
                    '                      BBBBZ              BBBBB                                                                                        ',
                    '                      BBBBBBBBBBBB          BB                                                                                        ',
                    '                      BBBBBBBBBBBB          BB                                                                                        ',
                    '                      BB    C               BB                                                                                        ',
                    '                      BB                    BB                                                                                        ',
                    '                      BB                    BB                                                                                        ',
                    '                      BB                    BB                                                                                        ',
                    '                      BB              T     BB                                                                                        ',
                    '                      BB              BBIIIIBB                                                                                        ',
                    'BBBBBBBBBBBBBBBBBBBBBBBB                    BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB                      ',
                    'BBL                                                     R                 R    R                R             BB                      ',
                    'BB                                                      +                 +    +                +             BB                      ',
                    'BBE-                         XIIIIZ                  BBZ  XBB             VBBBBN        BB                    BB                      ',
                    'BBC                   BBBBBBBBBBBBBZ              X  BBBZXBBB  Z           VBBN         BB      BB    BB  C   BB                      ',
                    'BB                    BBBBBBBBBBBBBBZ            XB  BBBBBBBB  BZ     XT Z      XT Z    BB      BB    BB      BB                      ',
                    'BB                    BBBBBBBBBBBBBBBZ          XBB  BB    BB  BBZ   XBBBBZ T  XBBBBZ   BB  T   BB    BB  DD  BB                      ',
                    'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB    BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
                    '                      BB    BB        BB                                               VBBBB  BBBN    VBBB  BBBBC                 C BB',
                    '                      BB L  BB        BB                                                BBBB  BBN      VBB  BBBB                    BB',
                    '                      BB    BB        BB    BB                       II  II    II  II   BBBB  BN  XBBZ  VB  BBBBBBBB          BBBBBBBB',
                    '                      BB    BB        BB    BB    X    Z X   Z        IIII  C   IIII    BBBB  N  XBBBBZ  V  BBBBBBBN          VBBBBBBB',
                    '                      BB                    BB   XB    BZB   BZ       IIII      IIII            XBBBBBBZ          R            R  O BB',
                    '                      BB                    BB     IIII   III         IIIIIIIIIIIIII           XBBBBBBBBZ         +            +  P BB',
                    '                      BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'
                ],
                rings: 7,
                enemies: [
                    { x: 5, y: 19, d: 1, dist: 15 }, { x: 51, y: 15, d: 0 }, { x: 61, y: 15, d: 0 },
                    { x: 92, y: 22, d: 0 }, { x: 106, y: 22, d: 0 }, { x: 118, y: 22, d: 0 },
                    { x: 106, y: 22, d: 0 }, { x: 122, y: 22, d: 0 }, { x: 31, y: 22, d: 0 },
                    { x: 33, y: 22, d: 0 }, { x: 35, y: 22, d: 0 }
                ]
            }
        ];
        return maps[level];
    }
}

// ==================== Level Class ====================
class Level {
    constructor(game, n) {
        this.game = game;
        this.game.currentLevel = n;
        this.map = new LevelMap(n);
        this.tiles = [];
        this.entities = [];
        this.ringsCollected = 0;
        if (this.game.currentLevel === 1 || this.game.currentLevel === 2) this.game.isBig = true;
        this.player = new Player(this.game, this.map.player);
        this.entities.push(this.player);
        this.game.checkpoint = { x: this.map.player.x * Tile.size, y: this.map.player.y * Tile.size };
        if (this.map.enemies) {
            for (let enemy of this.map.enemies) {
                this.entities.push(new Enemy(this.game, enemy.x * Tile.size, enemy.y * Tile.size, enemy.d, enemy.dist));
            }
        }
    }
    getCoords(x, y) { return [Math.floor(x / Tile.size), Math.floor(y / Tile.size)]; }
    inBounds(i, j) { return !(i < 0 || i >= this.map.tiles[0].length || j < 0 || j >= this.map.tiles.length); }
    getTile(x, y) {
        const [i, j] = this.getCoords(x, y);
        if (!this.inBounds(i, j)) return ' ';
        return this.map.tiles[j][i];
    }
    clearTile(x, y, z) {
        const [i, j] = this.getCoords(x, y);
        const k = z || ' ';
        if (this.inBounds(i, j)) {
            const line = this.map.tiles[j];
            this.map.tiles[j] = line.slice(0, i) + k + line.slice(i + 1);
        }
    }
    update() { this.entities.map(entity => entity.update()); }
    showGbar() {
        const gbarCtx = this.game.canvas.gbarCtx;
        gbarCtx.clearRect(0, 0, 945, 60);
        gbarCtx.drawImage(this.game.canvas.gbarLife, 10, 12, 36, 36);
        gbarCtx.fillStyle = '#fff';
        gbarCtx.font = '36px GameFont';
        gbarCtx.textAlign = 'left';
        gbarCtx.fillText('X ' + this.game.lives, 55, 42);
        let ringX;
        for (let j = 0; j < (this.map.rings - Math.ceil(this.ringsCollected / 2)); j++) {
            ringX = 120 + (j * 20);
            gbarCtx.drawImage(this.game.canvas.gbarRing, ringX, 15, 15, 35);
        }
        gbarCtx.textAlign = 'right';
        gbarCtx.fillText(this.game.score, 930, 42);
        gbarCtx.font = '24px GameFont';
        gbarCtx.fillText('LEVEL ' + (this.game.currentLevel + 1), 500, 38);
    }
    draw() {
        this.showGbar();
        let playerX = Math.floor(this.player.x);
        let playerY = Math.floor(this.player.y);
        let dx, dy;
        if (playerX <= 445) dx = 0;
        else if (playerX > (Tile.size * this.map.tiles[0].length - 515)) dx = Tile.size * this.map.tiles[0].length - 960;
        else dx = this.player.x - 445;
        if (playerY <= 235) dy = 0;
        else if (playerY > (Tile.size * this.map.tiles.length - 305)) dy = Tile.size * this.map.tiles.length - 540;
        else dy = this.player.y - 235;
        this.game.canvas.setScroll(dx, dy);
        for (let j = 0; j < this.map.tiles.length; j++) {
            const line = this.map.tiles[j];
            for (let i = 0; i < line.length; i++) {
                const tile = line[i];
                this.drawTile(tile, i, j);
                if (tile === 'G') {
                    if (Math.ceil(this.ringsCollected / 2) === this.map.rings) {
                        let currentLine = this.map.tiles[j];
                        let nextLine = this.map.tiles[j + 1];
                        this.player.passedAllRings = true;
                        currentLine = currentLine.slice(0, i) + '=' + currentLine.slice(i + 1);
                        currentLine = currentLine.slice(0, i + 1) + '$' + currentLine.slice(i + 2);
                        this.map.tiles[j] = currentLine;
                        nextLine = nextLine.slice(0, i) + '$' + nextLine.slice(i + 1);
                        nextLine = nextLine.slice(0, i + 1) + '$' + nextLine.slice(i + 2);
                        this.map.tiles[j + 1] = nextLine;
                    }
                }
            }
        }
        for (let entity of this.entities) {
            if (entity.dead) {
                let index = this.entities.indexOf(entity);
                this.entities.splice(index, 1);
            }
        }
        this.entities.map(entity => entity.draw());
    }
    drawTile(tile, i, j) { this.game.canvas.drawTile(tile, i, j); }
}

// ==================== Game Class ====================
class Game {
    constructor(containerId, options) {
        this.input = null;
        this.level = null;
        this.canvas = null;
        this.frame = 1;
        this.animator = null;
        this.lives = 3;
        this.restart = false;
        this.nextLevel = false;
        this.currentLevel = 0;
        this.lastLevel = 3;
        this.options = options;
        this.containerId = containerId;
        this.levelComplete = false;
        this.gameOver = false;
        this.gameWon = false;
        this.score = 0;
        this.stars = 0;
        this.checkpoint = { x: 0, y: 0, big: false };
        this.levelsCompleted = 0;
        this.isBig = false;
        this.canBounce = false;
        this.floatUp = true;
        this.inWater = false;
        this.gameData = this.readGameData();
        this.bg = new Image();
        this.bg.src = 'assets/bg/level-select.png';
        this.startCanvas = null;
        this.levelCanvas = null;
        
        this.gestureController = null;
        this.gameControlActive = false;
        
        // Khởi tạo hệ thống âm thanh
        this.soundManager = new SoundManager();
        
        this.start();
        this.initGestureControl();
        this.initSoundControls();
    }
    
    initSoundControls() {
        const toggleMusicBtn = document.getElementById('toggleMusicBtn');
        const toggleSfxBtn = document.getElementById('toggleSfxBtn');
        
        if (toggleMusicBtn) {
            toggleMusicBtn.addEventListener('click', () => {
                const isEnabled = this.soundManager.toggleMusic();
                toggleMusicBtn.textContent = isEnabled ? '🎵' : '🔇';
            });
        }
        
        if (toggleSfxBtn) {
            toggleSfxBtn.addEventListener('click', () => {
                const isEnabled = this.soundManager.toggleSfx();
                toggleSfxBtn.textContent = isEnabled ? '🔊' : '🔈';
            });
        }
    }
    
    initGestureControl() {
        const self = this;
        this.gestureController = new HandGestureController(
            null,
            null,
            (left, right, up) => {
                if (this.gameControlActive && self.input && self.level) {
                    self.input.setGesture(left, right, up);
                }
            },
            () => {
                if (this.gameControlActive && self.level && !self.levelComplete) {
                    self.exitToMenu();
                }
            },
            () => {
                if (this.gameControlActive && self.level && self.levelComplete === false) {
                    if (self.currentLevel < self.lastLevel - 1) {
                        self.nextLevelByGesture();
                    }
                }
            }
        );
    }
    
    nextLevelByGesture() {
        this.nextLevel = true;
        this.levelComplete = false;
    }
    
    exitToMenu() {
        if (this.animator) {
            window.cancelAnimationFrame(this.animator);
            this.animator = null;
        }
        if (this.canvas) {
            const container = document.getElementById(this.containerId);
            if (this.canvas.canvas && this.canvas.canvas.parentNode) container.removeChild(this.canvas.canvas);
            if (this.canvas.gbarCanvas && this.canvas.gbarCanvas.parentNode) container.removeChild(this.canvas.gbarCanvas);
            this.canvas = null;
        }
        if (this.levelCanvas && this.levelCanvas.parentNode) {
            this.levelCanvas.parentNode.removeChild(this.levelCanvas);
            this.levelCanvas = null;
        }
        this.level = null;
        this.input = null;
        this.gameControlActive = false;
        this.start();
    }
    
    loop() {
        if (this.update()) {
            this.render();
            this.animator = window.requestAnimationFrame(this.loop.bind(this));
        }
    }

    update() {
        if (this.lives <= 0) {
            this.gameWon = false;
            this.isBig = false;
            this.end();
            return false;
        }
        if (this.levelComplete) {
            this.gameWon = true;
            this.isBig = false;
            if (this.level) this.level.ringsCollected = 0;
            this.end();
            this.score = 0;
            this.lives = 3;
            return false;
        }
        if (this.nextLevel) {
            this.currentLevel++;
            this.nextLevel = false;
            this.restart = true;
        }
        if (this.restart) {
            this.restart = false;
            this.gameWon = false;
            this.level = new Level(this, this.currentLevel);
            if (this.input) this.input.clear();
            this.frame = 1;
        }
        if (this.input) this.input.update();
        if (this.level) this.level.update();
        this.frame++;
        return true;
    }

    render() {
        if (this.level) this.level.draw();
    }

    readGameData() {
        let gameData;
        if (localStorage.getItem('gameData') === null) {
            gameData = [
                { locked: false, stars: 0 },
                { locked: true, stars: 0 },
                { locked: true, stars: 0 }
            ];
        } else {
            gameData = JSON.parse(localStorage.getItem('gameData'));
            if (gameData.length > 3) gameData = gameData.slice(0, 3);
        }
        return gameData;
    }

    saveGameData() {
        localStorage.setItem('gameData', JSON.stringify(this.gameData));
    }

    initGameObjects(n) {
        this.input = new Input();
        this.canvas = new Canvas(this.containerId, this.options);
        this.level = new Level(this, n);
        this.gameControlActive = true;
        // Bắt đầu nhạc nền khi vào game
        if (this.soundManager) {
            this.soundManager.startMusic();
        }
    }

    start() {
        const self = this;
        self.startCanvas = document.createElement('canvas');
        const startCanvas = self.startCanvas;
        const startCtx = startCanvas.getContext('2d');
        const playBtn = new Image();
        playBtn.src = 'assets/tile/menu_button_play.png';
        const logo = new Image();
        logo.src = 'assets/tile/menu_logo.png';
        const ball = new Image();
        ball.src = 'assets/tile/ball_small.png';
        const container = document.getElementById(self.containerId);
        container.appendChild(startCanvas);

        startCanvas.width = 960;
        startCanvas.height = 540;

        const drawStartScreen = () => {
            if (!startCanvas.parentNode) return;
            startCtx.drawImage(self.bg, 0, 0, 960, 540);
            startCtx.drawImage(playBtn, 570, 330, 267, 75);
            startCtx.drawImage(logo, 60, 172, 375, 168);
            startCtx.drawImage(ball, 198, 381, 67, 67);
            startCtx.fillStyle = "white";
            startCtx.font = "24px GameFont";
            startCtx.fillText("Nhấn PLAY để bắt đầu", 300, 480);
        };

        drawStartScreen();
        const interval = setInterval(drawStartScreen, 500);
        
        const startScreenEventHandler = (e) => {
            const rect = startCanvas.getBoundingClientRect();
            const scaleX = startCanvas.width / rect.width;
            const scaleY = startCanvas.height / rect.height;
            let xVal = (e.clientX - rect.left) * scaleX;
            let yVal = (e.clientY - rect.top) * scaleY;
            if (xVal > 570 && xVal < 837 && yVal > 330 && yVal < 405) {
                clearInterval(interval);
                window.removeEventListener('click', startScreenEventHandler);
                self.startGame();
            }
        };
        window.addEventListener('click', startScreenEventHandler);
    }
    
    startGame() {
        if (this.startCanvas && this.startCanvas.parentNode) {
            this.startCanvas.parentNode.removeChild(this.startCanvas);
            this.startCanvas = null;
        }
        this.levelSelect();
    }

    levelSelect() {
        const self = this;
        const container = document.getElementById(self.containerId);
        
        if (self.startCanvas && self.startCanvas.parentNode) {
            self.startCanvas.parentNode.removeChild(self.startCanvas);
            self.startCanvas = null;
        }
        
        this.levelCanvas = document.createElement('canvas');
        const levelCanvas = this.levelCanvas;
        const levelCtx = levelCanvas.getContext('2d');
        container.appendChild(levelCanvas);
        levelCanvas.classList.add('level-menu');
        
        const levelUnlocked = new Image();
        levelUnlocked.src = 'assets/tile/lselect_level.png';
        const levelLocked = new Image();
        levelLocked.src = 'assets/tile/lselect_level_locked.png';
        const lockIcon = new Image();
        lockIcon.src = 'assets/tile/lselect_keylock.png';
        const yellowStarIcon = new Image();
        yellowStarIcon.src = 'assets/tile/lselect_star.png';
        const greyStarIcon = new Image();
        greyStarIcon.src = 'assets/tile/lselect_star_grey.png';

        levelCanvas.width = 960;
        levelCanvas.height = 540;

        const drawLevelScreen = () => {
            if (!levelCanvas.parentNode) return;
            levelCtx.drawImage(self.bg, 0, 0, 960, 540);
            levelCtx.fillStyle = '#fff';
            levelCtx.font = '100px GameFont';
            levelCtx.textAlign = 'center';
            let levelX;
            for (let i = 0; i < self.lastLevel; i++) {
                levelX = 180 + (i * 150);
                if (!self.gameData[i].locked) {
                    levelCtx.drawImage(levelUnlocked, levelX, 150, 150, 150);
                    levelCtx.fillText(i + 1, levelX + 75, 232);
                    let smallStarX = 0;
                    for (let j = 0; j < self.gameData[i].stars; j++) {
                        smallStarX = levelX + 15 + (j * 45);
                        levelCtx.drawImage(yellowStarIcon, smallStarX, 255, 30, 30);
                    }
                    for (let k = self.gameData[i].stars; k < 3; k++) {
                        smallStarX = levelX + 15 + (k * 45);
                        levelCtx.drawImage(greyStarIcon, smallStarX, 255, 30, 30);
                    }
                } else {
                    levelCtx.drawImage(levelLocked, levelX, 150, 150, 150);
                    levelCtx.drawImage(lockIcon, levelX + 45, 187, 60, 75);
                }
            }
            levelCtx.font = '50px GameFont';
            levelCtx.fillText('CHỌN MÀN CHƠI', 480, 435);
            levelCtx.font = '20px GameFont';
            levelCtx.fillText("Nhấp chuột vào màn để chơi", 480, 500);
        };

        drawLevelScreen();
        const interval = setInterval(drawLevelScreen, 500);

        const levelClickHandler = (e) => {
            const rect = levelCanvas.getBoundingClientRect();
            const scaleX = levelCanvas.width / rect.width;
            const scaleY = levelCanvas.height / rect.height;
            let xVal = (e.clientX - rect.left) * scaleX;
            let yVal = (e.clientY - rect.top) * scaleY;
            for (let i = 0; i < self.lastLevel; i++) {
                let levelX = 180 + (i * 150);
                if (xVal > levelX && xVal < levelX + 150 && yVal > 150 && yVal < 300) {
                    if (!self.gameData[i].locked) {
                        clearInterval(interval);
                        self.frame = 1;
                        self.score = 0;
                        self.lives = 3;
                        if (levelCanvas.parentNode) levelCanvas.parentNode.removeChild(levelCanvas);
                        self.levelCanvas = null;
                        self.initGameObjects(i);
                        self.loop();
                        window.removeEventListener('click', levelClickHandler);
                        break;
                    }
                }
            }
        };
        window.addEventListener('click', levelClickHandler);
    }

    end() {
        // Dừng nhạc nền khi kết thúc game
        if (this.soundManager) {
            this.soundManager.stopMusic();
        }
        
        const score = this.score;
        const gameWon = this.gameWon;
        const self = this;
        const container = document.getElementById(self.containerId);
        const endCanvas = document.createElement('canvas');
        if (self.canvas && self.canvas.canvas) {
            self.canvas.canvas.insertAdjacentElement('afterend', endCanvas);
        } else {
            container.appendChild(endCanvas);
        }
        const endCtx = endCanvas.getContext('2d');
        const crown = new Image();
        crown.src = 'assets/tile/crown.png';
        const failed = new Image();
        failed.src = 'assets/tile/failed_title.png';
        const yellowstar = new Image();
        yellowstar.src = 'assets/tile/star_yellow.png';
        const greystar = new Image();
        greystar.src = 'assets/tile/star_gray.png';
        const nextBtn = new Image();
        nextBtn.src = 'assets/tile/button_next.png';
        const retryBtnSmall = new Image();
        retryBtnSmall.src = 'assets/tile/small_button_retry.png';
        const retryBtnLarge = new Image();
        retryBtnLarge.src = 'assets/tile/button_retry.png';
        const menuBtn = new Image();
        menuBtn.src = 'assets/tile/button_menu.png';

        endCanvas.width = 720;
        endCanvas.height = 405;
        endCanvas.classList.add('game-finished');

        const drawEndScreen = () => {
            if (!endCanvas.parentNode) return;
            endCtx.fillStyle = '#fff';
            endCtx.fillRect(0, 0, 720, 405);
            endCtx.fillStyle = '#000';
            endCtx.lineWidth = 10;
            endCtx.strokeRect(0, 0, 720, 405);
            endCtx.font = '38px GameFont';
            endCtx.textAlign = 'center';
            let starX;
            let stars = self.gameData[self.currentLevel].stars;
            if (gameWon) {
                endCtx.drawImage(crown, 60, 90, 180, 90);
                endCtx.fillStyle = '#000';
                endCtx.fillText('LEVEL ' + (self.currentLevel + 1), 150, 225);
                endCtx.fillText('COMPLETE', 150, 262);
                endCtx.drawImage(nextBtn, 415, 277, 222, 75);
                endCtx.drawImage(retryBtnSmall, 325, 277, 75, 75);
                endCtx.drawImage(menuBtn, 235, 277, 75, 75);
                for (let j = 0; j < stars; j++) {
                    starX = 442 + (j * 60);
                    endCtx.drawImage(yellowstar, starX, 195);
                }
                for (let i = stars; i < 3; i++) {
                    starX = 442 + (i * 60);
                    endCtx.drawImage(greystar, starX, 195);
                }
            } else {
                endCtx.drawImage(failed, 60, 45, 180, 150);
                endCtx.fillStyle = '#000';
                endCtx.fillText('NICE TRY!', 150, 225);
                endCtx.fillText('LEVEL FAILED', 150, 262);
                endCtx.drawImage(retryBtnLarge, 415, 277, 222, 75);
                endCtx.drawImage(menuBtn, 325, 277, 75, 75);
                for (let i = 0; i < 3; i++) {
                    starX = 442 + (i * 60);
                    endCtx.drawImage(greystar, starX, 195);
                }
            }
            endCtx.fillStyle = 'red';
            endCtx.textAlign = 'right';
            endCtx.font = '70px GameFont';
            endCtx.fillText(score, 585, 165);
        };

        drawEndScreen();
        const interval = setInterval(drawEndScreen, 500);

        const endScreenEventHandler = (e) => {
            const rect = endCanvas.getBoundingClientRect();
            const scaleX = endCanvas.width / rect.width;
            const scaleY = endCanvas.height / rect.height;
            let xVal = (e.clientX - rect.left) * scaleX;
            let yVal = (e.clientY - rect.top) * scaleY;
            if (gameWon) {
                if (xVal > 415 && xVal < 637 && yVal > 277 && yVal < 352) {
                    clearInterval(interval);
                    self.frame = 1;
                    self.score = 0;
                    self.lives = 3;
                    if (self.currentLevel >= (self.lastLevel - 1)) {
                        self.levelComplete = false;
                        if (endCanvas.parentNode) endCanvas.parentNode.removeChild(endCanvas);
                        if (self.canvas) {
                            if (self.canvas.canvas && self.canvas.canvas.parentNode) self.canvas.canvas.parentNode.removeChild(self.canvas.canvas);
                            if (self.canvas.gbarCanvas && self.canvas.gbarCanvas.parentNode) self.canvas.gbarCanvas.parentNode.removeChild(self.canvas.gbarCanvas);
                            self.canvas = null;
                        }
                        window.removeEventListener('click', endScreenEventHandler);
                        self.start();
                    } else {
                        self.nextLevel = true;
                        self.levelComplete = false;
                        if (endCanvas.parentNode) endCanvas.parentNode.removeChild(endCanvas);
                        window.removeEventListener('click', endScreenEventHandler);
                        if (self.animator) window.cancelAnimationFrame(self.animator);
                        self.loop();
                    }
                }
                else if (xVal > 325 && xVal < 400 && yVal > 277 && yVal < 352) {
                    clearInterval(interval);
                    self.restart = true;
                    self.lives = 3;
                    self.score = 0;
                    self.levelComplete = false;
                    if (endCanvas.parentNode) endCanvas.parentNode.removeChild(endCanvas);
                    window.removeEventListener('click', endScreenEventHandler);
                    if (self.animator) window.cancelAnimationFrame(self.animator);
                    self.loop();
                }
                else if (xVal > 235 && xVal < 310 && yVal > 277 && yVal < 352) {
                    clearInterval(interval);
                    self.lives = 3;
                    self.score = 0;
                    self.levelComplete = false;
                    if (endCanvas.parentNode) endCanvas.parentNode.removeChild(endCanvas);
                    if (self.canvas) {
                        if (self.canvas.canvas && self.canvas.canvas.parentNode) self.canvas.canvas.parentNode.removeChild(self.canvas.canvas);
                        if (self.canvas.gbarCanvas && self.canvas.gbarCanvas.parentNode) self.canvas.gbarCanvas.parentNode.removeChild(self.canvas.gbarCanvas);
                        self.canvas = null;
                    }
                    self.gameControlActive = false;
                    window.removeEventListener('click', endScreenEventHandler);
                    self.start();
                }
            } else {
                if (xVal > 415 && xVal < 637 && yVal > 277 && yVal < 352) {
                    clearInterval(interval);
                    self.restart = true;
                    self.lives = 3;
                    self.score = 0;
                    if (endCanvas.parentNode) endCanvas.parentNode.removeChild(endCanvas);
                    window.removeEventListener('click', endScreenEventHandler);
                    if (self.animator) window.cancelAnimationFrame(self.animator);
                    self.loop();
                }
                else if (xVal > 325 && xVal < 400 && yVal > 277 && yVal < 352) {
                    clearInterval(interval);
                    if (endCanvas.parentNode) endCanvas.parentNode.removeChild(endCanvas);
                    if (self.canvas) {
                        if (self.canvas.canvas && self.canvas.canvas.parentNode) self.canvas.canvas.parentNode.removeChild(self.canvas.canvas);
                        if (self.canvas.gbarCanvas && self.canvas.gbarCanvas.parentNode) self.canvas.gbarCanvas.parentNode.removeChild(self.canvas.gbarCanvas);
                        self.canvas = null;
                    }
                    self.gameControlActive = false;
                    window.removeEventListener('click', endScreenEventHandler);
                    self.start();
                }
            }
        };
        window.addEventListener('click', endScreenEventHandler);
    }
}

// ==================== Khởi động game ====================
let game = new Game('gameArea', { width: 960, height: 540 });

window.addEventListener('keydown', (e) => {
    if (e.keyCode === 32 && game.gameOver) {
        const parentElement = document.getElementById(game.containerId);
        while (parentElement.firstChild) {
            parentElement.removeChild(parentElement.firstChild);
        }
        game = new Game('gameArea', { width: 960, height: 540 });
    }
});