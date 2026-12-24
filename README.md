# Sniper Fishtables & Slots

A simple Next.js game portal backed by Firebase Authentication and the existing Firestore Enterprise database in project `speedy-cirrus-65wls`.

## Run locally

1. Use Node.js 24.12 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Run `npm run dev` and open `http://localhost:3000`.

## Firebase setup

Email/password Authentication is enabled. Players can create their own accounts with email and password; new accounts start with the `user` role. The app uses the Firebase browser SDK directly, so it does not require a service-account key or paid server functions. Firestore Security Rules control access to every record.

### First admin account

Create the admin login in Firebase Console → Authentication → Users. Copy that account's Firebase UID. In the existing Firestore database, create a `users/{UID}` document with:

```json
{
  "email": "admin email address",
  "username": "admin",
  "role": "admin",
  "status": "active",
  "createdAt": "2026-01-01T00:00:00.000Z"
}
```

Use the exact UID as the document ID. Sign in with the same email and password. Admins can then create staff and player logins from the portal.

## Access and rewards

- Players can view games and their own game login details.
- Players can self-register with email/password and optionally enter a referral code.
- Staff can create and manage player profiles and record deposits or withdrawals.
- Admins can manage staff, players, games, and account status.
- Admins can review date-filtered deposit/withdrawal reports and manage the Facebook and Instagram links on the player Contact page.
- Game credentials are stored in Firestore and readable only by that player and authorized staff/admins.
- Daily 5% rakeback and weekly 2% bonuses are submitted as claim requests. Staff or admins review the transaction history and approve or reject a request; the website does not send payments or credit an external wallet.
- Referrers receive a tracked pending bonus of 50% of the invited player's first deposit plus 2% of each deposit (52% total on the first deposit). Staff/admins review these records; actual payment is handled outside the portal.
