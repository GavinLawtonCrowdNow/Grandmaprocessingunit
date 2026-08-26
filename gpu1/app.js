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
        } else {
            btnToggleMic.style.display = 'none';
        }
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

    btnToggleMic.addEventListener('click', () => {
        initAudio();
        if (!state.speechRecognition) {
            alert('Speech Recognition is not supported in your browser.');
            return;
        }
        if (state.isRecording) {
            state.speechRecognition.stop();
        } else {
            state.speechRecognition.start();
        }
    });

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
            voiceSpectrum.classList.remove('active');
            spectrumText.textContent = 'AUDIO CORE IDLE';
        }
    });

    function speakText(text) {
        if (!state.ttsEnabled || !state.speechSynthesis) return;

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

            // Post System Era Transition Chat Message
            addGrandmaMessage(getEraWelcomeMessage(selectedEra));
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
    function addGrandmaMessage(text) {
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

        // Trigger TTS Voice Synthesis
        speakText(text);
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

    function handleUserSubmit(text) {
        if (!text.trim()) return;
        playClickSound();
        addUserMessage(text);
        userInput.value = '';

        // Simulate Grandma thinking / knitting delay
        setTimeout(() => {
            const grandmaReply = generateGrandmaResponse(text);
            addGrandmaMessage(grandmaReply);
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
