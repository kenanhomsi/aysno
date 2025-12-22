# Expo build steps

Run these from the project root.

## Prereqs
- Node 18+ and npm 10+ installed.
- Expo CLI available via `npx expo` (ships with the Expo SDK).
- EAS CLI available via `npm i -g eas-cli` (or `npx eas --version`).
- Expo account signed in (`npx expo login` or `eas login`).

## One-time setup
1) Install dependencies: `npm install`
2) Verify the app loads in the Expo dev server: `npm start`
3) (Optional) Check for issues: `npx expo-doctor`

## Environment
- EAS profiles already carry the Supabase public env vars (see `eas.json`).
- For local runs, set these in your shell if needed:
  - `EXPO_PUBLIC_SUPABASE_URL`
  - `EXPO_PUBLIC_SUPABASE_KEY`

## Build with EAS
Use the provided profiles in `eas.json`.

### Android
- Preview APK (internal testing):  
  `npx eas build -p android --profile preview`
- Production APK:  
  `npx eas build -p android --profile production`

### iOS
- Production build (requires Apple credentials):  
  `npx eas build -p ios --profile production`

After a build finishes, EAS prints a URL to download the artifact.

## Web (optional)
- Static export: `npm run build:web`
- Deploy to Expo Hosting (uses exported web build): `npm run deploy:expo`
