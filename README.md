# Land Intelligence

Land Intelligence is an AI-powered land discovery and property intelligence platform for exploring, analyzing, shortlisting, and managing land parcels. The platform combines interactive map-based property discovery, AI-generated insights, valuation indicators, registry data, saved properties, and an administrative management console to simplify land evaluation and investment decisions.

---

## Features

- Modern landing page with property search and featured listings
- Interactive dashboard with advanced property filters
- Map-based parcel exploration using Leaflet
- Property cards with pricing, area, zoning, AI score, and growth profile
- Detailed property intelligence pages
- AI-powered ALEM insights and SWOT analysis
- Nearby infrastructure and points-of-interest analysis
- Property documents and registry information
- Saved properties / shortlist functionality
- Admin dashboard for managing land records
- Add, edit, view, and delete parcel records
- Floating AI assistant with property-aware conversations

---

## AI Development Workflow

This project was developed with assistance from OpenAI's Codex and GPT-5.6 throughout the entire software development lifecycle.

---

### Codex

Codex was used as the primary AI coding partner to:

- Scaffold the project structure
- Generate frontend and backend components
- Implement interactive map functionality
- Build property discovery and dashboard features
- Develop reusable UI components
- Implement AI-powered property analysis workflows
- Refactor and optimize code
- Debug issues and improve code quality
- Accelerate feature development during the 4-day hackathon

---

### GPT-5.6

GPT-5.6 was used to support product design and engineering decisions by helping with:

- Product ideation and feature planning
- User experience and workflow design
- AI feature design and prompt engineering
- Application architecture discussions
- README and project documentation
- Demo preparation and presentation content
- Testing strategies and project refinement

Together, Codex and GPT-5.6 significantly accelerated development, enabling the delivery of a polished, working MVP within the Build Week timeline while maintaining clean architecture and production-quality code.

---

## Built With

### Frontend

- Vite
- Vanilla JavaScript
- HTML5
- CSS3
- Leaflet
- GSAP
- Three.js

### Backend

- Node.js
- Express
- TypeScript

### AI & Utilities

- NVIDIA AI API
- Zod
- Pino
- Vitest

---

## Pages

### Home

The landing page introduces the platform and provides quick access to property search, featured listings, platform statistics, and the property dashboard.

### Dashboard

The main property discovery interface where users can search and filter land parcels by location, survey number, budget, score, and property type while viewing parcels on an interactive map.

### Property Detail

Provides a complete intelligence report for a selected property, including pricing, survey information, nearby infrastructure, registry details, documents, AI-generated insights, valuation indicators, and an AI-powered chat assistant.

### Saved Properties

Displays all shortlisted properties so users can easily revisit and compare potential investments.

### Admin

Allows administrators to manage parcel records by creating, updating, viewing, and deleting property information.

---

## Project Structure

```text
Land/
├── src/
│   ├── components/
│   ├── data/
│   ├── services/
│   ├── views/
│   ├── main.js
│   ├── router.js
│   ├── style.css
│   └── style.production.css
├── server/
│   ├── src/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   └── index.ts
│   └── package.json
├── index.html
├── vite.config.js
└── package.json
```

---

## Frontend Setup

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

The frontend runs at:

```text
http://localhost:5173
```

---

## Backend Setup

Navigate to the server directory:

```bash
cd server
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

The backend runs at:

```text
http://localhost:3001
```

---

## API Proxy

The Vite frontend proxies API requests from:

```text
/api
```

to:

```text
http://localhost:3001
```

---

## Build

Build the frontend:

```bash
npm run build
```

Build the backend:

```bash
cd server
npm run build
```

---

## Environment Variables

Create a `.env` file inside the `server` directory.

Example:

```env
PORT=3001
NVIDIA_API_KEY=your_api_key_here
NVIDIA_BASE_URL=https://integrate.api.nvidia.com
NVIDIA_MODEL=your_model_name
```

Do not commit real API keys to version control.

---

## Main Routes

| Route | Description |
|--------|-------------|
| `#/` | Home / Landing Page |
| `#/dashboard` | Property Dashboard |
| `#/property/:id` | Property Detail |
| `#/favorites` | Saved Properties |
| `#/admin` | Admin Dashboard |

---

## Purpose

Land Intelligence is designed to make land discovery more transparent and data-driven. It helps buyers, investors, analysts, and administrators evaluate land parcels using location intelligence, valuation metrics, AI-powered analysis, registry information, and interactive maps within a single platform.

---
