// 深淵の迷宮 - メインゲーム

class Game {
    constructor() {
        this.renderer = new Renderer('game-canvas');
        this.party = new Party();
        this.dungeon = new Dungeon();
        this.battle = null;

        this.state = GAME_STATE.TITLE;
        this.prevState = null;
        this.inDungeon = false;

        this.titleIndex = 0;
        this.townIndex = 0;
        this.shopCategory = 0;
        this.shopIndex = 0;

        this.ui = new UIState();
        this.storyDisplay = new StoryDisplay();
        this.battleResult = null;

        this.lastTime = 0;
        this.message = '';
        this.messageTimer = 0;

        this.running = false;
    }

    // ゲーム開始
    async start() {
        // 設定読み込み
        const config = saveManager.loadConfig();
        audioManager.setVolume((config.volume || 50) / 100);
        audioManager.setBGMVolume((config.bgmVolume || 70) / 100);
        audioManager.setSEVolume((config.seVolume || 80) / 100);

        // 音量スライダー設定
        const masterSlider = document.getElementById('volume-master');
        const bgmSlider = document.getElementById('volume-bgm');
        const seSlider = document.getElementById('volume-se');

        if (masterSlider) {
            masterSlider.value = config.volume || 50;
            masterSlider.addEventListener('input', (e) => {
                const vol = parseInt(e.target.value);
                audioManager.setVolume(vol / 100);
                saveManager.saveConfig({ volume: vol, bgmVolume: config.bgmVolume, seVolume: config.seVolume });
            });
        }

        if (bgmSlider) {
            bgmSlider.value = config.bgmVolume || 70;
            bgmSlider.addEventListener('input', (e) => {
                const vol = parseInt(e.target.value);
                audioManager.setBGMVolume(vol / 100);
                saveManager.saveConfig({ volume: config.volume, bgmVolume: vol, seVolume: config.seVolume });
            });
        }

        if (seSlider) {
            seSlider.value = config.seVolume || 80;
            seSlider.addEventListener('input', (e) => {
                const vol = parseInt(e.target.value);
                audioManager.setSEVolume(vol / 100);
                saveManager.saveConfig({ volume: config.volume, bgmVolume: config.bgmVolume, seVolume: vol });
            });
        }

        // オーディオ初期化（ユーザーインタラクションで）
        document.addEventListener('click', () => audioManager.init(), { once: true });
        document.addEventListener('keydown', () => audioManager.init(), { once: true });

        this.running = true;
        this.lastTime = performance.now();
        this.gameLoop();
    }

    // ゲームループ
    gameLoop() {
        if (!this.running) return;

        const now = performance.now();
        const delta = now - this.lastTime;
        this.lastTime = now;

        this.update(delta);
        this.render();

        inputManager.update();
        requestAnimationFrame(() => this.gameLoop());
    }

    // 更新処理
    update(delta) {
        messageManager.update(delta);

        // メッセージタイマー
        if (this.messageTimer > 0) {
            this.messageTimer -= delta;
            if (this.messageTimer <= 0) {
                this.message = '';
            }
        }

        switch (this.state) {
            case GAME_STATE.TITLE:
                this.updateTitle();
                break;
            case GAME_STATE.TOWN:
                this.updateTown();
                break;
            case GAME_STATE.DUNGEON:
                this.updateDungeon();
                break;
            case GAME_STATE.BATTLE:
                this.updateBattle();
                break;
            case GAME_STATE.BATTLE_RESULT:
                this.updateBattleResult();
                break;
            case GAME_STATE.SHOP:
                this.updateShop();
                break;
            case GAME_STATE.INN:
                this.updateInn();
                break;
            case GAME_STATE.TEMPLE:
                this.updateTemple();
                break;
            case GAME_STATE.ENDING:
                this.updateEnding();
                break;
            case GAME_STATE.GAME_OVER:
                this.updateGameOver();
                break;
        }
    }

