# Support Studio

A simple Next.js support ticket dashboard for building your own support workflow. Create requests, organize them on a Kanban board, and track each ticket through Open, In Progress, and Resolved.

## Included

- An empty workspace ready for your own tickets
- Ticket creation and editing with customer details, descriptions, and priorities
- Drag-and-drop Kanban board and a list view
- Search and priority filters
- Overview counts calculated from your tickets
- Responsive layout and keyboard-accessible ticket forms
- Browser-local persistence

## Run locally

Install Node.js 22 LTS or newer, then run these commands.

```sh
git clone https://github.com/Muhammad-Zain01/support-agent.git
cd support-agent
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Click **Create ticket**, enter a support request, and move it between columns. You can also open the ticket and change its status in the form.

## Build

```sh
npm run build
npm start
```

The production server uses port 3000 by default.

## Data and current scope

Tickets are stored in your browser's localStorage. Each browser has its own workspace. Clearing site data removes those tickets. Sample records from the initial preview are removed automatically while user-created tickets are retained.

This version provides the dashboard interface. Shared database storage, server-side ticket endpoints, Vapi integration, and authentication are future work. Vapi cannot create tickets in this browser-local version.

## Stack

Next.js App Router, React, TypeScript, Geist, Lucide icons, and CSS. The visual design draws on the Content Studio Next.js starter kit.

## Project structure

- `app/page.tsx` contains the dashboard and ticket interactions.
- `app/globals.css` contains the layout and visual styles.
- `lib/tickets.ts` defines the ticket model and stored-data validation.

## Build-along demo

1. Create a ticket for a customer who cannot sign in.
2. Find it using the search field.
3. Move it to In Progress on the board.
4. Open its details and mark it Resolved.
5. Refresh the page to verify that your changes were saved.
