export const HELP_ARTICLES = [
  {
    id: "sign-in",
    title: "Sign in and demo access",
    tags: ["login", "password", "demo", "account", "sign in"],
    body: "Sign in with your team email and password. The local demo account is maya@northwindlabs.com with password ori-demo-14; the other seeded demo users use the same password. A deployed workspace should use its own accounts and credentials.",
  },
  {
    id: "invite",
    title: "Accepting a team invite",
    tags: ["invite", "invitation", "join", "team", "email"],
    body: "An owner or admin can create an invite from Team. In this demo, no email is sent: copy the invite link and share it with the teammate. The link opens the accept-invite page, where they set their name and password.",
  },
  {
    id: "connectors",
    title: "Connect Drive, Notion, or Slack",
    tags: ["drive", "google", "notion", "slack", "connector", "sync", "oauth", "source"],
    body: "Open Sources and choose Connect demo to use the labeled demo corpus. Demo sync only refreshes counts for seeded documents; it does not import files from external services. To connect live, an owner or admin must configure the provider OAuth credentials, then choose Connect live. Workspace notes can also be added from Sources and become searchable immediately.",
  },
  {
    id: "ask",
    title: "Search team documents with Ask",
    tags: ["search", "ask", "document", "doc", "citation", "filter", "owner", "date"],
    body: "Open Ask and describe the document, decision, or owner you need. Ori searches the active sources and shows cited results. Use source, owner, document type, and updated-date filters to narrow the results; open a result to read its indexed content or open the original link.",
  },
  {
    id: "slack",
    title: "Use the Slack page and /ori",
    tags: ["slack", "command", "slash", "ori", "message", "mock"],
    body: "The Slack page is a local preview of the /ori experience. Type a question to get an answer with citations from the active indexed sources. It does not post to a real Slack workspace in demo mode; live Slack access needs configured OAuth credentials and connector support.",
  },
  {
    id: "pricing",
    title: "Seats, pricing, and trial",
    tags: ["pricing", "price", "seats", "cost", "annual", "monthly", "trial", "payment"],
    body: "Ori Team is priced at $12 per seat per month for 5 to 30 seats. Annual billing has a 20% discount. Plan selection in this project is a trial preview only: there is no payment provider or paid subscription checkout.",
  },
  {
    id: "roles",
    title: "Owner, admin, and member permissions",
    tags: ["role", "owner", "admin", "member", "permission", "access"],
    body: "Owners and admins can manage connectors, team members, invites, pricing selection, and workspace settings. Members can ask questions and use the shared workspace. Sensitive changes are enforced by the backend, so hiding a button is not the only access check.",
  },
  {
    id: "redaction",
    title: "How Ori handles secrets",
    tags: ["secret", "redaction", "password", "wifi", "door code", "security", "private key"],
    body: "Ori redacts common secret patterns before indexed content is stored and refuses questions that ask for sensitive credentials. Automated detection is imperfect, so keep passwords, door codes, and keys in a dedicated secrets manager rather than in workspace notes or documents.",
  },
  {
    id: "theme",
    title: "Add notes and change the theme",
    tags: ["note", "workspace", "add", "theme", "dark", "light", "sources"],
    body: "To add shared knowledge, open Sources, choose Add a note, enter a title and content, then save. Notes are stored for the current team and can be searched from Ask. Use the theme control in the navigation to switch between light and dark mode.",
  },
];

export const HELP_SUGGESTIONS = ["How do I sign in?", "Connectors", "How does Ask work?", "How do invites work?"];
