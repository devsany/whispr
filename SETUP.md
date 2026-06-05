# Whispr — Setup Guide

## 1. Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com) → Create project
2. Add a **Web app** (</> icon) → copy the config object
3. Enable **Firestore Database** (Build → Firestore → Create database → Start in test mode)

## 2. Paste your config

Edit `src/firebase.js` and replace the placeholder values with your actual config.

## 3. Install & Run

```bash
npm install
npm run dev
```

## 4. Firestore Security Rules (for production)

In Firebase Console → Firestore → Rules:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /messages/{id} {
      allow read: if true;
      allow create: if request.resource.data.text is string
                    && request.resource.data.text.size() <= 280;
      allow update: if request.resource.data.keys().hasOnly(['reactions']);
    }
  }
}
```

## 5. Deploy (optional)

```bash
npm run build
# then deploy /dist to Firebase Hosting, Vercel, or Netlify
```
