# IG Backend

Production-grade Instagram video extraction backend.

## Quick Start (Local)

```bash
cd ig-backend
npm install
npx playwright install chromium
npm start
```

## Docker Deployment

```bash
docker build -t ig-backend .
docker run -d -p 3000:3000 --name ig-backend ig-backend
```

## API Usage

**Extract Video:**
```bash
curl -X POST http://localhost:3000/api/instagram/resolve \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.instagram.com/reel/XXX/"}'
```

**Response:**
```json
{
  "status": "ok",
  "video_url": "http://localhost:3000/api/stream/abc123",
  "thumbnail": "https://...",
  "title": "Instagram Video"
}
```

## First-Time Cookie Setup (Optional)

For better success rate, login to Instagram once:

1. Run with `headless: false` in extractor.js
2. Navigate to instagram.com and login
3. Cookies saved automatically to `cookies/instagram.json`
4. Switch back to `headless: true`
