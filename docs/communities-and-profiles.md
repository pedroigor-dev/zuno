# Communities, voice and profile media

The community sidebar uses compact text/voice channels, collapsible categories, a community action menu and search. The account status reflects the Studio API; failures retry while the document is visible and when connectivity returns.

Clicking a voice channel sends a one-shot join request to the Studio after its socket connects. Merely opening the Studio does not capture the microphone. Clicking the same active channel is idempotent; selecting another cancels pending capture or leaves the previous channel before joining. A short original synthesized sound plays after a successful join, respecting sound preferences, volume and quiet mode. Browser microphone permission is still required.

The profile settings accept a photo or GIF for the authenticated account. The API validates and re-encodes uploads outside the database. The chat uses a static poster by default, loading the animation on hover only when reduced motion/minimal effects are disabled. The account photo persists across browsers after login; display name/status and community demo data still remain local preferences. Studio presence and voice participants share account-owned avatar keys and the room nickname. Upload/replacement/removal broadcasts to connected participants without restarting their WebRTC sessions. Initials remain the fallback. Community demo messages are still not a multiuser chat backend.

See the backend's `deploy/AVATARS.md` for storage limits, S3-compatible configuration and the remaining work before substantial traffic. No paid storage/CDN service was provisioned.

## Validation

- Browser: community menu, collapsed categories and profile upload controls; a single click joined Sala de estar, another click switched to Foco & companhia, then leaving ended the session.
- Tests: rapid voice-channel changes and duplicate joins; sound settings; authenticated upload, wrong Origin, oversize body, unsupported content, animated GIF conversion, excessive frames, replacement and deletion.
- This check used one participant; it does not establish cross-network audio quality or concurrency capacity.

Interaction research: [Discord beginner guide](https://support.discord.com/hc/en-us/articles/360045138571-Beginner-s-Guide-to-Discord), [custom profiles](https://support.discord.com/hc/en-us/articles/4403147417623-Custom-Profiles), [reduced motion](https://support.discord.com/hc/en-us/articles/360040613412-Reduced-Motion-Setting). Zuno keeps its own typography, visual style and sound design.

## Live voice roster and speaking indicator

Authenticated sockets obtain the avatar from the server, never from a client-supplied URL or another account ID. `room.presence`, `voice.members` and `voice.channels` carry only the small sanitized object keys. The sidebar lists the members of each channel in the currently connected Studio, including nicknames and mute/deafen indicators. Friends must open the same Studio invite; local community names alone do not identify a shared server room.

A bounded Web Audio analyser measures the existing local/remote streams every 150 ms, with RTP stats as a remote fallback and a 300 ms release to avoid flicker between syllables. It neither records audio nor sends speaking samples to the server. The local indicator works with one participant. Mute/deafen suppress speaking indicators; disposal disconnects analysers and closes the audio context. React receives updates only when the set of active speakers changes, and the sidebar store rejects events from previous rooms.

Validation: 25 frontend tests and 19 backend tests; two distinct authenticated accounts receive still/animated avatars, live replacement/removal and voice rosters while other rooms remain isolated. The browser diagnostic passed with two real WebRTC clients and synthetic audio via relay: local/remote speaking, mute, deafen, leave, rejoin and disconnect. No microphone was captured by that diagnostic.
