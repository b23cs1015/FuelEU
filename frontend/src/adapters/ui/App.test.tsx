import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("App", () => {
  it("renders dashboard title and tabs", () => {
    render(<App />);
    expect(screen.getByText("FuelEU Maritime Compliance Dashboard")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Routes" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Compare" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Banking" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pooling" })).toBeInTheDocument();
  });
});