    // 描画処理
    render() {
        switch (this.state) {
            case GAME_STATE.TITLE:
                this.renderer.drawTitleScreen(this.titleIndex);
                break;
            case GAME_STATE.TOWN:
                this.renderer.drawTownScreen(this.townIndex, this.party);
                break;
            case GAME_STATE.DUNGEON:
                this.renderer.drawDungeonView(this.dungeon);
                this.renderer.drawDungeonUI(this.dungeon, this.party, this.message);
                break;
            case GAME_STATE.BATTLE:
                this.renderer.drawBattleScreen(this.battle, this.ui);
                break;
            case GAME_STATE.BATTLE_RESULT:
                this.renderer.drawResultScreen(this.battleResult);
                break;
            case GAME_STATE.SHOP:
                this.renderShop();
                break;
            case GAME_STATE.INN:
            case GAME_STATE.TEMPLE:
                this.renderer.drawTownScreen(this.townIndex, this.party);
                break;
            case GAME_STATE.ENDING:
                this.renderer.drawEndingScreen(STORY_TEXT.ending, this.storyDisplay.currentLine);
                break;
            case GAME_STATE.GAME_OVER:
                this.renderer.drawStoryScreen(STORY_TEXT.gameOver, this.storyDisplay.currentLine);
                break;
        }
    }

    // ─────────────────────────────────────────
    // タイトル画面
    // ─────────────────────────────────────────
    updateTitle() {
        if (inputManager.isJustPressed('UP')) {
            this.titleIndex = (this.titleIndex - 1 + 3) % 3;
            audioManager.playSE('select');
        }
        if (inputManager.isJustPressed('DOWN')) {
            this.titleIndex = (this.titleIndex + 1) % 3;
            audioManager.playSE('select');
        }

        if (inputManager.isJustPressed('CONFIRM')) {
            audioManager.playSE('select');

            switch (this.titleIndex) {
                case 0: // 新規ゲーム
                    this.startNewGame();
                    break;
                case 1: // 続きから
                    this.loadGame();
                    break;
                case 2: // 操作説明
                    // 簡易的にアラート表示
                    this.showHelp();
                    break;
            }
        }

        audioManager.playBGM('title');
    }

    startNewGame() {
        this.party.initializeDefault();
        this.dungeon = new Dungeon();
        this.inDungeon = false;

        // イントロストーリー表示
        this.storyDisplay.start(STORY_TEXT.intro, () => {
            this.state = GAME_STATE.TOWN;
            this.townIndex = 0;
        });

        this.state = GAME_STATE.ENDING; // 一時的にストーリー表示用
        this.storyDisplay.lines = STORY_TEXT.intro;
        this.storyDisplay.currentLine = 0;
        this.storyDisplay.finished = false;

        // 実際はストーリー表示モード
        this.prevState = 'intro';
    }

    loadGame() {
        const result = saveManager.load();
        if (result.success) {
            this.party = result.data.party;
            this.dungeon = result.data.dungeon;
            this.inDungeon = result.data.inDungeon;

            if (this.inDungeon) {
                this.state = GAME_STATE.DUNGEON;
                audioManager.playBGM('dungeon');
            } else {
                this.state = GAME_STATE.TOWN;
            }

            this.showMessage('ロードしました');
        } else {
            this.showMessage(result.message);
        }
    }

    showHelp() {
        alert(`【操作説明】
↑↓←→: 移動・選択
Z/Enter: 決定
X/Escape: キャンセル・メニュー

【目的】
迷宮の最深部でボスを倒し、
聖なる宝珠を持ち帰ること。`);
    }

