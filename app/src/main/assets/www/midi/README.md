# MIDI-beat device database

Auto detection is the default; unknown or ambiguous devices use Generic. Manual selection overrides detection. Candidate setup hints are not certified compatibility. Ten opt-in beta LED profiles: nine Launchpads and APC Mini MK2 (red-only test feedback). Push 2 is disabled pending palette verification. Manual selection permits explicit non-DAW output selection; automatic mode requires matching names. No physical tests. Split-screen uses existing MIDI mapping, not independent LED profiles.

Edit devices.json and led-profiles.json, run `python tools/build-midi-db.py`, then `node tools/test-midi-devices.cjs`. CI checks generated data. Record exact manual revision, page, date and hardware test results before claiming verification.
