# Deploy Instagram Backend - Beginner Guide

## Railway (Free, No Server Knowledge Needed)

Railway is like "GitHub for servers" - you push code, it runs automatically.

---

## Step 1: Create GitHub Repository

1. Go to https://github.com/new
2. Name it `ig-backend`
3. Click "Create repository"
4. Upload the `ig-backend` folder contents from your project

---

## Step 2: Sign Up for Railway

1. Go to https://railway.app
2. Click "Login with GitHub"
3. Authorize Railway

---

## Step 3: Deploy

1. Click "New Project"
2. Select "Deploy from GitHub repo"
3. Choose your `ig-backend` repository
4. Railway auto-detects Node.js and deploys

---

## Step 4: Get Your URL

1. Click on your deployment
2. Go to "Settings" → "Networking"
3. Click "Generate Domain"
4. You'll get a URL like: `ig-backend-xxx.railway.app`

---

## Step 5: Update Flutter App

Edit `lib/core/config/instagram_config.dart`:

```dart
static const String backendUrl = 'https://ig-backend-xxx.railway.app';
```

---

## Done! 🎉

Your app now uses the backend. Railway's free tier gives you:
- 500 hours/month (enough for testing)
- $5 free credits
- Auto-deploys when you push to GitHub

---

## Alternative: Render (Also Free)

1. Go to https://render.com
2. Click "New" → "Web Service"
3. Connect GitHub repo
4. Set Build Command: `npm install && npx playwright install chromium`
5. Set Start Command: `npm start`
6. Deploy

Both work the same way - push code, get URL, update Flutter.
