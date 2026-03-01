// 深淵の迷宮 - パーティ管理システム

class Character {
    constructor(name, job) {
        this.name = name;
        this.job = job;
        this.level = 1;
        this.exp = 0;

        const jobData = JOB_DATA[job];

        // 基本ステータス
        this.maxHP = jobData.baseHP;
        this.hp = this.maxHP;
        this.maxMP = jobData.baseMP;
        this.mp = this.maxMP;
        this.baseAC = jobData.baseAC;

        // 能力値
        this.stats = { ...jobData.baseStats };

        // 装備
        this.equipment = {
            weapon: null,
            armor: null
        };

        // 状態異常
        this.status = STATUS_EFFECT.NONE;

        // バフ/デバフ
        this.buffs = [];

        // 習得魔法
        this.learnedMagic = [];
        this.updateLearnedMagic();

        // 位置（前衛/後衛）
        this.isInFrontRow = true;
    }

    // AC計算（防御力）
    get ac() {
        let ac = this.baseAC;
        if (this.equipment.armor) {
            const armorData = ITEM_DATA[this.equipment.armor];
            if (armorData) {
                ac -= armorData.defense;
            }
        }
        // バフ効果
        const acBuff = this.buffs.find(b => b.effect === 'ac_up');
        if (acBuff) {
            ac -= 2;
        }
        return Math.max(0, ac);
    }

    // 攻撃力計算
    get attackPower() {
        let power = this.stats.str;
        if (this.equipment.weapon) {
            const weaponData = ITEM_DATA[this.equipment.weapon];
            if (weaponData) {
                power += weaponData.attack;
            }
        }
        return power;
    }

    // 魔法攻撃力計算
    get magicPower() {
        let power = this.stats.int;
        if (this.equipment.weapon) {
            const weaponData = ITEM_DATA[this.equipment.weapon];
            if (weaponData && weaponData.magicBonus) {
                power += weaponData.magicBonus;
            }
        }
        if (this.equipment.armor) {
            const armorData = ITEM_DATA[this.equipment.armor];
            if (armorData && armorData.magicBonus) {
                power += armorData.magicBonus;
            }
        }
        return power;
    }

    // 回復魔法効果
    get healingPower() {
        return this.stats.pie;
    }

    // AGI取得（バフ考慮）
    get effectiveAgi() {
        let agi = this.stats.agi;
        const agiBuff = this.buffs.find(b => b.effect === 'agi_up');
        if (agiBuff) {
            agi = Math.floor(agi * 1.5);
        }
        return agi;
    }

    // 生存確認
    get isAlive() {
        return this.hp > 0 && this.status !== STATUS_EFFECT.DEAD;
    }

    // 行動可能確認
    get canAct() {
        return this.isAlive &&
               this.status !== STATUS_EFFECT.SLEEP &&
               this.status !== STATUS_EFFECT.PARALYSIS;
    }

    // ダメージを受ける
    takeDamage(damage) {
        this.hp = Math.max(0, this.hp - damage);
        if (this.hp === 0) {
            this.status = STATUS_EFFECT.DEAD;
        }
        return damage;
    }

    // HP回復
    heal(amount) {
        if (!this.isAlive) return 0;
        const oldHP = this.hp;
        this.hp = Math.min(this.maxHP, this.hp + amount);
        return this.hp - oldHP;
    }

    // MP消費
    useMp(amount) {
        if (this.mp >= amount) {
            this.mp -= amount;
            return true;
        }
        return false;
    }

    // MP回復
    recoverMp(amount) {
        const oldMP = this.mp;
        this.mp = Math.min(this.maxMP, this.mp + amount);
        return this.mp - oldMP;
    }

    // 蘇生
    revive(hpPercent = 50) {
        if (this.status === STATUS_EFFECT.DEAD) {
            this.status = STATUS_EFFECT.NONE;
            this.hp = Math.floor(this.maxHP * hpPercent / 100);
            return true;
        }
        return false;
    }

    // 経験値獲得
    gainExp(amount) {
        this.exp += amount;
        const leveledUp = this.checkLevelUp();
        return leveledUp;
    }

    // レベルアップ確認
    checkLevelUp() {
        const expNeeded = this.level * CONSTANTS.EXP_PER_LEVEL;
        if (this.exp >= expNeeded && this.level < CONSTANTS.MAX_LEVEL) {
            this.levelUp();
            return true;
        }
        return false;
    }

