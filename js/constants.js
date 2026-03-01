// 深淵の迷宮 - 定数定義

const CONSTANTS = {
    // 画面サイズ
    SCREEN_WIDTH: 640,
    SCREEN_HEIGHT: 480,

    // ダンジョンビュー領域
    VIEW_WIDTH: 640,
    VIEW_HEIGHT: 300,

    // マップサイズ
    MAP_WIDTH: 16,
    MAP_HEIGHT: 16,

    // 階層数
    MAX_FLOOR: 3,

    // パーティ設定
    MAX_PARTY_SIZE: 6,
    FRONT_ROW_SIZE: 3,

    // エンカウント率（%）- 戦闘頻度を上げて緊張感UP
    ENCOUNTER_RATE: 12,

    // レベルアップに必要な経験値（レベル * この値）
    EXP_PER_LEVEL: 100,
    MAX_LEVEL: 15,

    // 初期所持金
    INITIAL_GOLD: 200
};

// FC風カラーパレット（16色）
const COLORS = {
    BLACK: '#000000',
    DARK_BLUE: '#0000AA',
    DARK_GREEN: '#00AA00',
    DARK_CYAN: '#00AAAA',
    DARK_RED: '#AA0000',
    DARK_MAGENTA: '#AA00AA',
    BROWN: '#AA5500',
    LIGHT_GRAY: '#AAAAAA',
    DARK_GRAY: '#555555',
    BLUE: '#5555FF',
    GREEN: '#55FF55',
    CYAN: '#55FFFF',
    RED: '#FF5555',
    MAGENTA: '#FF55FF',
    YELLOW: '#FFFF55',
    WHITE: '#FFFFFF'
};

// ゲーム状態
const GAME_STATE = {
    TITLE: 'title',
    TOWN: 'town',
    DUNGEON: 'dungeon',
    BATTLE: 'battle',
    BATTLE_RESULT: 'battle_result',
    MENU: 'menu',
    SHOP: 'shop',
    INN: 'inn',
    TEMPLE: 'temple',
    TAVERN: 'tavern',
    ENDING: 'ending',
    GAME_OVER: 'game_over'
};

// 町の施設
const TOWN_FACILITIES = {
    GATE: 'gate',       // 城門（ダンジョンへ）
    INN: 'inn',         // 宿屋
    TEMPLE: 'temple',   // 教会
    SHOP: 'shop',       // 武具店
    TAVERN: 'tavern'    // 酒場
};

// 方向
const DIRECTION = {
    NORTH: 0,
    EAST: 1,
    SOUTH: 2,
    WEST: 3
};

const DIRECTION_NAME = ['北', '東', '南', '西'];
const DIRECTION_SHORT = ['N', 'E', 'S', 'W'];

// 方向ベクトル
const DIR_VECTOR = [
    { x: 0, y: -1 },  // NORTH
    { x: 1, y: 0 },   // EAST
    { x: 0, y: 1 },   // SOUTH
    { x: -1, y: 0 }   // WEST
];

// マップタイル
const TILE = {
    FLOOR: 0,           // 通路
    WALL: 1,            // 壁
    DOOR: 2,            // 扉
    LOCKED_DOOR: 3,     // 鍵付き扉
    HIDDEN_DOOR: 4,     // 隠し扉
    STAIRS_DOWN: 5,     // 下り階段
    STAIRS_UP: 6,       // 上り階段
    TRAP: 7,            // 罠
    TREASURE: 8,        // 宝箱
    BOSS: 9,            // ボス位置
    START: 10           // 開始位置
};

// 職業
const JOB = {
    WARRIOR: 'warrior',
    PRIEST: 'priest',
    MAGE: 'mage',
    THIEF: 'thief'
};

const JOB_NAME = {
    warrior: '戦士',
    priest: '僧侶',
    mage: '魔法使い',
    thief: '盗賊'
};

// 戦闘コマンド
const BATTLE_COMMAND = {
    ATTACK: 'attack',
    DEFEND: 'defend',
    MAGIC: 'magic',
    ITEM: 'item',
    FLEE: 'flee'
};

// キー設定
const KEYS = {
    UP: ['ArrowUp', 'KeyW'],
    DOWN: ['ArrowDown', 'KeyS'],
    LEFT: ['ArrowLeft', 'KeyA'],
    RIGHT: ['ArrowRight', 'KeyD'],
    CONFIRM: ['KeyZ', 'Enter', 'Space'],
    CANCEL: ['KeyX', 'Escape', 'Backspace'],
    MENU: ['KeyM', 'Tab']
};

// アイテムタイプ
const ITEM_TYPE = {
    CONSUMABLE: 'consumable',   // 消費アイテム
    WEAPON: 'weapon',           // 武器
    ARMOR: 'armor',             // 防具
    KEY: 'key'                  // 鍵
};

// 装備スロット
const EQUIP_SLOT = {
    WEAPON: 'weapon',
    ARMOR: 'armor'
};

// ステータス異常
const STATUS_EFFECT = {
    NONE: 'none',
    POISON: 'poison',       // 毒
    SLEEP: 'sleep',         // 眠り
    PARALYSIS: 'paralysis', // 麻痺
    DEAD: 'dead'            // 死亡
};

// 属性
const ELEMENT = {
    NONE: 'none',
    FIRE: 'fire',
    ICE: 'ice',
    LIGHTNING: 'lightning',
    HOLY: 'holy',
    DARK: 'dark'
};
