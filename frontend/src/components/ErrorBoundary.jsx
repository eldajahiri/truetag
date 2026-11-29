import { Component } from "react";
import { AlertOctagon } from "lucide-react";

/** Nëse ndonjë komponent "plas", aplikacioni nuk bëhet faqe e bardhë. */
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Gabim në ndërfaqe:", error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-rose-100">
          <AlertOctagon className="size-7 text-rose-600" />
        </div>
        <h1 className="mt-5 text-xl font-bold">Diçka shkoi keq në këtë faqe</h1>
        <p className="mt-2 text-sm text-slate-600">Ndodhi një gabim i papritur. Të dhënat tuaja nuk janë humbur.</p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={() => this.setState({ error: null })}
            className="rounded-xl bg-ink-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-800"
          >
            Provo përsëri
          </button>
          <a href="/" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 ring-1 ring-slate-300 hover:bg-slate-50">
            Kthehu në fillim
          </a>
        </div>
      </div>
    );
  }
}