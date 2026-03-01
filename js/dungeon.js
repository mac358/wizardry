// 深淵の迷宮 - ダンジョンシステム

class Dungeon {
    constructor() {
        this.currentFloor = 0;  // 0 = まだ入っていない
        this.playerX = 1;
        this.playerY = 14;
        this.playerDir = DIRECTION.NORTH;
        this.revealed = {};     // 探索済みマス
        this.mapState = {};     // マップ状態（扉開閉、宝箱開封等）
        this.messages = [];
        this.bossDefeated = false;
        this.hasHolyOrb = false;
    }

    // フロア初期化
    initFloor(floor) {
        this.currentFloor = floor;
        const mapData = MAP_DATA[floor];
        if (!mapData) return;

        this.playerX = mapData.startX;
        this.playerY = mapData.startY;
        this.playerDir = mapData.startDir;

        // 探索済みマスを初期化（このフロアの分）
        if (!this.revealed[floor]) {
            this.revealed[floor] = {};
        }
        this.revealCurrentPosition();

        // マップ状態を初期化
        if (!this.mapState[floor]) {
            this.mapState[floor] = {
                treasures: {},
                traps: {},
                doors: {}
            };
        }
    }

    // 現在位置を探索済みに
    revealCurrentPosition() {
        const key = `${this.playerX},${this.playerY}`;
        if (!this.revealed[this.currentFloor]) {
            this.revealed[this.currentFloor] = {};
        }
        this.revealed[this.currentFloor][key] = true;

        // 周囲も少し見える
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                const nx = this.playerX + dx;
                const ny = this.playerY + dy;
                const nkey = `${nx},${ny}`;
                this.revealed[this.currentFloor][nkey] = true;
            }
        }
    }

    // 現在のマップデータ取得
    get currentMap() {
        return MAP_DATA[this.currentFloor];
    }

    // タイル取得
    getTile(x, y) {
        const map = this.currentMap;
        if (!map) return TILE.WALL;
        if (x < 0 || x >= map.width || y < 0 || y >= map.height) {
            return TILE.WALL;
        }
        return map.tiles[y][x];
    }

    // 前方のタイルを取得（視点から見て）
    getForwardTiles() {
        const tiles = [];
        const dir = DIR_VECTOR[this.playerDir];

        for (let distance = 1; distance <= 4; distance++) {
            const x = this.playerX + dir.x * distance;
            const y = this.playerY + dir.y * distance;
            tiles.push({
                x, y,
                tile: this.getTile(x, y),
                distance
            });
        }
        return tiles;
    }

    // 左右の壁情報取得（一人称視点描画用）
    getViewWalls() {
        const walls = [];
        const forward = DIR_VECTOR[this.playerDir];
        const leftDir = (this.playerDir + 3) % 4;
        const rightDir = (this.playerDir + 1) % 4;
        const left = DIR_VECTOR[leftDir];
        const right = DIR_VECTOR[rightDir];

        for (let distance = 0; distance <= 3; distance++) {
            const fx = this.playerX + forward.x * distance;
            const fy = this.playerY + forward.y * distance;

            walls.push({
                distance,
                front: this.getTile(fx + forward.x, fy + forward.y),
                left: this.getTile(fx + left.x, fy + left.y),
                right: this.getTile(fx + right.x, fy + right.y),
                current: this.getTile(fx, fy)
            });
        }
        return walls;
    }

    // 移動可能確認
    canMove(x, y) {
        const tile = this.getTile(x, y);
        const key = `${x},${y}`;
        const state = this.mapState[this.currentFloor];

        switch (tile) {
            case TILE.FLOOR:
            case TILE.STAIRS_DOWN:
            case TILE.STAIRS_UP:
            case TILE.TREASURE:
            case TILE.TRAP:
            case TILE.BOSS:
            case TILE.START:
                return true;

            case TILE.DOOR:
                // 通常の扉は通過可能
                return true;

            case TILE.LOCKED_DOOR:
                // 鍵扉は開いているか確認
                return state.doors[key] === true;

            case TILE.HIDDEN_DOOR:
                // 隠し扉は発見済みなら通過可能
                return state.doors[key] === true;

            default:
                return false;
        }
    }

    // 前進
    moveForward() {
        const dir = DIR_VECTOR[this.playerDir];
        const newX = this.playerX + dir.x;
        const newY = this.playerY + dir.y;

        return this.moveTo(newX, newY);
    }

    // 後退
    moveBackward() {
        const dir = DIR_VECTOR[this.playerDir];
        const newX = this.playerX - dir.x;
        const newY = this.playerY - dir.y;

        return this.moveTo(newX, newY);
    }

    // 指定位置へ移動
    moveTo(x, y) {
        if (!this.canMove(x, y)) {
            return { success: false, message: '進めない！' };
        }

        this.playerX = x;
        this.playerY = y;
        this.revealCurrentPosition();

        return this.checkCurrentTile();
    }

    // 左を向く
    turnLeft() {
        this.playerDir = (this.playerDir + 3) % 4;
    }

    // 右を向く
    turnRight() {
        this.playerDir = (this.playerDir + 1) % 4;
    }

    // 現在位置のタイルをチェック
    checkCurrentTile() {
        const tile = this.getTile(this.playerX, this.playerY);
        const key = `${this.playerX},${this.playerY}`;
        const state = this.mapState[this.currentFloor];
        const map = this.currentMap;

        const result = {
            success: true,
            encounter: false,
            event: null,
            message: null
        };

        switch (tile) {
            case TILE.STAIRS_DOWN:
                result.event = 'stairs_down';
                result.message = '下り階段がある。';
                break;

            case TILE.STAIRS_UP:
                result.event = 'stairs_up';
                result.message = '上り階段がある。';
                break;

            case TILE.TRAP:
                if (!state.traps[key]) {
                    result.event = 'trap';
                    result.message = '罠だ！';
                }
                break;

            case TILE.TREASURE:
                if (!state.treasures[key]) {
                    result.event = 'treasure';
                    result.message = '宝箱がある！';
                }
                break;

            case TILE.BOSS:
                if (map.boss && !map.boss.defeated && !this.bossDefeated) {
                    result.event = 'boss';
                    result.message = '強大な気配を感じる…！';
                }
                break;

            default:
                // ランダムエンカウント判定
                if (Math.random() * 100 < CONSTANTS.ENCOUNTER_RATE) {
                    result.encounter = true;
                }
        }

        return result;
    }

    // 階段使用
    useStairs(direction) {
        const tile = this.getTile(this.playerX, this.playerY);

        if (direction === 'down' && tile === TILE.STAIRS_DOWN) {
            if (this.currentFloor < CONSTANTS.MAX_FLOOR) {
                this.initFloor(this.currentFloor + 1);
                return { success: true, message: `B${this.currentFloor}Fに降りた。` };
            }
        } else if (direction === 'up' && tile === TILE.STAIRS_UP) {
            if (this.currentFloor > 1) {
                this.initFloor(this.currentFloor - 1);
                return { success: true, message: `B${this.currentFloor}Fに上がった。` };
            } else {
                // 地上へ帰還
                return { success: true, message: '地上に戻った！', returnToTown: true };
            }
        }

        return { success: false };
    }

    // 隠し扉を調べる
    searchHiddenDoor() {
        // 周囲4方向の隠し扉を探す
        const found = [];
        for (let d = 0; d < 4; d++) {
            const dir = DIR_VECTOR[d];
            const x = this.playerX + dir.x;
            const y = this.playerY + dir.y;

            if (this.getTile(x, y) === TILE.HIDDEN_DOOR) {
                const key = `${x},${y}`;
                const state = this.mapState[this.currentFloor];
                if (!state.doors[key]) {
                    state.doors[key] = true;
                    found.push({ x, y });
                }
            }
        }

        if (found.length > 0) {
            return { success: true, message: '隠し扉を発見した！' };
        }
        return { success: false, message: '何も見つからなかった。' };
    }

    // 鍵付き扉を開ける
    openLockedDoor(party) {
        const dir = DIR_VECTOR[this.playerDir];
        const x = this.playerX + dir.x;
        const y = this.playerY + dir.y;

        if (this.getTile(x, y) === TILE.LOCKED_DOOR) {
            const key = `${x},${y}`;
            const state = this.mapState[this.currentFloor];

            if (state.doors[key]) {
                return { success: false, message: 'すでに開いている。' };
            }

            if (party.hasItem('dungeonKey')) {
                party.removeItem('dungeonKey');
                state.doors[key] = true;
                return { success: true, message: '鍵を使って扉を開けた！' };
            } else {
                return { success: false, message: '鍵がかかっている…' };
            }
        }

        return { success: false, message: '扉がない。' };
    }

    // 宝箱を開ける
    openTreasure(party) {
        const key = `${this.playerX},${this.playerY}`;
        const state = this.mapState[this.currentFloor];
        const map = this.currentMap;

        if (state.treasures[key]) {
            return { success: false, message: '空の宝箱だ。' };
        }

        const treasureInfo = map.treasures[key];
        if (!treasureInfo) {
            return { success: false, message: '宝箱がない。' };
        }

        state.treasures[key] = true;

        if (treasureInfo.special && treasureInfo.item === 'holyOrb') {
            party.addItem('holyOrb');
            this.hasHolyOrb = true;
            return {
                success: true,
                message: '聖なる宝珠を手に入れた！',
                item: 'holyOrb',
                special: true
            };
        }

        party.addItem(treasureInfo.item);
        const itemData = ITEM_DATA[treasureInfo.item];
        return {
            success: true,
            message: `${itemData.name}を手に入れた！`,
            item: treasureInfo.item
        };
    }

    // 罠処理
    triggerTrap(party) {
        const key = `${this.playerX},${this.playerY}`;
        const state = this.mapState[this.currentFloor];
        const map = this.currentMap;

        if (state.traps[key]) {
            return { success: false, triggered: false };
        }

        const trapInfo = map.traps ? map.traps[key] : null;
        if (!trapInfo) {
            return { success: false, triggered: false };
        }

        // 盗賊がいれば解除可能
        if (party.hasThief()) {
            const thief = party.aliveMembers.find(m => m.job === 'thief');
            const disarmChance = 50 + thief.stats.luk * 2;

            if (Math.random() * 100 < disarmChance) {
                state.traps[key] = true;
                return {
                    success: true,
                    triggered: false,
                    message: `${thief.name}が罠を解除した！`
                };
            }
        }

        // 罠発動
        state.traps[key] = true;
        const damage = trapInfo.damage;
        const damagedMembers = [];

        party.aliveMembers.forEach(member => {
            const actualDamage = Math.max(1, damage - Math.floor(member.stats.luk / 2));
            member.takeDamage(actualDamage);
            damagedMembers.push({ name: member.name, damage: actualDamage });
        });

        return {
            success: false,
            triggered: true,
            message: '罠が発動した！',
            damage: damagedMembers
        };
    }

    // ボス撃破
    defeatBoss() {
        this.bossDefeated = true;
        const map = this.currentMap;
        if (map && map.boss) {
            map.boss.defeated = true;
        }
    }

    // ランダムエンカウント敵取得
    getRandomEncounter() {
        const map = this.currentMap;
        if (!map || !map.encounters) return null;

        const enemies = [];
        const count = 1 + Math.floor(Math.random() * 3); // 1-3体

        for (let i = 0; i < count; i++) {
            const enemyId = map.encounters[Math.floor(Math.random() * map.encounters.length)];
            enemies.push({
                id: enemyId,
                ...ENEMY_DATA[enemyId],
                currentHP: ENEMY_DATA[enemyId].hp
            });
        }

        return enemies;
    }

    // ボス敵取得
    getBossEncounter() {
        const map = this.currentMap;
        if (!map || !map.boss) return null;

        const bossId = map.boss.enemy;
        return [{
            id: bossId,
            ...ENEMY_DATA[bossId],
            currentHP: ENEMY_DATA[bossId].hp
        }];
    }

    // マップ表示用データ取得（ミニマップ）
    getMinimapData() {
        const map = this.currentMap;
        if (!map) return null;

        const data = [];
        const revealed = this.revealed[this.currentFloor] || {};

        for (let y = 0; y < map.height; y++) {
            const row = [];
            for (let x = 0; x < map.width; x++) {
                const key = `${x},${y}`;
                if (revealed[key]) {
                    row.push(map.tiles[y][x]);
                } else {
                    row.push(-1); // 未探索
                }
            }
            data.push(row);
        }

        return {
            tiles: data,
            playerX: this.playerX,
            playerY: this.playerY,
            playerDir: this.playerDir
        };
    }

    // マッパ魔法効果（周囲を明らかに）
    revealSurroundings(radius = 3) {
        for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
                const x = this.playerX + dx;
                const y = this.playerY + dy;
                const key = `${x},${y}`;
                if (!this.revealed[this.currentFloor]) {
                    this.revealed[this.currentFloor] = {};
                }
                this.revealed[this.currentFloor][key] = true;
            }
        }
    }

    // セーブ用データ取得
    toSaveData() {
        return {
            currentFloor: this.currentFloor,
            playerX: this.playerX,
            playerY: this.playerY,
            playerDir: this.playerDir,
            revealed: JSON.parse(JSON.stringify(this.revealed)),
            mapState: JSON.parse(JSON.stringify(this.mapState)),
            bossDefeated: this.bossDefeated,
            hasHolyOrb: this.hasHolyOrb
        };
    }

    // セーブデータから復元
    static fromSaveData(data) {
        const dungeon = new Dungeon();
        dungeon.currentFloor = data.currentFloor;
        dungeon.playerX = data.playerX;
        dungeon.playerY = data.playerY;
        dungeon.playerDir = data.playerDir;
        dungeon.revealed = JSON.parse(JSON.stringify(data.revealed));
        dungeon.mapState = JSON.parse(JSON.stringify(data.mapState));
        dungeon.bossDefeated = data.bossDefeated;
        dungeon.hasHolyOrb = data.hasHolyOrb;
        return dungeon;
    }
}
