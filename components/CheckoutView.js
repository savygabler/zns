"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { loadStripe } from "@stripe/stripe-js";
import { CheckoutForm, CheckoutFormProvider, useCheckoutForm } from "@stripe/react-stripe-js/checkout";
import { SHIPPING } from "@/lib/site";
import { useSite } from "./SiteProvider";

// Stripe.js always loads from js.stripe.com (never bundled), as PCI rules require.
const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = publishableKey ? loadStripe(publishableKey) : null;

// Set in Stripe Checkout Studio.
const appearance = {
  theme: "stripe",
  labels: "auto",
  inputs: "spaced",
  variables: {
    borderRadius: "4px",
    colorBackground: "#ffffff",
    colorDanger: "#df1b41",
    colorPrimary: "#0570de",
    colorSuccess: "#00c853",
    colorText: "#30313d",
    fontFamily: "default",
    fontSizeBase: "16px",
    spacingUnit: "4px",
  },
};

export default function CheckoutView() {
  const { cart, loaded } = useSite();
  const country = useSearchParams().get("country");
  const zone = SHIPPING.find((s) => s.code === country) ? country : SHIPPING[0].code;

  return (
    <section className="page narrow">
      <div className="crumb"><Link href="/">Home</Link> / Checkout</div>
      <h1>Checkout</h1>
      {!stripePromise ? (
        <p className="sub-t">Checkout isn’t connected yet: add NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY.</p>
      ) : !loaded ? (
        <p className="sub-t">Loading your cart…</p>
      ) : !cart.length ? (
        <>
          <p className="sub-t">Your cart is empty.</p>
          <Link className="co wide" href="/">Back to ZNS</Link>
        </>
      ) : (
        <Payment cart={cart} country={zone} />
      )}
    </section>
  );
}

function Payment({ cart, country }) {
  // Ask the server for a Checkout Session once, for the cart as it is when the page opens.
  const clientSecret = useMemo(
    () =>
      fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: cart, country }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (!data.client_secret) throw new Error(data.error || "Checkout failed, please try again");
          return data.client_secret;
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return (
    <div style={{ background: "#fff", padding: 20, borderRadius: 4 }}>
      <CheckoutFormProvider stripe={stripePromise} options={{ clientSecret, appearance }}>
        <Form />
      </CheckoutFormProvider>
    </div>
  );
}

function Form() {
  const state = useCheckoutForm();
  if (state.type === "error") return <p style={{ color: "#df1b41" }}>{state.error.message}</p>;

  async function onConfirm(event) {
    if (state.type !== "success") return;
    try {
      await state.checkout.confirm({ formConfirmEvent: event });
    } catch (e) {
      console.error("Payment confirmation error:", e);
    }
  }

  return <CheckoutForm options={{ layout: "expanded" }} onConfirm={onConfirm} />;
}