    // ─────────────────────────────────────────
    // 町画面
    // ─────────────────────────────────────────
    updateTown() {
        audioManager.playBGM('title');

        if (inputManager.isJustPressed('UP')) {
            this.townIndex = (this.townIndex - 1 + 5) % 5;
            audioManager.playSE('select');
        }
        if (inputManager.isJustPressed('DOWN')) {
            this.townIndex = (this.townIndex + 1) % 5;
            audioManager.playSE('select');
        }

        if (inputManager.isJustPressed('CONFIRM')) {
            audioManager.playSE('select');

            switch (this.townIndex) {
                case 0: // 城門
                    this.enterDungeon();
                    break;
                case 1: // 宿屋
                    this.state = GAME_STATE.INN;
                    break;
                case 2: // 教会
                    this.state = GAME_STATE.TEMPLE;
                    this.ui.selectedIndex = 0;
                    break;
                case 3: // 武具店
                    this.state = GAME_STATE.SHOP;
                    this.shopCategory = 0;
                    this.shopIndex = 0;
                    break;
                case 4: // 酒場
                    this.showPartyStatus();
                    break;
            }
        }
    }

    enterDungeon() {
        // 生存者確認
        if (this.party.aliveMembers.length === 0) {
            this.showMessage('生きているメンバーがいない！');
            return;
        }

        this.inDungeon = true;

        // 前回の位置から再開、または1階から
        if (this.dungeon.currentFloor === 0) {
            this.dungeon.initFloor(1);
        }

        this.state = GAME_STATE.DUNGEON;
        audioManager.playBGM('dungeon');
        this.showMessage('迷宮に入った…');

        // オートセーブ
        quickSave.autoSave(this.getGameData());
    }

    showPartyStatus() {
        let status = '【パーティ状態】\n\n';
        this.party.members.forEach((m, i) => {
            const alive = m.isAlive ? '' : '[死亡]';
            status += `${m.name} ${JOB_NAME[m.job]} Lv${m.level} ${alive}\n`;
            status += `  HP:${m.hp}/${m.maxHP} MP:${m.mp}/${m.maxMP}\n`;
        });
        status += `\n所持金: ${this.party.gold}G`;
        alert(status);
    }

    // ─────────────────────────────────────────
    // 宿屋
    // ─────────────────────────────────────────
    updateInn() {
        if (inputManager.isJustPressed('CONFIRM')) {
            if (this.party.gold >= INN_PRICE) {
                this.party.spendGold(INN_PRICE);
                this.party.restAtInn();
                audioManager.playSE('heal');
                this.showMessage('ゆっくり休んだ。HP/MPが全回復した。');

                // セーブ
                quickSave.save(this.getGameData());
            } else {
                this.showMessage('お金が足りない…');
            }
            this.state = GAME_STATE.TOWN;
        }

        if (inputManager.isJustPressed('CANCEL')) {
            audioManager.playSE('cancel');
            this.state = GAME_STATE.TOWN;
        }
    }

    // ─────────────────────────────────────────
    // 教会
    // ─────────────────────────────────────────
    updateTemple() {
        const deadMembers = this.party.members.filter(m => m.status === STATUS_EFFECT.DEAD);

        if (deadMembers.length === 0) {
            this.showMessage('蘇生が必要な者はいない。');
            this.state = GAME_STATE.TOWN;
            return;
        }

        if (inputManager.isJustPressed('UP')) {
            this.ui.selectedIndex = (this.ui.selectedIndex - 1 + deadMembers.length) % deadMembers.length;
            audioManager.playSE('select');
        }
        if (inputManager.isJustPressed('DOWN')) {
            this.ui.selectedIndex = (this.ui.selectedIndex + 1) % deadMembers.length;
            audioManager.playSE('select');
        }

        if (inputManager.isJustPressed('CONFIRM')) {
            const member = deadMembers[this.ui.selectedIndex];
            const cost = member.level * TEMPLE_PRICE_PER_LEVEL;

            if (this.party.gold >= cost) {
                this.party.spendGold(cost);
                member.revive(100);
                audioManager.playSE('heal');
                this.showMessage(`${member.name}は蘇った！`);
            } else {
                this.showMessage('お金が足りない…');
            }
            this.state = GAME_STATE.TOWN;
        }

        if (inputManager.isJustPressed('CANCEL')) {
            audioManager.playSE('cancel');
            this.state = GAME_STATE.TOWN;
        }
    }

