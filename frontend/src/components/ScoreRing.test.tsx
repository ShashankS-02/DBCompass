import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ScoreRing from "./ScoreRing";

describe("ScoreRing", () => {
  it("labels the score for assistive technology", () => {
    render(<ScoreRing score={92.7} label="fit score" />);
    expect(screen.getByRole("img", { name: "fit score 92.7 out of 100" })).toBeInTheDocument();
  });
});
