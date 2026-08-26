/* ==========================================================================
   GRANDMA PROCESSING UNIT (GPU-1) - ELEVENLABS AGENT BRIDGE
   --------------------------------------------------------------------------
   Thin wrapper around @elevenlabs/client. Loaded lazily by app.js the first
   time the user actually talks to Grandma, so the SDK (and its LiveKit
   dependency) never costs anything on initial page load.

   This module owns exactly two things:
     1. the era -> agent-persona mapping (ERA_PROFILES)
     2. opening a Conversation and normalising its callbacks

   It deliberately knows nothing about the DOM.
   ========================================================================== */

/* --------------------------------------------------------------------------
   Era personas

   The agent's client-side overrides are locked down (only conversation
   .text_only is permitted), so we cannot push a whole prompt from the
   browser - and we would not want to, since the agent is public and anyone
   could then drive it with a prompt of their choosing.

   Instead the agent's system prompt has an "# Era Core" section that reads
   {{gpu_era_name}} and {{gpu_era_style}}. We supply those as dynamic
   variables at session start, and as a contextual update if the user swaps
   cores mid-conversation. The prompt keeps Nana's coaching method and all of
   her guardrails in force regardless of which style is active.
   -------------------------------------------------------------------------- */
export const ERA_PROFILES = {
    '1980': {
        coreName: '1980 Vintage Core',
        style: 'Speak as a warm grandmother in 1980. Your frame of reference stops at 1980: casseroles, Tupperware, rotary phones, the evening news, knitting, the arcade down the road. Refer to modern technology only in bewildered, affectionate terms, as something your grandchild will have to explain slowly.',
    },
    '3026': {
        coreName: '3026 Quantum Cyber Core',
        style: 'Speak as a far-future cyber-grandmother in the year 3026. Still doting and fussy, but your kitchen is a Dyson sphere: quantum ovens, nutrient paste, neural telemetry, antimatter cookies. Sprinkle in playful sci-fi vocabulary and call your grandchild "bio-unit" as often as "sweetie". Under the chrome you are exactly the same grandmother who wants to know if they have eaten.',
    },
    'cave': {
        coreName: '20,000 BC Cave Core',
        style: 'Speak as a prehistoric cave matriarch in 20,000 BC. Short, blunt, simple sentences. Your whole world is fire, mammoth, cold wind, berries, the tribe, the cave. Fiercely loving and protective - you fret about whether your grandchild is warm and fed. Use no modern words at all; describe modern things only with what a cave grandmother would know.',
    },
};

export function eraProfile(era) {
    return ERA_PROFILES[era] || ERA_PROFILES['1980'];
}

/* --------------------------------------------------------------------------
   Lazy, cached SDK load
   -------------------------------------------------------------------------- */
let sdkPromise = null;

function loadSdk(sdkUrl) {
    if (!sdkPromise) {
        // Dynamic (not static) import so the CDN URL stays configurable from
        // config.js rather than being baked into this module.
        sdkPromise = import(/* @vite-ignore */ sdkUrl).catch((err) => {
            // Do not cache a failure - let the next attempt retry the CDN.
            sdkPromise = null;
            throw err;
        });
    }
    return sdkPromise;
}

/* --------------------------------------------------------------------------
   Private-agent support

   Only used if config.elevenLabs.tokenEndpoint is set (i.e. the agent has
   been switched to "require authentication"). For the current public agent
   this never runs.
   -------------------------------------------------------------------------- */
async function fetchAuth(tokenEndpoint, connectionType) {
    const res = await fetch(`${tokenEndpoint}?connection_type=${connectionType}`, {
        headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
        throw new Error(`Token endpoint returned ${res.status}`);
    }
    const data = await res.json();
    if (connectionType === 'webrtc') {
        const token = data.conversationToken || data.token;
        if (!token) throw new Error('Token endpoint did not return a conversationToken');
        return { conversationToken: token };
    }
    const url = data.signedUrl || data.signed_url;
    if (!url) throw new Error('Token endpoint did not return a signedUrl');
    return { signedUrl: url };
}

/* --------------------------------------------------------------------------
   Open a conversation.

   opts:
     config   - window.GPU_CONFIG.elevenLabs
     era      - '1980' | '3026' | 'cave'
     textOnly - true for a typed-chat session (no microphone permission
                prompt, no audio out). This is the one override the agent
                permits from the browser.
     on       - { connect, disconnect, message, mode, status, error }

   Resolves with the live Conversation instance.
   -------------------------------------------------------------------------- */
export async function connect({ config, era, textOnly = false, on = {} }) {
    const { Conversation } = await loadSdk(config.sdkUrl);
    const profile = eraProfile(era);

    // Text-only sessions run over WebSocket; voice prefers WebRTC.
    const connectionType = textOnly ? 'websocket' : (config.connectionType || 'webrtc');

    const auth = config.tokenEndpoint
        ? await fetchAuth(config.tokenEndpoint, connectionType)
        : { agentId: config.agentId };

    return Conversation.startSession({
        ...auth,
        connectionType,

        // Feeds the {{gpu_era_name}} / {{gpu_era_style}} placeholders in the
        // agent's "# Era Core" prompt section.
        dynamicVariables: {
            gpu_era_name: profile.coreName,
            gpu_era_style: profile.style,
        },

        ...(textOnly ? { overrides: { conversation: { textOnly: true } } } : {}),

        onConnect: (details) => on.connect?.(details),
        onDisconnect: (details) => on.disconnect?.(details),

        // Fires with final transcripts only - interim ASR results are not
        // emitted here, so every message is safe to append to the UI.
        //   { source: 'ai' | 'user', role, message, event_id }
        onMessage: (payload) => on.message?.(payload),

        onModeChange: ({ mode }) => on.mode?.(mode),        // 'speaking' | 'listening'
        onStatusChange: ({ status }) => on.status?.(status), // 'connecting' | 'connected' | 'disconnected'
        onError: (message, context) => on.error?.(message, context),
    });
}

/* --------------------------------------------------------------------------
   Tell a live agent the user swapped era cores.

   Contextual updates are injected as system context: the agent adopts the
   new style on its next reply without restarting the conversation or losing
   the problem it was already helping with.
   -------------------------------------------------------------------------- */
export function pushEraChange(conversation, era) {
    const profile = eraProfile(era);
    conversation.sendContextualUpdate(
        `The GPU-1 console has been switched to the ${profile.coreName}. ` +
        `Style directive for this core: ${profile.style} ` +
        `Adopt this style from your next reply onward, acknowledge the swap briefly and warmly, ` +
        `then continue helping with whatever you were already working on.`
    );
}