    // ─────────────────────────────────────────
    // 武具店
    // ─────────────────────────────────────────
    updateShop() {
        const categories = [
            SHOP_INVENTORY.weapons,
            SHOP_INVENTORY.armors,
            SHOP_INVENTORY.items
        ];

        if (inputManager.isJustPressed('LEFT')) {
            this.shopCategory = (this.shopCategory - 1 + 4) % 4;
            this.shopIndex = 0;
            audioManager.playSE('select');
        }
        if (inputManager.isJustPressed('RIGHT')) {
            this.shopCategory = (this.shopCategory + 1) % 4;
            this.shopIndex = 0;
            audioManager.playSE('select');
        }

        if (this.shopCategory < 3) {
            const items = categories[this.shopCategory];

            if (inputManager.isJustPressed('UP')) {
                this.shopIndex = (this.shopIndex - 1 + items.length) % items.length;
                audioManager.playSE('select');
            }
            if (inputManager.isJustPressed('DOWN')) {
                this.shopIndex = (this.shopIndex + 1) % items.length;
                audioManager.playSE('select');
            }

            if (inputManager.isJustPressed('CONFIRM')) {
                const itemId = items[this.shopIndex];
                const item = ITEM_DATA[itemId];

                if (this.party.gold >= item.price) {
                    this.party.spendGold(item.price);
                    this.party.addItem(itemId);
                    audioManager.playSE('select');
                    this.showMessage(`${item.name}を購入した！`);
                } else {
                    this.showMessage('お金が足りない…');
                }
            }
        }

        if (inputManager.isJustPressed('CANCEL') || (inputManager.isJustPressed('CONFIRM') && this.shopCategory === 3)) {
            audioManager.playSE('cancel');
            this.state = GAME_STATE.TOWN;
        }
    }

    renderShop() {
        const categories = [
            SHOP_INVENTORY.weapons,
            SHOP_INVENTORY.armors,
            SHOP_INVENTORY.items
        ];

        const items = this.shopCategory < 3 ? categories[this.shopCategory] : [];
        this.renderer.drawShopScreen(this.shopCategory, items, this.shopIndex, this.party);
    }

    // ─────────────────────────────────────────
    // ダンジョン探索
    // ─────────────────────────────────────────
    updateDungeon() {
        audioManager.playBGM('dungeon');

        // 移動処理
        if (inputManager.isJustPressed('UP')) {
            const result = this.dungeon.moveForward();
            this.handleMoveResult(result);
        }
        if (inputManager.isJustPressed('DOWN')) {
            const result = this.dungeon.moveBackward();
            this.handleMoveResult(result);
        }
        if (inputManager.isJustPressed('LEFT')) {
            this.dungeon.turnLeft();
        }
        if (inputManager.isJustPressed('RIGHT')) {
            this.dungeon.turnRight();
        }

        // 調べる
        if (inputManager.isJustPressed('CONFIRM')) {
            this.examinePosition();
        }

        // メニュー
        if (inputManager.isJustPressed('CANCEL')) {
            this.openDungeonMenu();
        }
    }

    handleMoveResult(result) {
        if (!result.success) {
            this.showMessage(result.message || '進めない！');
            return;
        }

        if (result.message) {
            this.showMessage(result.message);
        }

        // イベント処理
        if (result.event) {
            this.handleDungeonEvent(result.event);
        }

        // エンカウント
        if (result.encounter) {
            this.startRandomEncounter();
        }
    }

    handleDungeonEvent(event) {
        switch (event) {
            case 'stairs_down':
            case 'stairs_up':
                // 階段は調べるで使用
                break;

            case 'trap':
                const trapResult = this.dungeon.triggerTrap(this.party);
                if (trapResult.triggered) {
                    audioManager.playSE('trap');
                    this.showMessage(trapResult.message);

                    // 全滅チェック
                    if (this.party.isWiped) {
                        this.gameOver();
                    }
                } else if (trapResult.success) {
                    this.showMessage(trapResult.message);
                }
                break;

            case 'treasure':
                // 宝箱は調べるで開く
                break;

            case 'boss':
                this.startBossBattle();
                break;
        }
    }

