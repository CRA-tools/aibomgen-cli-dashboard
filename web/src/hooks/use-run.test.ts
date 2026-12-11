import { act, renderHook } from "@testing-library/react";
import { expect, test } from "vitest";
import { useRun } from "./use-run";

test("keeps the result and says when it is stale", async () => {
  const { result } = renderHook(() => useRun<number>());
  await act(() => result.current.run(async () => 42, "file-a"));
  expect(result.current.data).toBe(42);
  expect(result.current.error).toBeNull();
  expect(result.current.isPending).toBe(false);
  expect(result.current.stale("file-a")).toBe(false);
  expect(result.current.stale("file-b")).toBe(true);
});

test("turns a thrown error into a message and clears the old result", async () => {
  const { result } = renderHook(() => useRun<number>());
  await act(() => result.current.run(async () => 1));
  let out: number | undefined = 0;
  await act(async () => {
    out = await result.current.run(async () => {
      throw new Error("boom");
    });
  });
  expect(out).toBeUndefined();
  expect(result.current.data).toBeNull();
  expect(result.current.error).toBe("boom");
});
