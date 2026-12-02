# Support Studio

A compact support workspace with tickets, leads, and editable business information. Built with Next.js, React, TypeScript, and SQLite.

## Included

- Overview with ticket counts, tickets created per day, and what needs attention first
- Search across tickets, leads, pages, and actions (⌘K or Ctrl+K), and light and dark themes
- Ticket creation and editing, Kanban drag-and-drop, list view, search, and priorities
- Leads with contact details, service interest, enquiry summary, and New / Contacted / Closed statuses
- Business profile, services, hours, pricing guidance, and FAQs
- Server-side SQLite storage shared by all browsers accessing the same server
- Vapi function-tool endpoint for `get_business_info`, `create_lead`, and `create_ticket`
- Automatic refresh of tickets and leads every five seconds while the page is visible
- Automatic import of existing browser tickets, with duplicate imports ignored

The workspace starts empty. Enter your own business information and create a ticket or lead to get started.

## Run locally

Use Node.js 22.13 or newer. Node.js 24 is recommended.

```sh
git clone https://github.com/Muhammad-Zain01/support-agent.git
cd support-agent
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). SQLite creates `data/support.sqlite` automatically when the first API request arrives. No database account or environment variables are required for local use.

## Database

The application uses Node's built-in SQLite driver. Set `DATABASE_PATH` to change the file location. See `.env.example`. Database files are excluded from Git.

Tables store tickets, leads, a business profile, and completed tool-call results. Repeated Vapi requests with the same tool-call ID return the original result. Database transactions keep the saved record and its retry result consistent.

Tickets from the previous browser-storage version are imported once. The old browser data is removed only after the import succeeds. Earlier sample tickets are excluded.

## Build and run

```sh
npm run build
npm start
```

For deployment, run the Node server with a persistent writable disk and one shared SQLite file. Ephemeral serverless filesystems do not preserve this database. A hosted PostgreSQL database is a future option for that deployment model.

The dashboard and API currently allow access without authentication, as requested for this development version. Anyone who can reach the server can read or change its records. Use development data when connecting a public test tunnel.

## API

| Endpoint | Methods | Purpose |
| --- | --- | --- |
| `/api/tickets` | GET, POST | List and create tickets |
| `/api/tickets/:id` | PATCH | Edit ticket fields or status |
| `/api/leads` | GET, POST | List and create leads |
| `/api/leads/:id` | PATCH | Edit lead fields or status |
| `/api/business` | GET, PUT | Read or replace business information |
| `/api/vapi/tools` | POST | Handle Vapi function calls |

Record creation requires either an email address or a phone number. Ticket creation also requires `title`, `customer`, and `description`. Lead creation requires `name`, `interest`, and `summary`. Status and ticket priority have defaults.

## Connect Vapi

Use the three function configurations in [docs/vapi-tools.json](docs/vapi-tools.json). Replace each `server.url` with your public HTTPS origin followed by `/api/vapi/tools`. This can be the URL of a temporary tunnel to port 3000 during development.

Create those tools in Vapi and attach them to your assistant. Populate Business Information in this dashboard before testing business questions. The assistant itself and the live voice connection are configured in Vapi.

Suggested instructions for your assistant:

> Use get_business_info before answering questions about the business. Use only the information returned. If information is missing, explain that a person can follow up. For a sales enquiry, ask for the caller's name, email or phone number, service interest, and requirements. Confirm they want a follow-up, then call create_lead. For a support problem, collect their name, contact details, subject, and issue, then call create_ticket. Confirm success only after the tool returns a saved record. If the tool reports an error, explain that the request has not been confirmed.

The endpoint expects Vapi's live `message.type = "tool-calls"` envelope with `toolCallList`. It handles object or JSON-string arguments and returns a string result per tool-call ID. For manual tests, send the full envelope below. The Vapi dashboard tool test panel can send a different raw-arguments body, so use a real test call for the final integration check.

```sh
curl http://localhost:3000/api/vapi/tools \
  -H 'Content-Type: application/json' \
  -d '{"message":{"type":"tool-calls","toolCallList":[{"id":"business-check-1","function":{"name":"get_business_info","arguments":{}}}]}}'
```

See [Vapi function-tool documentation](https://docs.vapi.ai/tools/custom-tools) for the request and response formats.
