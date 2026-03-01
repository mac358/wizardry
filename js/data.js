// 深淵の迷宮 - ゲームデータ

// 職業データ
const JOB_DATA = {
    warrior: {
        name: '戦士',
        baseHP: 35,
        baseMP: 0,
        baseAC: 3,
        baseStats: { str: 14, int: 8, pie: 8, agi: 10, luk: 10 },
        hpGrowth: 8,
        mpGrowth: 0,
        canUseMagic: false,
        description: '高い体力と攻撃力を持つ前衛職'
    },
    priest: {
        name: '僧侶',
        baseHP: 25,
        baseMP: 15,
        baseAC: 5,
        baseStats: { str: 10, int: 10, pie: 14, agi: 9, luk: 12 },
        hpGrowth: 5,
        mpGrowth: 4,
        canUseMagic: true,
        magicType: 'healing',
        description: '回復と補助魔法の使い手'
    },
    mage: {
        name: '魔法使い',
        baseHP: 18,
        baseMP: 20,
        baseAC: 8,
        baseStats: { str: 6, int: 16, pie: 10, agi: 10, luk: 8 },
        hpGrowth: 3,
        mpGrowth: 5,
        canUseMagic: true,
        magicType: 'attack',
        description: '強力な攻撃魔法の使い手'
    },
    thief: {
        name: '盗賊',
        baseHP: 22,
        baseMP: 5,
        baseAC: 6,
        baseStats: { str: 10, int: 12, pie: 8, agi: 16, luk: 14 },
        hpGrowth: 4,
        mpGrowth: 1,
        canUseMagic: false,
        canDisarmTrap: true,
        description: '罠解除と高い素早さを持つ'
    }
};

// 魔法データ
const MAGIC_DATA = {
    // 攻撃魔法（魔法使い）
    faira: {
        name: 'ファイラ',
        mp: 3,
        type: 'attack',
        target: 'single',
        element: ELEMENT.FIRE,
        power: 15,
        description: '単体に炎の攻撃',
        learnLevel: 1,
        job: 'mage'
    },
    frosta: {
        name: 'フロスタ',
        mp: 5,
        type: 'attack',
        target: 'group',
        element: ELEMENT.ICE,
        power: 12,
        description: 'グループに氷の攻撃',
        learnLevel: 3,
        job: 'mage'
    },
    sandara: {
        name: 'サンダラ',
        mp: 8,
        type: 'attack',
        target: 'all',
        element: ELEMENT.LIGHTNING,
        power: 10,
        description: '全体に雷の攻撃',
        learnLevel: 5,
        job: 'mage'
    },
    // 回復魔法（僧侶）
    heela: {
        name: 'ヒーラ',
        mp: 2,
        type: 'healing',
        target: 'single_ally',
        power: 20,
        description: '単体のHPを回復',
        learnLevel: 1,
        job: 'priest'
    },
    heelas: {
        name: 'ヒーラス',
        mp: 5,
        type: 'healing',
        target: 'all_ally',
        power: 12,
        description: '全員のHPを回復',
        learnLevel: 4,
        job: 'priest'
    },
    revive: {
        name: 'リバイブ',
        mp: 10,
        type: 'revive',
        target: 'single_ally',
        power: 50,
        description: '死者を蘇生（HP半分）',
        learnLevel: 6,
        job: 'priest'
    },
    // 補助魔法
    protea: {
        name: 'プロテア',
        mp: 3,
        type: 'buff',
        target: 'all_ally',
        effect: 'ac_up',
        duration: 5,
        description: '味方全員のACを強化',
        learnLevel: 2,
        job: 'priest'
    },
    hasta: {
        name: 'ヘイスタ',
        mp: 4,
        type: 'buff',
        target: 'all_ally',
        effect: 'agi_up',
        duration: 5,
        description: '味方全員のAGIを強化',
        learnLevel: 3,
        job: 'mage'
    },
    weaken: {
        name: 'ウィークン',
        mp: 3,
        type: 'debuff',
        target: 'group',
        effect: 'str_down',
        duration: 5,
        description: '敵の攻撃力を低下',
        learnLevel: 2,
        job: 'mage'
    },
    slowra: {
        name: 'スロウラ',
        mp: 3,
        type: 'debuff',
        target: 'group',
        effect: 'agi_down',
        duration: 5,
        description: '敵のAGIを低下',
        learnLevel: 3,
        job: 'priest'
    },
    escapa: {
        name: 'エスケープ',
        mp: 2,
        type: 'utility',
        target: 'party',
        effect: 'flee_up',
        description: '逃走成功率アップ',
        learnLevel: 1,
        job: 'priest'
    },
    mappa: {
        name: 'マッパ',
        mp: 1,
        type: 'utility',
        target: 'party',
        effect: 'reveal_map',
        description: '周囲のマップを明らかに',
        learnLevel: 2,
        job: 'mage'
    }
};

