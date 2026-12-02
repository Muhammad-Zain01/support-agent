<div align="center">

# 🎧 Support Studio

**A support workspace for tickets, leads and business info, connected to a [Vapi](https://vapi.ai) voice agent that answers your phone.**

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![SQLite](https://img.shields.io/badge/SQLite-built--in-003B57?logo=sqlite&logoColor=white)](https://nodejs.org/api/sqlite.html)
[![Vapi](https://img.shields.io/badge/Voice%20agent-Vapi-6C47FF)](https://docs.vapi.ai)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

[Features](#-features) · [Screenshots](#-screenshots) · [Quick start](#-quick-start) · [Vapi voice agent](#-vapi-voice-agent) · [API reference](#-api-reference)

</div>

<p align="center">
  <img src="docs/screenshots/overview.png" alt="Support Studio overview dashboard" width="900">
</p>

## ✨ Features

- **Overview** with ticket counts, tickets created per day, and what needs attention first
- **Tickets** with a Kanban board (drag and drop), list view, search, priorities and statuses
- **Leads** with contact details, service interest, enquiry summary, and New / Contacted / Closed statuses
- **Business info** (profile, services, hours, pricing guidance, FAQs) that your voice agent reads during calls
- **Vapi voice agent integration**: callers can ask about your business, leave a sales enquiry, or report a problem, and the agent saves it straight into the dashboard
- **Command menu** (⌘K or Ctrl+K) to search tickets, leads, pages and actions, plus light and dark themes
- **SQLite storage** on the server, shared by every browser. The workspace refreshes every five seconds while the page is visible
- **Safe retries**: repeating a Vapi tool call with the same ID returns the original result and never creates a duplicate

## 📸 Screenshots

| Tickets board | Leads |
| :---: | :---: |
| ![Tickets board](docs/screenshots/tickets.png) | ![Leads table](docs/screenshots/leads.png) |

| Business info (read by the voice agent) | Dark theme |
| :---: | :---: |
| ![Business information form](docs/screenshots/business.png) | ![Overview in dark theme](docs/screenshots/overview-dark.png) |

> Screenshots use fictional demo data.

## 🚀 Quick start

Requires Node.js 22.13 or newer (Node.js 24 is recommended).

```sh
git clone https://github.com/Muhammad-Zain01/support-agent.git
cd support-agent
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). SQLite creates `data/support.sqlite` automatically on the first API request. No database account or environment variables are needed locally.

The workspace starts empty. Open **Business info** first and describe your business, because that is what the voice agent will use to answer callers.

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Run the production build |
| `npm run typecheck` | Check types with TypeScript |

### Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_PATH` | `./data/support.sqlite` | Location of the SQLite file. See [.env.example](.env.example). |

Database files are excluded from Git. Tables store tickets, leads, the business profile, and completed tool-call results.

## 🎙️ Vapi voice agent

Support Studio is the **backend for a Vapi voice assistant**. Vapi handles the phone call, speech-to-text, the language model and text-to-speech. Whenever the assistant needs data or needs to save something, Vapi sends an HTTPS request to this app's single tool endpoint.

```mermaid
flowchart LR
    Caller(["📞 Caller"]) <-->|voice| Vapi["Vapi assistant<br/>(speech + LLM)"]
    Vapi -->|"POST /api/vapi/tools<br/>message.type = tool-calls"| API["Support Studio<br/>Next.js API route"]
    API -->|"results[] per toolCallId"| Vapi
    API <--> DB[("SQLite")]
    DB <--> UI["Dashboard<br/>tickets, leads, business info"]
```

### Tools the assistant can call

| Tool | When the assistant uses it | What it does here |
| --- | --- | --- |
| `get_business_info` | Before answering any question about services, pricing, hours, FAQs or contact details | Returns the profile saved on the **Business info** page |
| `create_lead` | The caller wants to build something and agrees to a follow-up | Saves a lead (shown on **Leads**) |
| `create_ticket` | An existing customer reports a problem | Saves a ticket (shown on **Tickets**) |

All three tools share one endpoint:

```text
POST https://<your-public-host>/api/vapi/tools
```

### Endpoints at a glance

| Endpoint | Methods | Called by | Purpose |
| --- | --- | --- | --- |
| `/api/vapi/tools` | `POST` | **Vapi** | Runs `get_business_info`, `create_lead` and `create_ticket` |
| `/api/business` | `GET`, `PUT` | Dashboard | Read or replace business information |
| `/api/leads` | `GET`, `POST` | Dashboard | List and create leads |
| `/api/leads/:id` | `PATCH` | Dashboard | Edit lead fields or status |
| `/api/tickets` | `GET`, `POST` | Dashboard | List and create tickets |
| `/api/tickets/:id` | `PATCH` | Dashboard | Edit ticket fields or status |

Only `/api/vapi/tools` needs to be reachable by Vapi. The rest serve the dashboard.

> **Want the fastest path?** [SETUP.md](SETUP.md) walks through installing the Vapi MCP server in Claude Code, logging in, creating the tools and assistant with it, the local workflow, and going live on a server.

### Connect Vapi step by step

#### 1. Make the app reachable over HTTPS

Vapi must be able to reach your server, so `localhost` will not work.

- **Development:** start the app, then expose port 3000 with a tunnel, for example `cloudflared tunnel --url http://localhost:3000` or `ngrok http 3000`. Copy the `https://…` address it prints.
- **Production:** deploy on a host with a persistent writable disk (see [Deployment](#-deployment)) and use its public HTTPS origin.

Check it from your own machine:

```sh
curl https://<your-public-host>/api/vapi/tools \
  -H 'Content-Type: application/json' \
  -d '{"message":{"type":"tool-calls","toolCallList":[{"id":"check-1","function":{"name":"get_business_info","arguments":{}}}]}}'
```

You should get back your business information inside a `results` array.

> A free quick tunnel gets a new address every time it restarts. When that happens, update the server URL on all three tools in Vapi.

#### 2. Create the three tools in Vapi

Use the ready-made definitions in [docs/vapi-tools.json](docs/vapi-tools.json). They are standard Vapi **function** tools.

**In the Vapi dashboard:** go to **Tools → Create Tool → Function**, then for each of the three definitions:

1. Set the function **name**, **description** and **parameters** exactly as in the JSON file.
2. Set **Server URL** to `https://<your-public-host>/api/vapi/tools`.
3. Save.

**Or with the Vapi API:** create each tool with your Vapi **private API key** (keep it secret and never commit it).

```sh
curl https://api.vapi.ai/tool \
  -H "Authorization: Bearer $VAPI_PRIVATE_KEY" \
  -H 'Content-Type: application/json' \
  -d '{
    "type": "function",
    "function": {
      "name": "get_business_info",
      "description": "Read approved business details before answering questions about services, pricing, hours, or FAQs.",
      "parameters": { "type": "object", "properties": {}, "required": [] }
    },
    "server": { "url": "https://<your-public-host>/api/vapi/tools" }
  }'
```

Repeat for `create_lead` and `create_ticket`, using the matching entries from [docs/vapi-tools.json](docs/vapi-tools.json). Each response contains the tool `id`.

#### 3. Create the assistant and attach the tools

In **Assistants → Create Assistant**, set:

| Setting | Value |
| --- | --- |
| Name | Your receptionist, for example `Northwind receptionist` |
| First message | `Thanks for calling Northwind. How can I help you today?` |
| System prompt | The prompt in [docs/vapi-assistant.md](docs/vapi-assistant.md) |
| Tools | `get_business_info`, `create_lead`, `create_ticket` |

Replace the company name and details in the prompt with your own. If you create the assistant through the API, attach the tools by listing their IDs in `model.toolIds`.

#### 4. Connect a phone number (optional)

In Vapi, open **Phone Numbers**, create or import a number, and set its **Inbound assistant** to the assistant above. You can also test straight away with **Talk to assistant** in the Vapi dashboard, with no phone number.

#### 5. Test with a real call

1. Fill in **Business info** in the dashboard.
2. Call the assistant and ask about your services.
3. Leave a sales enquiry. A new row should appear on **Leads** within a few seconds.
4. Report a problem. A new ticket should appear on **Tickets**.

The Vapi dashboard's tool test panel can send a different raw-arguments body than a live call, so use a real call for the final check.

### How the endpoint works

**Request.** Vapi sends a `tool-calls` message. Arguments may be an object or a JSON string, and both are accepted.

```json
{
  "message": {
    "type": "tool-calls",
    "toolCallList": [
      {
        "id": "call_abc123",
        "function": {
          "name": "create_lead",
          "arguments": {
            "name": "Elena Ruiz",
            "email": "elena@example.com",
            "interest": "Web app development",
            "summary": "Wants an online store. Agreed to a follow-up call."
          }
        }
      }
    ]
  }
}
```

Up to 20 tool calls can be sent in one request.

**Response.** One entry per tool call, matched by `toolCallId`. As Vapi requires, `result` is a **string** (here, JSON text).

```json
{
  "results": [
    {
      "toolCallId": "call_abc123",
      "result": "{\"name\":\"Elena Ruiz\",\"email\":\"elena@example.com\",\"phone\":\"\",\"interest\":\"Web app development\",\"summary\":\"Wants an online store. Agreed to a follow-up call.\",\"status\":\"New\",\"id\":\"LD-75bdb5cf-0327-479e-9e07-71dda0becd66\",\"createdAt\":\"2026-12-02T12:02:26.787Z\"}"
    }
  ]
}
```

**Errors.** A tool that fails returns `{"error": "..."}` as its `result`, so the assistant can recover (for example by asking the caller for an email or phone number).

```json
{
  "results": [
    {
      "toolCallId": "call_def456",
      "result": "{\"error\":\"customer: Invalid input: expected string, received undefined; description: Invalid input: expected string, received undefined\"}"
    }
  ]
}
```

**Retries.** Results are stored by tool-call ID. If Vapi repeats a call with the same ID, the original result is returned and no second record is created.

### Tool parameters

| Tool | Required | Optional |
| --- | --- | --- |
| `get_business_info` | none | none |
| `create_lead` | `name`, `interest`, `summary`, and `email` **or** `phone` | `status` (`New`, `Contacted`, `Closed`) |
| `create_ticket` | `title`, `customer`, `description`, and `email` **or** `phone` | `priority` (`Low`, `Medium`, `High`, default `Medium`), `status` (`Open`, `In Progress`, `Resolved`) |

### Test the endpoint manually

```sh
# Save a ticket
curl http://localhost:3000/api/vapi/tools \
  -H 'Content-Type: application/json' \
  -d '{"message":{"type":"tool-calls","toolCallList":[{"id":"ticket-1","function":{"name":"create_ticket","arguments":{"title":"Checkout error","customer":"Maya Patel","email":"maya@example.com","description":"Payment page shows a server error.","priority":"High"}}}]}}'
```

Repeat the same command and the same ticket is returned instead of a duplicate.

### Suggested assistant instructions

A complete, phone-friendly prompt is in [docs/vapi-assistant.md](docs/vapi-assistant.md). The core rules are:

> Use `get_business_info` before answering questions about the business. Use only the information returned. If information is missing, explain that a person can follow up. For a sales enquiry, ask for the caller's name, email or phone number, service interest, and requirements. Confirm they want a follow-up, then call `create_lead`. For a support problem, collect their name, contact details, subject, and issue, then call `create_ticket`. Confirm success only after the tool returns a saved record. If the tool reports an error, explain that the request has not been confirmed.

### Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| The assistant says it could not save, or the tool errors | The tool's server URL is wrong or the tunnel restarted. Update it on all three tools. |
| Nothing arrives in the dashboard | Vapi cannot reach the server, or the app runs on a different database file than the one you are viewing. Check the tool call logs in the Vapi call details. |
| The assistant invents answers | `get_business_info` is not attached to the assistant, or Business info is empty. |
| `Provide an email or phone number` | The caller gave neither. The prompt tells the assistant to ask again. |
| Works in `curl` but not in Vapi's tool test panel | The panel can send raw arguments instead of the live envelope. Use a real call. |

See the [Vapi custom tools documentation](https://docs.vapi.ai/tools/custom-tools) for the full request and response formats.

## 🔌 API reference

The dashboard uses a small JSON API.

| Endpoint | Methods | Purpose |
| --- | --- | --- |
| `/api/tickets` | `GET`, `POST` | List and create tickets |
| `/api/tickets/:id` | `PATCH` | Edit ticket fields or status |
| `/api/tickets/import` | `POST` | Import tickets saved by the old browser-storage version |
| `/api/leads` | `GET`, `POST` | List and create leads |
| `/api/leads/:id` | `PATCH` | Edit lead fields or status |
| `/api/business` | `GET`, `PUT` | Read or replace business information |
| `/api/vapi/tools` | `POST` | Handle Vapi function calls |

Record creation requires an email address or a phone number. Ticket creation also requires `title`, `customer` and `description`. Lead creation requires `name`, `interest` and `summary`. Status and ticket priority have defaults.

## 🏗️ Project structure

```text
app/
  api/               Route handlers (tickets, leads, business, vapi/tools)
  page.tsx           Dashboard entry
components/          Workspace panels, sheets, command menu, UI primitives
lib/                 SQLite access, validation (zod), HTTP helpers
docs/
  vapi-assistant.md  Assistant name, first message and system prompt
  vapi-tools.json    The three Vapi function-tool definitions
  screenshots/       README images
```

## 📦 Deployment

```sh
npm run build
npm start
```

Run the Node server with a **persistent writable disk** and one shared SQLite file. Ephemeral serverless filesystems do not preserve this database. A hosted PostgreSQL database would be the next step for that deployment model.

> ⚠️ **No authentication yet.** The dashboard and API are open, as requested for this development version, and `/api/vapi/tools` does not verify that requests come from Vapi. Anyone who can reach the server can read or change its records. Use development data when connecting a public tunnel, and add authentication before using real customer data.

## 📄 License

Released under the [MIT License](LICENSE).
