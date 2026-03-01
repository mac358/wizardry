// 深淵の迷宮 - 戦闘システム

class Enemy {
    constructor(data) {
        this.id = data.id;
        this.name = data.name;
        this.maxHP = data.hp;
        this.hp = data.currentHP || data.hp;
        this.ac = data.ac;
        this.str = data.str;
        this.agi = data.agi;
        this.exp = data.exp;
        this.gold = data.gold;
        this.isBoss = data.isBoss || false;
        this.spriteColor = data.spriteColor;
        this.actionsPerTurn = data.actionsPerTurn || 1;  // 1ターンの行動回数
        this.buffs = [];
    }

    get isAlive() {
        return this.hp > 0;
    }

    get effectiveAgi() {
        let agi = this.agi;
        const agiBuff = this.buffs.find(b => b.effect === 'agi_down');
        if (agiBuff) {
            agi = Math.floor(agi * 0.6);
        }
        return agi;
    }

    get effectiveStr() {
        let str = this.str;
        const strBuff = this.buffs.find(b => b.effect === 'str_down');
        if (strBuff) {
            str = Math.floor(str * 0.6);
        }
        return str;
    }

    takeDamage(damage) {
        this.hp = Math.max(0, this.hp - damage);
        return damage;
    }

    addBuff(buff) {
        this.buffs = this.buffs.filter(b => b.effect !== buff.effect);
        this.buffs.push({ ...buff, turnsRemaining: buff.duration || 5 });
    }

    updateBuffs() {
        this.buffs = this.buffs.filter(buff => {
            buff.turnsRemaining--;
            return buff.turnsRemaining > 0;
        });
    }
}

class Battle {
    constructor(party, enemies, isBoss = false) {
        this.party = party;
        this.enemies = enemies.map(e => new Enemy(e));
        this.isBoss = isBoss;
        this.turn = 1;
        this.phase = 'command';  // command, action, result
        this.currentMemberIndex = 0;
        this.actions = [];
        this.logs = [];
        this.result = null;  // victory, defeat, flee
        this.fleeAttempted = false;
        this.escapeBonus = 0;
    }

    // 現在のアクティブメンバー
    get currentMember() {
        const active = this.party.activeMembers;
        if (this.currentMemberIndex < active.length) {
            return active[this.currentMemberIndex];
        }
        return null;
    }

    // 生存敵リスト
    get aliveEnemies() {
        return this.enemies.filter(e => e.isAlive);
    }

    // 敵グループ（同名の敵をグループ化）
    get enemyGroups() {
        const groups = [];
        this.aliveEnemies.forEach(enemy => {
            const existing = groups.find(g => g.name === enemy.name);
            if (existing) {
                existing.members.push(enemy);
            } else {
                groups.push({ name: enemy.name, members: [enemy] });
            }
        });
        return groups;
    }

    // コマンド入力開始
    startCommandPhase() {
        this.phase = 'command';
        this.currentMemberIndex = 0;
        this.actions = [];
        this.logs = [];

        // 行動可能メンバーがいない場合
        if (this.party.activeMembers.length === 0) {
            return this.checkBattleEnd();
        }
    }

    // コマンド設定
    setAction(action) {
        const member = this.currentMember;
        if (!member) return false;

        this.actions.push({
            actor: member,
            actorType: 'ally',
            ...action
        });

        this.currentMemberIndex++;

        // 全員分入力完了
        if (this.currentMemberIndex >= this.party.activeMembers.length) {
            return true; // 行動フェーズへ
        }

        return false;
    }

    // 敵のアクション決定
    decideEnemyActions() {
        this.aliveEnemies.forEach(enemy => {
            // 行動回数（ボスは2回行動など）
            const actionCount = enemy.actionsPerTurn || 1;

            for (let i = 0; i < actionCount; i++) {
                const targets = this.party.isFrontRowWiped
                    ? this.party.backRow.filter(m => m.isAlive)
                    : this.party.frontRow.filter(m => m.isAlive);

                if (targets.length === 0) return;

                const target = targets[Math.floor(Math.random() * targets.length)];

                this.actions.push({
                    actor: enemy,
                    actorType: 'enemy',
                    command: BATTLE_COMMAND.ATTACK,
                    target: target,
                    actionIndex: i  // 何回目の行動か
                });
            }
        });
    }

