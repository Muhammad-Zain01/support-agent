# Setup guide

This guide takes you from a fresh clone to a working Vapi voice agent that saves leads and tickets into Support Studio. You will:

1. [Install the Vapi MCP server](#1-install-the-vapi-mcp-server) in Claude Code
2. [Log in to Vapi](#2-log-in-and-authorize) and authorize it
3. [Run the app locally](#3-run-the-app-locally) and expose it over HTTPS
4. [Create the three tools](#4-create-the-tools) in Vapi
5. [Create the assistant](#5-create-the-assistant) and attach the tools
6. [Test a call](#6-test-a-call)
7. Use the [local development workflow](#7-local-development-workflow)
8. [Go live on a server](#8-go-live-on-a-server)

With the Vapi MCP server connected, Claude Code can create and edit your Vapi tools and assistants for you, so you do not need to click through the Vapi dashboard.

## Prerequisites

- Node.js 22.13 or newer (Node.js 24 recommended)
- [Claude Code](https://claude.com/claude-code) installed
- A [Vapi account](https://dashboard.vapi.ai)
- A tunnel tool for local testing: [`cloudflared`](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) or [`ngrok`](https://ngrok.com/download)

## 1. Install the Vapi MCP server

Run this once in a terminal. It adds the hosted Vapi MCP server to your user configuration, so it is available in every project:

```bash
claude mcp add --transport http --scope user vapi https://mcp.vapi.ai/mcp
```

Check that it was added:

```bash
claude mcp list
```

`vapi: https://mcp.vapi.ai/mcp` should appear in the list. It shows as needing authentication until you finish the next step.

## 2. Log in and authorize

The Vapi MCP server uses OAuth. It does **not** accept Vapi API keys, so if a client configuration sends an `Authorization: Bearer` header with an API key, remove it.

1. Start Claude Code in a terminal inside this project:

   ```bash
   cd support-agent
   claude
   ```

2. Run `/mcp`, select **vapi**, and choose **Authenticate**.
3. Your browser opens. Sign in to Vapi the same way you sign in to the dashboard (Google, GitHub, SSO, or email and password). If you are already signed in, this step is skipped.
4. Choose the **Vapi organization** this connection can access and approve. Tools then act as you, in that organization, with your role's permissions.

Claude Code stores the session and refreshes it automatically. You only sign in again if the session is revoked or you disconnect.

Confirm it works by asking Claude Code:

> Show my Vapi connection info.

It should report your user, organization and the `claude-code` OAuth client. You can now ask it things like "list my Vapi assistants".

## 3. Run the app locally

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000), go to **Business info**, and fill in your business name, services, hours, pricing guidance and FAQs. The voice agent answers questions from this page, so it must not be empty.

SQLite creates `data/support.sqlite` automatically on the first request. Set `DATABASE_PATH` in `.env.local` to store it somewhere else.

### Expose the app over HTTPS

Vapi cannot reach `localhost`, so open a tunnel to port 3000 in a second terminal. Use one of:

```bash
cloudflared tunnel --url http://localhost:3000
```

```bash
ngrok http 3000
```

Copy the `https://…` address it prints. Your tool URL is that address followed by `/api/vapi/tools`, for example:

```text
https://example-name.trycloudflare.com/api/vapi/tools
```

Check that the tunnel reaches the app:

```bash
curl https://example-name.trycloudflare.com/api/vapi/tools \
  -H 'Content-Type: application/json' \
  -d '{"message":{"type":"tool-calls","toolCallList":[{"id":"check-1","function":{"name":"get_business_info","arguments":{}}}]}}'
```

The response should contain your business information inside `results`.

> A free quick tunnel gets a new address each time it restarts. See [local development workflow](#7-local-development-workflow) for how to update the tools when that happens.

## 4. Create the tools

Three tools connect the assistant to this app. Their definitions are in [docs/vapi-tools.json](docs/vapi-tools.json):

| Tool | Purpose |
| --- | --- |
| `get_business_info` | Reads the profile from the **Business info** page |
| `create_lead` | Saves a sales enquiry (requires `name`, `interest`, `summary`, and an email or phone number) |
| `create_ticket` | Saves a support request (requires `title`, `customer`, `description`, and an email or phone number) |

In Claude Code, with the Vapi MCP server connected, send a prompt like this (use your own tunnel or domain URL):

> Using the Vapi MCP, create three function tools from `docs/vapi-tools.json`: `get_business_info`, `create_lead` and `create_ticket`. Set the server URL of every tool to `https://example-name.trycloudflare.com/api/vapi/tools`. Then list the tool IDs.

Claude Code reads the file, calls `create_tool` three times, and returns the three tool IDs. Keep them, because you attach them to the assistant next.

Verify them:

> List my Vapi tools and show the server URL of each.

<details>
<summary>Prefer the Vapi dashboard or the REST API?</summary>

**Dashboard:** open **Tools → Create Tool → Function**, copy the name, description and parameters from [docs/vapi-tools.json](docs/vapi-tools.json), and set **Server URL** to your `/api/vapi/tools` address.

**REST API** (needs a Vapi private API key, which you must never commit):

```bash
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
    "server": { "url": "https://example-name.trycloudflare.com/api/vapi/tools" }
  }'
```

</details>

## 5. Create the assistant

The assistant's name, first message and system prompt are in [docs/vapi-assistant.md](docs/vapi-assistant.md). Edit the company name and details to match your business first.

Then ask Claude Code:

> Using the Vapi MCP, create an assistant named "Northwind receptionist". Use the first message and system prompt from `docs/vapi-assistant.md`, and attach the three tool IDs from the previous step.

Claude Code calls `create_assistant` with those instructions and `toolIds`, and returns the assistant ID. To change the prompt or tools later:

> Update my "Northwind receptionist" assistant with the latest system prompt from `docs/vapi-assistant.md`.

### Optional: attach a phone number

In the Vapi dashboard, open **Phone Numbers**, create or import a number, and set its **Inbound assistant** to this assistant. Callers can then reach the agent by phone.

## 6. Test a call

1. Make sure `npm run dev` and the tunnel are both running.
2. Ask Claude Code to start a test call, or use **Talk to assistant** in the Vapi dashboard. No phone number is needed for the dashboard test.
3. Ask a question about your services. The assistant should answer from your Business info.
4. Leave a sales enquiry and agree to a follow-up. A new lead should appear on the **Leads** page within a few seconds.
5. Report a problem. A new ticket should appear on the **Tickets** page.

If something fails, ask Claude Code:

> Show my most recent Vapi call and its tool calls.

The call details show what Vapi sent to your endpoint and what came back. The Vapi dashboard's tool test panel can send a different raw-arguments body than a live call, so use a real call for the final check.

## 7. Local development workflow

Day to day, you need two terminals running:

| Terminal | Command | Purpose |
| --- | --- | --- |
| 1 | `npm run dev` | The app and API on port 3000 |
| 2 | `cloudflared tunnel --url http://localhost:3000` | Public HTTPS address for Vapi |

A free quick tunnel gets a **new address every time it restarts**. When that happens, point all three tools at the new address:

> Update the `get_business_info`, `create_lead` and `create_ticket` tools in Vapi to use the server URL `https://new-name.trycloudflare.com/api/vapi/tools`.

You can avoid this by using a named Cloudflare tunnel or a reserved ngrok domain, which keep the same address.

A typical loop:

1. Change the app, the prompt in [docs/vapi-assistant.md](docs/vapi-assistant.md), or the tool definitions in [docs/vapi-tools.json](docs/vapi-tools.json).
2. Ask Claude Code to push the change (`update_assistant` or `update_tool`).
3. Make a test call and check the dashboard.
4. Review the call details in Vapi if the agent behaved unexpectedly.

Use development data while a public tunnel is open. The app has no authentication yet, so anyone with the address can read or change records.

## 8. Go live on a server

Deploying is the same as running locally, on a server that stays on:

1. Get a VPS or any server with Node.js 22.13 or newer.
2. Clone the repository onto it and install and build:

   ```bash
   git clone https://github.com/Muhammad-Zain01/support-agent.git
   cd support-agent
   npm ci
   npm run build
   ```

3. Start it and keep it running, for example with `pm2`:

   ```bash
   npm install -g pm2
   pm2 start npm --name support-agent -- start
   pm2 save
   ```

   The app listens on port 3000. Keep the `data/` folder on the server's disk, because that is where the SQLite file lives.

4. Point your domain at the server. Create a DNS `A` record for your domain (for example `support.example.com`) that points to the server's IP address.
5. Put an HTTPS reverse proxy in front of port 3000. Vapi requires HTTPS. [Caddy](https://caddyserver.com) gets and renews the certificate for you. With this `Caddyfile`:

   ```text
   support.example.com {
     reverse_proxy localhost:3000
   }
   ```

6. Switch the three Vapi tools to the permanent address:

   > Update the `get_business_info`, `create_lead` and `create_ticket` tools in Vapi to use the server URL `https://support.example.com/api/vapi/tools`.

From then on, calls to your assistant save leads and tickets to your server in real time, and you see them in the dashboard at your domain.

Before using real customer data, add authentication. The dashboard and API are open, and `/api/vapi/tools` does not check that requests come from Vapi.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| `vapi` shows as needing authentication | Run `/mcp` in Claude Code, select **vapi**, and authenticate again. |
| Authentication keeps failing with an API key | Remove any `Authorization: Bearer` header from the MCP configuration. The server accepts OAuth only. |
| The assistant says it could not save | The tool URL is wrong or the tunnel restarted. Update the three tools. |
| Nothing appears in the dashboard | Vapi cannot reach the server, or you are viewing a different database file. Check the call's tool results in Vapi. |
| The assistant invents answers | `get_business_info` is not attached, or Business info is empty. |
| `Provide an email or phone number` | The caller gave neither. The prompt tells the assistant to ask again. |

More reference: [README](README.md) · [Vapi MCP server docs](https://docs.vapi.ai/sdk/mcp-server) · [Vapi custom tools](https://docs.vapi.ai/tools/custom-tools)
