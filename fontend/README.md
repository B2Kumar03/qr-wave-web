# QR Wave — Web Application

Full-stack React web app for generating, tracking, and managing QR codes.

## Pages included
- `/`           → Landing page (hero, features, pricing, footer)
- `/signup`     → Sign Up (email + Google)
- `/signin`     → Sign In (email + Google)
- `/editor`     → Full QR Editor (URL, Text, Email, Phone, WiFi, vCard)
- `/dashboard`  → User dashboard (stats, recent QRs, quick links)
- `/history`    → QR library (search, filter, download, delete)
- `/pricing`    → Pricing page (monthly/annual toggle, comparison table, FAQ)
- `/support`    → Help center (search, categories, articles, contact form)

## Tech stack
- React 19 + Vite
- React Router DOM v7
- qrcode (QR generation)
- CSS variables design system (no Tailwind, no UI lib)
- localStorage for auth + data (ready to swap for real backend)

---

## Run locally

### Requirements
- Node.js 18+ (download from https://nodejs.org)

### Steps

```bash
# 1. Install dependencies
npm install

# 2. Start dev server
npm run dev
# Opens at http://localhost:3000
```

### Build for production
```bash
npm run build
npm run preview   # preview the built app
```

---

## Auth notes
Currently uses localStorage mock auth — no real backend needed.
- Sign up creates an account stored in your browser
- Sign in reads from the same localStorage
- "Continue with Google" simulates a Google OAuth login
- To connect a real backend: replace `src/context/AuthContext.jsx` with real API calls

## Project structure
```
src/
├── App.jsx                  ← Router + layout
├── index.css                ← Global design system + CSS variables
├── main.jsx                 ← React entry point
├── context/
│   ├── AuthContext.jsx      ← Auth state + localStorage mock
│   └── ToastContext.jsx     ← Toast notification system
├── components/
│   ├── Navbar.jsx / .css    ← Sticky navbar with user dropdown
│   └── Footer.jsx / .css    ← Full site footer
└── pages/
    ├── Home.jsx / .css      ← Landing page
    ├── SignIn.jsx           ← Sign in form
    ├── SignUp.jsx           ← Sign up form
    ├── Auth.css             ← Shared auth styles
    ├── Editor.jsx / .css    ← QR editor (all types)
    ├── Dashboard.jsx / .css ← User dashboard
    ├── History.jsx / .css   ← QR history library
    ├── Pricing.jsx / .css   ← Pricing + FAQ
    ├── Support.jsx / .css   ← Help center + contact
    └── NotFound.jsx / .css  ← 404 page
```