    // レベルアップ処理
    levelUp() {
        this.level++;
        this.exp = 0;

        const jobData = JOB_DATA[this.job];

        // HP/MP上昇
        const hpGain = jobData.hpGrowth + Math.floor(Math.random() * 3);
        const mpGain = jobData.mpGrowth + Math.floor(Math.random() * 2);

        this.maxHP += hpGain;
        this.hp = this.maxHP;
        this.maxMP += mpGain;
        this.mp = this.maxMP;

        // ステータス上昇
        const statGain = ['str', 'int', 'pie', 'agi', 'luk'];
        statGain.forEach(stat => {
            if (Math.random() < 0.5) {
                this.stats[stat] += 1;
            }
        });

        // 新しい魔法習得確認
        this.updateLearnedMagic();
    }

    // 習得可能な魔法を更新
    updateLearnedMagic() {
        const jobData = JOB_DATA[this.job];
        if (!jobData.canUseMagic && !jobData.canDisarmTrap) {
            return;
        }

        Object.entries(MAGIC_DATA).forEach(([magicId, magic]) => {
            if (magic.job === this.job && magic.learnLevel <= this.level) {
                if (!this.learnedMagic.includes(magicId)) {
                    this.learnedMagic.push(magicId);
                }
            }
        });
    }

    // 魔法を使えるか確認
    canUseMagic(magicId) {
        const magic = MAGIC_DATA[magicId];
        if (!magic) return false;
        if (!this.learnedMagic.includes(magicId)) return false;
        if (this.mp < magic.mp) return false;
        return true;
    }

    // 装備
    equip(itemId) {
        const item = ITEM_DATA[itemId];
        if (!item) return false;

        // 職業制限確認
        if (item.jobs && !item.jobs.includes(this.job)) {
            return false;
        }

        if (item.type === ITEM_TYPE.WEAPON) {
            this.equipment.weapon = itemId;
        } else if (item.type === ITEM_TYPE.ARMOR) {
            this.equipment.armor = itemId;
        }
        return true;
    }

    // 装備解除
    unequip(slot) {
        const itemId = this.equipment[slot];
        this.equipment[slot] = null;
        return itemId;
    }

    // バフ追加
    addBuff(buff) {
        // 同じ効果のバフがあれば上書き
        this.buffs = this.buffs.filter(b => b.effect !== buff.effect);
        this.buffs.push({ ...buff, turnsRemaining: buff.duration || 5 });
    }

    // バフのターン経過
    updateBuffs() {
        this.buffs = this.buffs.filter(buff => {
            buff.turnsRemaining--;
            return buff.turnsRemaining > 0;
        });
    }

    // 全回復
    fullRecover() {
        this.hp = this.maxHP;
        this.mp = this.maxMP;
        this.status = STATUS_EFFECT.NONE;
        this.buffs = [];
    }

    // セーブ用データ取得
    toSaveData() {
        return {
            name: this.name,
            job: this.job,
            level: this.level,
            exp: this.exp,
            hp: this.hp,
            maxHP: this.maxHP,
            mp: this.mp,
            maxMP: this.maxMP,
            baseAC: this.baseAC,
            stats: { ...this.stats },
            equipment: { ...this.equipment },
            status: this.status,
            learnedMagic: [...this.learnedMagic],
            isInFrontRow: this.isInFrontRow
        };
    }

    // セーブデータから復元
    static fromSaveData(data) {
        const char = new Character(data.name, data.job);
        char.level = data.level;
        char.exp = data.exp;
        char.hp = data.hp;
        char.maxHP = data.maxHP;
        char.mp = data.mp;
        char.maxMP = data.maxMP;
        char.baseAC = data.baseAC;
        char.stats = { ...data.stats };
        char.equipment = { ...data.equipment };
        char.status = data.status;
        char.learnedMagic = [...data.learnedMagic];
        char.isInFrontRow = data.isInFrontRow;
        return char;
    }
}

// パーティ管理クラス
class Party {
    constructor() {
        this.members = [];
        this.gold = CONSTANTS.INITIAL_GOLD;
        this.inventory = [];
    }

