# ZYANIX AI Email Outreach System

Automated AI-powered email marketing for ZYANIX Technology Solutions.

## Prerequisites

Install Node.js from: https://nodejs.org (download the LTS version)

## Setup

1. Copy logo to public folder:
   - Copy `logo_c.png` from EMAIL_MARKET folder → paste into `zyanix-mailer/public/` → rename to `logo.png`

2. Install dependencies:
   ```
   cd zyanix-mailer
   npm install
   cd server
   npm install
   cd ..
   ```

3. Configure API keys:
   - Copy `.env.example` to `.env` in the `server/` folder
   - OR enter keys in the Settings page of the app

4. Run the app:
   ```
   # Terminal 1 — Frontend
   npm run dev

   # Terminal 2 — Backend
   cd server
   node index.js
   ```

5. Open http://localhost:5173

## API Keys Needed

| Key | Where to get | Cost |
|-----|-------------|------|
| OpenAI API Key | platform.openai.com/api-keys | Pay per use (~$0.0001/email) |
| Resend API Key | resend.com/api-keys | 3000 emails/month free |
| Google Search Key | console.cloud.google.com | 100 searches/day free |

## How It Works

1. **Find Companies** — Enter your niche (e.g., "E-commerce"), region, keywords. AI searches globally for potential clients.
2. **Email Campaign** — Click "Generate" per company. AI writes a personalized pitch based on each company's specific needs.
3. **Review & Send** — Preview/edit each email. Send individually or bulk-send all at once via Resend.
4. **Track** — Campaign History tab shows all sent emails with status.
