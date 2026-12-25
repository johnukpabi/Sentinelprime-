# Sentinel FX Prime 2.3.60 — Oracle Always Free deployment kit

## Why Oracle is the correct free-host candidate

Oracle Cloud's Always Free offering includes persistent compute and block storage. That makes it suitable for an in-place Prime host where `data/` must survive restarts.

The free tiers of managed alternatives are not equivalent for this app:

- **Render Free** sleeps after inactivity and has an ephemeral filesystem; it cannot attach a persistent disk on the free web-service plan.
- **Koyeb Free** scales to zero after idle time and does not allow a volume on its free instance.
- **Railway Free** can retain a small volume, but its service sleeps and the monthly usage credit must cover compute, storage and traffic together.

Do not run Prime from any of those free services as a replacement for the stateful Wispbyte host unless data persistence is separately designed and tested.

## What this kit does

- runs the verified `prime-loader.js`, which downloads and SHA-256 verifies Prime 2.3.60;
- keeps the mutable directory outside release code at `/opt/sentinel-prime/data`;
- refuses to start if that data directory is absent, preventing an accidental blank owner/member/device state;
- starts Prime under systemd and enables restart on VM reboot;
- lets the packaged Prime launcher create a temporary HTTPS Cloudflare address, then allows exact build verification with `verify-build.sh`.

No token, password, key, `.env` file, owner/member/device record, or live data is included in this kit.

## Required host preparation

1. Create **one** Oracle Cloud Always Free **Ubuntu x86_64** VM using shape **VM.Standard.E2.1.Micro** and an SSH key you control. Do not create duplicate free accounts. Do **not** select the Arm/Ampere A1 shape: the verified 2.3.60 launcher currently uses Cloudflare's x86_64 tunnel client and the installer deliberately refuses Arm rather than leave an unusable host.
2. Preserve the existing Prime `data/` directory and transfer it directly to `/opt/sentinel-prime/data` with permissions that allow the `sentinel` system user to read and write it. Do not put data in GitLab or an application source archive.
3. Transfer this small `oracle-free/` kit to the VM without adding any token files.
4. Run `sudo bash install.sh` from the transferred kit.
5. Read `journalctl -u sentinel-prime -n 150 --no-pager` and wait for the new HTTPS address.
6. Run `./verify-build.sh https://the-new-address` from any machine with curl. It must print build `2.3.60` before Android changes.

## Important operating boundary

The new host is an in-place update target only after the existing state has been securely migrated. Starting it without the existing `data/` directory is deliberately blocked. Do not delete or modify Wispbyte data while preparing the Oracle host.
