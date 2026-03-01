// 深淵の迷宮 - セーブ/ロードシステム

class SaveManager {
    constructor() {
        this.saveKey = 'abyss_labyrinth_save';
        this.configKey = 'abyss_labyrinth_config';
    }

    // セーブデータが存在するか
    hasSaveData() {
        try {
            const data = localStorage.getItem(this.saveKey);
            return data !== null;
        } catch (e) {
            console.warn('LocalStorage access failed:', e);
            return false;
        }
    }

    // ゲームデータをセーブ
    save(gameData) {
        try {
            const saveData = {
                version: 1,
                timestamp: Date.now(),
                party: gameData.party.toSaveData(),
                dungeon: gameData.dungeon.toSaveData(),
                gameState: gameData.gameState,
                inDungeon: gameData.inDungeon
            };

            localStorage.setItem(this.saveKey, JSON.stringify(saveData));
            return { success: true, message: 'セーブしました' };
        } catch (e) {
            console.error('Save failed:', e);
            return { success: false, message: 'セーブに失敗しました' };
        }
    }

    // ゲームデータをロード
    load() {
        try {
            const dataStr = localStorage.getItem(this.saveKey);
            if (!dataStr) {
                return { success: false, message: 'セーブデータがありません' };
            }

            const saveData = JSON.parse(dataStr);

            // バージョンチェック（将来の互換性のため）
            if (saveData.version !== 1) {
                return { success: false, message: '互換性のないセーブデータです' };
            }

            const party = Party.fromSaveData(saveData.party);
            const dungeon = Dungeon.fromSaveData(saveData.dungeon);

            return {
                success: true,
                data: {
                    party,
                    dungeon,
                    gameState: saveData.gameState,
                    inDungeon: saveData.inDungeon
                },
                message: 'ロードしました'
            };
        } catch (e) {
            console.error('Load failed:', e);
            return { success: false, message: 'ロードに失敗しました' };
        }
    }

    // セーブデータを削除
    deleteSave() {
        try {
            localStorage.removeItem(this.saveKey);
            return { success: true, message: 'セーブデータを削除しました' };
        } catch (e) {
            console.error('Delete failed:', e);
            return { success: false, message: '削除に失敗しました' };
        }
    }

    // 設定を保存
    saveConfig(config) {
        try {
            localStorage.setItem(this.configKey, JSON.stringify(config));
            return true;
        } catch (e) {
            console.warn('Config save failed:', e);
            return false;
        }
    }

    // 設定を読み込み
    loadConfig() {
        try {
            const configStr = localStorage.getItem(this.configKey);
            if (configStr) {
                return JSON.parse(configStr);
            }
        } catch (e) {
            console.warn('Config load failed:', e);
        }
        // デフォルト設定
        return {
            volume: 50,
            textSpeed: 2
        };
    }

    // セーブデータの情報を取得（プレビュー用）
    getSaveInfo() {
        try {
            const dataStr = localStorage.getItem(this.saveKey);
            if (!dataStr) return null;

            const saveData = JSON.parse(dataStr);
            const party = saveData.party;
            const dungeon = saveData.dungeon;

            return {
                timestamp: saveData.timestamp,
                floor: dungeon.currentFloor,
                partyLeader: party.members[0]?.name || '???',
                partyLevel: party.members[0]?.level || 1,
                gold: party.gold,
                inDungeon: saveData.inDungeon
            };
        } catch (e) {
            return null;
        }
    }

    // セーブデータのタイムスタンプを人間が読める形式に
    formatTimestamp(timestamp) {
        const date = new Date(timestamp);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hour = String(date.getHours()).padStart(2, '0');
        const min = String(date.getMinutes()).padStart(2, '0');
        return `${year}/${month}/${day} ${hour}:${min}`;
    }
}

// クイックセーブ/ロード用ヘルパー
class QuickSave {
    constructor(saveManager) {
        this.manager = saveManager;
        this.lastSaveTime = 0;
        this.minInterval = 5000; // 最低5秒間隔
    }

    // クイックセーブ（町でのみ）
    save(gameData) {
        const now = Date.now();
        if (now - this.lastSaveTime < this.minInterval) {
            return { success: false, message: 'まだセーブできません' };
        }

        const result = this.manager.save(gameData);
        if (result.success) {
            this.lastSaveTime = now;
        }
        return result;
    }

    // オートセーブ（階層移動時など）
    autoSave(gameData) {
        return this.manager.save(gameData);
    }
}

// グローバルインスタンス
const saveManager = new SaveManager();
const quickSave = new QuickSave(saveManager);
