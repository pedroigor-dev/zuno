# Communities, voice and profile media

The community sidebar uses compact text/voice channels, collapsible categories, a community action menu and search. The account status reflects the Studio API; failures retry while the document is visible and when connectivity returns.

Clicking a voice channel sends a one-shot join request to the Studio after its socket connects. Merely opening the Studio does not capture the microphone. Clicking the same active channel is idempotent; selecting another cancels pending capture or leaves the previous channel before joining. A short original synthesized sound plays after a successful join, respecting sound preferences, volume and quiet mode. Browser microphone permission is still required.

The profile settings accept a photo or GIF for the authenticated account. The API validates and re-encodes uploads outside the database. The chat uses a static poster by default, loading the animation on hover only when reduced motion/minimal effects are disabled. The account photo persists across browsers after login; display name/status and community demo data still remain local preferences. Studio participant avatars still use initials, and community demo messages are not a multiuser chat backend.

See the backend's `deploy/AVATARS.md` for storage limits, S3-compatible configuration and the remaining work before substantial traffic. No paid storage/CDN service was provisioned.

## Validation

- Browser: community menu, collapsed categories and profile upload controls; a single click joined Sala de estar, another click switched to Foco & companhia, then leaving ended the session.
- Tests: rapid voice-channel changes and duplicate joins; sound settings; authenticated upload, wrong Origin, oversize body, unsupported content, animated GIF conversion, excessive frames, replacement and deletion.
- This check used one participant; it does not establish cross-network audio quality or concurrency capacity.

Interaction research: [Discord beginner guide](https://support.discord.com/hc/en-us/articles/360045138571-Beginner-s-Guide-to-Discord), [custom profiles](https://support.discord.com/hc/en-us/articles/4403147417623-Custom-Profiles), [reduced motion](https://support.discord.com/hc/en-us/articles/360040613412-Reduced-Motion-Setting). Zuno keeps its own typography, visual style and sound design.
