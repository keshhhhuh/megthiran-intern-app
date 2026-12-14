# Megthiran Intern Companion App (P01)
Expo (React Native). Roles: intern, mentor.

## Run
```
npm install
npx expo install --fix
npx expo start        # scan QR with Expo Go
```
Demo mode works with no backend (data saved on device). To use Supabase: run `supabase.sql`, copy `.env.example` to `.env`, fill values.

## Release build (T6)
```
npm i -g eas-cli && eas login && eas build:configure
eas build -p android --profile preview      # APK
```
Test: register as mentor, create a task, log out, register as intern, submit work. Turn on airplane mode to see the offline queue.
