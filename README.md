# AI WhatsApp Sales Agent 🚀 | Real-Time Production Suite

An enterprise-grade, low-latency **Full-Stack AI WhatsApp Sales Agent** engineered for real-time customer engagement, intent recognition (`< 1s` response times), automatic lead scoring, and 3-second timeout protection with built-in **Human Takeover** capabilities.

---

## 🌟 Key Features

1. **Ultra-Fast Webhook Listener & Dispatcher (`/server/services/webhookService.ts`)**:
   - Asynchronously ingests incoming WhatsApp Business Cloud API (`v19.0`) & Twilio webhooks.
   - Verifies `X-Hub-Signature-256` HMAC payloads to prevent unauthorized injection.
   - Immediately returns `200 OK` within `< 50ms` to satisfy strict Facebook Meta webhook timeouts before running the AI reasoning engine.

2. **3-Second Timeout Protection & Fallback Mechanism (`/server/services/pipelineOrchestrator.ts`)**:
   - If an LLM request experiences high traffic delay and takes over **3.0 seconds**, our pipeline automatically dispatches an instant status message (*"I'm currently processing your request, give me just a second!"*).
   - Once the LLM completes generation, the complete AI recommendation and checkout link are smoothly delivered without dropping the customer session.

3. **Multi-Provider Sales Reasoning Engine (`/server/services/llmService.ts`)**:
   - Pluggable architecture supporting **OpenAI (`gpt-4o-mini` / `gpt-4o`)**, **Google Gemini (`gemini-1.5-flash`)**, and a **Built-in Smart Mock Engine** (for instant zero-key testing).
   - Extracts structured intent tags: `[[INTENT: Pricing Inquiry]]`, `[[INTENT: Ready to Purchase]]`, `[[INTENT: Objection Handling]]`.
   - Automatically upgrades leads (`Cold` ➔ `Warm` ➔ `Hot`) based on conversation sentiment and intent.

4. **Stunning WhatsApp Green + Electric AI Blue Dashboard (`/src`)**:
   - Responsive dark-mode Command Center built with React 19, Tailwind CSS, Lucide icons, and Server-Sent Events (`SSE`) for zero-polling real-time updates.
   - **Live Chat Viewer**: Real-time WhatsApp-styled message bubbles with latency indicators (`⚡ AI in 398ms`) and the prominent **Human Takeover Switch**.
   - **Lead CRM Table**: Full qualification table tracking customer estimated budgets (`$500-$1000/mo`), product interest, and 1-click status updates.
   - **Interactive Sandbox Simulator**: Built-in simulated iPhone/WhatsApp frame right on your screen to test customer messages, simulate slow AI timeouts (`3.4s Test Switch`), and verify human overrides locally out of the box!

---

## 🛠️ Quickstart & Local Setup

### 1. Install Dependencies
```bash
cd scratch/ai-whatsapp-sales-agent
npm install
```

### 2. Configure API Keys (`.env`)
Copy `.env.example` to `.env` (or edit the created `.env` directly):
```env
PORT=3001
DASHBOARD_API_KEY=antigravity_secret_dashboard_key_2026

# WhatsApp Cloud API Webhook Verification Token
WHATSAPP_VERIFY_TOKEN=antigravity_whatsapp_verify_token_123
WHATSAPP_APP_SECRET=your_whatsapp_app_secret_here

# WhatsApp Cloud API Sending Credentials
WHATSAPP_PHONE_NUMBER_ID=123456789012345
WHATSAPP_ACCESS_TOKEN=EAAG...your_whatsapp_cloud_api_access_token...

# Choose your AI Provider ('mock' | 'openai' | 'gemini')
LLM_PROVIDER=mock
OPENAI_API_KEY=sk-proj-your_openai_api_key_here
GEMINI_API_KEY=AIzaSy...your_gemini_api_key_here

AI_FALLBACK_TIMEOUT_MS=3000
```
> [!TIP]
> **No API Key? No Problem!** By default, `LLM_PROVIDER=mock` is active. This runs our smart context-aware sales reasoning engine locally so you can test the entire webhook and UI pipeline instantly without spending any API tokens!

---

## 💻 Running the Application

### Option A: Full-Stack Development Mode (`Vite + Express`)
Run both the backend server (`Port 3001`) and frontend dashboard (`Port 5173`) concurrently:
```bash
npm run dev
```
Open your browser to: **`http://localhost:5173`** (or `http://localhost:3000` via backend proxy).

### Option B: Automated Pipeline Verification
To verify the exact backend webhook verification, 3-second fallback activation, and Human Takeover override automatically:
```bash
npm run test:webhook
```

### Option C: Production Build & Deployment
```bash
# Build React frontend & compile TypeScript backend
npm run build

# Start production Node server
npm start
```
In production mode, the server runs on port `3001` and serves the compiled dashboard directly at `http://localhost:3001`.

