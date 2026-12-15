# Barathram B — Portfolio (React + Firebase + FormSubmit.co)

A 3D animated, glassmorphism purple/black portfolio. All portfolio content (CV link, LinkedIn, GitHub, About Me, Skills, Education, Projects, and Experience) is managed via **Firebase Firestore** (and optional Firebase Storage), and the contact form sends emails directly via **Nodemailer** (`backend/`).

```text
barathram-portfolio/
├── frontend/          React + Vite + Firebase SDK
│   ├── scripts/
│   │   └── seedFirestore.mjs
│   └── src/
│       ├── firebase/
│       │   ├── config.js
│       │   └── portfolioService.js
│       └── context/
│           ├── PortfolioContext.jsx
│           └── ThemeContext.jsx
├── firestore.rules    Production Firestore security rules
└── backend/           Lightweight Express + Nodemailer email API (no MongoDB needed)
```

---

## 1. Connect to Firebase (5 minutes)

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a project (or open your existing project).
2. Register a **Web app** (`</>` icon) in **Project Settings → General → Your apps** and copy the `firebaseConfig` values.
3. In **Build → Firestore Database**, click **Create database** and start in **Test mode** (temporarily, so you can seed initial data).
4. Optional (for hosting your CV PDF / photo in Firebase): enable **Build → Storage**, upload `cv.pdf` or `profile.jpg`, and copy its download URL (or use `storage:cv.pdf` / `gs://...`).
5. Copy `frontend/.env.example` to `frontend/.env` and paste your Firebase config values:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   VITE_API_URL=http://localhost:5000/api
   ```

---

## 2. Install & Seed Initial Data into Firestore

```bash
cd frontend
npm install
npm run seed:firebase
npm run dev
```

This creates and populates the following Firestore documents & collections:
- `portfolio/profile` — `cvUrl`, `github`, `linkedin`, `instagram`, `email`, `formsubmitEmail`, `phone`, `location`, `photo`, `about` (array of paragraphs), `role`, `heroRole`, `heroDescription`, `available`, `firstName`, `lastName`, `fullName`
- `portfolio/skills` — `frontend`, `backend`, `tools`, `java`
- `education` — academic timeline items
- `projects` — project cards
- `experience` — work/club experience items

After seeding, go to **Firestore Database → Rules** in the Firebase Console and paste the contents of `firestore.rules` so visitors can read your portfolio and submit contact logs without anyone being able to modify your content.

---

## 3. Configure Nodemailer (Email Sending)

1. Turn on **2-Step Verification** on your Google account (`barathram0206@gmail.com`).
2. Create a 16-character **App Password** under **Google Account → Security → 2-Step Verification → App passwords**.
3. Open `backend/.env` and set:
   ```env
   SMTP_USER=barathram0206@gmail.com
   SMTP_PASS=your_16_char_gmail_app_password
   MAIL_TO=barathram0206@gmail.com
   CLIENT_URL=http://localhost:5173
   ```
4. Start the email server:
   ```bash
   cd backend
   npm install
   npm run dev
   ```

---

## 4. Deploy

- **Frontend**: Deploy `frontend/` to **Vercel**, **Netlify**, or **Firebase Hosting**, and add the `VITE_FIREBASE_*` keys plus `VITE_API_URL` (your deployed backend URL + `/api`) in environment settings.
- **Backend**: Deploy `backend/` to **Render** or **Railway**, and set `SMTP_USER`, `SMTP_PASS`, `MAIL_TO`, and `CLIENT_URL` (your deployed frontend URL).
