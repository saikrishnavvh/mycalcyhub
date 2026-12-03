import { afterEach, expect, it, vi } from "vitest";
import { submitFeedback } from "./feedback";
import { config } from "@/config";

afterEach(() => vi.restoreAllMocks());

it("dispatches a one-click rating without a comment to Google Apps Script", async () => {
  const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response());
  await submitFeedback("Loan EMI · /finance/loan-emi", "up");
  expect(fetchMock).toHaveBeenCalledWith(config.feedbackUrl, expect.objectContaining({
    method: "POST", mode: "no-cors", credentials: "omit",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ page: "Loan EMI · /finance/loan-emi", rating: "up", comment: "" }),
  }));
});

it("includes the visitor's optional comment", async () => {
  const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response());
  await submitFeedback("GST · /finance/gst", "down", "Please add a rate option");
  expect(fetchMock).toHaveBeenCalledWith(config.feedbackUrl, expect.objectContaining({
    body: JSON.stringify({ page: "GST · /finance/gst", rating: "down", comment: "Please add a rate option" }),
  }));
});

it("propagates network failure so the visitor can retry", async () => {
  vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
  await expect(submitFeedback("GST", "up")).rejects.toThrow("offline");
});