    examinePosition() {
        const tile = this.dungeon.getTile(this.dungeon.playerX, this.dungeon.playerY);

        switch (tile) {
            case TILE.STAIRS_DOWN:
                const downResult = this.dungeon.useStairs('down');
                if (downResult.success) {
                    audioManager.playSE('stairs');
                    this.showMessage(downResult.message);
                    quickSave.autoSave(this.getGameData());
                }
                break;

            case TILE.STAIRS_UP:
                const upResult = this.dungeon.useStairs('up');
                if (upResult.success) {
                    audioManager.playSE('stairs');
                    if (upResult.returnToTown) {
                        this.returnToTown();
                    } else {
                        this.showMessage(upResult.message);
                        quickSave.autoSave(this.getGameData());
                    }
                }
                break;

            case TILE.TREASURE:
                const treasureResult = this.dungeon.openTreasure(this.party);
                if (treasureResult.success) {
                    audioManager.playSE('treasure');
                    this.showMessage(treasureResult.message);

                    // 宝珠取得時
                    if (treasureResult.special) {
                        this.showMessage('これで迷宮から脱出できる！');
                    }
                } else {
                    this.showMessage(treasureResult.message);
                }
                break;

            default:
                // 隠し扉を探す
                const searchResult = this.dungeon.searchHiddenDoor();
                this.showMessage(searchResult.message);

                // 鍵付き扉を開ける
                const dir = DIR_VECTOR[this.dungeon.playerDir];
                const fx = this.dungeon.playerX + dir.x;
                const fy = this.dungeon.playerY + dir.y;
                if (this.dungeon.getTile(fx, fy) === TILE.LOCKED_DOOR) {
                    const doorResult = this.dungeon.openLockedDoor(this.party);
                    if (doorResult.success) {
                        audioManager.playSE('door');
                    }
                    this.showMessage(doorResult.message);
                }
        }
    }

    openDungeonMenu() {
        const options = [
            '戻る',
            'ステータス',
            'アイテム',
            '帰還する'
        ];

        const choice = prompt(`【メニュー】
1: ステータス確認
2: アイテム使用
3: 町に帰還
0: 戻る`);

        switch (choice) {
            case '1':
                this.showPartyStatus();
                break;
            case '2':
                this.useItemInDungeon();
                break;
            case '3':
                if (confirm('町に帰還しますか？')) {
                    this.returnToTown();
                }
                break;
        }
    }

    useItemInDungeon() {
        const usableItems = this.party.inventory.filter(i => {
            const data = ITEM_DATA[i.id];
            return data && data.type === ITEM_TYPE.CONSUMABLE;
        });

        if (usableItems.length === 0) {
            alert('使えるアイテムがない');
            return;
        }

        let itemList = '【アイテム】\n';
        usableItems.forEach((item, i) => {
            const data = ITEM_DATA[item.id];
            itemList += `${i + 1}: ${data.name} x${item.quantity}\n`;
        });
        itemList += '0: 戻る';

        const choice = parseInt(prompt(itemList));
        if (choice > 0 && choice <= usableItems.length) {
            const item = usableItems[choice - 1];
            const itemData = ITEM_DATA[item.id];

            // 対象選択
            let memberList = '【対象を選択】\n';
            this.party.members.forEach((m, i) => {
                const status = m.isAlive ? '' : '[死亡]';
                memberList += `${i + 1}: ${m.name} ${status}\n`;
            });

            const targetChoice = parseInt(prompt(memberList));
            if (targetChoice > 0 && targetChoice <= this.party.members.length) {
                const target = this.party.members[targetChoice - 1];
                this.useItemOnTarget(item.id, target);
            }
        }
    }

