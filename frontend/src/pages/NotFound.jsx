import { Link } from "react-router-dom";
import { Empty, PageHeader } from "../ui.jsx";

export default function NotFound() {
  return (
    <>
      <PageHeader kicker="404" title="That page is not in Ori." lede="Ask, Slack, Sources, Setup, Team, and Pricing are the product." />
      <Empty
        title="Unknown route"
        body="Ori only answers from Drive, Notion, and Slack. This URL is not one of them."
        icon="search"
        action={
          <Link className="btn" to="/" style={{ marginTop: 12 }}>
            Back to Ask
          </Link>
        }
      />
    </>
  );
}