// 敵データ（強化版）
// B1F: 基準、B2F: +10%補正、B3F: +20%補正
const ENEMY_DATA = {
    // B1F - 弱い敵（HP+25%, STR+20%）
    slime: {
        name: 'スライム',
        hp: 10,       // 8 → 10
        ac: 9,
        str: 5,       // 4 → 5
        agi: 3,
        exp: 6,
        gold: 4,
        floor: 1,
        spriteColor: COLORS.GREEN
    },
    kobold: {
        name: 'コボルド',
        hp: 15,       // 12 → 15
        ac: 8,
        str: 7,       // 6 → 7
        agi: 5,
        exp: 10,
        gold: 6,
        floor: 1,
        spriteColor: COLORS.BROWN
    },
    goblin: {
        name: 'ゴブリン',
        hp: 19,       // 15 → 19
        ac: 7,
        str: 10,      // 8 → 10
        agi: 7,
        exp: 15,
        gold: 10,
        floor: 1,
        spriteColor: COLORS.DARK_GREEN
    },
    // B2F - 中級敵（HP+35%, STR+25%）
    orc: {
        name: 'オーク',
        hp: 38,       // 28 → 38
        ac: 5,        // 6 → 5（少し硬く）
        str: 15,      // 12 → 15
        agi: 5,
        exp: 30,
        gold: 18,
        floor: 2,
        spriteColor: COLORS.DARK_RED
    },
    skeleton: {
        name: 'スケルトン',
        hp: 30,       // 22 → 30
        ac: 4,        // 5 → 4
        str: 13,      // 10 → 13
        agi: 9,
        exp: 28,
        gold: 15,
        floor: 2,
        spriteColor: COLORS.LIGHT_GRAY
    },
    darkbat: {
        name: 'ダークバット',
        hp: 24,       // 18 → 24
        ac: 3,        // 4 → 3（回避型）
        str: 10,      // 8 → 10
        agi: 16,      // 14 → 16（より速く）
        exp: 25,
        gold: 12,
        floor: 2,
        spriteColor: COLORS.DARK_MAGENTA
    },
    // B3F - 強敵（HP+40%, STR+30%）
    ogre: {
        name: 'オーガ',
        hp: 70,       // 50 → 70
        ac: 3,        // 4 → 3
        str: 24,      // 18 → 24
        agi: 4,
        exp: 65,
        gold: 40,
        floor: 3,
        spriteColor: COLORS.RED
    },
    demon: {
        name: 'デーモン',
        hp: 63,       // 45 → 63
        ac: 2,        // 3 → 2
        str: 21,      // 16 → 21
        agi: 12,      // 10 → 12
        exp: 70,
        gold: 45,
        floor: 3,
        spriteColor: COLORS.DARK_MAGENTA
    },
    // ボス（HP強化、2回行動）
    valdor: {
        name: '暗黒竜ヴァルドール',
        hp: 350,      // 200 → 350
        ac: 0,        // 1 → 0（最高防御）
        str: 30,      // 25 → 30
        agi: 14,      // 12 → 14
        exp: 500,
        gold: 300,
        actionsPerTurn: 2,  // 2回行動
        floor: 3,
        isBoss: true,
        spriteColor: COLORS.DARK_RED
    }
};

