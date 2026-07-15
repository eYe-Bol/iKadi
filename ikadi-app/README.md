# iKadi Dashboard

Two-sided React dashboard for the iKadi National ID collection system.

## Local development
```
npm install
npm run dev
```

## Deploy on Vercel
1. Push this folder to a GitHub repository.
2. Go to vercel.com → New Project → import the repo.
3. Vercel auto-detects Vite. Leave build settings as default (`npm run build`, output `dist`).
4. Deploy.

Supabase URL and anon key are already set in `src/App.jsx`. The anon key is safe to ship client-side — it's protected by the Row Level Security policies in the database.
