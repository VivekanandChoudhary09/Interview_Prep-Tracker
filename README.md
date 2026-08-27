# Interview Preparation Tracker

A polished, full-stack personal interview preparation and study tracker platform designed to organize module-specific coursework, solve practice challenges, and visualize system design architectures.

## Core Features

-   **Hierarchical Tracker Tree**: Expand study Modules (e.g. Java, Databases) into Submodules (e.g. Multithreading, Indices) and review structured learning cards.
-   **3-Box Study Layout**: For every entry, trace study concepts using precisely three boxes:
    1.  **Question**: The core problem or topic prompt.
    2.  **Textbook Answer**: The standard, canonical academic answer.
    3.  **My Explanation**: Your custom explanation translated into your own words for active recall.
-   **Interactive Diagrams**: Full-featured **Excalidraw sketchpad** embedded inline within Q&A cards and System Design pages. Diagrams are auto-saved and linked per entry.
-   **SQL Practice Section**: A dedicated tracker sandbox for writing custom SQL query solutions against expected queries and complexity notes.
-   **System Design blueprints**: Structure system architecture designs with functional requirements, non-functional requirements, and full canvas system architectures.
-   **Interactive Dashboard**: Real-time study statistics showing total Q&A count, completion rate per module (via Bar charts), status distribution (via Pie charts), and a clickable "What you were last working on" activity feed.
-   **PDF Auto-Importer**: Upload lecture slides, study sheets, or syllabus PDFs. The system client-side parses headings to auto-create submodules and maps questions/answers to card entries, with a full interactive preview grid to edit/confirm contents before database commit.
-   **Secure Authorization**: Guided sign-in, signup, and private Row Level Security (RLS) policies protecting your preparation space.

---

## Technical Stack

-   **Frontend**: React (v19) + TypeScript + Vite (v8) + Tailwind CSS + Lucide Icons
-   **Charts**: Recharts (for dashboard analytics)
-   **Sketchpad**: `@excalidraw/excalidraw` (Full editor integration)
-   **PDF Engine**: `pdfjs-dist` (Client-side text parsing)
-   **Backend**: Supabase (PostgreSQL database + Supabase Auth)

---

## Local Setup

### 1. Prerequisite Installations
Ensure you have **Node.js** (v18+) and **npm** installed on your machine.

### 2. Set Up Database Schema
1. Create a free project on [Supabase](https://supabase.com/).
2. Navigate to the **SQL Editor** in the left sidebar of the Supabase dashboard.
3. Open the file [schema.sql](./supabase/migrations/schema.sql) in this repository.
4. Copy its entire content, paste it into the Supabase SQL query editor box, and click **Run**.
   - This creates all tables (`modules`, `submodules`, `qna`, `sql_practice`, `system_designs`, `progress_log`).
   - Configures the automated `updated_at` column update triggers.
   - Enables Row-Level Security (RLS) on all tables so your data remains strictly private.
   - Sets up progress-tracking triggers to feed the dashboard activity list.

### 3. Clone and Install Dependencies
In your local terminal, run the following commands:
```bash
# Install packages
npm install
```

### 4. Configure Environment Variables
1. Copy the `.env.example` file to create a `.env` file:
   ```bash
   cp .env.example .env
   ```
2. Open `.env` and fill in your Supabase project credentials (found under Project Settings -> API in your Supabase dashboard):
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```

### 5. Run Locally
Start the local development server:
```bash
npm run dev
```
Open your browser and navigate to the local URL (typically `http://localhost:5173`).

---

## Production Deployment

### Host on Vercel / Netlify / GitHub Pages
Since the platform uses frontend-only parsing and queries Supabase directly, it can be compiled as a static web app:
1. Build the production assets:
   ```bash
   npm run build
   ```
2. Upload the output `dist` folder to your static host.
3. Configure the host's Environment Variables with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
