# Sniper Fishtables & Slots

A simple Next.js player portal using Firebase Authentication and the existing Firestore Enterprise database in project `speedy-cirrus-65wls`.

## Run locally

1. Use Node.js 22 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`, set the admin email/password and Firebase Admin service-account credentials, then keep `.env.local` private.
4. Run `npm run dev` and open `http://localhost:3000`.

## Firebase setup

The registered Firebase web app is **Sniper Fishtables & Slots**. Email/Password Authentication is enabled. Its public web configuration and the existing Enterprise database ID are included in `.env.example`.

The browser signs users in with Firebase Authentication. Server API routes verify Firebase ID tokens and use Firebase Admin SDK for privileged user management and Firestore access. Add the Admin SDK service account email/private key as `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY`; these are server-only secrets. Browser Firestore access is denied by the deployed rules. The Admin SDK bypasses Firestore rules, so protect the server credential and keep the API role checks in place.

`ADMIN_EMAIL` and `ADMIN_PASSWORD` bootstrap the first admin account on first sign-in. Change both before deployment. `GAME_SECRET` encrypts game login passwords before Firestore storage; back it up securely because changing it makes stored credentials unreadable. `SESSION_SECRET` is kept as an independent server secret for session-related configuration.

## Roles and rewards

- Admins can add staff and players, manage games and game logins, record deposits and withdrawals, and suspend or activate accounts.
- Staff can create and manage player accounts and record deposits and withdrawals.
- Players can see games, add or edit their own game logins, and claim eligible rewards.
- Net loss is `max(deposits − withdrawals, 0)`. Daily rakeback is 5% of the current UTC day’s net loss. Weekly bonus is 2% of the previous seven days’ net loss. Players can claim daily once per UTC day and weekly once per ISO calendar week.
- Claims are Firestore records. The app does not send payments or credit an external wallet.