// アイテムデータ
const ITEM_DATA = {
    // 回復アイテム
    potion: {
        id: 'potion',
        name: '回復薬',
        type: ITEM_TYPE.CONSUMABLE,
        effect: 'heal',
        power: 30,
        price: 20,
        description: 'HPを30回復'
    },
    hiPotion: {
        id: 'hiPotion',
        name: '上級回復薬',
        type: ITEM_TYPE.CONSUMABLE,
        effect: 'heal',
        power: 80,
        price: 60,
        description: 'HPを80回復'
    },
    ether: {
        id: 'ether',
        name: 'エーテル',
        type: ITEM_TYPE.CONSUMABLE,
        effect: 'mp_heal',
        power: 15,
        price: 50,
        description: 'MPを15回復'
    },
    antidote: {
        id: 'antidote',
        name: '解毒薬',
        type: ITEM_TYPE.CONSUMABLE,
        effect: 'cure_poison',
        price: 15,
        description: '毒を治療'
    },
    revivePotion: {
        id: 'revivePotion',
        name: '蘇生薬',
        type: ITEM_TYPE.CONSUMABLE,
        effect: 'revive',
        power: 30,
        price: 150,
        description: '死者を蘇生（HP30%）'
    },
    // 鍵
    dungeonKey: {
        id: 'dungeonKey',
        name: '迷宮の鍵',
        type: ITEM_TYPE.KEY,
        price: 100,
        description: '鍵付きの扉を開ける'
    },
    // 武器
    shortSword: {
        id: 'shortSword',
        name: 'ショートソード',
        type: ITEM_TYPE.WEAPON,
        attack: 5,
        price: 30,
        jobs: ['warrior', 'thief'],
        description: '基本的な剣'
    },
    longSword: {
        id: 'longSword',
        name: 'ロングソード',
        type: ITEM_TYPE.WEAPON,
        attack: 12,
        price: 100,
        jobs: ['warrior'],
        description: '長剣'
    },
    staff: {
        id: 'staff',
        name: '魔法の杖',
        type: ITEM_TYPE.WEAPON,
        attack: 3,
        magicBonus: 5,
        price: 80,
        jobs: ['mage', 'priest'],
        description: '魔法力を高める杖'
    },
    dagger: {
        id: 'dagger',
        name: 'ダガー',
        type: ITEM_TYPE.WEAPON,
        attack: 4,
        price: 20,
        jobs: ['thief', 'mage'],
        description: '軽い短剣'
    },
    mace: {
        id: 'mace',
        name: 'メイス',
        type: ITEM_TYPE.WEAPON,
        attack: 8,
        price: 60,
        jobs: ['priest', 'warrior'],
        description: '打撃武器'
    },
    // 防具
    leatherArmor: {
        id: 'leatherArmor',
        name: '革の鎧',
        type: ITEM_TYPE.ARMOR,
        defense: 2,
        price: 40,
        jobs: ['warrior', 'thief', 'priest'],
        description: '軽い革製の鎧'
    },
    chainMail: {
        id: 'chainMail',
        name: 'チェインメイル',
        type: ITEM_TYPE.ARMOR,
        defense: 4,
        price: 120,
        jobs: ['warrior', 'priest'],
        description: '鎖帷子'
    },
    plateMail: {
        id: 'plateMail',
        name: 'プレートメイル',
        type: ITEM_TYPE.ARMOR,
        defense: 6,
        price: 250,
        jobs: ['warrior'],
        description: '板金鎧'
    },
    robe: {
        id: 'robe',
        name: '魔法のローブ',
        type: ITEM_TYPE.ARMOR,
        defense: 1,
        magicBonus: 3,
        price: 100,
        jobs: ['mage', 'priest'],
        description: '魔法力を高めるローブ'
    }
};