    // 行動順ソート
    sortActions() {
        this.actions.sort((a, b) => {
            const agiA = a.actorType === 'ally' ? a.actor.effectiveAgi : a.actor.effectiveAgi;
            const agiB = b.actorType === 'ally' ? b.actor.effectiveAgi : b.actor.effectiveAgi;
            // AGI高い順 + ランダム要素
            return (agiB + Math.random() * 5) - (agiA + Math.random() * 5);
        });
    }

    // 行動実行
    executeActions() {
        this.phase = 'action';
        this.decideEnemyActions();
        this.sortActions();

        const results = [];

        for (const action of this.actions) {
            // 行動者が死んでいたらスキップ
            if (action.actorType === 'ally' && !action.actor.isAlive) continue;
            if (action.actorType === 'enemy' && !action.actor.isAlive) continue;

            const result = this.executeAction(action);
            results.push(result);

            // 戦闘終了チェック
            const battleEnd = this.checkBattleEnd();
            if (battleEnd) {
                results.push(battleEnd);
                break;
            }
        }

        return results;
    }

    // 個別アクション実行
    executeAction(action) {
        switch (action.command) {
            case BATTLE_COMMAND.ATTACK:
                return this.executeAttack(action);
            case BATTLE_COMMAND.DEFEND:
                return this.executeDefend(action);
            case BATTLE_COMMAND.MAGIC:
                return this.executeMagic(action);
            case BATTLE_COMMAND.ITEM:
                return this.executeItem(action);
            case BATTLE_COMMAND.FLEE:
                return this.executeFlee(action);
            default:
                return { type: 'unknown', message: '何も起きなかった。' };
        }
    }

    // 攻撃実行
    executeAttack(action) {
        const attacker = action.actor;
        let target = action.target;

        // 敵の場合、ターゲットを再決定（死んでいる可能性）
        if (action.actorType === 'enemy') {
            const targets = this.party.isFrontRowWiped
                ? this.party.backRow.filter(m => m.isAlive)
                : this.party.frontRow.filter(m => m.isAlive);

            if (targets.length === 0) {
                return { type: 'skip', message: `${attacker.name}の攻撃対象がいない！` };
            }
            target = targets[Math.floor(Math.random() * targets.length)];
        } else {
            // 味方の場合、敵が死んでいれば別の敵へ
            if (!target.isAlive) {
                const alive = this.aliveEnemies;
                if (alive.length === 0) {
                    return { type: 'skip', message: '攻撃対象がいない！' };
                }
                target = alive[0];
            }
        }

        // ダメージ計算
        const attackPower = action.actorType === 'ally'
            ? attacker.attackPower
            : attacker.effectiveStr;

        // 後衛からの物理攻撃は威力半減
        let powerMod = 1.0;
        if (action.actorType === 'ally' && !attacker.isInFrontRow) {
            powerMod = 0.5;
        }

        // 基本ダメージ = 攻撃力 - 防御力/2 + ランダム
        const defense = target.ac !== undefined ? (10 - target.ac) : (10 - target.baseAC);
        let damage = Math.floor((attackPower * powerMod) - defense / 2 + Math.random() * 5);
        damage = Math.max(1, damage);

        // クリティカル判定
        const luk = action.actorType === 'ally' ? attacker.stats.luk : 5;
        const isCritical = Math.random() * 100 < luk;
        if (isCritical) {
            damage = Math.floor(damage * 1.5);
        }

        // ダメージ適用
        target.takeDamage(damage);

        const result = {
            type: 'attack',
            attacker: attacker.name,
            target: target.name,
            damage,
            isCritical,
            targetDead: !target.isAlive
        };

        // ログメッセージ生成
        let message = `${attacker.name}の攻撃！ ${target.name}に${damage}のダメージ！`;
        if (isCritical) message = '会心の一撃！ ' + message;
        if (!target.isAlive) message += ` ${target.name}は倒れた！`;

        result.message = message;
        this.logs.push(message);

        return result;
    }

    // 防御実行
    executeDefend(action) {
        const actor = action.actor;
        actor.addBuff({ effect: 'defending', duration: 1 });

        const message = `${actor.name}は防御の構えをとった。`;
        this.logs.push(message);

        return {
            type: 'defend',
            actor: actor.name,
            message
        };
    }

