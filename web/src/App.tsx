import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useEngineStatus } from "@/engine/client";
import { DashboardPage } from "@/pages/dashboard-page";
import { CIPage } from "@/pages/ci-page";
import { FAQPage } from "@/pages/faq-page";

// Hash routes, so the static build works on any host without rewrites.
const PAGES = {
  "#/": {
    nav: "Dashboard",
    title: "AI Bill of Materials Generator",
    intro:
      "Generate, check, validate, merge and scan CycloneDX AIBOMs for Hugging Face models with aibomgen-cli, compiled to WebAssembly. Everything runs in your browser: your files never leave your machine.",
  },
  "#/ci": {
    nav: "CLI/CI",
    title: "Run it from the CLI or in CI",
    intro: "The same aibomgen-cli, on your machine or on every build with the GitHub Action.",
  },
  "#/faq": {
    nav: "FAQ",
    title: "Frequently asked questions",
    intro: "What an AIBOM is, how it supports the Cyber Resilience Act and the AI Act, and how aibomgen-cli compares.",
  },
} as const;
type Route = keyof typeof PAGES;

const routeOf = (hash: string): Route => (hash in PAGES ? (hash as Route) : "#/");

export function App() {
  const engine = useEngineStatus();
  const [route, setRoute] = useState(() => routeOf(location.hash));
  useEffect(() => {
    const onHash = () => {
      setRoute(routeOf(location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const page = PAGES[route];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 bg-primary text-primary-foreground shadow-md">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
          <img src="./cracy-blue-bg.png" alt="CRACy, CRA made easY" width={140} height={48} className="h-10 w-auto object-contain" />
          <Separator orientation="vertical" className="hidden h-8 bg-primary-foreground/20 sm:block" />
          <p className="hidden text-lg font-semibold tracking-tight sm:block">AIBoMGen</p>

          <nav aria-label="Main" className="flex items-center gap-4 sm:ml-6">
            {(Object.keys(PAGES) as Route[]).map((r) => (
              <a
                key={r}
                href={r}
                aria-current={r === route ? "page" : undefined}
                className="border-b-2 border-transparent py-1 text-sm font-medium text-primary-foreground/70 outline-none transition-colors hover:text-primary-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=page]:border-ring aria-[current=page]:text-primary-foreground"
              >
                {PAGES[r].nav}
              </a>
            ))}
          </nav>

          <div className="ml-auto text-xs">
            {engine.state === "loading" ? (
              <Badge variant="outline" className="gap-1 border-primary-foreground/30 text-primary-foreground/70">
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> Loading engine
              </Badge>
            ) : engine.state === "ready" ? (
              <Badge
                variant="outline"
                className="gap-1 border-ring text-ring"
                title={`aibomgen-cli ${engine.info.aibomgen_version}, compiled with ${engine.info.go_version} to WebAssembly`}
              >
                <CheckCircle2 className="h-3 w-3" aria-hidden /> aibomgen-cli {engine.info.aibomgen_version}
              </Badge>
            ) : (
              <Badge variant="destructive" className="gap-1" title={engine.error}>
                <XCircle className="h-3 w-3" aria-hidden /> Engine failed to load
              </Badge>
            )}
          </div>
        </div>
      </header>

      <div className="bg-linear-135 from-primary via-hero-mid via-60% to-hero-end text-primary-foreground">
        <div className="mx-auto max-w-4xl px-4 pb-8 pt-6">
          <h1 className="text-3xl font-bold tracking-tight">{page.title}</h1>
          <p className="mt-2 text-sm text-primary-foreground/70">{page.intro}</p>
        </div>
      </div>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        {/* The dashboard stays mounted so results and settings survive a visit to another page. */}
        <div hidden={route !== "#/"}>
          <DashboardPage />
        </div>
        {route === "#/ci" && <CIPage />}
        {route === "#/faq" && <FAQPage />}
      </main>

      <footer className="border-t bg-background">
        <div className="mx-auto max-w-4xl space-y-4 px-4 py-6 text-center text-xs text-muted-foreground">
          <p className="mx-auto max-w-prose">
            This project is part of the CRACY initiative, co-funded by the European Union&rsquo;s Digital Europe
            Programme under grant agreement No 101190492.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-8">
            <img src="./eccc-logo.png" alt="European Cybersecurity Competence Centre" width={160} height={60} className="h-12 w-auto object-contain" />
            <img src="./eu_co_funded_en.jpg" alt="Co-funded by the European Union" width={180} height={60} className="h-12 w-auto object-contain" />
            <img src="./cracy-blue-bg.png" alt="CRACy, cra-cy.eu" width={120} height={48} className="h-10 w-auto object-contain" />
          </div>
          <p>&copy; {new Date().getFullYear()} IDLab - imec, Ghent University. Dashboard v{import.meta.env.APP_VERSION}.</p>
        </div>
      </footer>
    </div>
  );
}