    useItemOnTarget(itemId, target) {
        const item = ITEM_DATA[itemId];
        if (!this.party.removeItem(itemId)) return;

        let message = `${item.name}を使った！`;

        switch (item.effect) {
            case 'heal':
                if (target.isAlive) {
                    const heal = target.heal(item.power);
                    message += ` ${target.name}のHPが${heal}回復！`;
                    audioManager.playSE('heal');
                }
                break;
            case 'mp_heal':
                if (target.isAlive) {
                    const recover = target.recoverMp(item.power);
                    message += ` ${target.name}のMPが${recover}回復！`;
                    audioManager.playSE('heal');
                }
                break;
            case 'revive':
                if (target.status === STATUS_EFFECT.DEAD) {
                    target.revive(item.power);
                    message += ` ${target.name}は蘇った！`;
                    audioManager.playSE('heal');
                }
                break;
        }

        this.showMessage(message);
    }

    returnToTown() {
        this.inDungeon = false;
        this.state = GAME_STATE.TOWN;
        this.townIndex = 0;

        // 宝珠を持っていて、ボスを倒していたらエンディング
        if (this.dungeon.hasHolyOrb && this.dungeon.bossDefeated) {
            this.showEnding();
            return;
        }

        this.showMessage('町に戻った。');
        quickSave.save(this.getGameData());
    }

    // ─────────────────────────────────────────
    // 戦闘
    // ─────────────────────────────────────────
    startRandomEncounter() {
        const enemies = this.dungeon.getRandomEncounter();
        if (!enemies) return;

        this.battle = new Battle(this.party, enemies, false);
        this.state = GAME_STATE.BATTLE;
        this.ui.reset();
        this.ui.maxIndex = 5;
        audioManager.playBGM('battle');
    }

    startBossBattle() {
        const enemies = this.dungeon.getBossEncounter();
        if (!enemies) return;

        this.battle = new Battle(this.party, enemies, true);
        this.state = GAME_STATE.BATTLE;
        this.ui.reset();
        this.ui.maxIndex = 5;
        audioManager.playBGM('boss');

        this.showMessage('強大な敵が現れた！');
    }

    updateBattle() {
        if (!this.battle) return;

        if (this.battle.phase === 'command') {
            this.updateBattleCommand();
        }
    }

    updateBattleCommand() {
        const member = this.battle.currentMember;
        if (!member) {
            // 全員入力完了 -> 行動実行
            this.executeBattleActions();
            return;
        }

        if (this.ui.subMenu === null) {
            // メインコマンド選択
            this.ui.maxIndex = 5;

            if (inputManager.isJustPressed('UP')) {
                this.ui.moveUp();
                audioManager.playSE('select');
            }
            if (inputManager.isJustPressed('DOWN')) {
                this.ui.moveDown();
                audioManager.playSE('select');
            }

            if (inputManager.isJustPressed('CONFIRM')) {
                this.selectBattleCommand();
            }
        } else {
            this.updateBattleSubMenu();
        }
    }

    selectBattleCommand() {
        const commands = [
            BATTLE_COMMAND.ATTACK,
            BATTLE_COMMAND.DEFEND,
            BATTLE_COMMAND.MAGIC,
            BATTLE_COMMAND.ITEM,
            BATTLE_COMMAND.FLEE
        ];

        const command = commands[this.ui.selectedIndex];
        const member = this.battle.currentMember;

        switch (command) {
            case BATTLE_COMMAND.ATTACK:
                // ターゲット選択へ
                this.ui.openSubMenu('target', this.battle.aliveEnemies.length);
                break;

            case BATTLE_COMMAND.DEFEND:
                audioManager.playSE('select');
                this.battle.setAction({ command: BATTLE_COMMAND.DEFEND });
                this.ui.reset();
                this.ui.maxIndex = 5;
                break;

            case BATTLE_COMMAND.MAGIC:
                if (member.learnedMagic.length === 0) {
                    this.showMessage('使える魔法がない');
                    return;
                }
                this.ui.openSubMenu('magic', member.learnedMagic.length);
                break;

            case BATTLE_COMMAND.ITEM:
                const items = this.battle.getUsableItems();
                if (items.length === 0) {
                    this.showMessage('使えるアイテムがない');
                    return;
                }
                this.ui.openSubMenu('item', items.length);
                break;

            case BATTLE_COMMAND.FLEE:
                audioManager.playSE('select');
                this.battle.setAction({ command: BATTLE_COMMAND.FLEE });
                this.ui.reset();
                this.ui.maxIndex = 5;
                break;
        }
    }