    // 魔法実行
    executeMagic(action) {
        const caster = action.actor;
        const magicId = action.magicId;
        const magic = MAGIC_DATA[magicId];

        if (!magic) {
            return { type: 'fail', message: '魔法が見つからない！' };
        }

        // MP消費
        if (!caster.useMp(magic.mp)) {
            const message = `${caster.name}はMPが足りない！`;
            this.logs.push(message);
            return { type: 'fail', message };
        }

        let message = `${caster.name}は${magic.name}を唱えた！`;
        const results = [];

        switch (magic.type) {
            case 'attack':
                // 攻撃魔法
                const targets = this.getMagicTargets(magic, action.targetGroup);
                const magicPower = caster.magicPower;

                targets.forEach(target => {
                    if (!target.isAlive) return;

                    let damage = Math.floor(magic.power + magicPower / 2 + Math.random() * 5);
                    target.takeDamage(damage);

                    message += ` ${target.name}に${damage}のダメージ！`;
                    if (!target.isAlive) message += ` ${target.name}は倒れた！`;

                    results.push({ target: target.name, damage, dead: !target.isAlive });
                });
                break;

            case 'healing':
                // 回復魔法
                const healTargets = magic.target === 'all_ally'
                    ? this.party.aliveMembers
                    : [action.healTarget];

                const healPower = caster.healingPower;

                healTargets.forEach(target => {
                    if (!target || !target.isAlive) return;

                    const healAmount = Math.floor(magic.power + healPower / 2);
                    const actualHeal = target.heal(healAmount);
                    message += ` ${target.name}のHPが${actualHeal}回復！`;
                    results.push({ target: target.name, heal: actualHeal });
                });
                break;

            case 'revive':
                // 蘇生魔法
                const reviveTarget = action.healTarget;
                if (reviveTarget && reviveTarget.status === STATUS_EFFECT.DEAD) {
                    reviveTarget.revive(50);
                    message += ` ${reviveTarget.name}は蘇った！`;
                    results.push({ target: reviveTarget.name, revived: true });
                } else {
                    message += ' しかし効果がなかった…';
                }
                break;

            case 'buff':
                // バフ魔法
                const buffTargets = magic.target === 'all_ally'
                    ? this.party.aliveMembers
                    : [action.healTarget];

                buffTargets.forEach(target => {
                    if (!target) return;
                    target.addBuff({ effect: magic.effect, duration: magic.duration });
                });
                message += ' 味方の能力が上がった！';
                break;

            case 'debuff':
                // デバフ魔法
                const debuffTargets = magic.target === 'group'
                    ? action.targetGroup
                    : this.aliveEnemies;

                debuffTargets.forEach(target => {
                    if (!target.isAlive) return;
                    target.addBuff({ effect: magic.effect, duration: magic.duration });
                });
                message += ' 敵の能力が下がった！';
                break;

            case 'utility':
                if (magic.effect === 'flee_up') {
                    this.escapeBonus = 30;
                    message += ' 逃走しやすくなった！';
                } else if (magic.effect === 'reveal_map') {
                    // マップ表示は別途処理
                    message += ' 周囲の地形が明らかになった！';
                    results.push({ mapReveal: true });
                }
                break;
        }

        this.logs.push(message);

        return {
            type: 'magic',
            caster: caster.name,
            magic: magic.name,
            results,
            message
        };
    }

    // 魔法ターゲット取得
    getMagicTargets(magic, targetGroup) {
        switch (magic.target) {
            case 'single':
                return targetGroup ? [targetGroup[0]] : [this.aliveEnemies[0]];
            case 'group':
                return targetGroup || this.aliveEnemies;
            case 'all':
                return this.aliveEnemies;
            default:
                return [];
        }
    }

