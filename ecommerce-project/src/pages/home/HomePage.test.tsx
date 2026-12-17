import { it, expect, describe, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import type { LoadCart } from "../../types";
import { makeProduct } from "../../test/builders";
import { mockGet } from "../../test/mockAxios";
import { HomePage } from "./HomePage";

vi.mock("axios");

describe("HomePage component", () => {
  let loadCart: LoadCart;

  beforeEach(() => {
    loadCart = vi.fn();

    mockGet({
      "/api/products": [
        makeProduct(),
        makeProduct({
          id: "15b6fc6f-327a-4ec4-896f-486349e85a3d",
          image: "images/products/intermediate-composite-basketball.jpg",
          name: "Intermediate Size Basketball",
          rating: { stars: 4, count: 127 },
          priceCents: 2095,
          keywords: ["sports", "basketballs"],
        }),
      ],
    });
  });

  it("displays the products correct", async () => {
    render(
      <MemoryRouter>
        <HomePage cart={[]} loadCart={loadCart} />
      </MemoryRouter>,
    );
    const productContainers = await screen.findAllByTestId("product-container");
    expect(productContainers.length).toBe(2);

    expect(
      within(productContainers[0]).getByText(
        "Black and Gray Athletic Cotton Socks - 6 Pairs",
      ),
    ).toBeInTheDocument();

    expect(
      within(productContainers[1]).getByText(
        "Intermediate Size Basketball",
      ),
    ).toBeInTheDocument();
  });
});