    updateBattleSubMenu() {
        if (inputManager.isJustPressed('UP')) {
            this.ui.moveUp();
            audioManager.playSE('select');
        }
        if (inputManager.isJustPressed('DOWN')) {
            this.ui.moveDown();
            audioManager.playSE('select');
        }

        if (inputManager.isJustPressed('CANCEL')) {
            audioManager.playSE('cancel');
            this.ui.closeSubMenu();
            this.ui.maxIndex = 5;
            return;
        }

        if (inputManager.isJustPressed('CONFIRM')) {
            switch (this.ui.subMenu) {
                case 'target':
                    this.confirmTarget();
                    break;
                case 'magic':
                    this.selectMagic();
                    break;
                case 'item':
                    this.selectItem();
                    break;
                case 'ally_target':
                    this.confirmAllyTarget();
                    break;
            }
        }
    }

    confirmTarget() {
        const target = this.battle.aliveEnemies[this.ui.selectedIndex];
        audioManager.playSE('select');

        const done = this.battle.setAction({
            command: BATTLE_COMMAND.ATTACK,
            target: target
        });

        this.ui.closeSubMenu();
        this.ui.reset();
        this.ui.maxIndex = 5;
    }

    selectMagic() {
        const member = this.battle.currentMember;
        const magicId = member.learnedMagic[this.ui.selectedIndex];
        const magic = MAGIC_DATA[magicId];

        if (member.mp < magic.mp) {
            this.showMessage('MPが足りない！');
            return;
        }

        audioManager.playSE('select');

        this.ui.pendingAction = {
            command: BATTLE_COMMAND.MAGIC,
            magicId: magicId
        };

        // ターゲット選択
        if (magic.target === 'single' || magic.target === 'group') {
            this.ui.openSubMenu('target', this.battle.aliveEnemies.length);
        } else if (magic.target === 'single_ally') {
            this.ui.openSubMenu('ally_target', this.party.members.length);
            // フィルター設定
            if (magic.type === 'revive') {
                this.ui.targetFilter = (m) => m.status === STATUS_EFFECT.DEAD;
            } else {
                this.ui.targetFilter = (m) => m.isAlive;
            }
        } else {
            // 全体対象
            this.battle.setAction({
                ...this.ui.pendingAction,
                targetGroup: this.battle.aliveEnemies
            });
            this.ui.closeSubMenu();
            this.ui.reset();
            this.ui.maxIndex = 5;
        }
    }

    selectItem() {
        const items = this.battle.getUsableItems();
        const item = items[this.ui.selectedIndex];

        audioManager.playSE('select');

        this.ui.pendingAction = {
            command: BATTLE_COMMAND.ITEM,
            itemId: item.id
        };

        // 味方ターゲット選択
        this.ui.openSubMenu('ally_target', this.party.members.length);
        this.ui.targetFilter = null;
    }

    confirmAllyTarget() {
        const target = this.party.members[this.ui.selectedIndex];

        // フィルターチェック
        if (this.ui.targetFilter && !this.ui.targetFilter(target)) {
            this.showMessage('その対象には使えない');
            return;
        }

        audioManager.playSE('select');

        if (this.ui.pendingAction.command === BATTLE_COMMAND.MAGIC) {
            this.battle.setAction({
                ...this.ui.pendingAction,
                healTarget: target
            });
        } else {
            this.battle.setAction({
                ...this.ui.pendingAction,
                itemTarget: target
            });
        }

        this.ui.closeSubMenu();
        this.ui.reset();
        this.ui.maxIndex = 5;
        this.ui.pendingAction = null;
        this.ui.targetFilter = null;
    }

