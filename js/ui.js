// 深淵の迷宮 - UI管理

class InputManager {
    constructor() {
        this.keys = {};
        this.justPressed = {};
        this.enabled = true;

        this.setupKeyboardListeners();
        this.setupTouchListeners();
    }

    setupKeyboardListeners() {
        document.addEventListener('keydown', (e) => {
            if (!this.enabled) return;

            const key = e.code;
            if (!this.keys[key]) {
                this.justPressed[key] = true;
            }
            this.keys[key] = true;

            // デフォルト動作を防ぐ（矢印キーでスクロールしないように）
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(key)) {
                e.preventDefault();
            }
        });

        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
    }

    setupTouchListeners() {
        const buttons = document.querySelectorAll('.touch-btn');
        buttons.forEach(btn => {
            const key = btn.dataset.key;

            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                if (!this.enabled) return;
                this.justPressed[key] = true;
                this.keys[key] = true;
            });

            btn.addEventListener('touchend', (e) => {
                e.preventDefault();
                this.keys[key] = false;
            });

            // マウスでも動作するように
            btn.addEventListener('mousedown', (e) => {
                if (!this.enabled) return;
                this.justPressed[key] = true;
                this.keys[key] = true;
            });

            btn.addEventListener('mouseup', (e) => {
                this.keys[key] = false;
            });
        });
    }

    // キーが押されているか
    isPressed(keyGroup) {
        const keyList = KEYS[keyGroup] || [keyGroup];
        return keyList.some(key => this.keys[key]);
    }

    // キーが今フレーム押されたか
    isJustPressed(keyGroup) {
        const keyList = KEYS[keyGroup] || [keyGroup];
        return keyList.some(key => this.justPressed[key]);
    }

    // justPressedをリセット（フレーム終了時に呼ぶ）
    update() {
        this.justPressed = {};
    }

    // 入力を無効化
    disable() {
        this.enabled = false;
    }

    // 入力を有効化
    enable() {
        this.enabled = true;
    }
}

// UIステート管理
class UIState {
    constructor() {
        this.reset();
    }

    reset() {
        this.selectedIndex = 0;
        this.maxIndex = 0;
        this.subMenu = null;
        this.showingLog = false;
        this.targetFilter = null;
        this.pendingAction = null;
    }

    // メニュー選択を上に
    moveUp() {
        this.selectedIndex = (this.selectedIndex - 1 + this.maxIndex) % this.maxIndex;
    }

    // メニュー選択を下に
    moveDown() {
        this.selectedIndex = (this.selectedIndex + 1) % this.maxIndex;
    }

    // サブメニューを開く
    openSubMenu(menu, maxIndex) {
        this.subMenu = menu;
        this.selectedIndex = 0;
        this.maxIndex = maxIndex;
    }

    // サブメニューを閉じる
    closeSubMenu() {
        this.subMenu = null;
        this.selectedIndex = 0;
    }
}

// メッセージ表示管理
class MessageManager {
    constructor() {
        this.messages = [];
        this.currentMessage = null;
        this.displayTime = 0;
        this.defaultDuration = 2000; // 2秒
    }

    // メッセージ追加
    add(message, duration = null) {
        this.messages.push({
            text: message,
            duration: duration || this.defaultDuration
        });
    }

    // 現在のメッセージ取得
    getCurrent() {
        return this.currentMessage ? this.currentMessage.text : null;
    }

    // 更新（deltaはミリ秒）
    update(delta) {
        if (this.currentMessage) {
            this.displayTime += delta;
            if (this.displayTime >= this.currentMessage.duration) {
                this.currentMessage = null;
            }
        }

        if (!this.currentMessage && this.messages.length > 0) {
            this.currentMessage = this.messages.shift();
            this.displayTime = 0;
        }
    }

    // メッセージをスキップ
    skip() {
        if (this.currentMessage) {
            this.currentMessage = null;
            this.displayTime = 0;
        }
    }

    // 全メッセージクリア
    clear() {
        this.messages = [];
        this.currentMessage = null;
    }