    // パーティ初期化（デフォルトパーティ）
    initializeDefault() {
        this.members = [];
        DEFAULT_PARTY.forEach((data, index) => {
            const char = new Character(data.name, data.job);
            char.isInFrontRow = index < CONSTANTS.FRONT_ROW_SIZE;
            this.members.push(char);
        });

        // 初期装備
        this.members[0].equip('shortSword');    // 戦士
        this.members[0].equip('leatherArmor');
        this.members[1].equip('mace');          // 僧侶
        this.members[2].equip('staff');         // 魔法使い
        this.members[3].equip('dagger');        // 盗賊

        // 初期アイテム
        this.inventory = [
            { id: 'potion', quantity: 3 }
        ];
    }

    // メンバー追加
    addMember(character) {
        if (this.members.length < CONSTANTS.MAX_PARTY_SIZE) {
            character.isInFrontRow = this.members.length < CONSTANTS.FRONT_ROW_SIZE;
            this.members.push(character);
            return true;
        }
        return false;
    }

    // メンバー削除
    removeMember(index) {
        if (index >= 0 && index < this.members.length) {
            return this.members.splice(index, 1)[0];
        }
        return null;
    }

    // 前衛メンバー取得
    get frontRow() {
        return this.members.filter(m => m.isInFrontRow);
    }

    // 後衛メンバー取得
    get backRow() {
        return this.members.filter(m => !m.isInFrontRow);
    }

    // 生存メンバー取得
    get aliveMembers() {
        return this.members.filter(m => m.isAlive);
    }

    // 行動可能メンバー取得
    get activeMembers() {
        return this.members.filter(m => m.canAct);
    }

    // 全滅確認
    get isWiped() {
        return this.aliveMembers.length === 0;
    }

    // 前衛全滅確認
    get isFrontRowWiped() {
        return this.frontRow.filter(m => m.isAlive).length === 0;
    }

    // 経験値分配
    distributeExp(totalExp) {
        const aliveCount = this.aliveMembers.length;
        if (aliveCount === 0) return [];

        const expPerMember = Math.floor(totalExp / aliveCount);
        const levelUps = [];

        this.aliveMembers.forEach(member => {
            if (member.gainExp(expPerMember)) {
                levelUps.push(member);
            }
        });

        return levelUps;
    }

    // ゴールド獲得
    gainGold(amount) {
        this.gold += amount;
    }

    // ゴールド消費
    spendGold(amount) {
        if (this.gold >= amount) {
            this.gold -= amount;
            return true;
        }
        return false;
    }

    // アイテム追加
    addItem(itemId, quantity = 1) {
        const existing = this.inventory.find(item => item.id === itemId);
        if (existing) {
            existing.quantity += quantity;
        } else {
            this.inventory.push({ id: itemId, quantity });
        }
    }

    // アイテム削除
    removeItem(itemId, quantity = 1) {
        const index = this.inventory.findIndex(item => item.id === itemId);
        if (index === -1) return false;

        const item = this.inventory[index];
        if (item.quantity >= quantity) {
            item.quantity -= quantity;
            if (item.quantity === 0) {
                this.inventory.splice(index, 1);
            }
            return true;
        }
        return false;
    }

    // アイテム所持確認
    hasItem(itemId) {
        const item = this.inventory.find(item => item.id === itemId);
        return item && item.quantity > 0;
    }

    // アイテム数取得
    getItemCount(itemId) {
        const item = this.inventory.find(item => item.id === itemId);
        return item ? item.quantity : 0;
    }

    // 盗賊がいるか確認（罠解除用）
    hasThief() {
        return this.aliveMembers.some(m => m.job === 'thief');
    }

    // 全員回復
    fullRecover() {
        this.members.forEach(member => {
            if (member.status !== STATUS_EFFECT.DEAD) {
                member.fullRecover();
            }
        });
    }

    // HP/MP回復（宿屋）
    restAtInn() {
        this.members.forEach(member => {
            if (member.isAlive) {
                member.hp = member.maxHP;
                member.mp = member.maxMP;
                member.status = STATUS_EFFECT.NONE;
                member.buffs = [];
            }
        });
    }

    // セーブ用データ取得
    toSaveData() {
        return {
            members: this.members.map(m => m.toSaveData()),
            gold: this.gold,
            inventory: this.inventory.map(i => ({ ...i }))
        };
    }

    // セーブデータから復元
    static fromSaveData(data) {
        const party = new Party();
        party.members = data.members.map(m => Character.fromSaveData(m));
        party.gold = data.gold;
        party.inventory = data.inventory.map(i => ({ ...i }));
        return party;
    }
}
