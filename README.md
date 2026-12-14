# The Crypt · Crypt Legends 16.0

Compiled playtest runtime. This branch contains the server, game assets, a two-stage Docker build and offline test utilities. Game assets are split for transport. The launcher checks the complete archive against its SHA-256 digest before extracting it.

## Play locally

Install Node.js 24 and use a system with tar available. From a clean checkout run `node start.cjs`. Open [the local game](http://127.0.0.1:4174). Play as a guest. For two players on a trusted private network, stop that server and run `node phone.cjs` after the assets have been prepared. This uses separate test saves.

## Host configuration

Keep the runtime at the root of one HTTPS origin. Run one writer only. Mount a persistent writable volume at /data in the container, accessible by the node user. Test /healthz after startup and after a restart. A local container is not a public launch. Back up data separately. This is a playtest build.

Use `node prepare.cjs` before `node preflight.cjs` on a local checkout. The container already includes uncompressed assets. On a configured host run `node preflight.cjs --host`. For a snapshot run `node backup.cjs`. Keep snapshots private. Never commit live player records, environment settings or provider credentials.

Optional connections default to off. Set CRYPT_ORIGIN to the exact HTTPS origin without a trailing slash. For WalletConnect, set CRYPT_WALLET_PROJECT to the public project ID. For Supabase sign-in, set CRYPT_AUTH_URL, CRYPT_AUTH_PUBLIC and CRYPT_AUTH_PROVIDERS. Only include configured providers. Use the Arena callback /api/return15 and register the provider callback supplied by Supabase. Configure client secrets with the identity providers. The game uses a publishable key. Wallet checks are read-only. No real payment flow is enabled.

The assets and game are part of The Crypt. Third-party notices are included with the packaged assets. No public hosting service, player study or investment result is implied by this branch.