---

## 🔌 Hooking Up Live Facebook Meta WhatsApp Webhooks

1. Go to the [Facebook Meta Developer Portal](https://developers.facebook.com/).
2. Select your App ➔ **WhatsApp** ➔ **Configuration**.
3. Under **Webhook**, click **Edit** and enter:
   - **Callback URL**: `https://your-domain.com/api/webhook/whatsapp` (If testing locally with ngrok, use your `https://xxxx.ngrok-free.app/api/webhook/whatsapp` URL).
   - **Verify Token**: `antigravity_whatsapp_verify_token_123` (Matches `WHATSAPP_VERIFY_TOKEN` in `.env`).
4. Subscribe to the **`messages`** field under Webhook fields.
5. In your dashboard or `.env`, paste your **Phone Number ID** (`WHATSAPP_PHONE_NUMBER_ID`) and **System User Access Token** (`WHATSAPP_ACCESS_TOKEN`). Outbound replies will immediately deliver to real WhatsApp customer numbers!

---

## 🎮 Architecture & Workflow Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Customer (WhatsApp / Sandbox)
    participant Webhook as Webhook Listener (/api/webhook/whatsapp)
    participant Pipeline as Pipeline Orchestrator
    participant DB as SQLite Memory & Settings
    participant LLM as AI Sales Engine (OpenAI / Gemini)
    participant Dispatcher as WhatsApp API / SSE Stream
    participant UI as Command Dashboard (React + SSE)

    Customer->>Webhook: POST /api/webhook/whatsapp (Message)
    Webhook->>Webhook: Verify X-Hub-Signature-256 HMAC
    Webhook-->>Customer: 200 OK (< 50ms Non-Blocking)
    Webhook->>Pipeline: processIncomingWhatsAppMessage(phone, text)
    Pipeline->>DB: Save User Message & Lookup Session
    Pipeline->>UI: Broadcast SSE `message_received`

    alt Human Takeover Active (is_human_takeover == 1)
        Pipeline->>UI: Broadcast `human_takeover_alert` (AI Paused)
        Note over Pipeline,UI: Human operator types manual reply directly from Dashboard
    else AI Auto-Response Active
        Pipeline->>UI: Broadcast SSE `ai_thinking`
        Pipeline->>LLM: generateSalesResponse(convoId, text)
        Note right of Pipeline: Start 3000ms Timeout Timer (`AI_FALLBACK_TIMEOUT_MS`)

        alt LLM latency > 3.0 seconds
            Pipeline->>DB: Save Fallback Hold Message
            Pipeline->>Dispatcher: Send "I'm currently processing your request, give me just a second!"
            Dispatcher-->>Customer: WhatsApp Fallback Delivered
            Pipeline->>UI: Broadcast SSE `fallback_sent`
        end

        LLM-->>Pipeline: Return Recommended Sales Reply + Intent Tag
        Pipeline->>DB: Save AI Message & Update Lead Score (Cold->Warm->Hot)
        Pipeline->>Dispatcher: Send Outbound WhatsApp Message
        Dispatcher-->>Customer: WhatsApp Sales Recommendation Delivered
        Pipeline->>UI: Broadcast SSE `message_sent` & `metrics_updated`
    end
```

---

## 📁 Directory Overview

- `server/index.ts`: Express backend, SSE stream provider (`/api/events`), and raw body HMAC verification.
- `server/database.ts`: SQLite persistent schema manager (`conversations`, `messages`, `products`, `metrics`, `settings`) and seeder.
- `server/services/webhookService.ts`: Fast webhook ingestion & challenge verification.
- `server/services/pipelineOrchestrator.ts`: Core 3s fallback timer, human takeover check, and event dispatcher.
- `server/services/llmService.ts`: Multi-provider LLM sales reasoning & intent extractor (`OpenAI`, `Gemini`, `Mock`).
- `server/services/whatsappDispatcher.ts`: Meta Graph API `v19.0` outbound sender + simulated channel.
- `server/routes/apiRoutes.ts`: Protected REST API endpoints for the React dashboard.
- `src/components/Header.tsx`: Navigation tabs and live stream status indicators.
- `src/components/MetricsPanel.tsx`: 4 high-contrast real-time analytics cards (`Avg Latency`, `Conversions`).
- `src/components/LiveChatViewer.tsx`: Command center chat bubbles, AI intent tags, and **Human Takeover Switch**.
- `src/components/LeadCRMTable.tsx`: Lead pipeline table with qualification status toggles.
- `src/components/SandboxSimulator.tsx`: Interactive iPhone/WhatsApp mockup with 3.4s slow-AI test switch.
- `src/components/CatalogSettings.tsx`: Product catalog editor and AI system prompt customizer.
