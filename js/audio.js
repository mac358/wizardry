// 深淵の迷宮 - オーディオシステム（Web Audio API）
// 緊張感のある8bit風BGM

class AudioManager {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.bgmGain = null;
        this.seGain = null;
        this.bgmVolume = 0.35;  // BGMは-6dB相当（0.5 * 0.7）
        this.seVolume = 0.7;    // SEは相対的に大きく
        this.masterVolume = 0.5;
        this.currentBGM = null;
        this.bgmNodes = [];
        this.bgmTimeout = null;
        this.initialized = false;
        this.lowpassFilter = null;
    }

    async init() {
        if (this.initialized) return;

        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();

            // マスターゲイン
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = this.masterVolume;

            // ローパスフィルター（高域の刺さり抑制）
            this.lowpassFilter = this.ctx.createBiquadFilter();
            this.lowpassFilter.type = 'lowpass';
            this.lowpassFilter.frequency.value = 8000;
            this.lowpassFilter.Q.value = 0.7;

            // BGM用ゲイン
            this.bgmGain = this.ctx.createGain();
            this.bgmGain.gain.value = this.bgmVolume;

            // SE用ゲイン
            this.seGain = this.ctx.createGain();
            this.seGain.gain.value = this.seVolume;

            // 接続: BGM -> lowpass -> bgmGain -> master -> destination
            this.lowpassFilter.connect(this.bgmGain);
            this.bgmGain.connect(this.masterGain);
            this.seGain.connect(this.masterGain);
            this.masterGain.connect(this.ctx.destination);

            this.initialized = true;
        } catch (e) {
            console.warn('Web Audio API not supported:', e);
        }
    }

    // マスター音量設定
    setVolume(value) {
        this.masterVolume = Math.max(0, Math.min(1, value));
        if (this.masterGain) {
            this.masterGain.gain.value = this.masterVolume;
        }
    }

    // BGM音量設定
    setBGMVolume(value) {
        this.bgmVolume = Math.max(0, Math.min(1, value)) * 0.5; // 最大でも-6dB
        if (this.bgmGain) {
            this.bgmGain.gain.value = this.bgmVolume;
        }
    }

    // SE音量設定
    setSEVolume(value) {
        this.seVolume = Math.max(0, Math.min(1, value));
        if (this.seGain) {
            this.seGain.gain.value = this.seVolume;
        }
    }

    stopBGM() {
        if (this.bgmTimeout) {
            clearTimeout(this.bgmTimeout);
            this.bgmTimeout = null;
        }
        this.bgmNodes.forEach(node => {
            try { node.stop(); } catch (e) { }
        });
        this.bgmNodes = [];
        this.currentBGM = null;
    }

    // ─────────────────────────────────────────
    // 音生成ヘルパー（BGM用 - ローパス経由）
    // ─────────────────────────────────────────
    createBGMOsc(type, frequency, startTime, duration, volume = 0.15) {
        if (!this.ctx || frequency <= 0) return null;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.value = frequency;

        // アタック・リリース
        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
        gain.gain.setValueAtTime(volume * 0.8, startTime + duration * 0.7);
        gain.gain.linearRampToValueAtTime(0, startTime + duration);

        osc.connect(gain);
        gain.connect(this.lowpassFilter);

        osc.start(startTime);
        osc.stop(startTime + duration);

        return osc;
    }

    // ドローン/持続音（ボス用）
    createDrone(frequency, startTime, duration, volume = 0.12) {
        if (!this.ctx || frequency <= 0) return null;

        const osc = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.value = frequency;
        osc2.type = 'sawtooth';
        osc2.frequency.value = frequency * 1.005; // 微妙なデチューン

        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(volume, startTime + 0.1);
        gain.gain.setValueAtTime(volume, startTime + duration - 0.1);
        gain.gain.linearRampToValueAtTime(0, startTime + duration);

        osc.connect(gain);
        osc2.connect(gain);
        gain.connect(this.lowpassFilter);

        osc.start(startTime);
        osc.stop(startTime + duration);
        osc2.start(startTime);
        osc2.stop(startTime + duration);

        return osc;
    }

    // ノイズ（パーカッション用）
    createDrum(startTime, type = 'kick', volume = 0.15) {
        if (!this.ctx) return null;

        if (type === 'kick') {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(150, startTime);
            osc.frequency.exponentialRampToValueAtTime(40, startTime + 0.1);
            gain.gain.setValueAtTime(volume, startTime);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.15);
            osc.connect(gain);
            gain.connect(this.lowpassFilter);
            osc.start(startTime);
            osc.stop(startTime + 0.15);
            return osc;
        } else if (type === 'snare') {
            const bufferSize = this.ctx.sampleRate * 0.1;
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            const noise = this.ctx.createBufferSource();
            const gain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.value = 2000;
            noise.buffer = buffer;
            gain.gain.setValueAtTime(volume * 0.7, startTime);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.08);
            noise.connect(filter);
            filter.connect(gain);
            gain.connect(this.lowpassFilter);
            noise.start(startTime);
            noise.stop(startTime + 0.1);
            return noise;
        } else if (type === 'hihat') {
            const bufferSize = this.ctx.sampleRate * 0.05;
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            const noise = this.ctx.createBufferSource();
            const gain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.value = 7000;
            noise.buffer = buffer;
            gain.gain.setValueAtTime(volume * 0.3, startTime);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.03);
            noise.connect(filter);
            filter.connect(gain);
            gain.connect(this.lowpassFilter);
            noise.start(startTime);
            noise.stop(startTime + 0.05);
            return noise;
        }
        return null;
    }

    // SE用音生成
    createSEOsc(type, frequency, startTime, duration, volume = 0.25) {
        if (!this.ctx || frequency <= 0) return null;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.value = frequency;

        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(volume, startTime + 0.005);
        gain.gain.linearRampToValueAtTime(0, startTime + duration);

        osc.connect(gain);
        gain.connect(this.seGain);

        osc.start(startTime);
        osc.stop(startTime + duration);

        return osc;
    }

    createSENoise(startTime, duration, volume = 0.2) {
        if (!this.ctx) return null;

        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        noise.buffer = buffer;
        gain.gain.setValueAtTime(volume, startTime);
        gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);
        noise.connect(gain);
        gain.connect(this.seGain);
        noise.start(startTime);
        noise.stop(startTime + duration);

        return noise;
    }

    // ─────────────────────────────────────────
    // 音階定義（Hz）- 半音も追加
    // ─────────────────────────────────────────
    static NOTE = {
        // オクターブ2
        A2: 110.00, Bb2: 116.54, B2: 123.47,
        // オクターブ3
        C3: 130.81, Db3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81,
        F3: 174.61, Gb3: 185.00, G3: 196.00, Ab3: 207.65, A3: 220.00, Bb3: 233.08, B3: 246.94,
        // オクターブ4
        C4: 261.63, Db4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63,
        F4: 349.23, Gb4: 369.99, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
        // オクターブ5
        C5: 523.25, Db5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25,
        F5: 698.46, Gb5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.00, Bb5: 932.33, B5: 987.77,
        REST: 0
    };

    // ─────────────────────────────────────────
    // BGM再生
    // ─────────────────────────────────────────
    playBGM(name) {
        if (!this.initialized) return;
        if (this.currentBGM === name) return;

        this.stopBGM();
        this.currentBGM = name;

        switch (name) {
            case 'title':
                this.playTitleBGM();
                break;
            case 'dungeon':
                this.playDungeonBGM();
                break;
            case 'battle':
                this.playBattleBGM();
                break;
            case 'boss':
                this.playBossBGM();
                break;
            case 'victory':
                this.playVictoryBGM();
                break;
        }
    }

    // ─────────────────────────────────────────
    // タイトルBGM - 荘厳だが不穏
    // ─────────────────────────────────────────
    playTitleBGM() {
        const N = AudioManager.NOTE;
        const tempo = 0.45; // BPM ~133

        const melody = [
            [N.E4, 2], [N.REST, 0.5], [N.E4, 0.5], [N.F4, 1], [N.E4, 1],
            [N.D4, 1], [N.C4, 1], [N.D4, 2], [N.REST, 1],
            [N.E4, 1], [N.G4, 1], [N.A4, 2], [N.Ab4, 1], [N.G4, 1],
            [N.E4, 2], [N.D4, 1], [N.E4, 1], [N.REST, 2],
        ];

        const bass = [
            [N.A2, 4], [N.A2, 4],
            [N.F3, 4], [N.E3, 4],
            [N.A2, 4], [N.E3, 4],
        ];

        this.scheduleBGMAdvanced(melody, bass, null, tempo, 'title', false);
    }

    // ─────────────────────────────────────────
    // ダンジョン探索BGM - 不穏で警戒感
    // BPM 120, 短調, 不協和音混じり
    // ─────────────────────────────────────────
    playDungeonBGM() {
        const N = AudioManager.NOTE;
        const tempo = 0.25; // BPM 120 (60/0.25/2 = 120)

        // Aマイナー/Eフリジアン風の不穏なメロディ
        const melody = [
            // 8小節ループ
            [N.E4, 1], [N.F4, 0.5], [N.E4, 0.5], [N.D4, 1], [N.E4, 1],
            [N.REST, 0.5], [N.A4, 0.5], [N.Ab4, 0.5], [N.A4, 0.5], [N.G4, 1], // 半音の揺れ
            [N.E4, 1], [N.REST, 0.5], [N.E4, 0.5], [N.F4, 1], [N.G4, 1],
            [N.Ab4, 0.5], [N.G4, 0.5], [N.F4, 1], [N.E4, 2], // 減5度の緊張
            [N.REST, 1], [N.D4, 0.5], [N.E4, 0.5], [N.F4, 1], [N.E4, 1],
            [N.D4, 1], [N.C4, 1], [N.D4, 1], [N.Eb4, 1], // 半音上げ
            [N.E4, 2], [N.REST, 1], [N.B3, 1],
            [N.C4, 1], [N.D4, 1], [N.E4, 2], [N.REST, 1],
        ];

        // 重いベースライン
        const bass = [
            [N.A2, 2], [N.E3, 2], [N.A2, 2], [N.G3, 2],
            [N.A2, 2], [N.F3, 2], [N.E3, 2], [N.E3, 2],
            [N.D3, 2], [N.A2, 2], [N.Bb2, 2], [N.B2, 2], // 半音ベース
            [N.C3, 2], [N.D3, 2], [N.E3, 4],
        ];

        // ハイハット16分刻みでじわじわ緊張
        const drums = [];
        const loopLength = melody.reduce((sum, [, beats]) => sum + beats, 0);
        for (let i = 0; i < loopLength; i += 0.5) {
            drums.push({ time: i * tempo, type: 'hihat' });
        }
        // キック（4拍ごと）
        for (let i = 0; i < loopLength; i += 4) {
            drums.push({ time: i * tempo, type: 'kick' });
        }

        this.scheduleBGMAdvanced(melody, bass, drums, tempo, 'dungeon', true);
    }

    // ─────────────────────────────────────────
    // 戦闘BGM - 激しい16分刻み
    // BPM 160, 低音強調
    // ─────────────────────────────────────────
    playBattleBGM() {
        const N = AudioManager.NOTE;
        const tempo = 0.1875; // BPM 160 (60/0.1875/2 = 160)

        // 激しいメロディ
        const melody = [
            // 16分の刻み多め
            [N.E5, 0.25], [N.E5, 0.25], [N.Eb5, 0.25], [N.E5, 0.25],
            [N.E5, 0.25], [N.E5, 0.25], [N.G5, 0.5], [N.E5, 0.5], [N.D5, 0.5],
            [N.C5, 0.5], [N.D5, 0.25], [N.C5, 0.25], [N.B4, 0.5], [N.A4, 0.5],
            [N.B4, 1], [N.REST, 0.5], [N.E5, 0.5],

            [N.E5, 0.25], [N.F5, 0.25], [N.E5, 0.25], [N.D5, 0.25],
            [N.E5, 0.5], [N.G5, 0.5], [N.A5, 1],
            [N.G5, 0.5], [N.F5, 0.25], [N.E5, 0.25], [N.D5, 0.5], [N.E5, 0.5],
            [N.E5, 1], [N.REST, 1],
        ];

        // ゴリゴリの低音ベース
        const bass = [
            [N.A2, 0.5], [N.A2, 0.5], [N.A3, 0.5], [N.A2, 0.5],
            [N.G2, 0.5], [N.G2, 0.5], [N.G3, 0.5], [N.G2, 0.5],
            [N.F3, 0.5], [N.F3, 0.5], [N.E3, 0.5], [N.E3, 0.5],
            [N.E3, 1], [N.E3, 1],

            [N.A2, 0.5], [N.A2, 0.5], [N.B2, 0.5], [N.C3, 0.5],
            [N.D3, 0.5], [N.D3, 0.5], [N.E3, 0.5], [N.E3, 0.5],
            [N.F3, 0.5], [N.F3, 0.5], [N.G3, 0.5], [N.G3, 0.5],
            [N.A3, 1], [N.E3, 1],
        ];

        // ドラム
        const drums = [];
        const loopLength = melody.reduce((sum, [, beats]) => sum + beats, 0);
        for (let i = 0; i < loopLength; i += 0.25) {
            drums.push({ time: i * tempo, type: 'hihat' });
        }
        for (let i = 0; i < loopLength; i += 1) {
            drums.push({ time: i * tempo, type: 'kick' });
            if (i % 2 === 1) {
                drums.push({ time: i * tempo, type: 'snare' });
            }
        }

        this.scheduleBGMAdvanced(melody, bass, drums, tempo, 'battle', true);
    }

    // ─────────────────────────────────────────
    // ボスBGM - 重厚、ドローン、半音進行
    // BPM 140, 盛り上がりの山
    // ─────────────────────────────────────────
    playBossBGM() {
        const N = AudioManager.NOTE;
        const tempo = 0.214; // BPM 140

        // 不穏な半音進行メロディ
        const melody = [
            // パート1: 不穏な導入
            [N.E4, 1], [N.F4, 1], [N.E4, 1], [N.Eb4, 1],
            [N.E4, 2], [N.REST, 1], [N.G4, 1],
            [N.Ab4, 1], [N.G4, 1], [N.F4, 1], [N.E4, 1],
            [N.F4, 2], [N.E4, 2],

            // パート2: 盛り上がり
            [N.A4, 1], [N.Bb4, 1], [N.A4, 1], [N.G4, 1],
            [N.A4, 1], [N.C5, 1], [N.B4, 1], [N.A4, 1],
            [N.G4, 1], [N.A4, 1], [N.Bb4, 1], [N.A4, 1],
            [N.Ab4, 2], [N.G4, 1], [N.E4, 1],

            // パート3: クライマックス
            [N.E5, 1], [N.Eb5, 0.5], [N.E5, 0.5], [N.D5, 1], [N.C5, 1],
            [N.B4, 1], [N.C5, 1], [N.Db5, 1], [N.C5, 1],
            [N.B4, 2], [N.A4, 2],
            [N.E4, 2], [N.REST, 2],
        ];

        // 重いドローンベース
        const bass = [
            [N.E3, 4], [N.E3, 4],
            [N.F3, 4], [N.E3, 4],
            [N.A2, 4], [N.A2, 4],
            [N.Ab2, 4], [N.G3, 4],
            [N.E3, 4], [N.F3, 4],
            [N.G3, 4], [N.E3, 4],
        ];

        // ドラム
        const drums = [];
        const loopLength = melody.reduce((sum, [, beats]) => sum + beats, 0);
        for (let i = 0; i < loopLength; i += 0.5) {
            drums.push({ time: i * tempo, type: 'hihat' });
        }
        for (let i = 0; i < loopLength; i += 2) {
            drums.push({ time: i * tempo, type: 'kick' });
        }
        for (let i = 1; i < loopLength; i += 2) {
            drums.push({ time: i * tempo, type: 'snare' });
        }

        this.scheduleBGMAdvanced(melody, bass, drums, tempo, 'boss', true, true);
    }

    // ─────────────────────────────────────────
    // 勝利BGM
    // ─────────────────────────────────────────
    playVictoryBGM() {
        const N = AudioManager.NOTE;
        const tempo = 0.22;

        const melody = [
            [N.C5, 0.5], [N.D5, 0.5], [N.E5, 0.5], [N.F5, 0.5],
            [N.G5, 2], [N.E5, 1], [N.C5, 1],
            [N.D5, 1], [N.E5, 0.5], [N.D5, 0.5], [N.C5, 2],
            [N.REST, 1], [N.G4, 1], [N.A4, 1], [N.B4, 1],
            [N.C5, 3], [N.REST, 1],
        ];

        const bass = [
            [N.C3, 2], [N.G3, 2], [N.C3, 2], [N.E3, 2],
            [N.G3, 2], [N.C3, 2], [N.REST, 2],
            [N.C3, 2], [N.G3, 2], [N.C3, 2], [N.REST, 2],
        ];

        this.scheduleBGMAdvanced(melody, bass, null, tempo, 'victory', false);
    }

    // ─────────────────────────────────────────
    // 高度なBGMスケジューラー
    // ─────────────────────────────────────────
    scheduleBGMAdvanced(melody, bass, drums, tempo, name, loop = true, useDrone = false) {
        const playOnce = () => {
            if (this.currentBGM !== name) return;

            const now = this.ctx.currentTime;
            let melodyTime = now + 0.05;
            let bassTime = now + 0.05;

            // メロディ（矩形波）
            melody.forEach(([freq, beats]) => {
                const duration = beats * tempo;
                if (freq > 0) {
                    const osc = this.createBGMOsc('square', freq, melodyTime, duration * 0.85, 0.12);
                    if (osc) this.bgmNodes.push(osc);
                }
                melodyTime += duration;
            });

            // ベース（三角波 or ドローン）
            bass.forEach(([freq, beats]) => {
                const duration = beats * tempo;
                if (freq > 0) {
                    if (useDrone) {
                        const osc = this.createDrone(freq, bassTime, duration * 0.95, 0.1);
                        if (osc) this.bgmNodes.push(osc);
                    } else {
                        const osc = this.createBGMOsc('triangle', freq, bassTime, duration * 0.9, 0.18);
                        if (osc) this.bgmNodes.push(osc);
                    }
                }
                bassTime += duration;
            });

            // ドラム
            if (drums) {
                drums.forEach(({ time, type }) => {
                    const osc = this.createDrum(now + 0.05 + time, type, 0.12);
                    if (osc) this.bgmNodes.push(osc);
                });
            }

            // ループ
            if (loop) {
                const loopLength = melody.reduce((sum, [, beats]) => sum + beats, 0) * tempo;
                this.bgmTimeout = setTimeout(() => playOnce(), (loopLength - 0.1) * 1000);
            }
        };

        playOnce();
    }

    // ─────────────────────────────────────────
    // SE再生
    // ─────────────────────────────────────────
    playSE(name) {
        if (!this.initialized) return;

        switch (name) {
            case 'select': this.playSelectSE(); break;
            case 'cancel': this.playCancelSE(); break;
            case 'damage': this.playDamageSE(); break;
            case 'hit': this.playHitSE(); break;
            case 'door': this.playDoorSE(); break;
            case 'trap': this.playTrapSE(); break;
            case 'stairs': this.playStairsSE(); break;
            case 'levelup': this.playLevelUpSE(); break;
            case 'treasure': this.playTreasureSE(); break;
            case 'heal': this.playHealSE(); break;
        }
    }

    playSelectSE() {
        const now = this.ctx.currentTime;
        this.createSEOsc('square', 880, now, 0.05, 0.25);
        this.createSEOsc('square', 1100, now + 0.05, 0.08, 0.25);
    }

    playCancelSE() {
        const now = this.ctx.currentTime;
        this.createSEOsc('square', 440, now, 0.08, 0.25);
        this.createSEOsc('square', 330, now + 0.08, 0.1, 0.2);
    }

    playDamageSE() {
        const now = this.ctx.currentTime;
        this.createSENoise(now, 0.15, 0.35);
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.exponentialRampToValueAtTime(60, now + 0.15);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        osc.connect(gain);
        gain.connect(this.seGain);
        osc.start(now);
        osc.stop(now + 0.15);
    }

    playHitSE() {
        const now = this.ctx.currentTime;
        this.createSEOsc('square', 220, now, 0.05, 0.3);
        this.createSENoise(now, 0.08, 0.25);
    }

    playDoorSE() {
        const now = this.ctx.currentTime;
        this.createSEOsc('square', 150, now, 0.1, 0.2);
        this.createSEOsc('square', 180, now + 0.1, 0.1, 0.2);
        this.createSEOsc('square', 220, now + 0.2, 0.15, 0.2);
    }

    playTrapSE() {
        const now = this.ctx.currentTime;
        this.createSENoise(now, 0.3, 0.4);
        this.createSEOsc('square', 80, now, 0.3, 0.25);
    }

    playStairsSE() {
        const now = this.ctx.currentTime;
        for (let i = 0; i < 5; i++) {
            this.createSEOsc('square', 200 + i * 60, now + i * 0.08, 0.1, 0.15);
        }
    }

    playLevelUpSE() {
        const now = this.ctx.currentTime;
        const N = AudioManager.NOTE;
        [N.C5, N.E5, N.G5, N.C5 * 2].forEach((freq, i) => {
            this.createSEOsc('square', freq, now + i * 0.1, 0.15, 0.25);
        });
    }

    playTreasureSE() {
        const now = this.ctx.currentTime;
        const N = AudioManager.NOTE;
        [N.E5, N.G5, N.B5, N.E5 * 2].forEach((freq, i) => {
            this.createSEOsc('square', freq, now + i * 0.08, 0.12, 0.25);
        });
    }

    playHealSE() {
        const now = this.ctx.currentTime;
        for (let i = 0; i < 6; i++) {
            this.createSEOsc('triangle', 400 + i * 100, now + i * 0.04, 0.1, 0.2);
        }
    }
}

const audioManager = new AudioManager();
