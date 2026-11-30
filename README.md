# PromptCraft AI

**Turn your ideas into powerful AI prompts.**

PromptCraft AI is a clean, lightweight, dark-themed web application that transforms rough, unstructured ideas into detailed, structured, ready-to-use AI prompts powered by the Google Gemini API.

---

## 1. Project Overview

Many users struggle to get great results from AI tools because writing clear, well-structured prompts takes time and expertise. PromptCraft AI solves this with a single-purpose workflow: type any rough idea (for software, marketing, writing, image/video generation, research, DevOps, etc.) and receive a comprehensive, domain-tailored prompt ready to paste into any AI tool.

---

## 2. Features

- **Intelligent Prompt Engineering:** Adapts structure dynamically based on task domain (software development vs. creative writing, marketing, image generation, etc.).
- **Clean Dark SaaS UI:** Distraction-free interface with auto-expanding textarea, live character counter, and keyboard shortcut (`Ctrl+Enter` / `Cmd+Enter`).
- **One-Click Actions:** Copy prompts to clipboard with instant visual confirmation, or regenerate variations using your original idea.
- **Persistent Browser History:** Automatically saves generated prompts in `localStorage` with view, copy, reload-idea, and delete options.
- **Secure Backend Proxy:** Keeps your Gemini API key strictly on the Node.js server with rate limiting, input validation, and request timeouts.
- **Fully Responsive:** Works seamlessly across desktop, laptop, tablet, and mobile viewports.

---

## 3. Technology Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript, Lucide Icons (CDN)
- **Backend:** Node.js, Express.js, Official Google GenAI SDK (`@google/genai`)
- **Storage:** Browser `localStorage` (no database required)

---

## 4. Folder Structure

```text
PromptCraft-AI-Simple/
├── public/
│   ├── index.html          # Main application UI
│   ├── css/
│   │   └── style.css       # Dark theme SaaS styling & responsive layout
│   ├── js/
│   │   └── app.js          # Frontend state, API calls, clipboard & history
│   └── assets/             # Static assets directory
├── server/
│   ├── server.js           # Express server, CORS, static hosting & API routes
│   ├── gemini.js           # Google GenAI SDK integration & system prompt
│   └── middleware/
│       └── rateLimiter.js  # In-memory IP rate limiter
├── .env.example            # Environment variable template
├── .gitignore              # Git ignore rules
├── package.json            # Dependencies & start scripts
└── README.md               # Documentation