# StudyAI: AI-Powered Student Record Analysis Platform

## Overview
StudyAI analyzes student transcripts (PDF) using advanced AI models (GPT-4, Gemini, Claude, Perplexity) to provide quantified (0-100 scale) admission strategies.

## Key Features
-   **Multi-LLM Support**: Switch between OpenAI, Google Gemini, Anthropic Claude, and Perplexity.
-   **Quantitative Analysis**: All analysis results are scored (0-100) for objective comparison.
-   **PDF Parsing**: Automatically extracts text from uploaded student records.
-   **Interactive Reports**: Visualized scores and strategies using Mantine UI.

## Tech Stack
-   **Frontend**: React, Vite, Mantine UI v7, Recharts
-   **Backend**: Node.js, Express, TypeScript, TypeORM
-   **Database**: PostgreSQL (Embedded for Dev), Redis
-   **AI**: OpenAI API, Google Generative AI, Anthropic SDK

## getting Started

### Prerequisites
-   Node.js v18+
-   npm

### 1. Backend Setup
```bash
cd backend
npm install
npm run db:start   # Start Embedded Postgres
npm run db:create  # Create DB (First time only)
npm run db:seed    # Seed Prompts (First time only)
npm run db:user    # Create Test User (Optional)
npm run dev        # Start Server (http://localhost:3000)
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev        # Start Client (http://localhost:5173)
```

## Usage
1.  Go to `http://localhost:5173/login` (or `/upload`).
2.  Login (Demo: `test@example.com` / `password123`).
3.  Upload a PDF transcript.
4.  Select your preferred AI Model.
5.  View the Analysis Report.

## Environment Variables
Create `backend/.env`:
```
OPENAI_API_KEY=...
ANTHROPIC_API_KEY=...
GEMINI_API_KEY=...
PERPLEXITY_API_KEY=...
```
