import Link from "next/link";
import { AppTop } from "@/components/app-shell";

export default function NotFound() {
  return (
    <div className="as">
      <a className="as-skip" href="#main">Skip to the content</a>
      <AppTop name="Model Bench" tagline="Compare AI responses" />
      <main className="as-page" id="main" tabIndex={-1}>
        <h1>Page not found</h1>
        <p><Link className="mb-back" href="/">Back to Model Bench</Link></p>
      </main>
    </div>
  );
}
