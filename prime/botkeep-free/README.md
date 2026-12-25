# Sentinel FX Prime — Botkeep Immediate Free kit

This is a source-free Prime host kit. It contains no Prime data, credentials, owner/member records, device records, or secret values.

## Included code

- `start-prime.js` — refuses to start without retained state.
- `prime-loader.js` — downloads and SHA-256 verifies the verified Prime 2.3.60 launcher.
- `botkeep-restore.js` — downloads the retained Dropbox TAR only from the runtime-only `PRIME_STATE_ARCHIVE_URL`, verifies SHA-256, safely restores it into `data/`, writes `prime-restore-status.log`, and then starts the gate/loader.

## Normal startup

`npm start` runs `start-prime.js`; it deliberately refuses an empty host.

For first transfer, use the short reviewed startup bootstrap recorded in `memory/DEPLOY_PLAYBOOK.md`. It fetches `botkeep-restore.js` from the verified GitLab project, uses a fresh private temporary archive URL only in the host startup field, and never requires Android folder extraction or file-by-file uploads.

## Acceptance gate

After Botkeep starts, obtain its public HTTPS address and check:

```text
https://YOUR-BOTKEEP-ADDRESS/api/build
```

Only exact `{"b":"2.3.60"}` permits an Android server-address change.
