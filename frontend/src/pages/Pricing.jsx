import { useEffect, useState } from "react";
import { get, post } from "../api.js";
import { Banner, Icon, PageHeader, Skeleton } from "../ui.jsx";

export default function Pricing({ role }) {
  const [p, setP] = useState(null);
  const [seats, setSeats] = useState(14);
  const [annual, setAnnual] = useState(false);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  async function refresh(s = seats, a = annual) {
    const data = await post("/api/pricing/quote", { seats: s, annual: a });
    setP(data);
  }

  useEffect(() => {
    get("/api/pricing")
      .then((d) => {
        setP(d);
        setSeats(d.seats);
        setAnnual(d.annual);
      })
      .catch(() => {});
  }, []);

  if (!p) return <Skeleton rows={5} />;

  // Plans may be managed independently of the client. Keep the page usable if
  // an older or partially configured plan does not define either list yet.
  const includes = Array.isArray(p.includes) ? p.includes : [];
  const excludes = Array.isArray(p.excludes) ? p.excludes : [];

  return (
    <>
      <PageHeader
        kicker="Ori Team"
        title="One plan. Hard cap 30."
        lede="$12 / user / month. Annual is $115.20 / user. No payment provider — selecting a plan stays in trial."
      />
      <div className="hero">
        <div className="panel price-card">
          <div className="kicker">
            {p.trialDays}-day trial · {p.payment}
          </div>
          <h2 className="price">
            ${annual ? p.pricePerUserYear : p.pricePerUserMonth}
            <small>{annual ? " / user / year" : " / user / month"}</small>
          </h2>
          <div className="seg" role="group" aria-label="Billing period">
            <button type="button" className={!annual ? "on" : ""} onClick={() => { setAnnual(false); refresh(seats, false); }}>
              Monthly
            </button>
            <button type="button" className={annual ? "on" : ""} onClick={() => { setAnnual(true); refresh(seats, true); }}>
              Annual · 20% off
            </button>
          </div>
          <label className="field" style={{ marginTop: 12 }}>
            Seats
            <input
              type="number"
              min={p.minSeats}
              max={p.maxSeats}
              value={seats}
              onChange={(e) => {
                const v = e.target.value;
                setSeats(v);
                refresh(v, annual);
              }}
            />
          </label>
          <p className="lede" style={{ margin: "8px 0 0" }}>
            ${p.billed} / {p.period} for {p.seats} people.
          </p>
          {(role === "owner" || role === "admin") && (
            <button
              type="button"
              className="btn"
              style={{ marginTop: 16 }}
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                try {
                  const r = await post("/api/pricing/select", { seats, annual });
                  setNote(`Saved ${r.subscription.status} plan, ${r.subscription.seats} seats. ${r.payment} payment.`);
                } finally {
                  setSaving(false);
                }
              }}
            >
              <Icon name="check" size={15} />
              {saving ? "Saving…" : "Save trial selection"}
            </button>
          )}
          {note && <Banner kind="ok">{note}</Banner>}
        </div>
        <div>
          <div className="panel">
            <h3>Included</h3>
            <ul className="plain">
              {includes.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div className="panel" style={{ marginTop: 14 }}>
            <h3>Not included</h3>
            <ul className="plain">
              {excludes.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
