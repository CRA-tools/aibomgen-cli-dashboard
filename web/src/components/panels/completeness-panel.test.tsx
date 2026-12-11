import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { CompletenessPanel } from "./completeness-panel";

const completeness = vi.hoisted(() => vi.fn());
vi.mock("@/engine/client", () => ({ engine: { completeness } }));

const bom = () => new File(['{"bomFormat":"CycloneDX"}'], "model.cdx.json");

test("checks a file and shows the score, missing fields and CLI command", async () => {
  completeness.mockResolvedValue({
    model_id: "org/model",
    score: 0.5,
    passed: 1,
    total: 2,
    missing_required: ["BOM.metadata.component.modelCard.considerations.useCases"],
    missing_optional: [],
    dataset_results: {},
  });
  render(<CompletenessPanel incoming={bom()} />);

  await userEvent.click(screen.getByRole("button", { name: "Check completeness" }));

  expect(completeness).toHaveBeenCalledWith('{"bomFormat":"CycloneDX"}');
  expect(await screen.findByText("org/model")).toBeInTheDocument();
  expect(screen.getByText(/Completeness 50%\. 1 required and 0 optional fields missing\./)).toBeInTheDocument();
  expect(screen.getByText("Use cases")).toBeInTheDocument();
  expect(screen.getByText("aibomgen-cli completeness model.cdx.json")).toBeInTheDocument();

  await userEvent.click(screen.getByRole("checkbox", { name: "Show BOM field paths" }));
  expect(screen.getByText("BOM.metadata.component.modelCard.considerations.useCases")).toBeInTheDocument();
});

test("shows the engine error", async () => {
  completeness.mockRejectedValue(new Error("not a CycloneDX BOM"));
  render(<CompletenessPanel incoming={bom()} />);
  await userEvent.click(screen.getByRole("button", { name: "Check completeness" }));
  expect(await screen.findByText(/not a CycloneDX BOM/)).toBeInTheDocument();
});

test("asks for a file before it can run", () => {
  render(<CompletenessPanel />);
  expect(screen.getByRole("button", { name: "Check completeness" })).toBeDisabled();
  expect(screen.getByText(/Choose an AIBOM file/)).toBeInTheDocument();
});