    // メッセージがあるか
    hasMessage() {
        return this.currentMessage !== null || this.messages.length > 0;
    }
}

// ダイアログ管理
class DialogManager {
    constructor() {
        this.active = false;
        this.title = '';
        this.options = [];
        this.selectedIndex = 0;
        this.callback = null;
    }

    // 選択ダイアログを開く
    open(title, options, callback) {
        this.active = true;
        this.title = title;
        this.options = options;
        this.selectedIndex = 0;
        this.callback = callback;
    }

    // 閉じる
    close() {
        this.active = false;
        this.callback = null;
    }

    // 選択を上に
    moveUp() {
        this.selectedIndex = (this.selectedIndex - 1 + this.options.length) % this.options.length;
    }

    // 選択を下に
    moveDown() {
        this.selectedIndex = (this.selectedIndex + 1) % this.options.length;
    }

    // 決定
    confirm() {
        if (this.callback) {
            this.callback(this.selectedIndex);
        }
        this.close();
    }
}

// メニューシステム
class MenuSystem {
    constructor() {
        this.stack = [];
    }

    // メニューをプッシュ
    push(menu) {
        this.stack.push({
            items: menu.items,
            selectedIndex: 0,
            title: menu.title || '',
            onSelect: menu.onSelect,
            onCancel: menu.onCancel
        });
    }

    // メニューをポップ
    pop() {
        return this.stack.pop();
    }

    // 現在のメニュー
    get current() {
        return this.stack.length > 0 ? this.stack[this.stack.length - 1] : null;
    }

    // メニュー開いているか
    get isOpen() {
        return this.stack.length > 0;
    }

    // 全メニューを閉じる
    clear() {
        this.stack = [];
    }

    // 選択を上に
    moveUp() {
        if (this.current) {
            const menu = this.current;
            menu.selectedIndex = (menu.selectedIndex - 1 + menu.items.length) % menu.items.length;
        }
    }

    // 選択を下に
    moveDown() {
        if (this.current) {
            const menu = this.current;
            menu.selectedIndex = (menu.selectedIndex + 1) % menu.items.length;
        }
    }

    // 決定
    confirm() {
        if (this.current && this.current.onSelect) {
            this.current.onSelect(this.current.selectedIndex);
        }
    }

    // キャンセル
    cancel() {
        if (this.current) {
            if (this.current.onCancel) {
                this.current.onCancel();
            }
            this.pop();
        }
    }
}

// テキストアニメーション
class TextAnimator {
    constructor() {
        this.text = '';
        this.displayedLength = 0;
        this.speed = 2; // 1フレームに表示する文字数
        this.finished = false;
    }

    // テキスト設定
    setText(text) {
        this.text = text;
        this.displayedLength = 0;
        this.finished = false;
    }

    // 更新
    update() {
        if (!this.finished) {
            this.displayedLength = Math.min(
                this.displayedLength + this.speed,
                this.text.length
            );
            if (this.displayedLength >= this.text.length) {
                this.finished = true;
            }
        }
    }

    // 表示中のテキスト取得
    getDisplayText() {
        return this.text.substring(0, Math.floor(this.displayedLength));
    }

    // スキップ
    skip() {
        this.displayedLength = this.text.length;
        this.finished = true;
    }
}

// ストーリー表示管理
class StoryDisplay {
    constructor() {
        this.lines = [];
        this.currentLine = 0;
        this.finished = false;
        this.onFinish = null;
    }

    // ストーリー開始
    start(lines, onFinish = null) {
        this.lines = lines;
        this.currentLine = 0;
        this.finished = false;
        this.onFinish = onFinish;
    }

    // 次の行へ
    advance() {
        if (this.currentLine < this.lines.length - 1) {
            this.currentLine++;
        } else {
            this.finished = true;
            if (this.onFinish) {
                this.onFinish();
            }
        }
    }

    // アクティブか
    get isActive() {
        return this.lines.length > 0 && !this.finished;
    }
}

// グローバルインスタンス
const inputManager = new InputManager();
const messageManager = new MessageManager();
const dialogManager = new DialogManager();
const menuSystem = new MenuSystem();
