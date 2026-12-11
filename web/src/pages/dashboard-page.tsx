import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GeneratePanel } from "@/components/panels/generate-panel";
import { CompletenessPanel } from "@/components/panels/completeness-panel";
import { ValidatePanel } from "@/components/panels/validate-panel";
import { MergeAibomsPanel } from "@/components/panels/merge-aiboms-panel";
import { VulnScanPanel } from "@/components/panels/vuln-scan-panel";
import { useHFOptions } from "@/hooks/use-hf-options";
import type { BOMFile } from "@/lib/types";

export function DashboardPage() {
  // One set of HF settings, shared by the Generate and Vulnerability Scan tabs.
  const hf = useHFOptions();
  const [tab, setTab] = useState("generate");
  // A BOM sent from one tool to another (e.g. Generate to Validate): the target panel loads it as its file.
  const [handoff, setHandoff] = useState<{ tab: string; file: File } | null>(null);
  const send = (to: string, file: File) => {
    // A fresh File each time, so the target panel takes it even if it was sent before.
    setHandoff({ tab: to, file: new File([file], file.name, { lastModified: file.lastModified }) });
    setTab(to);
  };
  const sendBOM = (to: string, bom: BOMFile) => send(to, new File([bom.content], bom.name));
  const incoming = (t: string) => (handoff?.tab === t ? handoff.file : undefined);

  const tools = [
    {
      value: "generate",
      tab: "Generate",
      title: "Generate AIBOMs",
      command: "generate",
      description: "Fetch metadata from the Hugging Face Hub for one or more model IDs and produce a CycloneDX AIBOM per model.",
      panel: <GeneratePanel hf={hf} onSend={sendBOM} />,
    },
    {
      value: "completeness",
      tab: "Completeness",
      title: "Completeness assessment",
      command: "completeness",
      description:
        "See how many of the fields aibomgen-cli checks are filled in a CycloneDX AIBOM, and which required and optional fields are missing, for the model and each dataset.",
      panel: <CompletenessPanel incoming={incoming("completeness")} />,
    },
    {
      value: "validate",
      tab: "Validate",
      title: "BOM validation",
      command: "validate",
      description:
        "Check a CycloneDX AIBOM against the schema and aibomgen-cli's rules, with optional strict mode and a minimum completeness score: the same pass or fail a CI step would give.",
      panel: <ValidatePanel incoming={incoming("validate")} onOpenCompleteness={(f) => send("completeness", f)} />,
    },
    {
      value: "merge-aiboms",
      tab: "Merge AIBOMs + SBOM",
      title: "Merge AIBOMs into an SBOM",
      command: "merge",
      description: "Add the model and dataset components of one or more AIBOMs to an existing software BOM.",
      panel: <MergeAibomsPanel incoming={incoming("merge-aiboms")} />,
    },
    {
      value: "vuln-scan",
      tab: "Vulnerability scan",
      title: "Vulnerability scan",
      command: "vuln-scan",
      description:
        "Fetch per-file security scan results from the Hugging Face Hub (Cisco ClamAV, ProtectAI, Hugging Face pickle scanner, VirusTotal, JFrog Research) for every model and dataset in an AIBOM, and optionally write them into the BOM as CycloneDX vulnerabilities.",
      panel: <VulnScanPanel hf={hf} incoming={incoming("vuln-scan")} />,
    },
  ];

  return (
    <Tabs value={tab} onValueChange={setTab} className="space-y-4">
      <TabsList className="h-auto w-full flex-wrap gap-1 group-data-[orientation=horizontal]/tabs:h-auto sm:w-fit">
        {tools.map(({ value, tab }, i) => (
          <TabsTrigger key={value} value={value}>
            {/* Step numbers show the usual order: generate, check, validate, merge, scan. */}
            <span className="text-xs tabular-nums text-muted-foreground" aria-hidden>{i + 1}</span>
            {tab}
          </TabsTrigger>
        ))}
      </TabsList>

      {tools.map((t) => (
        <TabsContent key={t.value} value={t.value}>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg tracking-tight">{t.title}</CardTitle>
              <CardDescription className="space-y-1">
                <p>{t.description}</p>
                <p className="font-mono text-xs">aibomgen-cli {t.command}</p>
              </CardDescription>
            </CardHeader>
            <CardContent>{t.panel}</CardContent>
          </Card>
        </TabsContent>
      ))}
    </Tabs>
  );
}
