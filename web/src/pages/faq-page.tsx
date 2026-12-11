import { DataTable } from "@/components/data-table";
import { Disclosure } from "@/components/disclosure";
import { ExternalLinkText } from "@/components/external-link";
import { Section } from "@/components/section";

const EVAL_RECORD = "https://zenodo.org/records/23602100";
const EVAL_REPO = "https://github.com/idlab-discover/aibom-cdx-eval";

// eval-003 report (2026-10-23), model-ID runs on the 100 most-downloaded Hugging Face models, 10 repeats per tool.
// Columns: tool, repository, median seconds per model, AI-relevant CycloneDX 1.6 fields filled (%), schema-valid BOMs (%).
const RESULTS: [string, string, string, string, string][] = [
  ["aibomgen-cli 0.3.0", "https://github.com/idlab-discover/aibomgen-cli", "0.57", "8.7", "100"],
  ["cdxgen 12.8.5", "https://github.com/cdxgen/cdxgen", "1.34", "7.1", "100"],
  ["OWASP aibom-generator 1.0.2", "https://github.com/GenAI-Security-Project/aibom-generator", "4.57", "5.2", "95"],
  ["HTS AiBOM 0.2.0", "https://github.com/Hts-Public-Fork/aibom", "0.32", "3.8", "100"],
  ["ALOHA", "https://github.com/MSR4SBOM/ALOHA", "1.43", "3.8", "63"],
  ["lab700xorg-aisbom 1.6.0", "https://github.com/Lab700xOrg/aisbom", "7.67", "1.9", "100"],
];

/** Answer body: same rhythm and size for every entry. */
function Answer({ children }: { children: React.ReactNode }) {
  return <div className="space-y-2 text-sm text-muted-foreground">{children}</div>;
}

