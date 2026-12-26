import StoreShell from "@/app/components/StoreShell";
import { pageMeta } from "@/lib/page-meta";
import TrackForm from "./TrackForm";

export const metadata = pageMeta({
  title: "Track your order",
  description: "Check where your Raanae order is with your order number or the mobile number you ordered with.",
  path: "/pages/track",
});

export default function TrackPage() {
  return (
    <StoreShell>
      <section className="hero">
        <div className="wrap split top">
          <div className="stack">
            <h1 className="title">Track <em className="turn">your order.</em></h1>
            <p className="prose">Use the order number from your confirmation email, or the mobile number you ordered with.</p>
          </div>
          <TrackForm />
        </div>
      </section>
    </StoreShell>
  );
}
