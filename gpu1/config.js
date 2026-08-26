/* ==========================================================================
   GRANDMA PROCESSING UNIT (GPU-1) - RUNTIME CONFIGURATION
   --------------------------------------------------------------------------
   Everything environment-specific lives here so app.js stays pure logic.
   ========================================================================== */

window.GPU_CONFIG = {
    /* ------------------------------------------------------------------
       ElevenLabs Agents Platform
       ------------------------------------------------------------------
       agentId is safe to ship in the browser: this agent has authentication
       disabled (auth.enable_auth = false), which is what lets a static page
       connect with no backend and no API key.

       NEVER put an ElevenLabs API key in this file. If you later switch the
       agent to private ("Require authentication" in the ElevenLabs
       dashboard), the browser can no longer connect directly - you need a
       tiny server endpoint that mints a short-lived token and hands back a
       conversationToken (WebRTC) or signedUrl (WebSocket). Set
       tokenEndpoint below to that URL and this app will use it instead.
       ------------------------------------------------------------------ */
    elevenLabs: {
        agentId: 'agent_9201m103b38ae3xb6cfgz397r7zw',

        // Pinned on purpose - '@latest' would let an upstream release break
        // production without a commit here.
        sdkUrl: 'https://cdn.jsdelivr.net/npm/@elevenlabs/client@1.23.0/+esm',

        // 'webrtc' (recommended: lower latency, better packet-loss recovery)
        // or 'websocket'.
        connectionType: 'webrtc',

        // Only needed if the agent is switched to private. See note above.
        tokenEndpoint: null,
    },
};
