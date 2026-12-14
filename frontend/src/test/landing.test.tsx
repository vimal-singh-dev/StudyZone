import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import LandingPage from "../app/page";

describe("LandingPage", () => {
  it("renders StudyZone heading and navigation", () => {
    render(<LandingPage />);
    expect(screen.getByText("StudyZone")).toBeInTheDocument();
    expect(
      screen.getByText(/Visual seat management, shift scheduling, and fee operations/i)
    ).toBeInTheDocument();
  });
});
