# Versus between two devices over Wi-Fi: assessment (2026-12-26)

Built in M24 for Android and the Windows program with a temporary copy, as the owner decided. How it works: `docs/DEVELOPMENT.md`, Versus on two devices. The rest is the assessment made before.

Possible, in the Android app first. Each device plays the song from its own copy and keeps its own timing, so network delay never touches the judging.
Only small messages cross the network: ready, start, score, streak, result.

| Part | Assessment |
|---|---|
| Finding each other | Android's network service discovery, or a code / QR code. The host shows, the guest accepts |
| Connection | A local socket between the two apps. The app has no INTERNET permission today; it would need one, which the owner must accept |
| Start together | Exchange clock readings, use the quickest round trip, start at an agreed moment. Expected within some tens of milliseconds; not measured |
| Song and chart | The chart is small. The audio is 5-15 MB |
| Web version | A browser page cannot listen for a neighbour. WebRTC with a QR code both ways works in principle; clumsy, so later |
| Lost connection | Both play on, scores are compared if the connection comes back |

Copyright: not legal advice. Safest order:

1. The guest already has the song: compare a fingerprint of the decoded audio, send only the chart. No audio is sent.
2. Built-in demo songs: free licences, nothing to send.
3. The guest lacks the song: temporary transfer, kept in memory only, gone after the match. Less risk than a permanent copy, but still a copy; needs the owner's decision.

A permanent copy of somebody's music is not recommended.

Suggested steps: (1) connection, demo songs, own copies; (2) live score of the other player on the lane's side; (3) decide about temporary transfer.
