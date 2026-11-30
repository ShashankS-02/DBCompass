import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "../lib/theme";
import CommandPalette from "./CommandPalette";

const SAMPLES = [
  {
    id: "iot",
    title: "IoT telemetry pipeline",
    tagline: "Sensor data",
    icon: "signal",
    tags: [],
    migrating: false,
    answers: {},
    priorities: {},
  },
];

function renderPalette(onClose = vi.fn()) {
  render(
    <ThemeProvider>
      <MemoryRouter>
        <CommandPalette open onClose={onClose} />
      </MemoryRouter>
    </ThemeProvider>,
  );
  return onClose;
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(SAMPLES), { status: 200 })));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("CommandPalette", () => {
  it("lists pages and the samples from the API", async () => {
    renderPalette();
    expect(screen.getByText("Explore the catalog")).toBeInTheDocument();
    expect(await screen.findByText("IoT telemetry pipeline")).toBeInTheDocument();
  });

  it("filters as you type", async () => {
    renderPalette();
    await userEvent.type(screen.getByLabelText("Search commands"), "migration");
    expect(screen.getByText("Plan a migration")).toBeInTheDocument();
    expect(screen.queryByText("Explore the catalog")).not.toBeInTheDocument();
  });

  it("closes on Escape", async () => {
    const onClose = renderPalette();
    await userEvent.type(screen.getByLabelText("Search commands"), "{Escape}");
    expect(onClose).toHaveBeenCalled();
  });
});
