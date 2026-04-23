# Party Digital Platform - Mobile Frontend

This is the mobile application for the Party Digital Platform, built with **React Native** and **Expo**. It provides an interface for members (adhérents) and administrators to manage their party activities.

## Features

- **Authentication**: Secure login using Numéro d'adhésion / Numéro national and an OTP/Password mechanism.
- **Member Profile**: View and update contact information (Email, Telephone).
- **Payments**: Securely pay annual fees (cotisations) and donations with instant digital receipts.
- **Official Documents**: Consult internal rules and policies securely (read-only mode).
- **Notifications**: Stay updated with personal, regional, or national announcements.

## Technology Stack

- **Framework**: React Native (Expo)
- **Navigation**: React Navigation
- **Styling**: Context-based theming (or NativeWind)
- **State Management**: Built-in Context / React Hooks

## Setup Instructions

### Prerequisites
- Node.js (v18+)
- Expo CLI
- An Android Emulator, iOS Simulator, or a physical device with Expo Go.

### Installation

1. Install dependencies:
   ```bash
   npm install
   # or
   yarn install
   ```

2. Configure Environment:
   Create a `.env` file based on the provided configuration variables. Ensure `API_BASE_URL` points to your running Next.js backend server.
   
   Example `.env`:
   ```env
   EXPO_PUBLIC_API_URL=http://localhost:3000/api
   ```

3. Run the application:
   ```bash
   npm start
   ```

### Connecting to the Backend
Ensure the backend server is running according to the instructions in `backend/party-platform-backend/README.md`. If running locally on an emulator, use your local IP address instead of `localhost` in the `.env` file.

## Build for Production
To build standalone APK or AAB for Android, or IPA for iOS, use EAS (Expo Application Services):
```bash
eas build --profile production
```
