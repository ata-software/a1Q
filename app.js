/**
 * ===================================================================
 * KURT KAPANI & α1Q GÜVENLİK SİSTEMİ - JAVASCRIPT
 * ===================================================================
 */

(function () {
    "use strict";

    const STORAGE_KURT_LOCK_KEY = "ata_kurt_kapani_lock_v1";

    let countdownInterval = null;
    let isKurtKapaniActive = false;
    let isCountingDown = false;
    let unlockTapCount = 0;
    let lastUnlockTapTime = 0;

    // Web Audio API
    let audioCtx = null;

    function getAudioContext() {
        if (!audioCtx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) {
                audioCtx = new AudioContextClass();
            }
        }
        if (audioCtx && audioCtx.state === "suspended") {
            audioCtx.resume();
        }
        return audioCtx;
    }

    /**
     * Synthesize Apple iOS Countdown Tick Sound
     */
    function playCountdownTick() {
        try {
            const ctx = getAudioContext();
            if (!ctx) return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = "sine";
            osc.frequency.setValueAtTime(1050, now);
            osc.frequency.exponentialRampToValueAtTime(750, now + 0.035);

            gain.gain.setValueAtTime(0.01, now);
            gain.gain.linearRampToValueAtTime(0.18, now + 0.006);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(now);
            osc.stop(now + 0.055);
        } catch (e) { }
    }

    /**
     * Synthesize Deep Bass Warning Accord for Lockdown
     */
    function playLockdownSound() {
        try {
            const ctx = getAudioContext();
            if (!ctx) return;
            const now = ctx.currentTime;

            const chords = [130.81, 155.56, 196.0]; // C3 minor chord
            chords.forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();

                osc.type = "sawtooth";
                osc.frequency.setValueAtTime(freq, now + idx * 0.08);

                gain.gain.setValueAtTime(0, now + idx * 0.08);
                gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.08 + 0.03);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.65);

                osc.connect(gain);
                gain.connect(ctx.destination);

                osc.start(now + idx * 0.08);
                osc.stop(now + idx * 0.08 + 0.7);
            });
        } catch (e) { }
    }

    /**
     * Synthesize Apple Pay / FaceID Style Uplifting Unlock Chime
     */
    function playUnlockChime() {
        try {
            const ctx = getAudioContext();
            if (!ctx) return;
            const now = ctx.currentTime;

            const freqs = [1046.5, 1567.98]; // C6 -> G6
            freqs.forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();

                osc.type = "sine";
                osc.frequency.setValueAtTime(freq, now + idx * 0.1);

                gain.gain.setValueAtTime(0, now + idx * 0.1);
                gain.gain.linearRampToValueAtTime(0.24, now + idx * 0.1 + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.5);

                osc.connect(gain);
                gain.connect(ctx.destination);

                osc.start(now + idx * 0.1);
                osc.stop(now + idx * 0.1 + 0.52);
            });
        } catch (e) { }
    }

    // DOM Elements
    const countdownOverlay = document.getElementById("countdownOverlay");
    const countdownNumber = document.getElementById("countdownNumber");
    const countdownProgressBar = document.getElementById("countdownProgressBar");
    const kurtKapaniOverlay = document.getElementById("kurtKapaniOverlay");
    const secretUnlockTrigger = document.getElementById("secretUnlockTrigger");
    const slideUnlockWrapper = document.getElementById("slideUnlockWrapper");
    const slideUnlockTrack = document.getElementById("slideUnlockTrack");
    const slideUnlockProgress = document.getElementById("slideUnlockProgress");
    const slideUnlockThumb = document.getElementById("slideUnlockThumb");
    const slideUnlockText = document.getElementById("slideUnlockText");
    const unlockedScreen = document.getElementById("unlockedScreen");
    const restartBtn = document.getElementById("restartBtn");

    // =========================================================================
    // DRAGON VIDEO & REAL-TIME HARDWARE-ACCELERATED CHROMA KEY (WEBGL GPU 60FPS)
    // =========================================================================
    const dragonVideo = document.getElementById("dragonVideo");
    const dragonCanvas = document.getElementById("dragonCanvas");
    let dragonCtx = null;
    let dragonAnimFrame = null;
    let dragonVideoCallbackId = null;
    let isDragonPlaying = false;
    let gl = null;
    let webglProgram = null;
    let videoTexture = null;
    let useWebGL = false;

    function initDragonWebGL() {
        if (!dragonCanvas) return;
        try {
            gl = dragonCanvas.getContext("webgl", { alpha: true, premultipliedAlpha: false, antialias: false, depth: false }) ||
                 dragonCanvas.getContext("experimental-webgl", { alpha: true, premultipliedAlpha: false, antialias: false, depth: false });
        } catch (e) {
            gl = null;
        }

        if (!gl) {
            useWebGL = false;
            dragonCtx = dragonCanvas.getContext("2d", { willReadFrequently: true });
            return;
        }

        const vsSource = `
            attribute vec2 aPosition;
            attribute vec2 aTexCoord;
            varying vec2 vTexCoord;
            void main() {
                gl_Position = vec4(aPosition, 0.0, 1.0);
                vTexCoord = aTexCoord;
            }
        `;

        const fsSource = `
            precision mediump float;
            varying vec2 vTexCoord;
            uniform sampler2D uTexture;
            void main() {
                vec4 c = texture2D(uTexture, vTexCoord);
                float maxRB = max(c.r, c.b);
                float greenDominance = c.g - maxRB;

                if (greenDominance > 0.078 && c.g > 0.25) {
                    discard;
                } else if (greenDominance > 0.023 && c.g > 0.19) {
                    float alpha = clamp(1.0 - (greenDominance - 0.023) / 0.055, 0.0, 1.0);
                    gl_FragColor = vec4(c.r, maxRB, c.b, c.a * alpha);
                } else if (c.g > maxRB) {
                    gl_FragColor = vec4(c.r, maxRB, c.b, c.a);
                } else {
                    gl_FragColor = c;
                }
            }
        `;

        function compileShader(source, type) {
            const shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
                gl.deleteShader(shader);
                return null;
            }
            return shader;
        }

        const vs = compileShader(vsSource, gl.VERTEX_SHADER);
        const fs = compileShader(fsSource, gl.FRAGMENT_SHADER);
        if (!vs || !fs) {
            useWebGL = false;
            dragonCtx = dragonCanvas.getContext("2d", { willReadFrequently: true });
            return;
        }

        webglProgram = gl.createProgram();
        gl.attachShader(webglProgram, vs);
        gl.attachShader(webglProgram, fs);
        gl.linkProgram(webglProgram);

        if (!gl.getProgramParameter(webglProgram, gl.LINK_STATUS)) {
            useWebGL = false;
            dragonCtx = dragonCanvas.getContext("2d", { willReadFrequently: true });
            return;
        }

        gl.useProgram(webglProgram);

        const vertices = new Float32Array([
            -1,  1,  0, 0,
            -1, -1,  0, 1,
             1,  1,  1, 0,
             1, -1,  1, 1
        ]);

        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

        const aPosition = gl.getAttribLocation(webglProgram, "aPosition");
        gl.enableVertexAttribArray(aPosition);
        gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 16, 0);

        const aTexCoord = gl.getAttribLocation(webglProgram, "aTexCoord");
        gl.enableVertexAttribArray(aTexCoord);
        gl.vertexAttribPointer(aTexCoord, 2, gl.FLOAT, false, 16, 8);

        videoTexture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, videoTexture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

        useWebGL = true;
    }

    initDragonWebGL();

    function renderDragonFrame() {
        if (!dragonVideo || !dragonCanvas || !isDragonPlaying) return;
        if (dragonVideo.paused || dragonVideo.ended) return;

        if (useWebGL && gl && webglProgram) {
            gl.viewport(0, 0, dragonCanvas.width, dragonCanvas.height);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);

            gl.bindTexture(gl.TEXTURE_2D, videoTexture);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, dragonVideo);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        } else if (dragonCtx) {
            const w = dragonCanvas.width;
            const h = dragonCanvas.height;
            dragonCtx.drawImage(dragonVideo, 0, 0, w, h);
            try {
                const frame = dragonCtx.getImageData(0, 0, w, h);
                const d = frame.data;
                const len = d.length;
                for (let i = 0; i < len; i += 4) {
                    const r = d[i];
                    const g = d[i + 1];
                    const b = d[i + 2];
                    const maxRB = r > b ? r : b;
                    const diff = g - maxRB;
                    if (diff > 20 && g > 65) {
                        d[i + 3] = 0;
                    } else if (diff > 6 && g > 50) {
                        d[i + 3] = Math.floor(d[i + 3] * (1 - (diff - 6) / 14));
                        d[i + 1] = maxRB;
                    } else if (g > maxRB) {
                        d[i + 1] = maxRB;
                    }
                }
                dragonCtx.putImageData(frame, 0, 0);
            } catch (e) { }
        }

        scheduleNextDragonFrame();
    }

    function scheduleNextDragonFrame() {
        if (!isDragonPlaying) return;
        if ("requestVideoFrameCallback" in dragonVideo) {
            dragonVideoCallbackId = dragonVideo.requestVideoFrameCallback(renderDragonFrame);
        } else {
            dragonAnimFrame = requestAnimationFrame(renderDragonFrame);
        }
    }

    function syncDragonCanvasSize() {
        if (!dragonVideo || !dragonCanvas) return;
        const vw = dragonVideo.videoWidth || 720;
        const vh = dragonVideo.videoHeight || 1280;
        if (dragonCanvas.width !== vw || dragonCanvas.height !== vh) {
            dragonCanvas.width = vw;
            dragonCanvas.height = vh;
            if (useWebGL && gl) {
                gl.viewport(0, 0, vw, vh);
            }
        }
    }

    if (dragonVideo) {
        dragonVideo.addEventListener("loadedmetadata", syncDragonCanvasSize);
        dragonVideo.addEventListener("ended", function () {
            if (isDragonPlaying) {
                dragonVideo.currentTime = 0;
                dragonVideo.play();
            }
        });
    }

    function startDragonVideo() {
        if (!dragonVideo) return;
        isDragonPlaying = true;
        dragonVideo.muted = false;
        dragonVideo.volume = 1.0;

        syncDragonCanvasSize();

        // Baştan başla
        try {
            dragonVideo.currentTime = 0;
        } catch (e) { }

        const playPromise = dragonVideo.play();
        if (playPromise !== undefined) {
            playPromise.then(() => {
                syncDragonCanvasSize();
                if (dragonAnimFrame) cancelAnimationFrame(dragonAnimFrame);
                if (dragonVideoCallbackId && "cancelVideoFrameCallback" in dragonVideo) {
                    dragonVideo.cancelVideoFrameCallback(dragonVideoCallbackId);
                }
                scheduleNextDragonFrame();
            }).catch((err) => {
                console.warn("Otomatik video oynatma kısıtlaması, sessiz oynatma deneniyor:", err);
                dragonVideo.play().catch(() => {});
                if (dragonAnimFrame) cancelAnimationFrame(dragonAnimFrame);
                if (dragonVideoCallbackId && "cancelVideoFrameCallback" in dragonVideo) {
                    dragonVideo.cancelVideoFrameCallback(dragonVideoCallbackId);
                }
                scheduleNextDragonFrame();
            });
        }
    }

    function stopDragonVideo() {
        isDragonPlaying = false;
        if (dragonAnimFrame) {
            cancelAnimationFrame(dragonAnimFrame);
            dragonAnimFrame = null;
        }
        if (dragonVideo && dragonVideoCallbackId && "cancelVideoFrameCallback" in dragonVideo) {
            dragonVideo.cancelVideoFrameCallback(dragonVideoCallbackId);
            dragonVideoCallbackId = null;
        }
        if (dragonVideo) {
            dragonVideo.pause();
            try {
                dragonVideo.currentTime = 0;
            } catch (e) { }
        }
        if (useWebGL && gl) {
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
        } else if (dragonCtx && dragonCanvas) {
            dragonCtx.clearRect(0, 0, dragonCanvas.width, dragonCanvas.height);
        }
    }

    // =========================================================================
    // LOCK SCREEN DRAGON VIDEO (kilit_dragon.mp4) - HARDWARE-ACCELERATED CHROMA KEY
    // =========================================================================
    const kurtDragonVideo = document.getElementById("kurtDragonVideo");
    const kurtDragonCanvas = document.getElementById("kurtDragonCanvas");
    let kurtDragonCtx = null;
    let kurtDragonAnimFrame = null;
    let kurtDragonVideoCallbackId = null;
    let isKurtDragonPlaying = false;
    let kurtGl = null;
    let kurtWebglProgram = null;
    let kurtVideoTexture = null;
    let useKurtWebGL = false;

    function initKurtDragonWebGL() {
        if (!kurtDragonCanvas) return;
        try {
            kurtGl = kurtDragonCanvas.getContext("webgl", { alpha: true, premultipliedAlpha: false, antialias: false, depth: false }) ||
                     kurtDragonCanvas.getContext("experimental-webgl", { alpha: true, premultipliedAlpha: false, antialias: false, depth: false });
        } catch (e) {
            kurtGl = null;
        }

        if (!kurtGl) {
            useKurtWebGL = false;
            kurtDragonCtx = kurtDragonCanvas.getContext("2d", { willReadFrequently: true });
            return;
        }

        const vsSource = `
            attribute vec2 aPosition;
            attribute vec2 aTexCoord;
            varying vec2 vTexCoord;
            void main() {
                gl_Position = vec4(aPosition, 0.0, 1.0);
                vTexCoord = aTexCoord;
            }
        `;

        const fsSource = `
            precision mediump float;
            varying vec2 vTexCoord;
            uniform sampler2D uTexture;
            void main() {
                vec4 c = texture2D(uTexture, vTexCoord);
                float maxRB = max(c.r, c.b);
                float greenDominance = c.g - maxRB;

                if (greenDominance > 0.078 && c.g > 0.25) {
                    discard;
                } else if (greenDominance > 0.023 && c.g > 0.19) {
                    float alpha = clamp(1.0 - (greenDominance - 0.023) / 0.055, 0.0, 1.0);
                    gl_FragColor = vec4(c.r, maxRB, c.b, c.a * alpha);
                } else if (c.g > maxRB) {
                    gl_FragColor = vec4(c.r, maxRB, c.b, c.a);
                } else {
                    gl_FragColor = c;
                }
            }
        `;

        function compileShader(glContext, source, type) {
            const shader = glContext.createShader(type);
            glContext.shaderSource(shader, source);
            glContext.compileShader(shader);
            if (!glContext.getShaderParameter(shader, glContext.COMPILE_STATUS)) {
                glContext.deleteShader(shader);
                return null;
            }
            return shader;
        }

        const vs = compileShader(kurtGl, vsSource, kurtGl.VERTEX_SHADER);
        const fs = compileShader(kurtGl, fsSource, kurtGl.FRAGMENT_SHADER);
        if (!vs || !fs) {
            useKurtWebGL = false;
            kurtDragonCtx = kurtDragonCanvas.getContext("2d", { willReadFrequently: true });
            return;
        }

        kurtWebglProgram = kurtGl.createProgram();
        kurtGl.attachShader(kurtWebglProgram, vs);
        kurtGl.attachShader(kurtWebglProgram, fs);
        kurtGl.linkProgram(kurtWebglProgram);

        if (!kurtGl.getProgramParameter(kurtWebglProgram, kurtGl.LINK_STATUS)) {
            useKurtWebGL = false;
            kurtDragonCtx = kurtDragonCanvas.getContext("2d", { willReadFrequently: true });
            return;
        }

        kurtGl.useProgram(kurtWebglProgram);

        const vertices = new Float32Array([
            -1,  1,  0, 0,
            -1, -1,  0, 1,
             1,  1,  1, 0,
             1, -1,  1, 1
        ]);

        const buffer = kurtGl.createBuffer();
        kurtGl.bindBuffer(kurtGl.ARRAY_BUFFER, buffer);
        kurtGl.bufferData(kurtGl.ARRAY_BUFFER, vertices, kurtGl.STATIC_DRAW);

        const aPosition = kurtGl.getAttribLocation(kurtWebglProgram, "aPosition");
        kurtGl.enableVertexAttribArray(aPosition);
        kurtGl.vertexAttribPointer(aPosition, 2, kurtGl.FLOAT, false, 16, 0);

        const aTexCoord = kurtGl.getAttribLocation(kurtWebglProgram, "aTexCoord");
        kurtGl.enableVertexAttribArray(aTexCoord);
        kurtGl.vertexAttribPointer(aTexCoord, 2, kurtGl.FLOAT, false, 16, 8);

        kurtVideoTexture = kurtGl.createTexture();
        kurtGl.bindTexture(kurtGl.TEXTURE_2D, kurtVideoTexture);
        kurtGl.texParameteri(kurtGl.TEXTURE_2D, kurtGl.TEXTURE_WRAP_S, kurtGl.CLAMP_TO_EDGE);
        kurtGl.texParameteri(kurtGl.TEXTURE_2D, kurtGl.TEXTURE_WRAP_T, kurtGl.CLAMP_TO_EDGE);
        kurtGl.texParameteri(kurtGl.TEXTURE_2D, kurtGl.TEXTURE_MIN_FILTER, kurtGl.LINEAR);
        kurtGl.texParameteri(kurtGl.TEXTURE_2D, kurtGl.TEXTURE_MAG_FILTER, kurtGl.LINEAR);

        useKurtWebGL = true;
    }

    initKurtDragonWebGL();

    function renderKurtDragonFrame() {
        if (!kurtDragonVideo || !kurtDragonCanvas || !isKurtDragonPlaying) return;
        if (kurtDragonVideo.paused || kurtDragonVideo.ended) return;

        if (useKurtWebGL && kurtGl && kurtWebglProgram) {
            kurtGl.viewport(0, 0, kurtDragonCanvas.width, kurtDragonCanvas.height);
            kurtGl.clearColor(0, 0, 0, 0);
            kurtGl.clear(kurtGl.COLOR_BUFFER_BIT);

            kurtGl.bindTexture(kurtGl.TEXTURE_2D, kurtVideoTexture);
            kurtGl.texImage2D(kurtGl.TEXTURE_2D, 0, kurtGl.RGBA, kurtGl.RGBA, kurtGl.UNSIGNED_BYTE, kurtDragonVideo);
            kurtGl.drawArrays(kurtGl.TRIANGLE_STRIP, 0, 4);
        } else if (kurtDragonCtx) {
            const w = kurtDragonCanvas.width;
            const h = kurtDragonCanvas.height;
            kurtDragonCtx.drawImage(kurtDragonVideo, 0, 0, w, h);
            try {
                const frame = kurtDragonCtx.getImageData(0, 0, w, h);
                const d = frame.data;
                const len = d.length;
                for (let i = 0; i < len; i += 4) {
                    const r = d[i];
                    const g = d[i + 1];
                    const b = d[i + 2];
                    const maxRB = r > b ? r : b;
                    const diff = g - maxRB;
                    if (diff > 20 && g > 65) {
                        d[i + 3] = 0;
                    } else if (diff > 6 && g > 50) {
                        d[i + 3] = Math.floor(d[i + 3] * (1 - (diff - 6) / 14));
                        d[i + 1] = maxRB;
                    } else if (g > maxRB) {
                        d[i + 1] = maxRB;
                    }
                }
                kurtDragonCtx.putImageData(frame, 0, 0);
            } catch (e) { }
        }

        scheduleNextKurtDragonFrame();
    }

    function scheduleNextKurtDragonFrame() {
        if (!isKurtDragonPlaying) return;
        if ("requestVideoFrameCallback" in kurtDragonVideo) {
            kurtDragonVideoCallbackId = kurtDragonVideo.requestVideoFrameCallback(renderKurtDragonFrame);
        } else {
            kurtDragonAnimFrame = requestAnimationFrame(renderKurtDragonFrame);
        }
    }

    function syncKurtDragonCanvasSize() {
        if (!kurtDragonVideo || !kurtDragonCanvas) return;
        const vw = kurtDragonVideo.videoWidth || 720;
        const vh = kurtDragonVideo.videoHeight || 1280;
        if (kurtDragonCanvas.width !== vw || kurtDragonCanvas.height !== vh) {
            kurtDragonCanvas.width = vw;
            kurtDragonCanvas.height = vh;
            if (useKurtWebGL && kurtGl) {
                kurtGl.viewport(0, 0, vw, vh);
            }
        }
    }

    let kurtRestartTimeout = null;

    if (kurtDragonVideo) {
        kurtDragonVideo.addEventListener("loadedmetadata", syncKurtDragonCanvasSize);
        kurtDragonVideo.addEventListener("ended", function () {
            if (!isKurtDragonPlaying) return;

            // 2 saniye boyunca ekran donuk kalmasın, tuvali temizle
            if (useKurtWebGL && kurtGl) {
                kurtGl.clearColor(0, 0, 0, 0);
                kurtGl.clear(kurtGl.COLOR_BUFFER_BIT);
            } else if (kurtDragonCtx && kurtDragonCanvas) {
                kurtDragonCtx.clearRect(0, 0, kurtDragonCanvas.width, kurtDragonCanvas.height);
            }

            // Video bittikten tam 2 saniye sonra baştan başla
            if (kurtRestartTimeout) clearTimeout(kurtRestartTimeout);
            kurtRestartTimeout = setTimeout(() => {
                if (isKurtDragonPlaying && kurtDragonVideo) {
                    kurtDragonVideo.currentTime = 0;
                    const p = kurtDragonVideo.play();
                    if (p !== undefined) {
                        p.then(() => {
                            scheduleNextKurtDragonFrame();
                        }).catch(() => {
                            kurtDragonVideo.play().catch(() => {});
                            scheduleNextKurtDragonFrame();
                        });
                    }
                }
            }, 2000);
        });
    }

    function startKurtDragonVideo() {
        if (!kurtDragonVideo) return;
        isKurtDragonPlaying = true;
        kurtDragonVideo.muted = false; // Sesler açık
        kurtDragonVideo.volume = 1.0;

        if (kurtRestartTimeout) {
            clearTimeout(kurtRestartTimeout);
            kurtRestartTimeout = null;
        }

        syncKurtDragonCanvasSize();

        try {
            kurtDragonVideo.currentTime = 0;
        } catch (e) { }

        const playPromise = kurtDragonVideo.play();
        if (playPromise !== undefined) {
            playPromise.then(() => {
                syncKurtDragonCanvasSize();
                if (kurtDragonAnimFrame) cancelAnimationFrame(kurtDragonAnimFrame);
                if (kurtDragonVideoCallbackId && "cancelVideoFrameCallback" in kurtDragonVideo) {
                    kurtDragonVideo.cancelVideoFrameCallback(kurtDragonVideoCallbackId);
                }
                scheduleNextKurtDragonFrame();
            }).catch(() => {
                kurtDragonVideo.muted = false;
                kurtDragonVideo.play().catch(() => {
                    kurtDragonVideo.muted = true;
                    kurtDragonVideo.play().catch(() => {});
                });
                if (kurtDragonAnimFrame) cancelAnimationFrame(kurtDragonAnimFrame);
                if (kurtDragonVideoCallbackId && "cancelVideoFrameCallback" in kurtDragonVideo) {
                    kurtDragonVideo.cancelVideoFrameCallback(kurtDragonVideoCallbackId);
                }
                scheduleNextKurtDragonFrame();
            });
        }
    }

    function stopKurtDragonVideo() {
        isKurtDragonPlaying = false;
        if (kurtRestartTimeout) {
            clearTimeout(kurtRestartTimeout);
            kurtRestartTimeout = null;
        }
        if (kurtDragonAnimFrame) {
            cancelAnimationFrame(kurtDragonAnimFrame);
            kurtDragonAnimFrame = null;
        }
        if (kurtDragonVideo && kurtDragonVideoCallbackId && "cancelVideoFrameCallback" in kurtDragonVideo) {
            kurtDragonVideo.cancelVideoFrameCallback(kurtDragonVideoCallbackId);
            kurtDragonVideoCallbackId = null;
        }
        if (kurtDragonVideo) {
            kurtDragonVideo.pause();
            try {
                kurtDragonVideo.currentTime = 0;
            } catch (e) { }
        }
        if (useKurtWebGL && kurtGl) {
            kurtGl.clearColor(0, 0, 0, 0);
            kurtGl.clear(kurtGl.COLOR_BUFFER_BIT);
        } else if (kurtDragonCtx && kurtDragonCanvas) {
            kurtDragonCtx.clearRect(0, 0, kurtDragonCanvas.width, kurtDragonCanvas.height);
        }
    }

    // Kullanıcı ekrana ilk dokunduğunda/tıkladığında sesi otomatik garantile
    window.addEventListener("pointerdown", function () {
        if (kurtDragonVideo && isKurtDragonPlaying && kurtDragonVideo.muted) {
            kurtDragonVideo.muted = false;
            kurtDragonVideo.volume = 1.0;
        }
    }, { passive: true });

    // =========================================================================
    // 1. 10-SECOND iOS SECURITY COUNTDOWN
    // =========================================================================
    function startCountdown() {
        if (isKurtKapaniActive) return;
        if (isCountingDown && countdownInterval) return;

        isCountingDown = true;

        if (unlockedScreen) {
            unlockedScreen.style.display = "none";
        }

        if (countdownInterval) {
            clearInterval(countdownInterval);
            countdownInterval = null;
        }

        const TOTAL_COUNTDOWN_SECONDS = 10;
        let secondsLeft = TOTAL_COUNTDOWN_SECONDS;
        if (countdownNumber) {
            countdownNumber.textContent = secondsLeft;
            countdownNumber.classList.remove("tick-pop");
        }
        if (countdownProgressBar) {
            countdownProgressBar.style.transition = "none";
            countdownProgressBar.style.width = "100%";
            void countdownProgressBar.offsetWidth; // Force layout
            countdownProgressBar.style.transition = "width 1s linear";
        }

        if (countdownOverlay) {
            countdownOverlay.classList.add("active");
            countdownOverlay.setAttribute("aria-hidden", "false");
        }
        startDragonVideo();
        playCountdownTick();

        countdownInterval = setInterval(() => {
            secondsLeft--;

            if (countdownNumber) {
                countdownNumber.textContent = secondsLeft;
                countdownNumber.classList.add("tick-pop");
                setTimeout(() => {
                    if (countdownNumber) countdownNumber.classList.remove("tick-pop");
                }, 180);
            }

            if (countdownProgressBar) {
                countdownProgressBar.style.width = Math.max(0, (secondsLeft / TOTAL_COUNTDOWN_SECONDS) * 100) + "%";
            }

            playCountdownTick();

            if (secondsLeft <= 0) {
                clearInterval(countdownInterval);
                countdownInterval = null;
                isCountingDown = false;

                transitionCountdownToLockScreen();
            }
        }, 1000);
    }

    /**
     * Seamless, ultra-smooth cross-fade transition from countdown to lock screen.
     * Dragon video and audio gently dissolve while lock screen materializes behind.
     */
    function transitionCountdownToLockScreen() {
        isKurtKapaniActive = true;
        isCountingDown = false;

        if (typeof resetSecretUnlockState === "function") {
            resetSecretUnlockState();
        } else {
            unlockTapCount = 0;
        }

        if (unlockedScreen) {
            unlockedScreen.style.display = "none";
        }

        // Reset slide unlock track state
        if (slideUnlockWrapper) {
            slideUnlockWrapper.classList.remove("revealed");
        }
        if (slideUnlockThumb) {
            slideUnlockThumb.style.transition = "";
            slideUnlockThumb.style.transform = "translateX(0px)";
            slideUnlockThumb.classList.remove("dragging");
        }
        if (slideUnlockProgress) {
            slideUnlockProgress.style.transition = "";
            slideUnlockProgress.style.width = "0px";
        }
        if (slideUnlockText) {
            slideUnlockText.style.transition = "";
            slideUnlockText.style.opacity = "1";
        }

        // 1. Mark transition active so transition curves run smoothly without boot jump
        document.documentElement.classList.add("kurt-animating");

        // 2. Activate lock screen behind the fading countdown overlay
        if (kurtKapaniOverlay) {
            kurtKapaniOverlay.classList.add("active");
            kurtKapaniOverlay.setAttribute("aria-hidden", "false");
        }
        startKurtDragonVideo();

        // 3. Trigger soft fade-out for countdown elements and dragon canvas
        const countdownBox = document.querySelector(".countdown-box");
        if (countdownOverlay) countdownOverlay.classList.add("fading-out");
        if (countdownBox) countdownBox.classList.add("fading-out");
        if (dragonCanvas) dragonCanvas.classList.add("fading-out");

        // 4. Smoothly fade out dragon audio volume over 800ms
        if (dragonVideo) {
            const startVol = dragonVideo.volume || 1.0;
            const steps = 16;
            let currentStep = 0;
            const fadeTimer = setInterval(() => {
                currentStep++;
                if (dragonVideo) {
                    dragonVideo.volume = Math.max(0, startVol * (1 - currentStep / steps));
                }
                if (currentStep >= steps) {
                    clearInterval(fadeTimer);
                }
            }, 50);
        }

        // Play deep bass lockdown sound softly as lock screen appears
        playLockdownSound();

        // 5. Finalize once 100% invisible (850ms)
        setTimeout(() => {
            stopDragonVideo();
            if (countdownOverlay) {
                countdownOverlay.classList.remove("active", "fading-out");
                countdownOverlay.setAttribute("aria-hidden", "true");
            }
            if (countdownBox) countdownBox.classList.remove("fading-out");
            if (dragonCanvas) dragonCanvas.classList.remove("fading-out");

            try {
                localStorage.setItem(STORAGE_KURT_LOCK_KEY, "locked");
            } catch (e) { }

            document.documentElement.classList.remove("kurt-animating");
            document.documentElement.classList.add("kurt-locked-boot");
        }, 850);
    }

    // =========================================================================
    // 2. α1Q v2.0 (Fullscreen Security Lockout)
    // =========================================================================
    function enterKurtKapaniMode(playSound = true) {
        isKurtKapaniActive = true;
        isCountingDown = false;
        stopDragonVideo();
        if (typeof resetSecretUnlockState === "function") {
            resetSecretUnlockState();
        } else {
            unlockTapCount = 0;
        }

        // Persist lockdown state in localStorage so closing/reopening the app keeps it locked
        try {
            localStorage.setItem(STORAGE_KURT_LOCK_KEY, "locked");
        } catch (e) { }
        document.documentElement.classList.add("kurt-locked-boot");

        if (countdownInterval) {
            clearInterval(countdownInterval);
            countdownInterval = null;
        }

        if (countdownOverlay) {
            countdownOverlay.classList.remove("active", "fading-out");
            countdownOverlay.setAttribute("aria-hidden", "true");
        }

        if (unlockedScreen) {
            unlockedScreen.style.display = "none";
        }

        // Reset slide unlock track state
        if (slideUnlockWrapper) {
            slideUnlockWrapper.classList.remove("revealed");
        }
        if (slideUnlockThumb) {
            slideUnlockThumb.style.transition = "";
            slideUnlockThumb.style.transform = "translateX(0px)";
            slideUnlockThumb.classList.remove("dragging");
        }
        if (slideUnlockProgress) {
            slideUnlockProgress.style.transition = "";
            slideUnlockProgress.style.width = "0px";
        }
        if (slideUnlockText) {
            slideUnlockText.style.transition = "";
            slideUnlockText.style.opacity = "1";
        }

        if (kurtKapaniOverlay) {
            kurtKapaniOverlay.classList.add("active");
            kurtKapaniOverlay.setAttribute("aria-hidden", "false");
        }
        startKurtDragonVideo();

        if (playSound) {
            playLockdownSound();
        }
    }

    /**
     * Exit Kurt Kapanı Mode (Unlocked via Secret Double-Tap + Slide Right)
     */
    function exitKurtKapaniMode() {
        if (!isKurtKapaniActive) return;
        isKurtKapaniActive = false;
        isCountingDown = false;
        if (typeof resetSecretUnlockState === "function") {
            resetSecretUnlockState();
        } else {
            unlockTapCount = 0;
        }

        // Remove persistent lockdown state from localStorage
        try {
            localStorage.removeItem(STORAGE_KURT_LOCK_KEY);
        } catch (e) { }
        document.documentElement.classList.remove("kurt-locked-boot");

        if (countdownInterval) {
            clearInterval(countdownInterval);
            countdownInterval = null;
        }

        if (slideUnlockWrapper) {
            slideUnlockWrapper.classList.remove("revealed");
        }
        if (slideUnlockThumb) {
            slideUnlockThumb.style.transition = "";
            slideUnlockThumb.style.transform = "translateX(0px)";
            slideUnlockThumb.classList.remove("dragging");
        }
        if (slideUnlockProgress) {
            slideUnlockProgress.style.transition = "";
            slideUnlockProgress.style.width = "0px";
        }
        if (slideUnlockText) {
            slideUnlockText.style.transition = "";
            slideUnlockText.style.opacity = "1";
        }

        if (kurtKapaniOverlay) {
            kurtKapaniOverlay.classList.remove("active");
            kurtKapaniOverlay.setAttribute("aria-hidden", "true");
        }
        stopKurtDragonVideo();

        if (unlockedScreen) {
            unlockedScreen.style.display = "flex";
        }

        playUnlockChime();
    }

    // =========================================================================
    // 3. YENİ GİZLİ KİLİT AÇMA SIRASI:
    //    1. "Güvenlik" yazısına 2 kez tıklama
    //    2. Aşağı kaydırma (Swipe Down)
    //    3. Logoya 2 kez tıklama (Çift Tık)
    //    4. Ekranın tam ortasında beliren çubuğu sağa kaydırma
    // =========================================================================
    const guvenlikTrigger = document.getElementById("guvenlikTrigger");

    let step1_guvenlikTapped = false;
    let step1Time = 0;
    let guvenlikTapCount = 0;
    let lastGuvenlikTapTime = 0;

    let step2_swipedDown = false;
    let step2Time = 0;
    let isSwipeTracking = false;
    let swipeStartX = 0;
    let swipeStartY = 0;
    let ignoreNextLogoClick = false;

    let logoTapCount = 0;
    let lastLogoTapTime = 0;

    function resetSecretUnlockState() {
        step1_guvenlikTapped = false;
        step1Time = 0;
        guvenlikTapCount = 0;
        lastGuvenlikTapTime = 0;

        step2_swipedDown = false;
        step2Time = 0;
        isSwipeTracking = false;
        swipeStartX = 0;
        swipeStartY = 0;
        ignoreNextLogoClick = false;

        logoTapCount = 0;
        lastLogoTapTime = 0;
    }

    // -------------------------------------------------------------------------
    // ADIM 1: "Güvenlik" yazısına 2 kez tıklama
    // -------------------------------------------------------------------------
    if (guvenlikTrigger) {
        guvenlikTrigger.addEventListener("click", function (e) {
            if (!isKurtKapaniActive) return;

            const now = Date.now();
            if (now - lastGuvenlikTapTime < 600) {
                guvenlikTapCount++;
            } else {
                guvenlikTapCount = 1;
            }
            lastGuvenlikTapTime = now;

            if (guvenlikTapCount >= 2) {
                step1_guvenlikTapped = true;
                step1Time = now;
                guvenlikTapCount = 0;

                // Sonraki adımları hazırla (Gizli: ses veya görsel efekt yok)
                step2_swipedDown = false;
                logoTapCount = 0;
            }
        });
    }

    // -------------------------------------------------------------------------
    // ADIM 2: Aşağı kaydırma (Adım 1 yapıldıktan sonra)
    // -------------------------------------------------------------------------
    window.addEventListener("pointerdown", function (e) {
        if (!isKurtKapaniActive) return;
        // Slider sürüklenirken swipe tracking yapma
        if (slideUnlockWrapper && slideUnlockWrapper.contains(e.target)) return;

        isSwipeTracking = true;
        swipeStartX = e.clientX;
        swipeStartY = e.clientY;
    });

    window.addEventListener("pointerup", function (e) {
        if (!isSwipeTracking) return;
        isSwipeTracking = false;

        if (!isKurtKapaniActive) return;

        const now = Date.now();
        // Adım 1 son 10 saniye içinde yapılmış olmalı
        if (!step1_guvenlikTapped || (now - step1Time > 10000)) {
            step1_guvenlikTapped = false;
            return;
        }

        const finalDeltaY = e.clientY - swipeStartY;
        const finalDeltaX = Math.abs(e.clientX - swipeStartX);

        // Net aşağı yönlü hareket (dikey >= 35px, yatay sapma dikeyin %75'inden az)
        const isStrictlyDownward = finalDeltaY >= 35 && finalDeltaX < (finalDeltaY * 0.75);

        if (isStrictlyDownward) {
            step2_swipedDown = true;
            step2Time = now;
            logoTapCount = 0;
            ignoreNextLogoClick = true;
            setTimeout(() => { ignoreNextLogoClick = false; }, 320);
            playCountdownTick();
        }
    });

    window.addEventListener("pointercancel", function () {
        isSwipeTracking = false;
    });

    // -------------------------------------------------------------------------
    // ADIM 3: Logoya çift tıklama (Adım 2 yapıldıktan sonra)
    // -------------------------------------------------------------------------
    if (secretUnlockTrigger) {
        secretUnlockTrigger.addEventListener("click", function (e) {
            if (!isKurtKapaniActive) return;
            if (ignoreNextLogoClick) return;

            const now = Date.now();

            // Adım 2 son 10 saniye içinde yapılmış olmalı
            if (!step2_swipedDown || (now - step2Time > 10000)) {
                step1_guvenlikTapped = false;
                step2_swipedDown = false;
                logoTapCount = 0;
                return;
            }

            if (now - lastLogoTapTime < 600) {
                logoTapCount++;
            } else {
                logoTapCount = 1;
            }
            lastLogoTapTime = now;

            if (logoTapCount >= 2) {
                // Tüm adımlar tamamlandı: Güvenlik'e 2 tık -> Aşağı kaydır -> Logoya 2 tık -> Slider AÇILDI!
                resetSecretUnlockState();
                if (slideUnlockWrapper) {
                    slideUnlockWrapper.classList.add("revealed");
                }
                playCountdownTick();
            }
        });
    }

    // =========================================================================
    // 4. APPLE SLIDE TO UNLOCK DRAG CONTROLLER
    // =========================================================================
    if (slideUnlockThumb && slideUnlockTrack) {
        let isDragging = false;
        let startX = 0;
        let currentTranslateX = 0;

        function getMaxDrag() {
            const trackRect = slideUnlockTrack.getBoundingClientRect();
            const thumbRect = slideUnlockThumb.getBoundingClientRect();
            const trackWidth = trackRect.width || 320;
            const thumbWidth = thumbRect.width || 48;
            return Math.max(20, trackWidth - thumbWidth - 8);
        }

        function onDragStart(clientX) {
            isDragging = true;
            startX = clientX - currentTranslateX;
            slideUnlockThumb.classList.add("dragging");
            slideUnlockThumb.style.transition = "none";
            if (slideUnlockProgress) slideUnlockProgress.style.transition = "none";
            if (slideUnlockText) slideUnlockText.style.transition = "none";
        }

        function onDragMove(clientX) {
            if (!isDragging) return;
            const maxDrag = getMaxDrag();
            const rawX = clientX - startX;
            currentTranslateX = Math.max(0, Math.min(rawX, maxDrag));
            
            slideUnlockThumb.style.transform = `translateX(${currentTranslateX}px)`;

            if (slideUnlockProgress) {
                const thumbWidth = slideUnlockThumb.offsetWidth || 48;
                slideUnlockProgress.style.width = `${currentTranslateX + thumbWidth / 2}px`;
            }

            if (slideUnlockText) {
                const progress = currentTranslateX / maxDrag;
                slideUnlockText.style.opacity = Math.max(0, 1 - progress * 1.6).toString();
            }
        }

        function onDragEnd() {
            if (!isDragging) return;
            isDragging = false;
            slideUnlockThumb.classList.remove("dragging");
            const maxDrag = getMaxDrag();

            // %70 veya daha fazlası kaydırıldıysa kilidi aç
            if (currentTranslateX >= maxDrag * 0.70) {
                slideUnlockThumb.style.transition = "transform 0.18s cubic-bezier(0.16, 1, 0.3, 1)";
                slideUnlockThumb.style.transform = `translateX(${maxDrag}px)`;
                if (slideUnlockProgress) {
                    slideUnlockProgress.style.transition = "width 0.18s cubic-bezier(0.16, 1, 0.3, 1)";
                    slideUnlockProgress.style.width = "100%";
                }
                if (slideUnlockText) {
                    slideUnlockText.style.transition = "opacity 0.15s ease";
                    slideUnlockText.style.opacity = "0";
                }

                setTimeout(() => {
                    exitKurtKapaniMode();
                }, 180);
            } else {
                // Yay etkisiyle başlangıç konumuna geri dön
                slideUnlockThumb.style.transition = "transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)";
                slideUnlockThumb.style.transform = "translateX(0px)";
                if (slideUnlockProgress) {
                    slideUnlockProgress.style.transition = "width 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)";
                    slideUnlockProgress.style.width = "0px";
                }
                if (slideUnlockText) {
                    slideUnlockText.style.transition = "opacity 0.3s ease";
                    slideUnlockText.style.opacity = "1";
                }
                setTimeout(() => {
                    slideUnlockThumb.style.transition = "";
                    if (slideUnlockProgress) slideUnlockProgress.style.transition = "";
                    if (slideUnlockText) slideUnlockText.style.transition = "";
                }, 300);
            }
            currentTranslateX = 0;
        }

        // Pointer Events (Mouse + Dokunmatik)
        slideUnlockThumb.addEventListener("pointerdown", function (e) {
            e.preventDefault();
            try { slideUnlockThumb.setPointerCapture(e.pointerId); } catch (err) { }
            onDragStart(e.clientX);
        });

        window.addEventListener("pointermove", function (e) {
            if (isDragging) {
                onDragMove(e.clientX);
            }
        });

        window.addEventListener("pointerup", function (e) {
            if (isDragging) {
                try { slideUnlockThumb.releasePointerCapture(e.pointerId); } catch (err) { }
                onDragEnd();
            }
        });

        window.addEventListener("pointercancel", function () {
            if (isDragging) onDragEnd();
        });

        // Touch Fallback
        slideUnlockThumb.addEventListener("touchstart", function (e) {
            if (e.touches && e.touches.length > 0) {
                onDragStart(e.touches[0].clientX);
            }
        }, { passive: true });

        window.addEventListener("touchmove", function (e) {
            if (isDragging && e.touches && e.touches.length > 0) {
                onDragMove(e.touches[0].clientX);
            }
        }, { passive: true });

        window.addEventListener("touchend", function () {
            if (isDragging) onDragEnd();
        });
    }

    if (restartBtn) {
        restartBtn.addEventListener("click", function () {
            startCountdown();
        });
    }

    // Startup check
    function init() {
        try {
            const isLocked = localStorage.getItem(STORAGE_KURT_LOCK_KEY);
            if (isLocked === "locked") {
                enterKurtKapaniMode(false);
            } else {
                // If not locked, start countdown immediately on load
                setTimeout(() => {
                    startCountdown();
                }, 300);
            }
        } catch (e) {
            startCountdown();
        }
    }

    init();

})();