    executeBattleActions() {
        const results = this.battle.executeActions();

        // ログ表示
        this.ui.showingLog = true;

        // 結果をチェック
        setTimeout(() => {
            const endResult = results.find(r => r.type === 'battle_end');

            if (endResult) {
                this.battleResult = endResult;

                if (endResult.result === 'victory') {
                    audioManager.playBGM('victory');

                    // ボス撃破
                    if (endResult.isBoss) {
                        this.dungeon.defeatBoss();
                    }
                }

                this.state = GAME_STATE.BATTLE_RESULT;
            } else {
                // 逃走成功
                const fleeResult = results.find(r => r.type === 'flee' && r.success);
                if (fleeResult) {
                    this.battle = null;
                    this.state = GAME_STATE.DUNGEON;
                    audioManager.playBGM('dungeon');
                    return;
                }

                // 次のターン
                this.battle.endTurn();
                this.battle.startCommandPhase();
                this.ui.reset();
                this.ui.maxIndex = 5;
            }
        }, 1500);
    }

    updateBattleResult() {
        if (inputManager.isJustPressed('CONFIRM')) {
            audioManager.playSE('select');

            if (this.battleResult.result === 'victory') {
                this.battle = null;
                this.state = GAME_STATE.DUNGEON;
                audioManager.playBGM('dungeon');
            } else {
                this.gameOver();
            }

            this.battleResult = null;
        }
    }

    // ─────────────────────────────────────────
    // エンディング・ゲームオーバー
    // ─────────────────────────────────────────
    showEnding() {
        this.state = GAME_STATE.ENDING;
        this.storyDisplay.start(STORY_TEXT.ending);
        audioManager.playBGM('victory');
    }

    updateEnding() {
        // イントロ表示中
        if (this.prevState === 'intro') {
            if (inputManager.isJustPressed('CONFIRM')) {
                if (this.storyDisplay.currentLine < STORY_TEXT.intro.length - 1) {
                    this.storyDisplay.advance();
                } else {
                    this.prevState = null;
                    this.state = GAME_STATE.TOWN;
                    this.townIndex = 0;
                }
            }
            // イントロ用の描画
            this.renderer.drawStoryScreen(STORY_TEXT.intro, this.storyDisplay.currentLine);
            return;
        }

        // エンディング
        if (inputManager.isJustPressed('CONFIRM')) {
            if (this.storyDisplay.currentLine < STORY_TEXT.ending.length - 1) {
                this.storyDisplay.advance();
            } else {
                // タイトルに戻る
                saveManager.deleteSave();
                this.state = GAME_STATE.TITLE;
                this.titleIndex = 0;
            }
        }
    }

    gameOver() {
        this.state = GAME_STATE.GAME_OVER;
        this.storyDisplay.start(STORY_TEXT.gameOver);
        audioManager.stopBGM();
    }

    updateGameOver() {
        if (inputManager.isJustPressed('CONFIRM')) {
            if (this.storyDisplay.currentLine < STORY_TEXT.gameOver.length - 1) {
                this.storyDisplay.advance();
            } else {
                // タイトルに戻る
                this.state = GAME_STATE.TITLE;
                this.titleIndex = 0;
            }
        }
    }

    // ─────────────────────────────────────────
    // ユーティリティ
    // ─────────────────────────────────────────
    showMessage(text, duration = 2000) {
        this.message = text;
        this.messageTimer = duration;
    }

    getGameData() {
        return {
            party: this.party,
            dungeon: this.dungeon,
            gameState: this.state,
            inDungeon: this.inDungeon
        };
    }
}

// ゲーム開始
window.addEventListener('DOMContentLoaded', () => {
    const game = new Game();
    game.start();
});