// マップデータ（B1F - B3F）
const MAP_DATA = {
    // B1F - チュートリアル階層
    1: {
        width: 16,
        height: 16,
        startX: 1,
        startY: 14,
        startDir: DIRECTION.NORTH,
        tiles: [
            // 0  1  2  3  4  5  6  7  8  9 10 11 12 13 14 15
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], // 0
            [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], // 1
            [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1], // 2
            [1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1], // 3
            [1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1], // 4
            [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 1], // 5
            [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 0, 0, 0, 1], // 6
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 1, 4, 1], // 7  4=隠し扉
            [1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 0, 0, 0, 0, 0, 1], // 8
            [1, 0, 1, 0, 0, 0, 0, 1, 0, 1, 1, 1, 1, 1, 0, 1], // 9
            [1, 0, 1, 0, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1], // 10
            [1, 0, 0, 0, 1, 5, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1], // 11  5=下り階段
            [1, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1], // 12
            [1, 8, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1], // 13  8=宝箱
            [1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1], // 14  スタート位置(1,14)
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]  // 15
        ],
        encounters: ['slime', 'kobold', 'goblin'],
        treasures: {
            '1,13': { item: 'potion', opened: false }
        }
    },
    // B2F - 中盤
    2: {
        width: 16,
        height: 16,
        startX: 5,
        startY: 11,
        startDir: DIRECTION.NORTH,
        tiles: [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1],
            [1, 0, 1, 8, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1], // 8=宝箱
            [1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 7, 0, 0, 0, 1, 0, 1], // 7=罠
            [1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1],
            [1, 0, 0, 0, 0, 0, 3, 1, 0, 1, 0, 0, 0, 0, 0, 1], // 3=鍵付き扉
            [1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1],
            [1, 0, 1, 5, 0, 0, 0, 0, 0, 0, 0, 1, 8, 1, 0, 1], // 5=下り階段
            [1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1],
            [1, 0, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], // 6=上り階段
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        encounters: ['orc', 'skeleton', 'darkbat'],
        treasures: {
            '3,3': { item: 'hiPotion', opened: false },
            '12,9': { item: 'dungeonKey', opened: false }
        },
        traps: {
            '9,5': { type: 'spike', damage: 25, triggered: false }  // 罠ダメージ強化
        }
    },
    // B3F - 最下層（ボス階）
    3: {
        width: 16,
        height: 16,
        startX: 3,
        startY: 9,
        startDir: DIRECTION.NORTH,
        tiles: [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1],
            [1, 0, 1, 9, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 1], // 9=ボス位置
            [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1],
            [1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 8, 0, 1, 0, 1], // 8=宝箱（宝珠）
            [1, 0, 1, 0, 1, 1, 1, 2, 1, 1, 1, 1, 0, 1, 0, 1], // 2=扉
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], // 6=上り階段
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        encounters: ['ogre', 'demon'],
        boss: { x: 3, y: 3, enemy: 'valdor', defeated: false },
        treasures: {
            '11,5': { item: 'holyOrb', special: true, opened: false }
        }
    }
};

// 特殊アイテム
ITEM_DATA.holyOrb = {
    id: 'holyOrb',
    name: '聖なる宝珠',
    type: ITEM_TYPE.KEY,
    special: true,
    price: 0,
    description: '伝説の宝珠。これを持ち帰れば任務完了'
};

// ショップの品揃え
const SHOP_INVENTORY = {
    weapons: ['shortSword', 'longSword', 'staff', 'dagger', 'mace'],
    armors: ['leatherArmor', 'chainMail', 'plateMail', 'robe'],
    items: ['potion', 'hiPotion', 'ether', 'antidote', 'dungeonKey']
};

// 宿屋の料金
const INN_PRICE = 30;

// 教会の蘇生料金（レベル * この値）
const TEMPLE_PRICE_PER_LEVEL = 50;

// ストーリーテキスト
const STORY_TEXT = {
    intro: [
        '遥か昔より、この地には',
        '「深淵の迷宮」と呼ばれる',
        '古代の地下迷宮が存在した。',
        '',
        'かつて賢者たちが封印した',
        '暗黒竜ヴァルドールが',
        '再び目覚めようとしている。',
        '',
        '国王より勅命が下った。',
        '「迷宮の最深部へ赴き、',
        '聖なる宝珠を持ち帰るのだ。',
        'さすれば暗黒竜の復活を',
        '阻止できるであろう…」'
    ],
    ending: [
        '勇敢なる冒険者たちは',
        '暗黒竜ヴァルドールを討ち倒し',
        '聖なる宝珠を手に入れた。',
        '',
        '宝珠の力により',
        '暗黒の脅威は消え去り',
        '王国に再び平和が訪れた。',
        '',
        '冒険者たちの名は',
        '永遠に語り継がれるだろう…',
        '',
        '〜 完 〜'
    ],
    gameOver: [
        '冒険者たちは力尽き',
        '深い闇の中に消えていった…',
        '',
        '〜 GAME OVER 〜'
    ]
};

// デフォルトパーティ（ゲーム開始時）
const DEFAULT_PARTY = [
    { name: 'アレク', job: 'warrior' },
    { name: 'リーナ', job: 'priest' },
    { name: 'ゼノン', job: 'mage' },
    { name: 'シャド', job: 'thief' }
];
