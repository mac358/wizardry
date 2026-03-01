// 深淵の迷宮 - Canvas描画エンジン

class Renderer {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.width = CONSTANTS.SCREEN_WIDTH;
        this.height = CONSTANTS.SCREEN_HEIGHT;

        // フォント設定
        this.ctx.imageSmoothingEnabled = false;
        this.fontSize = 16;
        this.fontFamily = "'MS Gothic', 'Hiragino Kaku Gothic ProN', monospace";
    }

    // 画面クリア
    clear(color = COLORS.BLACK) {
        this.ctx.fillStyle = color;
        this.ctx.fillRect(0, 0, this.width, this.height);
    }

    // テキスト描画
    drawText(text, x, y, color = COLORS.WHITE, size = 16, align = 'left') {
        this.ctx.fillStyle = color;
        this.ctx.font = `${size}px ${this.fontFamily}`;
        this.ctx.textAlign = align;
        this.ctx.textBaseline = 'top';
        this.ctx.fillText(text, x, y);
    }

    // 矩形描画
    drawRect(x, y, w, h, color, fill = true) {
        if (fill) {
            this.ctx.fillStyle = color;
            this.ctx.fillRect(x, y, w, h);
        } else {
            this.ctx.strokeStyle = color;
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(x, y, w, h);
        }
    }

    // 線描画
    drawLine(x1, y1, x2, y2, color, width = 1) {
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = width;
        this.ctx.beginPath();
        this.ctx.moveTo(x1, y1);
        this.ctx.lineTo(x2, y2);
        this.ctx.stroke();
    }

    // ─────────────────────────────────────────
    // タイトル画面描画
    // ─────────────────────────────────────────
    drawTitleScreen(selectedIndex) {
        this.clear();

        // タイトルロゴ
        this.drawText('深淵の迷宮', this.width / 2, 80, COLORS.CYAN, 48, 'center');
        this.drawText('ABYSS LABYRINTH', this.width / 2, 140, COLORS.DARK_CYAN, 24, 'center');

        // 装飾ライン
        this.drawLine(100, 180, 540, 180, COLORS.DARK_GRAY, 2);

        // メニュー
        const menuItems = ['冒険を始める', '続きから', '操作説明'];
        const menuY = 250;

        menuItems.forEach((item, index) => {
            const color = index === selectedIndex ? COLORS.YELLOW : COLORS.WHITE;
            const prefix = index === selectedIndex ? '▶ ' : '  ';
            this.drawText(prefix + item, this.width / 2, menuY + index * 40, color, 24, 'center');
        });

        // 著作権表示
        this.drawText('© 2024 Original Game', this.width / 2, 430, COLORS.DARK_GRAY, 14, 'center');
        this.drawText('Press Z to Select', this.width / 2, 450, COLORS.LIGHT_GRAY, 14, 'center');
    }

    // ─────────────────────────────────────────
    // 一人称ダンジョン視点描画
    // ─────────────────────────────────────────
    drawDungeonView(dungeon) {
        // 3Dビュー領域
        const viewHeight = CONSTANTS.VIEW_HEIGHT;
        this.drawRect(0, 0, this.width, viewHeight, COLORS.BLACK);

        // 壁情報取得
        const walls = dungeon.getViewWalls();

        // 遠くから手前へ描画
        for (let d = 3; d >= 0; d--) {
            this.drawWallLayer(walls[d], d);
        }

        // 特殊タイル描画（階段、扉等）
        this.drawSpecialTiles(dungeon);
    }

    // 壁レイヤー描画
    drawWallLayer(wallInfo, distance) {
        const viewHeight = CONSTANTS.VIEW_HEIGHT;
        const centerX = this.width / 2;
        const centerY = viewHeight / 2;

        // 距離による縮小率
        const scale = 1 - distance * 0.22;
        const depth = distance * 60;

        const wallWidth = this.width * scale / 2;
        const wallHeight = viewHeight * scale / 2;

        const left = centerX - wallWidth;
        const right = centerX + wallWidth;
        const top = centerY - wallHeight;
        const bottom = centerY + wallHeight;

        // 壁の色（距離で暗く）
        const brightness = Math.floor(150 - distance * 35);
        const wallColor = `rgb(${brightness}, ${brightness}, ${brightness + 20})`;
        const darkColor = `rgb(${brightness - 40}, ${brightness - 40}, ${brightness - 20})`;

        // 正面の壁
        if (wallInfo.front === TILE.WALL) {
            this.ctx.fillStyle = wallColor;
            this.ctx.fillRect(left, top, wallWidth * 2, wallHeight * 2);

            // レンガ模様
            this.drawBrickPattern(left, top, wallWidth * 2, wallHeight * 2, distance);
        }

        // 左の壁
        if (wallInfo.left === TILE.WALL) {
            const prevScale = 1 - (distance - 1) * 0.22;
            const prevWidth = distance > 0 ? this.width * prevScale / 2 : this.width / 2;
            const prevHeight = distance > 0 ? viewHeight * prevScale / 2 : viewHeight / 2;
            const prevLeft = centerX - prevWidth;
            const prevTop = centerY - prevHeight;
            const prevBottom = centerY + prevHeight;

            this.ctx.fillStyle = darkColor;
            this.ctx.beginPath();
            this.ctx.moveTo(prevLeft, prevTop);
            this.ctx.lineTo(left, top);
            this.ctx.lineTo(left, bottom);
            this.ctx.lineTo(prevLeft, prevBottom);
            this.ctx.closePath();
            this.ctx.fill();
        }

        // 右の壁
        if (wallInfo.right === TILE.WALL) {
            const prevScale = 1 - (distance - 1) * 0.22;
            const prevWidth = distance > 0 ? this.width * prevScale / 2 : this.width / 2;
            const prevHeight = distance > 0 ? viewHeight * prevScale / 2 : viewHeight / 2;
            const prevRight = centerX + prevWidth;
            const prevTop = centerY - prevHeight;
            const prevBottom = centerY + prevHeight;

            this.ctx.fillStyle = darkColor;
            this.ctx.beginPath();
            this.ctx.moveTo(prevRight, prevTop);
            this.ctx.lineTo(right, top);
            this.ctx.lineTo(right, bottom);
            this.ctx.lineTo(prevRight, prevBottom);
            this.ctx.closePath();
            this.ctx.fill();
        }

        // 床
        this.ctx.fillStyle = `rgb(${40 + distance * 10}, ${30 + distance * 8}, ${20 + distance * 5})`;
        const floorY = bottom;
        const nextBottom = centerY + viewHeight * (1 - (distance + 1) * 0.22) / 2;
        if (wallInfo.front !== TILE.WALL) {
            this.ctx.fillRect(left, floorY, wallWidth * 2, nextBottom - floorY);
        }

        // 天井
        this.ctx.fillStyle = `rgb(${30 + distance * 5}, ${30 + distance * 5}, ${40 + distance * 8})`;
        const ceilY = top;
        const nextTop = centerY - viewHeight * (1 - (distance + 1) * 0.22) / 2;
        if (wallInfo.front !== TILE.WALL) {
            this.ctx.fillRect(left, nextTop, wallWidth * 2, ceilY - nextTop);
        }
    }

    // レンガ模様描画
    drawBrickPattern(x, y, w, h, distance) {
        const brickH = Math.max(8, 20 - distance * 4);
        const brickW = brickH * 2;
        const brightness = Math.floor(100 - distance * 25);

        this.ctx.strokeStyle = `rgb(${brightness}, ${brightness - 10}, ${brightness - 20})`;
        this.ctx.lineWidth = 1;

        let row = 0;
        for (let by = y; by < y + h; by += brickH) {
            const offset = (row % 2) * brickW / 2;
            for (let bx = x + offset; bx < x + w; bx += brickW) {
                this.ctx.strokeRect(bx, by, brickW, brickH);
            }
            row++;
        }
    }

    // 特殊タイル描画（正面）
    drawSpecialTiles(dungeon) {
        const forwardTiles = dungeon.getForwardTiles();
        const viewHeight = CONSTANTS.VIEW_HEIGHT;
        const centerX = this.width / 2;
        const centerY = viewHeight / 2;

        forwardTiles.forEach(tileInfo => {
            const { tile, distance } = tileInfo;
            const scale = 1 - distance * 0.22;
            const size = 60 * scale;
            const yPos = centerY - size / 2 + 20 * scale;

            switch (tile) {
                case TILE.DOOR:
                case TILE.LOCKED_DOOR:
                    this.drawDoor(centerX, yPos, size, tile === TILE.LOCKED_DOOR, distance);
                    break;
                case TILE.STAIRS_DOWN:
                    this.drawStairs(centerX, yPos, size, 'down', distance);
                    break;
                case TILE.STAIRS_UP:
                    this.drawStairs(centerX, yPos, size, 'up', distance);
                    break;
                case TILE.TREASURE:
                    this.drawTreasure(centerX, yPos + size / 2, size * 0.6, distance);
                    break;
            }
        });
    }

    // 扉描画
    drawDoor(x, y, size, locked, distance) {
        const brightness = Math.floor(120 - distance * 25);
        const doorColor = locked ? `rgb(${brightness}, ${brightness - 30}, ${brightness - 60})`
            : `rgb(${brightness - 20}, ${brightness}, ${brightness - 30})`;

        this.ctx.fillStyle = doorColor;
        this.ctx.fillRect(x - size / 2, y, size, size * 1.5);

        // 枠
        this.ctx.strokeStyle = COLORS.DARK_GRAY;
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(x - size / 2, y, size, size * 1.5);

        // ノブ
        if (size > 20) {
            this.ctx.fillStyle = locked ? COLORS.YELLOW : COLORS.LIGHT_GRAY;
            this.ctx.beginPath();
            this.ctx.arc(x + size / 4, y + size * 0.75, size * 0.08, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    // 階段描画
    drawStairs(x, y, size, direction, distance) {
        const brightness = Math.floor(100 - distance * 20);
        const stairColor = `rgb(${brightness}, ${brightness}, ${brightness})`;

        this.ctx.fillStyle = stairColor;

        const stepCount = 4;
        const stepHeight = size / stepCount;
        const stepWidth = size * 0.8;

        for (let i = 0; i < stepCount; i++) {
            const sy = direction === 'down'
                ? y + i * stepHeight
                : y + (stepCount - 1 - i) * stepHeight;
            const sw = stepWidth - i * (stepWidth / stepCount / 2);
            this.ctx.fillRect(x - sw / 2, sy, sw, stepHeight);
        }
    }

    // 宝箱描画
    drawTreasure(x, y, size, distance) {
        const brightness = Math.floor(150 - distance * 30);

        // 箱本体
        this.ctx.fillStyle = `rgb(${brightness}, ${brightness - 50}, 0)`;
        this.ctx.fillRect(x - size / 2, y, size, size * 0.6);

        // フタ
        this.ctx.fillStyle = `rgb(${brightness + 20}, ${brightness - 30}, 20)`;
        this.ctx.fillRect(x - size / 2 - 2, y - size * 0.2, size + 4, size * 0.25);

        // 金具
        this.ctx.fillStyle = COLORS.YELLOW;
        this.ctx.fillRect(x - size * 0.1, y + size * 0.2, size * 0.2, size * 0.2);
    }

    // ─────────────────────────────────────────
    // ダンジョンUI描画
    // ─────────────────────────────────────────
    drawDungeonUI(dungeon, party, message = '') {
        const uiTop = CONSTANTS.VIEW_HEIGHT;

        // UI背景
        this.drawRect(0, uiTop, this.width, this.height - uiTop, COLORS.DARK_BLUE);
        this.drawLine(0, uiTop, this.width, uiTop, COLORS.LIGHT_GRAY, 2);

        // 階層・方角・座標
        const floorText = `B${dungeon.currentFloor}F`;
        const dirText = DIRECTION_SHORT[dungeon.playerDir];
        const posText = `(${dungeon.playerX},${dungeon.playerY})`;

        this.drawText(floorText, 20, uiTop + 10, COLORS.CYAN, 20);
        this.drawText(dirText, 80, uiTop + 10, COLORS.YELLOW, 20);
        this.drawText(posText, 120, uiTop + 10, COLORS.LIGHT_GRAY, 16);

        // コンパス
        this.drawCompass(580, uiTop + 35, dungeon.playerDir);

        // ミニマップ（3D画面の右上に表示）
        this.drawMinimap(dungeon);

        // パーティステータス（簡易）
        let py = uiTop + 40;
        party.members.slice(0, 4).forEach((member, i) => {
            const color = member.isAlive ? COLORS.WHITE : COLORS.RED;
            const hpColor = member.hp < member.maxHP / 4 ? COLORS.RED
                : member.hp < member.maxHP / 2 ? COLORS.YELLOW : COLORS.GREEN;

            this.drawText(`${member.name}`, 20, py, color, 14);
            this.drawText(`HP:${member.hp}/${member.maxHP}`, 120, py, hpColor, 14);
            this.drawText(`MP:${member.mp}/${member.maxMP}`, 220, py, COLORS.CYAN, 14);
            py += 20;
        });

        // メッセージ
        if (message) {
            this.drawRect(20, this.height - 50, this.width - 40, 40, COLORS.BLACK);
            this.drawRect(20, this.height - 50, this.width - 40, 40, COLORS.LIGHT_GRAY, false);
            this.drawText(message, 30, this.height - 42, COLORS.WHITE, 16);
        }

        // 操作ガイド
        this.drawText('↑↓:前後 ←→:回転 Z:決定 X:メニュー', 20, this.height - 18, COLORS.DARK_GRAY, 12);
    }

    // コンパス描画
    drawCompass(x, y, direction) {
        const size = 25;
        const dirs = ['N', 'E', 'S', 'W'];

        // 外枠
        this.ctx.strokeStyle = COLORS.LIGHT_GRAY;
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.arc(x, y, size, 0, Math.PI * 2);
        this.ctx.stroke();

        // 方位
        dirs.forEach((d, i) => {
            const angle = (i * 90 - 90) * Math.PI / 180;
            const dx = x + Math.cos(angle) * (size - 8);
            const dy = y + Math.sin(angle) * (size - 8);
            const color = i === direction ? COLORS.RED : COLORS.DARK_GRAY;
            this.drawText(d, dx, dy - 6, color, 10, 'center');
        });
    }

    // ─────────────────────────────────────────
    // ミニマップ描画
    // ─────────────────────────────────────────
    drawMinimap(dungeon) {
        const mapSize = 7;  // 表示するマスの数（奇数推奨）
        const cellSize = 8; // 1マスのピクセルサイズ
        const padding = 10;
        const mapWidth = mapSize * cellSize;
        const mapHeight = mapSize * cellSize;

        // 右上に配置
        const mapX = this.width - mapWidth - padding - 2;
        const mapY = padding;

        // 背景（半透明の黒）
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(mapX - 2, mapY - 2, mapWidth + 4, mapHeight + 4);

        // 枠線
        this.ctx.strokeStyle = COLORS.DARK_CYAN;
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(mapX - 2, mapY - 2, mapWidth + 4, mapHeight + 4);

        const half = Math.floor(mapSize / 2);
        const revealed = dungeon.revealed[dungeon.currentFloor] || {};
        const map = dungeon.currentMap;

        if (!map) return;

        // マップ描画（プレイヤー中心）
        for (let dy = -half; dy <= half; dy++) {
            for (let dx = -half; dx <= half; dx++) {
                const worldX = dungeon.playerX + dx;
                const worldY = dungeon.playerY + dy;
                const key = `${worldX},${worldY}`;

                const screenX = mapX + (dx + half) * cellSize;
                const screenY = mapY + (dy + half) * cellSize;

                // 未探索マスは描画しない
                if (!revealed[key]) {
                    this.ctx.fillStyle = COLORS.BLACK;
                    this.ctx.fillRect(screenX, screenY, cellSize, cellSize);
                    continue;
                }

                // タイル取得
                const tile = dungeon.getTile(worldX, worldY);

                // タイルに応じた色
                let color;
                switch (tile) {
                    case TILE.WALL:
                        color = COLORS.DARK_GRAY;
                        break;
                    case TILE.FLOOR:
                    case TILE.START:
                        color = COLORS.DARK_BLUE;
                        break;
                    case TILE.DOOR:
                    case TILE.LOCKED_DOOR:
                        color = COLORS.BROWN;
                        break;
                    case TILE.HIDDEN_DOOR:
                        color = COLORS.DARK_BLUE; // 隠し扉は通路に見せる
                        break;
                    case TILE.STAIRS_DOWN:
                        color = COLORS.DARK_GREEN;
                        break;
                    case TILE.STAIRS_UP:
                        color = COLORS.GREEN;
                        break;
                    case TILE.TREASURE:
                        color = COLORS.YELLOW;
                        break;
                    case TILE.TRAP:
                        color = COLORS.DARK_RED;
                        break;
                    case TILE.BOSS:
                        color = COLORS.DARK_MAGENTA;
                        break;
                    default:
                        color = COLORS.DARK_BLUE;
                }

                this.ctx.fillStyle = color;
                this.ctx.fillRect(screenX, screenY, cellSize, cellSize);
            }
        }

        // プレイヤー位置（中央）を描画
        const playerScreenX = mapX + half * cellSize + cellSize / 2;
        const playerScreenY = mapY + half * cellSize + cellSize / 2;

        // プレイヤーマーカー（三角形で方向を示す）
        this.ctx.fillStyle = COLORS.RED;
        this.ctx.beginPath();

        const arrowSize = cellSize * 0.4;
        const angle = (dungeon.playerDir * 90 - 90) * Math.PI / 180;

        // 三角形の頂点を計算
        const tipX = playerScreenX + Math.cos(angle) * arrowSize;
        const tipY = playerScreenY + Math.sin(angle) * arrowSize;
        const leftX = playerScreenX + Math.cos(angle + 2.5) * arrowSize;
        const leftY = playerScreenY + Math.sin(angle + 2.5) * arrowSize;
        const rightX = playerScreenX + Math.cos(angle - 2.5) * arrowSize;
        const rightY = playerScreenY + Math.sin(angle - 2.5) * arrowSize;

        this.ctx.moveTo(tipX, tipY);
        this.ctx.lineTo(leftX, leftY);
        this.ctx.lineTo(rightX, rightY);
        this.ctx.closePath();
        this.ctx.fill();

        // 階層表示
        this.drawText(`B${dungeon.currentFloor}F`, mapX + mapWidth / 2, mapY + mapHeight + 4, COLORS.CYAN, 8, 'center');
    }

    // ─────────────────────────────────────────
    // 町画面描画
    // ─────────────────────────────────────────
    drawTownScreen(selectedIndex, party) {
        this.clear(COLORS.DARK_BLUE);

        // 町名
        this.drawText('≪ エルドラの町 ≫', this.width / 2, 30, COLORS.CYAN, 28, 'center');

        // 施設メニュー
        const facilities = [
            { name: '城門（迷宮へ）', desc: '深淵の迷宮へ向かう' },
            { name: '宿屋', desc: 'HP/MPを全回復（30G）' },
            { name: '教会', desc: '死者を蘇生' },
            { name: '武具店', desc: '装備を購入' },
            { name: '酒場', desc: 'パーティを確認' }
        ];

        const menuX = 60;
        let menuY = 100;

        facilities.forEach((fac, index) => {
            const color = index === selectedIndex ? COLORS.YELLOW : COLORS.WHITE;
            const prefix = index === selectedIndex ? '▶ ' : '  ';
            this.drawText(prefix + fac.name, menuX, menuY, color, 20);
            if (index === selectedIndex) {
                this.drawText(fac.desc, menuX + 250, menuY + 3, COLORS.LIGHT_GRAY, 14);
            }
            menuY += 35;
        });

        // パーティ情報
        this.drawRect(20, 300, this.width - 40, 150, COLORS.BLACK);
        this.drawRect(20, 300, this.width - 40, 150, COLORS.LIGHT_GRAY, false);

        this.drawText('パーティ', 40, 310, COLORS.CYAN, 16);

        let py = 335;
        party.members.forEach((member, i) => {
            const statusColor = member.isAlive ? COLORS.WHITE : COLORS.RED;
            const job = JOB_NAME[member.job];
            this.drawText(`${member.name}`, 40, py, statusColor, 14);
            this.drawText(`Lv${member.level} ${job}`, 140, py, COLORS.LIGHT_GRAY, 14);
            this.drawText(`HP:${member.hp}/${member.maxHP}`, 280, py, COLORS.GREEN, 14);
            this.drawText(`MP:${member.mp}/${member.maxMP}`, 400, py, COLORS.CYAN, 14);
            py += 22;
        });

        // 所持金
        this.drawText(`所持金: ${party.gold}G`, this.width - 150, 310, COLORS.YELLOW, 16);
    }

    // ─────────────────────────────────────────
    // 戦闘画面描画
    // ─────────────────────────────────────────
    drawBattleScreen(battle, ui) {
        this.clear();

        // 戦闘背景
        this.drawBattleBackground();

        // 敵描画
        this.drawEnemies(battle.aliveEnemies);

        // UIパネル
        this.drawBattleUI(battle, ui);
    }

    // 戦闘背景
    drawBattleBackground() {
        // グラデーション背景
        const gradient = this.ctx.createLinearGradient(0, 0, 0, 250);
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(1, '#0f0f1a');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, 250);

        // 床ライン
        this.ctx.fillStyle = '#2a2a4a';
        this.ctx.fillRect(0, 200, this.width, 50);
    }

    // 敵描画
    drawEnemies(enemies) {
        const count = enemies.length;
        const spacing = this.width / (count + 1);

        enemies.forEach((enemy, index) => {
            const x = spacing * (index + 1);
            const y = 140;
            this.drawEnemySprite(enemy, x, y);
        });
    }

    // 敵スプライト描画（モンスター別）
    drawEnemySprite(enemy, x, y) {
        const size = enemy.isBoss ? 100 : 55;

        // 敵タイプ別に描画
        switch (enemy.id) {
            case 'slime':
                this.drawSlime(x, y, size);
                break;
            case 'kobold':
                this.drawKobold(x, y, size);
                break;
            case 'goblin':
                this.drawGoblin(x, y, size);
                break;
            case 'orc':
                this.drawOrc(x, y, size);
                break;
            case 'skeleton':
                this.drawSkeleton(x, y, size);
                break;
            case 'darkbat':
                this.drawDarkbat(x, y, size);
                break;
            case 'ogre':
                this.drawOgre(x, y, size);
                break;
            case 'demon':
                this.drawDemon(x, y, size);
                break;
            case 'valdor':
                this.drawBossDragon(x, y, size);
                break;
            default:
                this.drawGenericEnemy(x, y, size, enemy.spriteColor);
        }

        // 名前とHP
        this.drawText(enemy.name, x, y + size / 2 + 12, COLORS.WHITE, 11, 'center');

        const hpRatio = enemy.hp / enemy.maxHP;
        const hpColor = hpRatio > 0.5 ? COLORS.GREEN : hpRatio > 0.25 ? COLORS.YELLOW : COLORS.RED;
        const hpBarWidth = 50;
        this.drawRect(x - hpBarWidth / 2, y + size / 2 + 26, hpBarWidth, 5, COLORS.DARK_GRAY);
        this.drawRect(x - hpBarWidth / 2, y + size / 2 + 26, hpBarWidth * hpRatio, 5, hpColor);
    }

    // ─────────────────────────────────────────
    // 個別モンスター描画
    // ─────────────────────────────────────────

    // スライム: 半透明ゼリー状、触手
    drawSlime(x, y, size) {
        const s = size * 0.9;

        // 本体（ぷるぷるゼリー）
        this.ctx.fillStyle = 'rgba(100, 220, 100, 0.7)';
        this.ctx.beginPath();
        this.ctx.moveTo(x - s/2, y + s/3);
        this.ctx.quadraticCurveTo(x - s/2, y - s/3, x, y - s/3);
        this.ctx.quadraticCurveTo(x + s/2, y - s/3, x + s/2, y + s/3);
        this.ctx.quadraticCurveTo(x + s/3, y + s/2, x, y + s/2);
        this.ctx.quadraticCurveTo(x - s/3, y + s/2, x - s/2, y + s/3);
        this.ctx.fill();

        // ハイライト
        this.ctx.fillStyle = 'rgba(200, 255, 200, 0.5)';
        this.ctx.beginPath();
        this.ctx.ellipse(x - s/6, y - s/6, s/8, s/10, -0.3, 0, Math.PI * 2);
        this.ctx.fill();

        // 目（2つ）
        this.ctx.fillStyle = COLORS.BLACK;
        this.ctx.beginPath();
        this.ctx.arc(x - s/6, y, s/12, 0, Math.PI * 2);
        this.ctx.arc(x + s/6, y, s/12, 0, Math.PI * 2);
        this.ctx.fill();

        // 輪郭
        this.ctx.strokeStyle = '#2a8a2a';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(x - s/2, y + s/3);
        this.ctx.quadraticCurveTo(x - s/2, y - s/3, x, y - s/3);
        this.ctx.quadraticCurveTo(x + s/2, y - s/3, x + s/2, y + s/3);
        this.ctx.stroke();
    }

    // コボルド: 犬顔獣人、槍持ち
    drawKobold(x, y, size) {
        const s = size;

        // 胴体
        this.ctx.fillStyle = '#8B6914';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y + s/6, s/4, s/3, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 頭（犬顔）
        this.ctx.fillStyle = '#A67C00';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y - s/4, s/4, s/5, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 耳（尖った三角）
        this.ctx.fillStyle = '#A67C00';
        this.ctx.beginPath();
        this.ctx.moveTo(x - s/4, y - s/3);
        this.ctx.lineTo(x - s/6, y - s/2);
        this.ctx.lineTo(x - s/8, y - s/4);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.moveTo(x + s/4, y - s/3);
        this.ctx.lineTo(x + s/6, y - s/2);
        this.ctx.lineTo(x + s/8, y - s/4);
        this.ctx.fill();

        // 鼻
        this.ctx.fillStyle = '#333';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y - s/5, s/12, s/16, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 目
        this.ctx.fillStyle = COLORS.RED;
        this.ctx.beginPath();
        this.ctx.arc(x - s/8, y - s/4, s/16, 0, Math.PI * 2);
        this.ctx.arc(x + s/8, y - s/4, s/16, 0, Math.PI * 2);
        this.ctx.fill();

        // 槍
        this.ctx.strokeStyle = '#654321';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(x + s/3, y - s/3);
        this.ctx.lineTo(x + s/3, y + s/2);
        this.ctx.stroke();

        // 槍先
        this.ctx.fillStyle = COLORS.LIGHT_GRAY;
        this.ctx.beginPath();
        this.ctx.moveTo(x + s/3, y - s/3);
        this.ctx.lineTo(x + s/3 - s/12, y - s/5);
        this.ctx.lineTo(x + s/3 + s/12, y - s/5);
        this.ctx.fill();
    }

    // ゴブリン: 緑小鬼、尖り耳、短剣
    drawGoblin(x, y, size) {
        const s = size;

        // 胴体
        this.ctx.fillStyle = '#2d5a27';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y + s/8, s/4, s/3, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 頭
        this.ctx.fillStyle = '#3d7a37';
        this.ctx.beginPath();
        this.ctx.arc(x, y - s/5, s/4, 0, Math.PI * 2);
        this.ctx.fill();

        // 尖った耳
        this.ctx.fillStyle = '#3d7a37';
        this.ctx.beginPath();
        this.ctx.moveTo(x - s/4, y - s/5);
        this.ctx.lineTo(x - s/2, y - s/3);
        this.ctx.lineTo(x - s/5, y - s/8);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.moveTo(x + s/4, y - s/5);
        this.ctx.lineTo(x + s/2, y - s/3);
        this.ctx.lineTo(x + s/5, y - s/8);
        this.ctx.fill();

        // 目（悪そうな目）
        this.ctx.fillStyle = COLORS.YELLOW;
        this.ctx.beginPath();
        this.ctx.ellipse(x - s/8, y - s/4, s/10, s/14, 0, 0, Math.PI * 2);
        this.ctx.ellipse(x + s/8, y - s/4, s/10, s/14, 0, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.fillStyle = COLORS.BLACK;
        this.ctx.beginPath();
        this.ctx.arc(x - s/8, y - s/4, s/20, 0, Math.PI * 2);
        this.ctx.arc(x + s/8, y - s/4, s/20, 0, Math.PI * 2);
        this.ctx.fill();

        // 口（にやり）
        this.ctx.strokeStyle = COLORS.BLACK;
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(x, y - s/10, s/8, 0.2, Math.PI - 0.2);
        this.ctx.stroke();

        // 短剣
        this.ctx.fillStyle = COLORS.LIGHT_GRAY;
        this.ctx.beginPath();
        this.ctx.moveTo(x + s/3, y);
        this.ctx.lineTo(x + s/2, y + s/6);
        this.ctx.lineTo(x + s/3, y + s/3);
        this.ctx.fill();
    }

    // オーク: 大柄な豚人、棍棒
    drawOrc(x, y, size) {
        const s = size * 1.1;

        // 胴体（がっしり）
        this.ctx.fillStyle = '#5a4a3a';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y + s/8, s/3, s/3, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 頭（豚っぽい）
        this.ctx.fillStyle = '#7a6a5a';
        this.ctx.beginPath();
        this.ctx.arc(x, y - s/4, s/4, 0, Math.PI * 2);
        this.ctx.fill();

        // 鼻（豚鼻）
        this.ctx.fillStyle = '#9a7a6a';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y - s/6, s/8, s/12, 0, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.fillStyle = '#333';
        this.ctx.beginPath();
        this.ctx.arc(x - s/16, y - s/6, s/24, 0, Math.PI * 2);
        this.ctx.arc(x + s/16, y - s/6, s/24, 0, Math.PI * 2);
        this.ctx.fill();

        // 目
        this.ctx.fillStyle = COLORS.RED;
        this.ctx.beginPath();
        this.ctx.arc(x - s/7, y - s/3, s/14, 0, Math.PI * 2);
        this.ctx.arc(x + s/7, y - s/3, s/14, 0, Math.PI * 2);
        this.ctx.fill();

        // 牙
        this.ctx.fillStyle = COLORS.WHITE;
        this.ctx.beginPath();
        this.ctx.moveTo(x - s/8, y - s/10);
        this.ctx.lineTo(x - s/10, y + s/16);
        this.ctx.lineTo(x - s/6, y - s/10);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.moveTo(x + s/8, y - s/10);
        this.ctx.lineTo(x + s/10, y + s/16);
        this.ctx.lineTo(x + s/6, y - s/10);
        this.ctx.fill();

        // 棍棒
        this.ctx.fillStyle = '#654321';
        this.ctx.beginPath();
        this.ctx.moveTo(x - s/2.5, y - s/4);
        this.ctx.lineTo(x - s/2, y + s/3);
        this.ctx.lineTo(x - s/3, y + s/2);
        this.ctx.lineTo(x - s/4, y + s/4);
        this.ctx.fill();
    }

    // スケルトン: 骸骨戦士、剣と盾
    drawSkeleton(x, y, size) {
        const s = size;

        // 肋骨（背骨＋肋骨）
        this.ctx.strokeStyle = '#e8e8d8';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(x, y - s/6);
        this.ctx.lineTo(x, y + s/3);
        this.ctx.stroke();
        for (let i = 0; i < 4; i++) {
            const ry = y - s/10 + i * s/8;
            this.ctx.beginPath();
            this.ctx.moveTo(x - s/5, ry);
            this.ctx.quadraticCurveTo(x, ry + s/16, x + s/5, ry);
            this.ctx.stroke();
        }

        // 頭蓋骨
        this.ctx.fillStyle = '#f0f0e0';
        this.ctx.beginPath();
        this.ctx.arc(x, y - s/3, s/5, 0, Math.PI * 2);
        this.ctx.fill();

        // 目（黒い穴）
        this.ctx.fillStyle = COLORS.BLACK;
        this.ctx.beginPath();
        this.ctx.ellipse(x - s/10, y - s/3, s/14, s/10, 0, 0, Math.PI * 2);
        this.ctx.ellipse(x + s/10, y - s/3, s/14, s/10, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 鼻の穴
        this.ctx.beginPath();
        this.ctx.moveTo(x, y - s/4);
        this.ctx.lineTo(x - s/20, y - s/5);
        this.ctx.lineTo(x + s/20, y - s/5);
        this.ctx.fill();

        // 顎
        this.ctx.strokeStyle = '#d8d8c8';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(x, y - s/5, s/8, 0.3, Math.PI - 0.3);
        this.ctx.stroke();

        // 剣
        this.ctx.fillStyle = COLORS.LIGHT_GRAY;
        this.ctx.beginPath();
        this.ctx.moveTo(x + s/3, y - s/2);
        this.ctx.lineTo(x + s/3 + s/16, y);
        this.ctx.lineTo(x + s/3 - s/16, y);
        this.ctx.fill();
        this.ctx.fillStyle = '#654321';
        this.ctx.fillRect(x + s/3 - s/12, y, s/6, s/10);

        // 盾
        this.ctx.fillStyle = '#555';
        this.ctx.beginPath();
        this.ctx.moveTo(x - s/3, y - s/8);
        this.ctx.lineTo(x - s/2, y);
        this.ctx.lineTo(x - s/3, y + s/4);
        this.ctx.lineTo(x - s/5, y);
        this.ctx.fill();
    }

    // ダークバット: コウモリ、翼を広げている
    drawDarkbat(x, y, size) {
        const s = size;

        // 翼（左）
        this.ctx.fillStyle = '#3a1a4a';
        this.ctx.beginPath();
        this.ctx.moveTo(x - s/10, y);
        this.ctx.quadraticCurveTo(x - s/2, y - s/3, x - s/1.8, y);
        this.ctx.quadraticCurveTo(x - s/2.5, y + s/6, x - s/3, y + s/8);
        this.ctx.quadraticCurveTo(x - s/3, y + s/4, x - s/5, y + s/6);
        this.ctx.lineTo(x - s/10, y + s/6);
        this.ctx.fill();

        // 翼（右）
        this.ctx.beginPath();
        this.ctx.moveTo(x + s/10, y);
        this.ctx.quadraticCurveTo(x + s/2, y - s/3, x + s/1.8, y);
        this.ctx.quadraticCurveTo(x + s/2.5, y + s/6, x + s/3, y + s/8);
        this.ctx.quadraticCurveTo(x + s/3, y + s/4, x + s/5, y + s/6);
        this.ctx.lineTo(x + s/10, y + s/6);
        this.ctx.fill();

        // 胴体
        this.ctx.fillStyle = '#5a3a6a';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y + s/10, s/6, s/4, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 頭
        this.ctx.fillStyle = '#5a3a6a';
        this.ctx.beginPath();
        this.ctx.arc(x, y - s/6, s/7, 0, Math.PI * 2);
        this.ctx.fill();

        // 耳（コウモリ耳）
        this.ctx.fillStyle = '#4a2a5a';
        this.ctx.beginPath();
        this.ctx.moveTo(x - s/8, y - s/5);
        this.ctx.lineTo(x - s/5, y - s/2.5);
        this.ctx.lineTo(x - s/16, y - s/4);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.moveTo(x + s/8, y - s/5);
        this.ctx.lineTo(x + s/5, y - s/2.5);
        this.ctx.lineTo(x + s/16, y - s/4);
        this.ctx.fill();

        // 目（赤く光る）
        this.ctx.fillStyle = COLORS.RED;
        this.ctx.beginPath();
        this.ctx.arc(x - s/12, y - s/6, s/16, 0, Math.PI * 2);
        this.ctx.arc(x + s/12, y - s/6, s/16, 0, Math.PI * 2);
        this.ctx.fill();

        // 牙
        this.ctx.fillStyle = COLORS.WHITE;
        this.ctx.beginPath();
        this.ctx.moveTo(x - s/16, y - s/10);
        this.ctx.lineTo(x - s/20, y + s/16);
        this.ctx.lineTo(x - s/12, y - s/10);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.moveTo(x + s/16, y - s/10);
        this.ctx.lineTo(x + s/20, y + s/16);
        this.ctx.lineTo(x + s/12, y - s/10);
        this.ctx.fill();
    }

    // オーガ: 巨大な怪物
    drawOgre(x, y, size) {
        const s = size * 1.15;

        // 胴体（巨大）
        this.ctx.fillStyle = '#7a4a3a';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y + s/10, s/2.5, s/3, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 頭
        this.ctx.fillStyle = '#8a5a4a';
        this.ctx.beginPath();
        this.ctx.arc(x, y - s/4, s/4, 0, Math.PI * 2);
        this.ctx.fill();

        // 目（小さい）
        this.ctx.fillStyle = COLORS.YELLOW;
        this.ctx.beginPath();
        this.ctx.arc(x - s/8, y - s/4, s/16, 0, Math.PI * 2);
        this.ctx.arc(x + s/8, y - s/4, s/16, 0, Math.PI * 2);
        this.ctx.fill();

        // 口（大きい）
        this.ctx.fillStyle = '#2a1a1a';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y - s/8, s/6, s/10, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 牙（大きな牙）
        this.ctx.fillStyle = COLORS.WHITE;
        this.ctx.beginPath();
        this.ctx.moveTo(x - s/6, y - s/8);
        this.ctx.lineTo(x - s/8, y + s/12);
        this.ctx.lineTo(x - s/5, y - s/10);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.moveTo(x + s/6, y - s/8);
        this.ctx.lineTo(x + s/8, y + s/12);
        this.ctx.lineTo(x + s/5, y - s/10);
        this.ctx.fill();

        // 腕（太い）
        this.ctx.fillStyle = '#7a4a3a';
        this.ctx.beginPath();
        this.ctx.ellipse(x - s/2.2, y + s/6, s/8, s/4, 0.3, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.ellipse(x + s/2.2, y + s/6, s/8, s/4, -0.3, 0, Math.PI * 2);
        this.ctx.fill();
    }

    // デーモン: 翼と角、爪
    drawDemon(x, y, size) {
        const s = size * 1.1;

        // 翼（左）
        this.ctx.fillStyle = '#4a1a2a';
        this.ctx.beginPath();
        this.ctx.moveTo(x - s/6, y - s/10);
        this.ctx.lineTo(x - s/1.8, y - s/3);
        this.ctx.lineTo(x - s/2.5, y);
        this.ctx.lineTo(x - s/2, y + s/6);
        this.ctx.lineTo(x - s/4, y + s/10);
        this.ctx.fill();

        // 翼（右）
        this.ctx.beginPath();
        this.ctx.moveTo(x + s/6, y - s/10);
        this.ctx.lineTo(x + s/1.8, y - s/3);
        this.ctx.lineTo(x + s/2.5, y);
        this.ctx.lineTo(x + s/2, y + s/6);
        this.ctx.lineTo(x + s/4, y + s/10);
        this.ctx.fill();

        // 胴体
        this.ctx.fillStyle = '#6a2a3a';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y + s/10, s/4, s/3, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 頭
        this.ctx.fillStyle = '#7a3a4a';
        this.ctx.beginPath();
        this.ctx.arc(x, y - s/5, s/5, 0, Math.PI * 2);
        this.ctx.fill();

        // 角
        this.ctx.fillStyle = '#2a1a1a';
        this.ctx.beginPath();
        this.ctx.moveTo(x - s/6, y - s/4);
        this.ctx.lineTo(x - s/4, y - s/1.8);
        this.ctx.lineTo(x - s/10, y - s/3);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.moveTo(x + s/6, y - s/4);
        this.ctx.lineTo(x + s/4, y - s/1.8);
        this.ctx.lineTo(x + s/10, y - s/3);
        this.ctx.fill();

        // 目（光る）
        this.ctx.fillStyle = COLORS.YELLOW;
        this.ctx.beginPath();
        this.ctx.ellipse(x - s/10, y - s/5, s/12, s/16, 0, 0, Math.PI * 2);
        this.ctx.ellipse(x + s/10, y - s/5, s/12, s/16, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 爪
        this.ctx.strokeStyle = '#1a0a0a';
        this.ctx.lineWidth = 2;
        for (let i = -1; i <= 1; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(x - s/3 + i * s/16, y + s/3);
            this.ctx.lineTo(x - s/3 + i * s/16 - s/20, y + s/2);
            this.ctx.stroke();
            this.ctx.beginPath();
            this.ctx.moveTo(x + s/3 + i * s/16, y + s/3);
            this.ctx.lineTo(x + s/3 + i * s/16 + s/20, y + s/2);
            this.ctx.stroke();
        }
    }

    // ボスドラゴン
    drawBossDragon(x, y, size) {
        const s = size;

        // 翼（大きく広がる）
        this.ctx.fillStyle = '#5a1a2a';
        this.ctx.beginPath();
        this.ctx.moveTo(x - s/4, y);
        this.ctx.lineTo(x - s, y - s/2);
        this.ctx.lineTo(x - s*0.8, y - s/4);
        this.ctx.lineTo(x - s*0.9, y);
        this.ctx.lineTo(x - s*0.7, y + s/6);
        this.ctx.lineTo(x - s/2, y + s/4);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.moveTo(x + s/4, y);
        this.ctx.lineTo(x + s, y - s/2);
        this.ctx.lineTo(x + s*0.8, y - s/4);
        this.ctx.lineTo(x + s*0.9, y);
        this.ctx.lineTo(x + s*0.7, y + s/6);
        this.ctx.lineTo(x + s/2, y + s/4);
        this.ctx.fill();

        // 胴体
        this.ctx.fillStyle = '#7a2a3a';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y + s/6, s/3, s/2.5, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 首
        this.ctx.fillStyle = '#8a3a4a';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y - s/4, s/5, s/4, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 頭
        this.ctx.fillStyle = '#9a4a5a';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y - s/2, s/4, s/5, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 角（3つ）
        this.ctx.fillStyle = '#2a1a1a';
        this.ctx.beginPath();
        this.ctx.moveTo(x, y - s/2);
        this.ctx.lineTo(x, y - s*0.85);
        this.ctx.lineTo(x + s/16, y - s/2);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.moveTo(x - s/6, y - s/2);
        this.ctx.lineTo(x - s/4, y - s*0.75);
        this.ctx.lineTo(x - s/10, y - s/2);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.moveTo(x + s/6, y - s/2);
        this.ctx.lineTo(x + s/4, y - s*0.75);
        this.ctx.lineTo(x + s/10, y - s/2);
        this.ctx.fill();

        // 目（赤く光る）
        this.ctx.fillStyle = '#ff3333';
        this.ctx.shadowColor = '#ff0000';
        this.ctx.shadowBlur = 10;
        this.ctx.beginPath();
        this.ctx.ellipse(x - s/8, y - s/2, s/10, s/14, 0, 0, Math.PI * 2);
        this.ctx.ellipse(x + s/8, y - s/2, s/10, s/14, 0, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.shadowBlur = 0;

        // 口
        this.ctx.fillStyle = '#1a0a0a';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y - s/2.8, s/6, s/12, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // 牙
        this.ctx.fillStyle = COLORS.WHITE;
        this.ctx.beginPath();
        this.ctx.moveTo(x - s/8, y - s/2.8);
        this.ctx.lineTo(x - s/10, y - s/4);
        this.ctx.lineTo(x - s/6, y - s/2.8);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.moveTo(x + s/8, y - s/2.8);
        this.ctx.lineTo(x + s/10, y - s/4);
        this.ctx.lineTo(x + s/6, y - s/2.8);
        this.ctx.fill();
    }

    // 汎用敵（フォールバック）
    drawGenericEnemy(x, y, size, color) {
        this.ctx.fillStyle = color || COLORS.RED;
        this.ctx.beginPath();
        this.ctx.ellipse(x, y, size / 2, size / 2 * 1.2, 0, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = COLORS.WHITE;
        this.ctx.beginPath();
        this.ctx.arc(x - size / 6, y - size / 6, size / 10, 0, Math.PI * 2);
        this.ctx.arc(x + size / 6, y - size / 6, size / 10, 0, Math.PI * 2);
        this.ctx.fill();
    }

    // 戦闘UI
    drawBattleUI(battle, ui) {
        const uiTop = 260;

        // UI背景
        this.drawRect(0, uiTop, this.width, this.height - uiTop, COLORS.BLACK);
        this.drawLine(0, uiTop, this.width, uiTop, COLORS.LIGHT_GRAY, 2);

        // パーティステータス
        this.drawBattlePartyStatus(battle.party, 10, uiTop + 5);

        // コマンドメニューまたはログ
        if (ui.showingLog) {
            this.drawBattleLog(battle.logs, 320, uiTop + 5);
        } else if (battle.phase === 'command' && battle.currentMember) {
            this.drawCommandMenu(battle, ui, 320, uiTop + 5);
        }
    }

    // 戦闘中パーティステータス
    drawBattlePartyStatus(party, x, y) {
        party.members.forEach((member, i) => {
            const my = y + i * 32;
            const nameColor = member.isAlive ? COLORS.WHITE : COLORS.RED;
            const hpColor = member.hp < member.maxHP / 4 ? COLORS.RED
                : member.hp < member.maxHP / 2 ? COLORS.YELLOW : COLORS.GREEN;

            // 行
            const rowMark = member.isInFrontRow ? '前' : '後';
            this.drawText(rowMark, x, my, COLORS.DARK_GRAY, 12);
            this.drawText(member.name, x + 25, my, nameColor, 14);
            this.drawText(`${member.hp}/${member.maxHP}`, x + 120, my, hpColor, 14);
            this.drawText(`${member.mp}/${member.maxMP}`, x + 200, my, COLORS.CYAN, 14);
        });
    }

    // コマンドメニュー描画
    drawCommandMenu(battle, ui, x, y) {
        const member = battle.currentMember;
        if (!member) return;

        this.drawText(`${member.name}のコマンド`, x, y, COLORS.YELLOW, 16);

        if (ui.subMenu === null) {
            // メインコマンド
            const commands = ['攻撃', '防御', '魔法', 'アイテム', '逃走'];
            commands.forEach((cmd, i) => {
                const color = i === ui.selectedIndex ? COLORS.YELLOW : COLORS.WHITE;
                const prefix = i === ui.selectedIndex ? '▶' : ' ';
                this.drawText(`${prefix}${cmd}`, x + 10, y + 25 + i * 22, color, 16);
            });
        } else if (ui.subMenu === 'magic') {
            // 魔法サブメニュー
            this.drawMagicMenu(member, ui, x, y + 25);
        } else if (ui.subMenu === 'item') {
            // アイテムサブメニュー
            this.drawItemMenu(battle, ui, x, y + 25);
        } else if (ui.subMenu === 'target') {
            // ターゲット選択
            this.drawTargetMenu(battle, ui, x, y + 25);
        } else if (ui.subMenu === 'ally_target') {
            // 味方ターゲット選択
            this.drawAllyTargetMenu(battle, ui, x, y + 25);
        }
    }

    // 魔法メニュー描画
    drawMagicMenu(member, ui, x, y) {
        if (member.learnedMagic.length === 0) {
            this.drawText('使える魔法がない', x, y, COLORS.LIGHT_GRAY, 14);
            return;
        }

        member.learnedMagic.forEach((magicId, i) => {
            const magic = MAGIC_DATA[magicId];
            const canUse = member.mp >= magic.mp;
            const color = !canUse ? COLORS.DARK_GRAY
                : i === ui.selectedIndex ? COLORS.YELLOW : COLORS.WHITE;
            const prefix = i === ui.selectedIndex ? '▶' : ' ';
            this.drawText(`${prefix}${magic.name}`, x, y + i * 20, color, 14);
            this.drawText(`MP${magic.mp}`, x + 120, y + i * 20, canUse ? COLORS.CYAN : COLORS.DARK_GRAY, 12);
        });
    }

    // アイテムメニュー描画
    drawItemMenu(battle, ui, x, y) {
        const items = battle.getUsableItems();

        if (items.length === 0) {
            this.drawText('使えるアイテムがない', x, y, COLORS.LIGHT_GRAY, 14);
            return;
        }

        items.forEach((item, i) => {
            const itemData = ITEM_DATA[item.id];
            const color = i === ui.selectedIndex ? COLORS.YELLOW : COLORS.WHITE;
            const prefix = i === ui.selectedIndex ? '▶' : ' ';
            this.drawText(`${prefix}${itemData.name}`, x, y + i * 20, color, 14);
            this.drawText(`x${item.quantity}`, x + 140, y + i * 20, COLORS.LIGHT_GRAY, 12);
        });
    }

    // ターゲット選択描画
    drawTargetMenu(battle, ui, x, y) {
        this.drawText('攻撃対象を選択', x, y, COLORS.YELLOW, 14);

        battle.aliveEnemies.forEach((enemy, i) => {
            const color = i === ui.selectedIndex ? COLORS.YELLOW : COLORS.WHITE;
            const prefix = i === ui.selectedIndex ? '▶' : ' ';
            this.drawText(`${prefix}${enemy.name}`, x, y + 20 + i * 20, color, 14);
        });
    }

    // 味方ターゲット選択描画
    drawAllyTargetMenu(battle, ui, x, y) {
        this.drawText('対象を選択', x, y, COLORS.YELLOW, 14);

        battle.party.members.forEach((member, i) => {
            const canTarget = ui.targetFilter ? ui.targetFilter(member) : true;
            const baseColor = !canTarget ? COLORS.DARK_GRAY
                : member.isAlive ? COLORS.WHITE : COLORS.RED;
            const color = i === ui.selectedIndex ? COLORS.YELLOW : baseColor;
            const prefix = i === ui.selectedIndex ? '▶' : ' ';
            this.drawText(`${prefix}${member.name}`, x, y + 20 + i * 20, color, 14);
        });
    }

    // 戦闘ログ描画
    drawBattleLog(logs, x, y) {
        const maxLines = 8;
        const displayLogs = logs.slice(-maxLines);

        this.drawText('【戦闘ログ】', x, y, COLORS.CYAN, 14);
        displayLogs.forEach((log, i) => {
            this.drawText(log, x, y + 20 + i * 18, COLORS.WHITE, 12);
        });
    }

    // ─────────────────────────────────────────
    // 結果画面描画
    // ─────────────────────────────────────────
    drawResultScreen(result) {
        this.clear();

        if (result.result === 'victory') {
            this.drawText('勝利！', this.width / 2, 100, COLORS.YELLOW, 36, 'center');
            this.drawText(`獲得経験値: ${result.exp}`, this.width / 2, 180, COLORS.WHITE, 20, 'center');
            this.drawText(`獲得ゴールド: ${result.gold}G`, this.width / 2, 220, COLORS.YELLOW, 20, 'center');

            if (result.levelUps && result.levelUps.length > 0) {
                let ly = 280;
                result.levelUps.forEach(lu => {
                    this.drawText(`${lu.name}はレベル${lu.level}になった！`, this.width / 2, ly, COLORS.CYAN, 18, 'center');
                    ly += 30;
                });
            }
        } else if (result.result === 'defeat') {
            this.drawText('全滅…', this.width / 2, 150, COLORS.RED, 36, 'center');
            this.drawText('パーティは力尽きた', this.width / 2, 220, COLORS.LIGHT_GRAY, 20, 'center');
        }

        this.drawText('Zキーで続ける', this.width / 2, 400, COLORS.LIGHT_GRAY, 16, 'center');
    }

    // ─────────────────────────────────────────
    // ショップ画面描画
    // ─────────────────────────────────────────
    drawShopScreen(category, items, selectedIndex, party) {
        this.clear(COLORS.DARK_BLUE);

        this.drawText('≪ 武具店 ≫', this.width / 2, 20, COLORS.CYAN, 24, 'center');
        this.drawText(`所持金: ${party.gold}G`, this.width - 150, 20, COLORS.YELLOW, 16);

        // カテゴリ
        const categories = ['武器', '防具', 'アイテム', '出る'];
        let cx = 50;
        categories.forEach((cat, i) => {
            const color = i === category ? COLORS.YELLOW : COLORS.WHITE;
            this.drawText(cat, cx, 60, color, 16);
            cx += 100;
        });

        // 商品リスト
        if (items && category < 3) {
            items.forEach((itemId, i) => {
                const item = ITEM_DATA[itemId];
                if (!item) return;

                const canBuy = party.gold >= item.price;
                const color = !canBuy ? COLORS.DARK_GRAY
                    : i === selectedIndex ? COLORS.YELLOW : COLORS.WHITE;
                const prefix = i === selectedIndex ? '▶' : ' ';

                this.drawText(`${prefix}${item.name}`, 50, 100 + i * 25, color, 16);
                this.drawText(`${item.price}G`, 300, 100 + i * 25, canBuy ? COLORS.YELLOW : COLORS.DARK_GRAY, 14);

                if (i === selectedIndex) {
                    this.drawText(item.description, 50, 380, COLORS.LIGHT_GRAY, 14);
                }
            });
        }
    }

    // ─────────────────────────────────────────
    // ストーリー画面描画
    // ─────────────────────────────────────────
    drawStoryScreen(lines, currentLine) {
        this.clear();

        const startY = 100;
        const lineHeight = 30;
        const displayLines = lines.slice(0, currentLine + 1);

        displayLines.forEach((line, i) => {
            this.drawText(line, this.width / 2, startY + i * lineHeight, COLORS.WHITE, 18, 'center');
        });

        if (currentLine < lines.length - 1) {
            this.drawText('▼', this.width / 2, 420, COLORS.LIGHT_GRAY, 20, 'center');
        } else {
            this.drawText('Zキーで続ける', this.width / 2, 420, COLORS.LIGHT_GRAY, 16, 'center');
        }
    }

    // ─────────────────────────────────────────
    // エンディング描画
    // ─────────────────────────────────────────
    drawEndingScreen(lines, currentLine) {
        this.clear();

        // 金色の背景効果
        const gradient = this.ctx.createRadialGradient(
            this.width / 2, this.height / 2, 0,
            this.width / 2, this.height / 2, 300
        );
        gradient.addColorStop(0, '#332200');
        gradient.addColorStop(1, '#000000');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);

        const startY = 100;
        const lineHeight = 35;
        const displayLines = lines.slice(0, currentLine + 1);

        displayLines.forEach((line, i) => {
            this.drawText(line, this.width / 2, startY + i * lineHeight, COLORS.YELLOW, 20, 'center');
        });

        if (currentLine >= lines.length - 1) {
            this.drawText('Zキーでタイトルへ', this.width / 2, 440, COLORS.LIGHT_GRAY, 16, 'center');
        }
    }

    // ─────────────────────────────────────────
    // 操作説明画面描画
    // ─────────────────────────────────────────
    drawHelpScreen() {
        this.clear(COLORS.DARK_BLUE);

        this.drawText('≪ 操作説明 ≫', this.width / 2, 30, COLORS.CYAN, 24, 'center');

        const controls = [
            ['↑キー / W', '前進'],
            ['↓キー / S', '後退'],
            ['←キー / A', '左回転'],
            ['→キー / D', '右回転'],
            ['Zキー / Enter', '決定 / 調べる'],
            ['Xキー / Escape', 'キャンセル / メニュー'],
            ['Mキー', 'ミニマップ表示']
        ];

        let y = 100;
        controls.forEach(([key, desc]) => {
            this.drawText(key, 150, y, COLORS.YELLOW, 16);
            this.drawText(desc, 350, y, COLORS.WHITE, 16);
            y += 35;
        });

        this.drawText('Xキーで戻る', this.width / 2, 420, COLORS.LIGHT_GRAY, 16, 'center');
    }
}
