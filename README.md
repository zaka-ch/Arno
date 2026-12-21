# Arno

An AI fitness coach for Algeria. Arno answers in Darja, Arabic, French or English, builds
workouts, and logs meals and personal records from the chat.

Next.js (App Router), TypeScript, Tailwind CSS, Supabase (auth and database), Groq (AI).

## Setup

1. Install the dependencies: `npm install`
2. Copy `.env.example` to `.env.local` and fill in the keys.
3. Run `supabase/schema.sql` in the Supabase SQL Editor. It is safe to run again after an update.
4. Start the app: `npm run dev`, then open http://localhost:3000

## Commands

| Command             | What it does                  |
| ------------------- | ----------------------------- |
| `npm run dev`       | Start the app for development |
| `npm run build`     | Build for production          |
| `npm test`          | Run the tests                 |
| `npm run typecheck` | Check the types               |
| `npm run lint`      | Check the code style          |

## Structure

```
src/
  proxy.ts          Refreshes the session and guards private pages
  app/              Pages, the chat API and server actions
  components/       ui (buttons, inputs), auth, profile, chat, settings
  hooks/            Chat state and screen size
  lib/
    ai/             Prompt, models, log tags, chat request format
    supabase/       Browser, server and proxy clients
    data.ts         Database reads
    profile.ts      Profile fields, options and validation
    macros.ts       Calorie and macro targets
supabase/schema.sql Tables, policies and indexes
```

## How a message works

`use-chat.ts` posts the conversation to `/api/chat`. The route checks the user and the daily
limit, adds the profile, personal records and today's food to the prompt, and streams Groq's
reply. When Arno logs something, the reply ends with a tag such as `[LOG_PR:{...}]`. The server
saves it, and the chat shows it as a readable line (`lib/ai/log-tags.ts`).