    // アイテム使用
    executeItem(action) {
        const user = action.actor;
        const itemId = action.itemId;
        const target = action.itemTarget;
        const item = ITEM_DATA[itemId];

        if (!item) {
            return { type: 'fail', message: 'アイテムが見つからない！' };
        }

        // アイテム消費
        if (!this.party.removeItem(itemId)) {
            const message = `${item.name}を持っていない！`;
            this.logs.push(message);
            return { type: 'fail', message };
        }

        let message = `${user.name}は${item.name}を使った！`;

        switch (item.effect) {
            case 'heal':
                if (target && target.isAlive) {
                    const heal = target.heal(item.power);
                    message += ` ${target.name}のHPが${heal}回復！`;
                }
                break;

            case 'mp_heal':
                if (target && target.isAlive) {
                    const recover = target.recoverMp(item.power);
                    message += ` ${target.name}のMPが${recover}回復！`;
                }
                break;

            case 'cure_poison':
                if (target && target.status === STATUS_EFFECT.POISON) {
                    target.status = STATUS_EFFECT.NONE;
                    message += ` ${target.name}の毒が治った！`;
                } else {
                    message += ' しかし効果がなかった…';
                }
                break;

            case 'revive':
                if (target && target.status === STATUS_EFFECT.DEAD) {
                    target.revive(item.power);
                    message += ` ${target.name}は蘇った！`;
                } else {
                    message += ' しかし効果がなかった…';
                }
                break;
        }

        this.logs.push(message);

        return {
            type: 'item',
            user: user.name,
            item: item.name,
            target: target ? target.name : null,
            message
        };
    }

    // 逃走実行
    executeFlee(action) {
        if (this.isBoss) {
            const message = '強大な敵からは逃げられない！';
            this.logs.push(message);
            return { type: 'flee', success: false, message };
        }

        this.fleeAttempted = true;

        // 逃走確率 = 基本50% + AGI差 + エスケープボーナス
        const partyAgi = this.party.aliveMembers.reduce((sum, m) => sum + m.effectiveAgi, 0)
            / this.party.aliveMembers.length;
        const enemyAgi = this.aliveEnemies.reduce((sum, e) => sum + e.effectiveAgi, 0)
            / this.aliveEnemies.length;

        let fleeChance = 50 + (partyAgi - enemyAgi) * 2 + this.escapeBonus;
        fleeChance = Math.max(10, Math.min(90, fleeChance));

        if (Math.random() * 100 < fleeChance) {
            this.result = 'flee';
            const message = '逃走に成功した！';
            this.logs.push(message);
            return { type: 'flee', success: true, message };
        } else {
            const message = '逃げられなかった！';
            this.logs.push(message);
            return { type: 'flee', success: false, message };
        }
    }

    // ターン終了処理
    endTurn() {
        // バフ/デバフの経過
        this.party.members.forEach(m => m.updateBuffs());
        this.enemies.forEach(e => e.updateBuffs());

        this.turn++;
        this.escapeBonus = Math.max(0, this.escapeBonus - 10);
    }

    // 戦闘終了チェック
    checkBattleEnd() {
        // 全滅チェック
        if (this.party.isWiped) {
            this.result = 'defeat';
            return {
                type: 'battle_end',
                result: 'defeat',
                message: 'パーティは全滅した…'
            };
        }

        // 敵全滅チェック
        if (this.aliveEnemies.length === 0) {
            this.result = 'victory';
            return this.calculateVictory();
        }

        return null;
    }

    // 勝利処理
    calculateVictory() {
        const totalExp = this.enemies.reduce((sum, e) => sum + e.exp, 0);
        const totalGold = this.enemies.reduce((sum, e) => sum + e.gold, 0);

        // 経験値分配
        const levelUps = this.party.distributeExp(totalExp);

        // ゴールド獲得
        this.party.gainGold(totalGold);

        let message = `勝利！ ${totalExp}の経験値と${totalGold}ゴールドを獲得！`;

        if (levelUps.length > 0) {
            message += '\n';
            levelUps.forEach(member => {
                message += `${member.name}はレベル${member.level}になった！ `;
            });
        }

        this.logs.push(message);

        return {
            type: 'battle_end',
            result: 'victory',
            exp: totalExp,
            gold: totalGold,
            levelUps: levelUps.map(m => ({ name: m.name, level: m.level })),
            message,
            isBoss: this.isBoss
        };
    }

    // 戦闘ログ取得
    getLogs() {
        return this.logs;
    }

    // 使用可能アイテムリスト
    getUsableItems() {
        return this.party.inventory.filter(item => {
            const itemData = ITEM_DATA[item.id];
            return itemData && itemData.type === ITEM_TYPE.CONSUMABLE;
        });
    }
}