export function FAQPage() {
  return (
    <div className="space-y-10">
      <Section
        id="gap"
        title="Why SBOMs are not enough for AI"
        intro={
          <>
            <p>
              SBOM tools such as Syft and Trivy list the packages and libraries an application depends on. They do not
              describe the model weights it loads, the datasets those weights were trained on, the model card, or the
              licence of the weights. An application that ships an AI model therefore ships with an SBOM that is blind to
              its most opaque component.
            </p>
            <p>
              An AIBOM closes that gap, and merging it into the SBOM gives one inventory for the whole product.
            </p>
          </>
        }
      />

      <Section id="questions" title="Questions" intro={<p>The regulatory answers summarise the texts; they are not legal advice.</p>}>
        <div className="space-y-2">
          <Disclosure title="What is an AIBOM?">
            <Answer>
              <p>
                An AI Bill of Materials is a Software Bill of Materials extended with AI-specific metadata: the models, the
                datasets, how a model was trained and evaluated, its intended use and limitations, and its licensing.
              </p>
              <p>
                aibomgen-cli writes AIBOMs in CycloneDX, the same machine-readable format existing SBOM tooling,
                vulnerability scanners and procurement workflows already accept. It fills the fields from public metadata on
                the Hugging Face Hub (model card, API data, dataset references, security scans). You review and complete
                the result.
              </p>
            </Answer>
          </Disclosure>

          <Disclosure title="How does an AIBOM help with the Cyber Resilience Act?">
            <Answer>
              <p>
                The Cyber Resilience Act (Regulation (EU) 2024/2847) requires manufacturers of products with digital
                elements to identify and document the components of their product, including by drawing up a software
                bill of materials in a commonly used, machine-readable format (Annex I, Part II, point 1). Market
                surveillance authorities can ask for it (Article 13(25)).
              </p>
              <p>
                When a product includes an AI model, that model and its datasets are components too. Merging an AIBOM into
                your SBOM documents them in the same CycloneDX file, and vuln-scan records known security findings for
                them. Reporting obligations apply from 11 September 2026, the regulation as a whole from 11 December 2027
                (Article 71).
              </p>
            </Answer>
          </Disclosure>

          <Disclosure title="How does an AIBOM help with the AI Act?">
            <Answer>
              <p>
                The AI Act (Regulation (EU) 2024/1689) asks providers of high-risk AI systems for technical documentation
                that describes, where relevant, the training data sets used, their provenance, scope and main
                characteristics (Annex IV, point 2(d)). Providers of general-purpose AI models must document the model and
                its training and testing process, give information to the providers who build on it, and publish a summary
                of the training content (Article 53(1)), since 2 August 2025.
              </p>
              <p>
                An AIBOM does not make a system compliant on its own. It gives you a structured, versionable record of the
                models and datasets you use, filled from the information their publishers already provide, to build that
                documentation on.
              </p>
            </Answer>
          </Disclosure>

          <Disclosure title="What does the completeness score measure?">
            <Answer>
              <p>
                The share of the fields aibomgen-cli checks that are filled in, for the model and for each dataset.
                Required fields are the minimum it expects: strict validation fails without them. Optional fields add
                detail.
              </p>
              <p>
                The score measures presence, not correctness, and it is not a compliance verdict. A low score usually
                means the model card on the Hub is sparse; enrich the BOM with what you know.
              </p>
            </Answer>
          </Disclosure>

          <Disclosure title="Do my files leave my machine?">
            <Answer>
              <p>
                No. The dashboard runs aibomgen-cli as WebAssembly in your browser. BOM files you open are read locally.
                The only network requests go from your browser to the Hugging Face endpoint, to fetch model metadata and
                security scans. Your Hugging Face token is only sent there.
              </p>
            </Answer>
          </Disclosure>

          <Disclosure title="How does aibomgen-cli compare to other AIBOM generators?">
            <div className="space-y-4">
              <Answer>
                <p>
                  We benchmarked nine open-source AIBOM generators on the 100 most-downloaded Hugging Face models and on
                  16 synthetic source-code targets. The table shows the tools that take a model ID.
                </p>
                <p>
                  AI fields filled is the share of all AI-relevant fields in the CycloneDX 1.6 schema that a tool fills
                  in. The benchmark measures it the same way for every tool; it is not the completeness score
                  aibomgen-cli reports, which only counts the fields aibomgen-cli checks.
                </p>
              </Answer>
              <DataTable
                caption="AIBOM generators on 100 Hugging Face models"
                head={["Tool", "Median time per model (s)", "AI fields filled (%)", "Schema-valid BOMs (%)"]}
                numeric={[1, 2, 3]}
                emphasize={0}
                rows={RESULTS.map(([tool, url, time, ai, valid]) => [
                  <ExternalLinkText href={url}>{tool}</ExternalLinkText>,
                  time,
                  ai,
                  valid,
                ])}
              />
              <Answer>
                <p className="font-medium text-foreground">Where aibomgen-cli leads</p>
                <ul className="list-disc space-y-1 pl-5">
                  <li>It fills the largest share of AI-relevant fields, ahead of cdxgen (8.7% against 7.1%).</li>
                  <li>Every BOM it wrote is valid against the CycloneDX 1.6 schema.</li>
                  <li>The second fastest, at 0.57 s per model.</li>
                  <li>
                    In source scans, the best F1 for finding models (0.71) with no false positives (precision 1.0).
                  </li>
                  <li>Validation, completeness, merging and vulnerability scanning in the same tool.</li>
                </ul>
                <p className="font-medium text-foreground">Where it falls short</p>
                <ul className="list-disc space-y-1 pl-5">
                  <li>Counting every CycloneDX field, not only the AI-relevant ones, cdxgen fills more (2.7% against 2.1%).</li>
                  <li>HTS AiBOM is faster (0.32 s), though it fills fewer AI fields.</li>
                  <li>
                    Source scans find 55% of the models present, and the lead over cdxgen there is not statistically
                    significant. For 4 of the 16 targets it wrote no BOM.
                  </li>
                  <li>It reads metadata from the Hugging Face Hub only.</li>
                </ul>
                <p className="font-medium text-foreground">Why every tool fills so few AI fields</p>
                <p>
                  The CycloneDX model card can describe far more than any public source states: quantitative performance
                  metrics, fairness and ethical assessments, energy use, environmental impact, and detailed dataset
                  governance, classification and sensitive-data information. A generator can only fill what the model
                  publisher wrote down, and most Hugging Face model cards cover a name, a licence, a task, a few datasets
                  and a free-text description. So even the best result in the table is under 9%.
                </p>
                <p>
                  The rest is knowledge only you have: how you evaluated the model and how you use it. Generate the AIBOM,
                  then complete it with <code className="font-mono text-xs">aibomgen-cli enrich</code>. The percentages
                  count filled fields; they do not check whether the content is right.
                </p>
              </Answer>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                <ExternalLinkText href={EVAL_RECORD}>Results on Zenodo</ExternalLinkText>
                <ExternalLinkText href={EVAL_REPO}>Evaluation framework on GitHub</ExternalLinkText>
              </div>
            </div>
          </Disclosure>
        </div>
      </Section>
    </div>
  );
}
