# AI/R Questions Feed

A high-performance, real-time Q&A platform tailored for presentations, conferences, and all-hands meetings. Designed with the **AI/R** (Avenue Code) visual identity, this application ensures efficient communication, clear legibility on large projectors, and interactive audience participation.

## 🚀 Features

- **Real-time Q&A**: Participants can easily submit questions, vote on existing ones, and comment in real time.
- **Bilingual Support**: Full UI translation toggling between Portuguese (PT) and English (EN) directly from the interface.
- **Projector Mode (Admin Panel)**: 
  - A highly legible, distraction-free view designed for projecting on big screens.
  - Features real-time comments directly below the main highlighted question.
  - Interactive floating emoji animations that pop up on the screen when participants react to a question.
- **Smart Auto-Archiving ("Virada do Dia")**: Sessions have a 1-day lifecycle. After midnight (local server time), sessions are automatically locked and archived, ensuring fresh instances for new events.
- **Secure Moderation**: 
  - Session hosts set a passcode to manage questions (Answer, Delete, Clear All).
  - Admins can fully delete an archived/active session to keep the server clean.
- **Local JSON Data Store**: No external databases required. Everything is stored persistently in lightweight local JSON files, making it ultra-portable and Cloud Run ready.

## 💻 Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Pure CSS (High-performance, Custom CSS variables, Inter font for maximum legibility)
- **Icons**: Lucide React
- **Data Persistence**: Node.js `fs` module (Local JSON files)

## 🛠 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000) in your browser.

### Data Storage

By default, session data is saved inside the `/data/sessions` folder at the root of the project. If you deploy this to a cloud environment (like Google Cloud Run), you can map a persistent volume to this directory, or change the directory by setting the `DATA_DIR` environment variable.

## 📦 Deployment (GCP Cloud Run)

This application is ready to be containerized and deployed to Google Cloud Run. A standard `Dockerfile` can be used to build the Next.js production server.

1. Build the production application:
   ```bash
   npm run build
   ```
2. Start the production server:
   ```bash
   npm start
   ```

## 👥 Credits

Developed and designed for AI/R by **Daniel Carrança · AI/R Avenue Code**.
