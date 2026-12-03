import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Feedback } from "./Feedback";
import { submitFeedback } from "@/lib/feedback";

vi.mock("@/lib/feedback", () => ({ submitFeedback: vi.fn() }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it("sends a rating immediately, then a separate optional comment without sending query inputs", async () => {
  window.history.replaceState({}, "", "/finance/loan-emi?principal=12345");
  vi.mocked(submitFeedback).mockResolvedValue(undefined);
  render(<Feedback calculator="Loan EMI" />);
  fireEvent.click(screen.getByRole("button", { name: /^Helpful$/ }));
  await waitFor(() => expect(submitFeedback).toHaveBeenCalledWith("Loan EMI · /finance/loan-emi", "up", ""));
  const textbox = await screen.findByRole("textbox");
  fireEvent.change(textbox, { target: { value: "More options please" } });
  fireEvent.click(screen.getByRole("button", { name: "Send comment" }));
  await waitFor(() => expect(submitFeedback).toHaveBeenCalledWith("Loan EMI · /finance/loan-emi", "up", "[Follow-up comment] More options please"));
  expect(submitFeedback).toHaveBeenCalledTimes(2);
});

it("allows retrying a failed rating", async () => {
  vi.mocked(submitFeedback).mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(undefined);
  render(<Feedback calculator="GST" />);
  const button = screen.getByRole("button", { name: "Not helpful" });
  fireEvent.click(button);
  await waitFor(() => expect(button).not.toBeDisabled());
  fireEvent.click(button);
  await screen.findByRole("textbox");
  expect(submitFeedback).toHaveBeenCalledTimes(2);
});

it("shows thanks immediately and offers retry when the send fails", async () => {
  vi.mocked(submitFeedback).mockRejectedValueOnce(new Error("offline"));
  render(<Feedback calculator="Loan EMI" />);
  fireEvent.click(screen.getByRole("button", { name: /^Helpful$/ }));
  await screen.findByText("Thanks for your feedback!");
  await screen.findByText("Could not send. Please try again.");
  const button = screen.getByRole("button", { name: /^Helpful$/ });
  expect(button).not.toBeDisabled();
  expect(button).toHaveAttribute("aria-pressed", "true");
});