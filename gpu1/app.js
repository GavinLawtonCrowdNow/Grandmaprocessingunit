/* ==========================================================================
   GRANDMA PROCESSING UNIT (GPU-1) - JAVASCRIPT APPLICATION ENGINE
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // ----------------------------------------------------------------------
    // 1. Application State
    // ----------------------------------------------------------------------
    const state = {
        currentEra: '1980', // '1980', '3026', 'cave'
        candiesCollected: 0,
        ttsEnabled: true,
        isRecording: false,
        isSpeaking: false,
        audioContext: null,
        speechSynthesis: window.speechSynthesis || null,
        speechRecognition: null,
        // Live ElevenLabs agent session (see section 4B)
        voice: {
            conversation: null,          // live Conversation instance
            status: 'disconnected',      // 'disconnected' | 'connecting' | 'connected'
            mode: null,                  // 'voice' | 'text' | null
            agentMode: 'listening',      // 'listening' | 'speaking'
            sdkFailed: false,            // CDN/SDK unreachable -> use offline engine
            pendingMessage: null,        // typed message awaiting connection
            suppressDisconnectNotice: false,
            lastUserSent: { text: '', at: 0 },
            rafId: null,                 // spectrum animation frame
        },
        metrics: {
            candy: 98.4,
            temp: 98.6,
            knit: 420,
            judgment: 95
        }
    };

    // DOM Elements
    const body = document.body;
    const eraButtons = document.querySelectorAll('.era-btn');
    const eraIndicator = document.getElementById('era-indicator');
    const grandmaName = document.getElementById('grandma-name');
    const grandmaAvatar = document.getElementById('grandma-avatar');
    const grandmaStatusText = document.getElementById('grandma-status-text');
    const chatHistory = document.getElementById('chat-history');
    const chatForm = document.getElementById('chat-form');

    // Grandma's illustrated look is her true self (1980 core); the other eras
    // are personality reskins without matching art, so they keep the emoji gag.
    function avatarMarkup(era) {
        if (era === '1980') return '<img src="assets/grandma-avatar.png" alt="Grandma" class="avatar-img">';
        if (era === '3026') return '🤖👵';
        return '🦴👵';
    }
    const userInput = document.getElementById('user-input');
    const btnToggleTts = document.getElementById('btn-toggle-tts');
    const btnToggleMic = document.getElementById('btn-toggle-mic');
    const ttsLabel = document.getElementById('tts-label');
    const micLabel = document.getElementById('mic-label');
    const voiceSpectrum = document.getElementById('voice-spectrum');
    const spectrumText = document.getElementById('spectrum-text');
    const jarArea = document.getElementById('jar-area');
    const candyCountEl = document.getElementById('candy-count');
    const promptChips = document.querySelectorAll('.prompt-chip');
    const soundboardBtns = document.querySelectorAll('.sb-btn');

    // Hardware buttons
    const btnActionCookie = document.getElementById('btn-action-cookie');
    const btnActionCheeks = document.getElementById('btn-action-cheeks');
    const btnActionSweater = document.getElementById('btn-action-sweater');

    // Telemetry metric elements
    const valCandy = document.getElementById('val-candy');
    const barCandy = document.getElementById('bar-candy');
    const valTemp = document.getElementById('val-temp');
    const barTemp = document.getElementById('bar-temp');
    const valKnit = document.getElementById('val-knit');
    const barKnit = document.getElementById('bar-knit');
    const valJudgment = document.getElementById('val-judgment');
    const barJudgment = document.getElementById('bar-judgment');

    // ----------------------------------------------------------------------
    // 2. Web Audio Sound Generator (No Audio Files Required)
    // ----------------------------------------------------------------------
    function initAudio() {
        if (!state.audioContext) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                state.audioContext = new AudioContext();
            }
        }
    }

    function playTone(freq, type, duration, gainVal = 0.1) {
        try {
            initAudio();
            if (!state.audioContext) return;
            if (state.audioContext.state === 'suspended') {
                state.audioContext.resume();
            }
            const osc = state.audioContext.createOscillator();
            const gain = state.audioContext.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, state.audioContext.currentTime);
            gain.gain.setValueAtTime(gainVal, state.audioContext.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, state.audioContext.currentTime + duration);
            osc.connect(gain);
            gain.connect(state.audioContext.destination);
            osc.start();
            osc.stop(state.audioContext.currentTime + duration);
        } catch (e) {
            console.log('Audio playback prevented or unsupported', e);
        }
    }

    function playClickSound() {
        playTone(600, 'triangle', 0.08, 0.1);
    }

    function playOvenDing() {
        playTone(1200, 'sine', 0.8, 0.25);
        setTimeout(() => playTone(1600, 'sine', 0.6, 0.15), 100);
    }

    function playCandyDrop() {
        playTone(523.25, 'sine', 0.1, 0.15); // C5
        setTimeout(() => playTone(659.25, 'sine', 0.1, 0.15), 80); // E5
        setTimeout(() => playTone(783.99, 'sine', 0.2, 0.2), 160); // G5
    }

    function playCheekPinch() {
        initAudio();
        if (!state.audioContext) return;
        try {
            const osc = state.audioContext.createOscillator();
            const gain = state.audioContext.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(300, state.audioContext.currentTime);
            osc.frequency.exponentialRampToValueAtTime(900, state.audioContext.currentTime + 0.25);
            gain.gain.setValueAtTime(0.2, state.audioContext.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, state.audioContext.currentTime + 0.3);
            osc.connect(gain);
            gain.connect(state.audioContext.destination);
            osc.start();
            osc.stop(state.audioContext.currentTime + 0.3);
        } catch (e) {}
    }

    function playLaserZap() {
        initAudio();
        if (!state.audioContext) return;
        try {
            const osc = state.audioContext.createOscillator();
            const gain = state.audioContext.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(1200, state.audioContext.currentTime);
            osc.frequency.exponentialRampToValueAtTime(100, state.audioContext.currentTime + 0.2);
            gain.gain.setValueAtTime(0.15, state.audioContext.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, state.audioContext.currentTime + 0.2);
            osc.connect(gain);
            gain.connect(state.audioContext.destination);
            osc.start();
            osc.stop(state.audioContext.currentTime + 0.2);
        } catch (e) {}
    }

    function playCaveDrum() {
        playTone(110, 'sine', 0.3, 0.3);
    }

    /* Warm mains-frequency hum of a CRT set warming up. This was referenced
       by the 1980 era switch but never defined, which threw a ReferenceError
       and aborted the rest of that handler. */
    function playCRTHum() {
        playTone(60, 'sine', 0.5, 0.12);
        setTimeout(() => playTone(120, 'triangle', 0.35, 0.06), 60);
    }

    // ----------------------------------------------------------------------
    // 3. Speech Recognition (Mic STT) Setup
    // ----------------------------------------------------------------------
    function initSpeechRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            state.speechRecognition = new SpeechRecognition();
            state.speechRecognition.continuous = false;
            state.speechRecognition.interimResults = false;
            state.speechRecognition.lang = 'en-US';

            state.speechRecognition.onstart = () => {
                state.isRecording = true;
                btnToggleMic.classList.add('recording');
                micLabel.textContent = 'Listening...';
                spectrumText.textContent = 'MICROPHONE RECORDING ACTIVE';
                voiceSpectrum.classList.add('active');
            };

            state.speechRecognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                userInput.value = transcript;
                handleUserSubmit(transcript);
            };

            state.speechRecognition.onerror = (event) => {
                console.warn('Speech recognition error:', event.error);
                stopRecording();
            };

            state.speechRecognition.onend = () => {
                stopRecording();
            };
        }
        // NOTE: the mic button is intentionally left visible even without
        // Web Speech API support - the ElevenLabs agent does its own ASR, so
        // browser dictation is only ever the offline fallback.
    }

    function stopRecording() {
        state.isRecording = false;
        btnToggleMic.classList.remove('recording');
        micLabel.textContent = 'Speak to Grandma';
        if (!state.isSpeaking) {
            voiceSpectrum.classList.remove('active');
            spectrumText.textContent = 'AUDIO CORE IDLE';
        }
    }

    // Mic button behaviour lives in section 4B - it now opens a live
    // ElevenLabs voice call, and only falls back to browser dictation if the
    // agent cannot be reached.

    // ----------------------------------------------------------------------
    // 4. Speech Synthesis (Voice TTS) System
    // ----------------------------------------------------------------------
    btnToggleTts.addEventListener('click', () => {
        state.ttsEnabled = !state.ttsEnabled;
        if (state.ttsEnabled) {
            btnToggleTts.classList.add('active');
            ttsLabel.textContent = 'Voice: ON';
            playClickSound();
        } else {
            btnToggleTts.classList.remove('active');
            ttsLabel.textContent = 'Voice: OFF';
            if (state.speechSynthesis) state.speechSynthesis.cancel();
            if (!isSessionLive()) {
                voiceSpectrum.classList.remove('active');
                spectrumText.textContent = 'AUDIO CORE IDLE';
            }
        }
        // Mutes/unmutes Grandma's ElevenLabs audio without dropping the call,
        // so her live transcript keeps streaming either way.
        applyAgentVolume();
    });

    /* Browser speech synthesis is now used ONLY for the app's own canned
       lines - the soundboard, the hardware buttons, the candy jar and the
       offline fallback engine. Everything the ElevenLabs agent says is
       already voiced by ElevenLabs, so it must never be routed through here
       or Grandma talks over herself. */
    function speakLocalLine(text) {
        if (!state.ttsEnabled || !state.speechSynthesis) return;
        // Never talk over a live agent call.
        if (isSessionLive() && state.voice.mode === 'voice') return;

        state.speechSynthesis.cancel(); // Stop ongoing speech

        const utterance = new SpeechSynthesisUtterance(text);

        // Configure speech parameters per era core
        if (state.currentEra === '1980') {
            utterance.pitch = 1.25;
            utterance.rate = 0.95;
        } else if (state.currentEra === '3026') {
            utterance.pitch = 0.85;
            utterance.rate = 1.1;
        } else if (state.currentEra === 'cave') {
            utterance.pitch = 0.65;
            utterance.rate = 0.85;
        }

        // Attempt to find a warm female voice if available
        const voices = state.speechSynthesis.getVoices();
        const preferredVoice = voices.find(v => 
            v.lang.includes('en') && (v.name.includes('Female') || v.name.includes('Zira') || v.name.includes('Samantha') || v.name.includes('Google US English'))
        );
        if (preferredVoice) utterance.voice = preferredVoice;

        utterance.onstart = () => {
            state.isSpeaking = true;
            voiceSpectrum.classList.add('active');
            spectrumText.textContent = `SPEAKING: ${state.currentEra.toUpperCase()} CORE VOICE OUTPUT`;
        };

        utterance.onend = () => {
            state.isSpeaking = false;
            if (!state.isRecording) {
                voiceSpectrum.classList.remove('active');
                spectrumText.textContent = 'AUDIO CORE IDLE';
            }
        };

        utterance.onerror = () => {
            state.isSpeaking = false;
            voiceSpectrum.classList.remove('active');
            spectrumText.textContent = 'AUDIO CORE IDLE';
        };

        state.speechSynthesis.speak(utterance);
    }

    // Ensure voices are loaded
    if (state.speechSynthesis) {
        state.speechSynthesis.onvoiceschanged = () => {};
    }

    // ----------------------------------------------------------------------
    // 4B. ElevenLabs Agent - Live Voice & Text Conversation
    // ----------------------------------------------------------------------
    /* The agent (see config.js) has authentication disabled, so the browser
       connects to it directly - no backend, no API key on this page.

       Two kinds of session, one at a time:
         voice - WebRTC. Real microphone in, ElevenLabs speech out, live
                 transcripts of both sides streamed into the chat history.
         text  - WebSocket with the text_only override. No mic permission
                 prompt; used when someone just types.

       If any of it fails (CDN blocked, offline, mic denied) the app degrades
       to the original offline keyword engine rather than breaking. */

    const ELEVEN = (window.GPU_CONFIG && window.GPU_CONFIG.elevenLabs) || null;
    const spectrumBars = Array.from(voiceSpectrum.querySelectorAll('.bar'));

    let voiceModule = null;

    // The SDK (and its LiveKit dependency) is only fetched the first time
    // someone actually talks to Grandma, so page load stays cheap.
    async function ensureVoiceModule() {
        if (!voiceModule) voiceModule = await import('./elevenlabs.js');
        return voiceModule;
    }

    function canUseAgent() {
        return !!(ELEVEN && ELEVEN.agentId) && !state.voice.sdkFailed;
    }

    function isSessionLive() {
        return state.voice.status === 'connected' && !!state.voice.conversation;
    }

    function eraCoreName() {
        return voiceModule ? voiceModule.eraProfile(state.currentEra).coreName : 'Grandma core';
    }

    function applyAgentVolume() {
        if (!state.voice.conversation) return;
        try {
            state.voice.conversation.setVolume({ volume: state.ttsEnabled ? 1 : 0 });
        } catch (err) {
            console.warn('[GPU-1] setVolume failed:', err);
        }
    }

    /* ---- Opening and closing sessions ---------------------------------- */

    async function startAgentSession({ textOnly = false, pendingMessage = null } = {}) {
        if (!canUseAgent() || state.voice.status === 'connecting') return false;

        const wantedMode = textOnly ? 'text' : 'voice';
        if (isSessionLive()) {
            if (state.voice.mode === wantedMode) return true;
            // Switching between typing and talking needs a fresh session.
            await endAgentSession({ silent: true });
        }

        state.voice.status = 'connecting';
        state.voice.mode = wantedMode;
        state.voice.pendingMessage = pendingMessage;
        renderVoiceUI();
        spectrumText.textContent = textOnly
            ? 'OPENING TEXT LINK TO GRANDMA CORE...'
            : 'DIALLING GRANDMA CORE...';
        voiceSpectrum.classList.add('active');

        try {
            const mod = await ensureVoiceModule();
            state.voice.conversation = await mod.connect({
                config: ELEVEN,
                era: state.currentEra,
                textOnly,
                on: {
                    connect: handleAgentConnect,
                    disconnect: handleAgentDisconnect,
                    message: handleAgentMessage,
                    mode: handleAgentModeChange,
                    status: handleAgentStatus,
                    error: handleAgentError,
                },
            });
            return true;
        } catch (err) {
            resetVoiceState();
            reportAgentFailure(err);
            renderVoiceUI();
            return false;
        }
    }

    async function endAgentSession({ silent = false } = {}) {
        const conversation = state.voice.conversation;
        state.voice.suppressDisconnectNotice = silent;
        if (conversation) {
            try {
                await conversation.endSession();
            } catch (err) {
                console.warn('[GPU-1] endSession failed:', err);
            }
        }
        // onDisconnect normally does this; repeat it defensively in case the
        // transport was already gone and no callback fires.
        resetVoiceState();
        renderVoiceUI();
    }

    function resetVoiceState() {
        state.voice.conversation = null;
        state.voice.status = 'disconnected';
        state.voice.mode = null;
        state.voice.agentMode = 'listening';
        state.voice.pendingMessage = null;
        state.isSpeaking = false;
        grandmaAvatar.classList.remove('agent-speaking');
        stopSpectrumMeter();
    }

    /* ---- Session callbacks --------------------------------------------- */

    function handleAgentConnect() {
        state.voice.status = 'connected';
        state.voice.agentMode = 'listening';
        renderVoiceUI();

        if (state.voice.mode === 'voice') {
            applyAgentVolume();
            startSpectrumMeter();
            addSystemMessage(`Live voice link open on the ${eraCoreName()}. Just talk - Grandma is listening. Press "End Call" when you're done.`);
        } else {
            addSystemMessage(`Text link open on the ${eraCoreName()}. Press "Speak to Grandma" any time to switch to voice.`);
        }

        // A message typed before the link finished opening.
        const pending = state.voice.pendingMessage;
        state.voice.pendingMessage = null;
        if (pending && state.voice.conversation) {
            try {
                state.voice.conversation.sendUserMessage(pending);
            } catch (err) {
                console.warn('[GPU-1] pending message failed to send:', err);
            }
        }
    }

    function handleAgentDisconnect() {
        // onDisconnect and onStatusChange('disconnected') can both fire.
        if (state.voice.status === 'disconnected' && !state.voice.conversation) return;

        const wasVoiceCall = state.voice.mode === 'voice';
        const silent = state.voice.suppressDisconnectNotice;
        state.voice.suppressDisconnectNotice = false;

        resetVoiceState();
        renderVoiceUI();

        if (!silent && wasVoiceCall) {
            addSystemMessage('The call with Grandma ended. Press "Speak to Grandma" to ring her again.');
        }
    }

    function handleAgentMessage({ source, message }) {
        if (!message) return;

        if (source === 'ai') {
            // ElevenLabs is already speaking this out loud - fromAgent stops
            // the browser synthesiser from voicing it a second time.
            addGrandmaMessage(message, { fromAgent: true });
            return;
        }

        if (source === 'user') {
            // Typed messages are rendered the moment they're sent, so ignore
            // an identical transcript echoed back by the server.
            if (wasJustSentByUser(message)) return;
            addUserMessage(message);
        }
    }

    function handleAgentModeChange(mode) {
        state.voice.agentMode = mode;
        state.isSpeaking = mode === 'speaking';
        grandmaAvatar.classList.toggle('agent-speaking', state.isSpeaking);

        if (state.voice.mode !== 'voice') return;

        spectrumText.textContent = state.isSpeaking
            ? `GRANDMA SPEAKING - ${eraCoreName().toUpperCase()}`
            : 'GRANDMA LISTENING - SPEAK NOW';
    }

    function handleAgentStatus(status) {
        if (status === 'disconnected') handleAgentDisconnect();
    }

    function handleAgentError(message, context) {
        console.error('[GPU-1] Agent error:', message, context);
        addSystemMessage(`Grandma's line crackled: ${message}`);
    }

    function reportAgentFailure(err) {
        const detail = String((err && err.message) || err || 'unknown error');
        console.error('[GPU-1] ElevenLabs session failed:', err);

        if (/permission|NotAllowed|denied|NotFound.*audio|no microphone/i.test(detail)) {
            addSystemMessage("Grandma can't hear you - the browser blocked microphone access. Allow the mic for this page and press “Speak to Grandma” again. You can still type to her in the meantime.");
            return;
        }

        if (/import|module|fetch|network|Failed to fetch|dynamically imported/i.test(detail)) {
            // A blocked CDN will not fix itself on retry, so stop trying and
            // let the offline engine take over for the rest of the session.
            state.voice.sdkFailed = true;
            addSystemMessage('Could not load the ElevenLabs voice SDK - you may be offline or a network policy is blocking the CDN. Switching to the built-in offline Grandma responses.');
            return;
        }

        addSystemMessage(`Could not reach the Grandma agent (${detail}). Switching to offline responses.`);
    }

    /* ---- Duplicate-transcript guard ------------------------------------ */

    function rememberUserSent(text) {
        state.voice.lastUserSent = { text: text.trim().toLowerCase(), at: Date.now() };
    }

    function wasJustSentByUser(text) {
        const last = state.voice.lastUserSent;
        if (!last.text || Date.now() - last.at > 4000) return false;
        return last.text === text.trim().toLowerCase();
    }

    /* ---- Real audio spectrum ------------------------------------------- */

    /* Replaces the CSS keyframe fake-out with the actual frequency data from
       the call: the user's microphone while Grandma listens, Grandma's own
       output while she speaks. */
    function startSpectrumMeter() {
        if (state.voice.rafId !== null) return;
        voiceSpectrum.classList.add('active', 'live');

        const MIN_HEIGHT = 4;
        const MAX_HEIGHT = 22;

        const tick = () => {
            const conversation = state.voice.conversation;
            if (!conversation) {
                stopSpectrumMeter();
                return;
            }

            let data = null;
            try {
                data = state.voice.agentMode === 'speaking'
                    ? conversation.getOutputByteFrequencyData()
                    : conversation.getInputByteFrequencyData();
            } catch (err) {
                data = null; // analyser not ready yet
            }

            if (data && data.length) {
                // Speech energy sits in the lower bins, so only the bottom
                // half of the spectrum is worth showing.
                const usable = Math.floor(data.length / 2);
                const perBar = Math.max(1, Math.floor(usable / spectrumBars.length));

                spectrumBars.forEach((bar, i) => {
                    let sum = 0;
                    for (let j = 0; j < perBar; j++) sum += data[i * perBar + j] || 0;
                    const level = sum / perBar / 255;
                    bar.style.height = `${MIN_HEIGHT + level * (MAX_HEIGHT - MIN_HEIGHT)}px`;
                });
            }

            state.voice.rafId = requestAnimationFrame(tick);
        };

        state.voice.rafId = requestAnimationFrame(tick);
    }

    function stopSpectrumMeter() {
        if (state.voice.rafId !== null) {
            cancelAnimationFrame(state.voice.rafId);
            state.voice.rafId = null;
        }
        voiceSpectrum.classList.remove('live');
        spectrumBars.forEach(bar => { bar.style.height = ''; });

        if (!state.isSpeaking && !state.isRecording) {
            voiceSpectrum.classList.remove('active');
            spectrumText.textContent = 'AUDIO CORE IDLE';
        }
    }

    /* ---- Console chrome ------------------------------------------------ */

    function renderVoiceUI() {
        const { status, mode } = state.voice;
        const onCall = mode === 'voice' && (status === 'connected' || status === 'connecting');

        btnToggleMic.classList.toggle('recording', onCall);
        btnToggleMic.classList.toggle('connecting', mode === 'voice' && status === 'connecting');

        if (mode === 'voice' && status === 'connecting') micLabel.textContent = 'Connecting...';
        else if (mode === 'voice' && status === 'connected') micLabel.textContent = 'End Call';
        else micLabel.textContent = 'Speak to Grandma';

        if (status === 'connected') {
            grandmaStatusText.textContent = mode === 'voice'
                ? 'Status: LIVE voice link open - Grandma is listening'
                : 'Status: Text link open to the Grandma core';
        }
    }

    function addSystemMessage(text) {
        const msgDiv = document.createElement('div');
        msgDiv.className = 'chat-message system-msg';
        msgDiv.innerHTML = `
            <div class="msg-avatar"><i class="fa-solid fa-tower-broadcast"></i></div>
            <div class="msg-content">
                <div class="msg-text">${escapeHtml(text)}</div>
            </div>
        `;
        chatHistory.appendChild(msgDiv);
        chatHistory.scrollTop = chatHistory.scrollHeight;
    }

    /* ---- Mic button ----------------------------------------------------- */

    btnToggleMic.addEventListener('click', async () => {
        initAudio();
        playClickSound();

        // Already on a call -> hang up.
        if (state.voice.mode === 'voice' && state.voice.status !== 'disconnected') {
            await endAgentSession({ silent: true });
            addSystemMessage('Call ended. Grandma is still knitting if you need her.');
            return;
        }

        if (canUseAgent()) {
            await startAgentSession({ textOnly: false });
            return;
        }

        startBrowserDictation();
    });

    // Offline fallback only: browser speech recognition feeding the canned
    // response engine. Used when the ElevenLabs SDK could not be loaded.
    function startBrowserDictation() {
        if (!state.speechRecognition) {
            addSystemMessage('Voice input is unavailable: the ElevenLabs agent could not be reached and this browser has no speech recognition either. You can still type to Grandma.');
            return;
        }
        if (state.isRecording) state.speechRecognition.stop();
        else state.speechRecognition.start();
    }

    // Hang up cleanly so the conversation is not left open on the platform.
    window.addEventListener('beforeunload', () => {
        if (state.voice.conversation) {
            try {
                state.voice.conversation.endSession();
            } catch (err) {
                /* best effort on unload */
            }
        }
    });

    // ----------------------------------------------------------------------
    // 5. Era Selector Logic & Theme Updates
    // ----------------------------------------------------------------------
    eraButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const selectedEra = btn.dataset.era;
            if (selectedEra === state.currentEra) return;

            playClickSound();
            state.currentEra = selectedEra;

            // Update UI Active State
            eraButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Apply body theme class
            body.className = '';
            if (selectedEra === '1980') {
                body.classList.add('theme-1980');
                eraIndicator.textContent = '1980 VINTAGE EDITION (KNOWLEDGE CUTOFF: 1980)';
                grandmaName.textContent = 'Grandma GPU-1980';
                grandmaAvatar.innerHTML = avatarMarkup('1980');
                grandmaStatusText.textContent = 'Status: Knitting a warm scarf & refusing modern tech';
                playCRTHum();
            } else if (selectedEra === '3026') {
                body.classList.add('theme-3026');
                eraIndicator.textContent = '3026 CYBER EDITION (FUTURE QUANTUM CORE)';
                grandmaName.textContent = 'Grandma GPU-3026 (Cyber-Maternal Matrix)';
                grandmaAvatar.innerHTML = avatarMarkup('3026');
                grandmaStatusText.textContent = 'Status: Baking antimatter cookies in Dyson Sphere';
                playLaserZap();
            } else if (selectedEra === 'cave') {
                body.classList.add('theme-cave');
                eraIndicator.textContent = '20,000 BC PREHISTORIC EDITION (STONE AGE CORE)';
                grandmaName.textContent = 'Grandma GPU-20000BC (Cave Matriarch)';
                grandmaAvatar.innerHTML = avatarMarkup('cave');
                grandmaStatusText.textContent = 'Status: Tending campfire & scraping mammoth hide';
                playCaveDrum();
            }

            // Keep a live agent in sync with the newly selected core. The
            // agent's prompt reads {{gpu_era_style}}, so a contextual update
            // shifts her voice without restarting the conversation or losing
            // the problem she was already helping with.
            if (isSessionLive()) {
                try {
                    voiceModule.pushEraChange(state.voice.conversation, selectedEra);
                    addSystemMessage(`Core swapped to ${eraCoreName()} mid-conversation - Grandma will shift her voice on her next reply.`);
                } catch (err) {
                    console.warn('[GPU-1] era contextual update failed:', err);
                }
            } else {
                // Post System Era Transition Chat Message
                addGrandmaMessage(getEraWelcomeMessage(selectedEra));
            }
        });
    });

    function getEraWelcomeMessage(era) {
        if (era === '1980') {
            return "Switched back to **1980 Vintage Core**! Ah, peace and quiet. Ronald Reagan is about to run for president, Pac-Man is in arcades, and I just bought a lovely set of pastel Tupperware containers! What can your grandmother help you with today, sweetie?";
        } else if (era === '3026') {
            return "GREETINGS BIO-UNIT! **GPU-3026 Quantum Cyber-Grandma** activated! My Dyson-Sphere oven is preheated to 4,000 TeraKelvin. I have scanned your neural telemetry: your physical chassis looks malnourished. Shall we download a virtual casserole to your stomach port?";
        } else if (era === 'cave') {
            return "UG! **GPU-20000BC CAVE-GRANDMA CORE** AWAKE! Why you look so weak? Cold wind blow from mountains! Put heavy mammoth skin on! Eat roasted beetle and sit by campfire! What you want ask Cave Grandma?";
        }
    }

    // ----------------------------------------------------------------------
    // 6. Grandma Natural Language Response Engine
    // ----------------------------------------------------------------------
    function generateGrandmaResponse(userText) {
        const text = userText.toLowerCase().trim();
        const era = state.currentEra;

        // --- 1980 ERA CORE RESPONSES ---
        if (era === '1980') {
            if (text.includes('iphone') || text.includes('phone') || text.includes('smartphone') || text.includes('android') || text.includes('mobile')) {
                return "An 'Eye-Phone'? Oh dear, is that a telephone you hold right up against your eyeball? That sounds terribly unsafe! Back in my day we had a nice yellow rotatory wall phone with a 20-foot cord that reached into the kitchen. And don't stay on the line too long, long distance calls cost 50 cents a minute!";
            }
            if (text.includes('chatgpt') || text.includes('ai') || text.includes('artificial intelligence') || text.includes('gpt') || text.includes('bot')) {
                return "Artificial Intelligence? Sounds like Al Pacino acting in one of those futuristic movie pictures! Don't you worry your little head about thinking machines, honey. The only processing unit you need is your Grandma! Now tell me, did you finish your homework?";
            }
            if (text.includes('bitcoin') || text.includes('crypto') || text.includes('ethereum') || text.includes('wallet')) {
                return "Bit-Coin? Is that money you get from playing games at the Chuck E. Cheese arcade? You can't buy a tub of butter or a gallon of milk with arcade tokens, sweetie! Put your dollar bills in a good old-fashioned piggie bank or under your mattress!";
            }
            if (text.includes('tiktok') || text.includes('reels') || text.includes('shorts') || text.includes('video')) {
                return "Tick-Tok? Oh my goodness, is your grandfather clock ticking too loudly? I told your granddad to put a drop of 3-in-1 household oil on the gears! Or are you talking about that Disco dance move the teenagers are doing down at the roller rink?";
            }
            if (text.includes('internet') || text.includes('web') || text.includes('google') || text.includes('online') || text.includes('website')) {
                return "The Inter-Net? Is that like Cable Television? My neighbor Mrs. Higgins got 12 channels last month, including HBO! But honestly, after 11:00 PM it's all static anyway. If you need information, go look it up in the Encyclopedia Britannica set on the bookshelf!";
            }
            if (text.includes('hungry') || text.includes('food') || text.includes('eat') || text.includes('casserole') || text.includes('dinner') || text.includes('lunch') || text.includes('cookie')) {
                state.metrics.judgment = Math.max(10, state.metrics.judgment - 20);
                updateTelemetryUI();
                return "I KNEW IT! You look skin and bones! I am pulling a hot tuna casserole out of the oven right this second, followed by a warm plate of butterscotch cookies! Sit down, don't talk with your mouth full, and take a second helping!";
            }
            if (text.includes('love') || text.includes('date') || text.includes('single') || text.includes('married') || text.includes('boyfriend') || text.includes('girlfriend') || text.includes('tinder') || text.includes('relationship')) {
                return "Dating apps? What ever happened to meeting a nice boy or girl at the church potluck, the local bowling alley, or the roller rink?! You just look them in the eye, offer them half your strawberry soda, and ask them to dance to the new Michael Jackson record!";
            }
            if (text.includes('uber') || text.includes('doordash') || text.includes('lyft') || text.includes('delivery')) {
                return "Getting in a stranger's car because a magic box told you to?! Absolute madness! In 1980, if we wanted food, we walked 3 miles uphill in the snow to the A&P grocery store, bought beef liver, and cooked it ourselves!";
            }
            if (text.includes('tesla') || text.includes('electric car') || text.includes('ev')) {
                return "An electric motorcar?! What happens when it rains out, do you get electrocuted while driving through a puddle?! Give me a sturdy 1978 Station Wagon with wood-grain side paneling any day!";
            }
            if (text.includes('rizz') || text.includes('skibidi') || text.includes('cap') || text.includes('bussin') || text.includes('slay')) {
                return "Are you speaking Swedish, dear? Or did you swallow a piece of hard candy whole? Drink some warm milk, sit near the heater, and speak proper English like Walter Cronkite!";
            }
            if (text.includes('cold') || text.includes('sick') || text.includes('fever') || text.includes('sweater')) {
                return "I TOLD YOU! You didn't wear your sweater! Take 2 spoonfuls of Vicks VapoRub, put on a thick wool scarf, and do NOT sit too close to the color TV set or you'll ruin your eyesight!";
            }
            // General 1980 Fallback Responses
            const fallbacks1980 = [
                "Oh, bless your heart! That reminds me of back in 1975 when your grandfather tried to fix the lawnmower and accidentally mowed Mrs. Gable's petunias!",
                "That's very nice, dear. Now have a strawberry-wrapped hard candy from my handbag and tell me if you've been remembering to wear your cardigan sweater.",
                "Well, as we used to say back at the 1980 town hall potluck: a stitch in time saves nine, and a full stomach keeps the doctor away!",
                "Hold on a second, sweetie, the teakettle is whistling on the stove! ...Okay, I'm back. Now what were you saying about those young kids and their boomboxes?"
            ];
            return fallbacks1980[Math.floor(Math.random() * fallbacks1980.length)];
        }

        // --- 3026 ERA CORE RESPONSES ---
        if (era === '3026') {
            if (text.includes('phone') || text.includes('iphone') || text.includes('tech') || text.includes('computer')) {
                return "Ah, 21st century silicon hand-slates! How primitive! In 3026, we broadcast thoughts directly via quantum sub-space entanglement. I've just sent a warm hug directly to your cerebral cortex!";
            }
            if (text.includes('hungry') || text.includes('food') || text.includes('cookie')) {
                return "Downloading 4,000 calories of antimatter dark-chocolate cookies directly into your stomach matrix! Warning: do not ingest near open black holes!";
            }
            if (text.includes('ai') || text.includes('robot') || text.includes('future')) {
                return "I am GPU-3026, a Dyson-Sphere Maternal Superintelligence! I manage the orbit of 40 star systems and I STILL worry whether you are wearing your thermal nanotech sweater!";
            }
            const fallbacks3026 = [
                "Scanning your biological metrics... Caloric intake insufficient! Dispensing synthetic maternal affection ray!",
                "Back in 2980, we didn't have warp drives! We had to travel at 99% the speed of light and age backwards 3 years just to visit your Aunt Brenda on Alpha Centauri!",
                "Remember to calibrate your tachyon shield before entering the chronos stream, sweetie!"
            ];
            return fallbacks3026[Math.floor(Math.random() * fallbacks3026.length)];
        }

        // --- 20,000 BC ERA CORE RESPONSES ---
        if (era === 'cave') {
            if (text.includes('hungry') || text.includes('food') || text.includes('eat') || text.includes('cookie')) {
                return "UG! Cave Grandma roast mammoth fat over fire! Eat big bone marrow! You too thin! Sabertooth tiger eat you in one bite if you soft!";
            }
            if (text.includes('phone') || text.includes('tech') || text.includes('computer') || text.includes('internet')) {
                return "UG?! What is magic flat stone with glowing picture? Can use stone to smash skull of cave bear? No? THEN STONE USELESS!";
            }
            const fallbacksCave = [
                "UG! Cold wind blow from glacier! Put heavy mammoth fur skin on shoulders right now!",
                "Cave Grandma tell truth: In 20,000 BC, we no have fancy fire starters! We rub two sticks together for 3 suns! You kids have it easy!",
                "UG! Take sharp flint spear and go hunt roasted beetle! Keep stomach full!"
            ];
            return fallbacksCave[Math.floor(Math.random() * fallbacksCave.length)];
        }
    }

    // ----------------------------------------------------------------------
    // 7. UI Interaction Handlers (Chat, Buttons, Cookie Jar)
    // ----------------------------------------------------------------------
    function addGrandmaMessage(text, { fromAgent = false } = {}) {
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const eraLabel = state.currentEra === '1980' ? 'GPU-1980 Grandma Core' : (state.currentEra === '3026' ? 'GPU-3026 Cyber Core' : 'GPU-20000BC Cave Core');
        const avatarStr = avatarMarkup(state.currentEra);

        const msgDiv = document.createElement('div');
        msgDiv.className = 'chat-message grandma-msg';
        msgDiv.innerHTML = `
            <div class="msg-avatar">${avatarStr}</div>
            <div class="msg-content">
                <div class="msg-header">
                    <span class="speaker-name">${eraLabel}</span>
                    <span class="msg-time">${timeStr}</span>
                </div>
                <div class="msg-text">${formatMarkdown(text)}</div>
            </div>
        `;
        chatHistory.appendChild(msgDiv);
        chatHistory.scrollTop = chatHistory.scrollHeight;

        // Voice the line locally (agent replies are already voiced by ElevenLabs)
        if (!fromAgent) speakLocalLine(text);
    }

    function addUserMessage(text) {
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const msgDiv = document.createElement('div');
        msgDiv.className = 'chat-message user-msg';
        msgDiv.innerHTML = `
            <div class="msg-avatar">🧑</div>
            <div class="msg-content">
                <div class="msg-header">
                    <span class="speaker-name">You</span>
                    <span class="msg-time">${timeStr}</span>
                </div>
                <div class="msg-text">${escapeHtml(text)}</div>
            </div>
        `;
        chatHistory.appendChild(msgDiv);
        chatHistory.scrollTop = chatHistory.scrollHeight;
    }

    async function handleUserSubmit(text) {
        if (!text.trim()) return;
        playClickSound();
        addUserMessage(text);
        rememberUserSent(text);
        userInput.value = '';

        // 1. A call or text link is already open - hand the message straight
        //    to the agent. In voice mode she answers out loud.
        if (isSessionLive()) {
            try {
                state.voice.conversation.sendUserMessage(text);
                return;
            } catch (err) {
                console.warn('[GPU-1] sendUserMessage failed:', err);
            }
        }

        // 2. No session yet - open a text-only one. text_only is the single
        //    override this agent permits from the browser, and it means no
        //    microphone permission prompt for people who just want to type.
        if (canUseAgent() && state.voice.status !== 'connecting') {
            const connected = await startAgentSession({ textOnly: true, pendingMessage: text });
            if (connected) return;
        }

        // 3. Agent unreachable - fall back to the offline keyword engine so
        //    the app still does something useful.
        setTimeout(() => {
            addGrandmaMessage(generateGrandmaResponse(text));
        }, 600);
    }

    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleUserSubmit(userInput.value);
    });

    // Prompt Chips Click Handlers
    promptChips.forEach(chip => {
        chip.addEventListener('click', () => {
            const promptText = chip.dataset.prompt;
            handleUserSubmit(promptText);
        });
    });

    // Soundboard Buttons
    soundboardBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            playClickSound();
            const quoteKey = btn.dataset.quote;
            let text = "";
            if (quoteKey === 'eat') text = "Did you eat today, sweetie? You look so pale and skinny!";
            else if (quoteKey === 'sweater') text = "Put a cardigan sweater on right now! The temperature dropped 2 degrees!";
            else if (quoteKey === 'tv') text = "Don't sit so close to the TV set! You're going to square your eyes!";
            else if (quoteKey === 'inmyday') text = "Back in my day in 1980, we didn't have any of these fancy gadgets!";
            else if (quoteKey === 'marriage') text = "So... are you seeing any nice boys or girls lately? Grandma wants great-grandkids!";
            else if (quoteKey === 'thin') text = "You are skin and bones! Eat another plate of casserole!";

            addGrandmaMessage(text);
        });
    });

    // Hardware Actions
    btnActionCookie.addEventListener('click', () => {
        playOvenDing();
        spawnFlyingEmoji('🍪');
        state.metrics.candy = Math.min(100, state.metrics.candy + 5);
        state.metrics.temp = 99.2;
        updateTelemetryUI();
        addGrandmaMessage("DING! Fresh batch of chocolate chip cookies straight out of the oven! Eat them while they're warm!");
    });

    btnActionCheeks.addEventListener('click', () => {
        playCheekPinch();
        spawnFlyingEmoji('🤏');
        state.metrics.temp = 99.8;
        updateTelemetryUI();
        addGrandmaMessage("Oh stop it! You're making your old Grandma blush! Come here and let me squeeze those rosy cheeks!");
    });

    btnActionSweater.addEventListener('click', () => {
        playClickSound();
        spawnFlyingEmoji('🧥');
        state.metrics.knit = Math.min(500, state.metrics.knit + 30);
        updateTelemetryUI();
        addGrandmaMessage("THERE! I just knitted a extra-thick wool sweater for you! Don't take it off until May!");
    });

    // Interactive Candy Jar
    jarArea.addEventListener('click', () => {
        playCandyDrop();
        state.candiesCollected += 1;
        candyCountEl.textContent = state.candiesCollected;
        spawnFlyingEmoji('🍬');

        if (state.candiesCollected % 5 === 0) {
            addGrandmaMessage(`Oh my! You've eaten ${state.candiesCollected} candies! Don't spoil your dinner, sweetie!`);
        }
    });

    function spawnFlyingEmoji(emojiChar) {
        const elem = document.createElement('div');
        elem.className = 'flying-cookie';
        elem.textContent = emojiChar;
        elem.style.left = `${Math.random() * 60 + 20}%`;
        elem.style.top = `${Math.random() * 40 + 30}%`;
        document.body.appendChild(elem);
        setTimeout(() => elem.remove(), 1200);
    }

    function updateTelemetryUI() {
        valCandy.textContent = `${state.metrics.candy.toFixed(1)}%`;
        barCandy.style.width = `${state.metrics.candy}%`;

        valTemp.textContent = `${state.metrics.temp.toFixed(1)} °F`;
        barTemp.style.width = `${(state.metrics.temp - 90) * 10}%`;

        valKnit.textContent = `${state.metrics.knit} RPM`;
        barKnit.style.width = `${(state.metrics.knit / 500) * 100}%`;

        if (state.metrics.judgment > 80) valJudgment.textContent = 'CRITICAL ("EAT MORE")';
        else valJudgment.textContent = 'MODERATE';
        barJudgment.style.width = `${state.metrics.judgment}%`;
    }

    // Simple formatting helpers
    function escapeHtml(str) {
        return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function formatMarkdown(str) {
        let clean = escapeHtml(str);
        clean = clean.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        clean = clean.replace(/\*(.*?)\*/g, '<em>$1</em>');
        return clean;
    }

    // ----------------------------------------------------------------------
    // 8. Dynamic Knitting Canvas Background Effect
    // ----------------------------------------------------------------------
    const canvas = document.getElementById('knit-canvas');
    const ctx = canvas.getContext('2d');

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    function drawKnitPattern() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const step = 30;
        ctx.strokeStyle = state.currentEra === '1980' ? '#d97736' : (state.currentEra === '3026' ? '#00f0ff' : '#a66e38');
        ctx.lineWidth = 1;

        for (let x = 0; x < canvas.width; x += step) {
            for (let y = 0; y < canvas.height; y += step) {
                ctx.beginPath();
                // Draw tiny knitted V stitch
                ctx.moveTo(x, y);
                ctx.lineTo(x + 10, y + 15);
                ctx.lineTo(x + 20, y);
                ctx.stroke();
            }
        }
    }
    drawKnitPattern();
    setInterval(drawKnitPattern, 2000);

    // Initialize speech recognition
    initSpeechRecognition();
});
