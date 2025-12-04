# Spec-LearnBase

A spec-driven knowledge base system for PDF learning with AI-powered Q&A and progress tracking.

## Features

- **📚 Knowledge Spaces** — Organize documents into isolated topic-based spaces
- **📄 PDF Processing** — Upload PDFs and automatically extract content for RAG
- **💬 AI Chat** — Ask questions about your documents with source citations
- **📊 Learning Reports** — AI-generated progress analysis with insights and recommendations

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, TypeScript, Vite, TailwindCSS, shadcn/ui |
| Backend | FastAPI, SQLAlchemy, SQLite |
| AI/ML | OpenAI API (or compatible), Sentence Transformers |
| PDF | MarkItDown |

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+ with pnpm
- OpenAI API key (or DeepSeek/compatible API)

### Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your API key

# Run server
uvicorn src.main:app --reload --port 8000
```

### Frontend Setup

```bash
cd frontend
pnpm install

# Configure environment
cp .env.example .env

# Run dev server
pnpm dev
```

Visit `http://localhost:5173` to access the application.

## Project Structure

```text
├── backend/
│   ├── src/
│   │   ├── api/          # REST endpoints
│   │   ├── models/       # Database models
│   │   ├── services/     # Business logic
│   │   └── utils/        # Helpers (embedding, chunking, etc.)
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── pages/        # Route pages
│   │   ├── stores/       # MobX stores
│   │   └── services/     # API client
│   └── package.json
├── specs/                # Feature specifications
│   ├── 001-pdf-learning-assistant/
│   ├── 002-knowledge-space-persistence/
│   └── 003-learning-report/
├── config/               # App configuration
└── data/                 # Runtime data (SQLite, indexes)
```

## Spec-Driven Development

This project follows **spec-driven development** using the [Speckit](https://github.com/speckit) workflow:

1. **Specify** — Define feature requirements in `specs/`
2. **Plan** — Create technical design and data models
3. **Implement** — Build against the specification
4. **Verify** — Validate against acceptance criteria

Each feature in `specs/` contains:

- `spec.md` — User scenarios and requirements
- `data-model.md` — Database schema design
- `plan.md` — Implementation approach
- `tasks.md` — Breakdown of work items

## License

MIT
