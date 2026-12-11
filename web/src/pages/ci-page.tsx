import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CliCommand } from "@/components/cli-command";
import { DataTable } from "@/components/data-table";
import { ExternalLinkText } from "@/components/external-link";
import { Section } from "@/components/section";
import { generateCmd, mergeCmd, validateCmd } from "@/lib/cli";
import { DEFAULT_OUTPUT } from "@/lib/output";

const AIBOM = "dist/gpt2.aibom.cdx.json";

// From the aibomgen-cli README (Installation), shortened; keep VERSION in step with the engine.
const INSTALL = [
  {
    value: "go",
    tab: "go install",
    label: "Needs Go; installs into $HOME/go/bin",
    command: "go install github.com/idlab-discover/aibomgen-cli@latest",
  },
  {
    value: "release",
    tab: "Release archive",
    label: "Linux amd64 shown; pick the archive for your platform on the releases page",
    command: `curl -L https://github.com/idlab-discover/aibomgen-cli/releases/download/v0.3.0/aibomgen-cli_0.3.0_linux_amd64.tar.gz | tar -xz aibomgen-cli
sudo mv aibomgen-cli /usr/local/bin/`,
  },
  {
    value: "source",
    tab: "From source",
    label: "Needs Go",
    command: `git clone https://github.com/idlab-discover/aibomgen-cli
cd aibomgen-cli && go build -o aibomgen-cli .`,
  },
];

const COMMANDS: [string, string, boolean][] = [
  ["generate", "Generate an AIBOM from Hugging Face model IDs", true],
  ["scan", "Scan a source directory for AI imports and generate an AIBOM per model it finds", false],
  ["completeness", "Compute the completeness score of an AIBOM", true],
  ["validate", "Validate an AIBOM, optionally strict and with a minimum score", true],
  ["merge", "Merge one or more AIBOMs into an existing SBOM", true],
  ["vuln-scan", "Scan an AIBOM's models and datasets for security findings", true],
  ["enrich", "Fill missing fields of an existing AIBOM interactively", false],
];

// The step snippets come verbatim from the CRA-tools/aibomgen-cli-action README; only the job around them is added.
const WORKFLOW = `name: AIBOM
on: [push]

jobs:
  aibom:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - id: scan
        uses: CRA-tools/aibomgen-cli-action@v1
        with:
          command: scan
          scan-input: .
          hf-token: \${{ secrets.HF_TOKEN }} # optional, for gated models and higher rate limits

      - uses: CRA-tools/aibomgen-cli-action@v1
        with:
          command: validate
          validate-input: \${{ steps.scan.outputs.written-files }}
          validate-strict: "true"
          validate-fail-severity: high
          validate-min-score: "0.5"

      # sbom.cdx.json comes from your SBOM tool in an earlier step
      - uses: CRA-tools/aibomgen-cli-action@v1
        with:
          command: merge
          merge-aibom-files: \${{ steps.scan.outputs.written-files }}
          merge-sbom-file: sbom.cdx.json
          merge-output-file: dist/merged.cdx.json`;

const GENERATE_STEP = `- uses: CRA-tools/aibomgen-cli-action@v1
  with:
    command: generate
    generate-model-ids: |
      google-bert/bert-base-uncased
      gpt2
    format: json`;

export function CIPage() {
  return (
    <div className="space-y-10">
      <Section
        id="install"
        title="Install the CLI"
        intro={
          <p>
            Every tool on the dashboard is aibomgen-cli compiled to WebAssembly, and every result shows the matching
            command. Install the same binary to run it locally or in any CI system.
          </p>
        }
      >
        <Tabs defaultValue="go" className="space-y-2">
          <TabsList>
            {INSTALL.map((m) => (
              <TabsTrigger key={m.value} value={m.value}>{m.tab}</TabsTrigger>
            ))}
          </TabsList>
          {INSTALL.map((m) => (
            <TabsContent key={m.value} value={m.value}>
              <CliCommand label={m.label} command={m.command} />
            </TabsContent>
          ))}
        </Tabs>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <ExternalLinkText href="https://github.com/idlab-discover/aibomgen-cli">aibomgen-cli on GitHub</ExternalLinkText>
          <ExternalLinkText href="https://github.com/idlab-discover/aibomgen-cli/releases">Releases</ExternalLinkText>
        </div>
      </Section>

      <Section id="commands" title="Commands">
        <DataTable
          caption="aibomgen-cli commands"
          head={["Command", "What it does", "On the dashboard"]}
          rows={COMMANDS.map(([cmd, what, web]) => [
            <code className="font-mono text-xs text-foreground">{cmd}</code>,
            what,
            web ? "Yes" : "CLI only",
          ])}
        />
      </Section>

      <Section
        id="pipeline"
        title="A typical pipeline"
        intro={
          <p>
            Generate the AIBOM, fail the build when it is not good enough, then merge it into the SBOM you already
            produce. <code className="font-mono text-xs">validate</code> exits with code 2 when the BOM is invalid, so
            the step fails the job.
          </p>
        }
      >
        <CliCommand label="1. Generate (writes dist/gpt2.aibom.cdx.json)" command={generateCmd(["gpt2"], true, DEFAULT_OUTPUT, {})} />
        <CliCommand label="2. Validate" command={validateCmd(AIBOM, true, "high", 50)} />
        <CliCommand label="3. Merge into your SBOM" command={mergeCmd("sbom.cdx.json", [AIBOM], true, DEFAULT_OUTPUT)} />
      </Section>

      <Section
        id="action"
        title="GitHub Actions"
        intro={
          <>
            <p>
              The aibomgen-cli Action installs the CLI and runs one command per step. Produced files are uploaded as a
              workflow artifact, and attached to the release on release events.
            </p>
            <p>
              Add <code className="font-mono text-xs">HF_TOKEN</code> as a repository secret for private or gated models.
              The Action masks it in logs.
            </p>
          </>
        }
      >
        <CliCommand label="Generate from explicit model IDs" command={GENERATE_STEP} />
        <CliCommand label=".github/workflows/aibom.yml: scan, validate and merge" command={WORKFLOW} />
        <ExternalLinkText href="https://github.com/CRA-tools/aibomgen-cli-action">aibomgen-cli Action on GitHub</ExternalLinkText>
      </Section>
    </div>
  );
}
