<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48">
  <circle cx="9"  cy="9"  r="7" fill="#E8633A"/>
  <circle cx="24" cy="9"  r="7" fill="#E8633A" opacity=".12"/>
  <circle cx="39" cy="9"  r="7" fill="#E8633A"/>
  <circle cx="9"  cy="24" r="7" fill="#E8633A" opacity=".12"/>
  <circle cx="24" cy="24" r="7" fill="#E8633A" opacity=".45"/>
  <circle cx="39" cy="24" r="7" fill="#E8633A" opacity=".12"/>
  <circle cx="9"  cy="39" r="7" fill="#E8633A"/>
  <circle cx="24" cy="39" r="7" fill="#E8633A" opacity=".12"/>
  <circle cx="39" cy="39" r="7" fill="#E8633A"/>
</svg>

# Naksha

Naksha is an open-source AI workspace for design and marketing teams. It combines AI chat, a searchable knowledge base, and workspace management in a single multi-tenant SaaS platform. Self-host it with your own API keys or use the hosted version at [naksha.ai](https://naksha.ai).

## Quick Start (Hosted)

Visit [naksha.ai](https://naksha.ai) to get started instantly — no setup required.

## Self-Hosting

### Prerequisites

| Service | Purpose | Required |
|---------|---------|----------|
| [Anthropic](https://console.anthropic.com) | AI chat (`claude-sonnet-4-5`, `claude-haiku-4-5`) | Yes |
| [OpenAI](https://platform.openai.com) | Embeddings (`text-embedding-3-small`) | Yes |
| [Clerk](https://dashboard.clerk.com) | Auth + multi-tenancy | Yes |
| [Neon](https://neon.tech) | Postgres + pgvector | Yes |
| [Vercel Blob](https://vercel.com/docs/storage/vercel-blob) | File uploads | Optional |
| [Stripe](https://stripe.com) | Subscription billing | Optional |
| [Resend](https://resend.com) | Transactional email | Optional |

### Steps

1. **Clone the repo**
   ```bash
   git clone https://github.com/your-org/naksha.git
   cd naksha
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env.local
   # Edit .env.local and fill in your API keys
   ```

3. **Set up Neon Postgres and enable pgvector**
   ```sql
   CREATE EXTENSION IF NOT EXISTS vector;
   ```

4. **Run database migrations**
   ```bash
   npm run db:push
   ```

5. **Start with Docker**
   ```bash
   docker-compose up
   ```
   Or start locally:
   ```bash
   npm install
   npm run dev
   ```

The app will be available at [http://localhost:3000](http://localhost:3000).

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Auth | Clerk |
| Database | Neon Postgres + pgvector |
| ORM | Drizzle ORM |
| AI | Anthropic Claude, OpenAI |
| AI SDK | Vercel AI SDK |
| Billing | Stripe |
| Email | Resend |
| File storage | Vercel Blob |
| Deployment | Docker / Vercel |

## License

MIT — see [LICENSE](./LICENSE).
