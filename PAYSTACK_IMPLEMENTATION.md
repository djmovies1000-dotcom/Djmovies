# Paystack implementation notes

Paystack's official transaction documentation requires server-side `Authorization: Bearer SECRET_KEY` headers. Amounts are sent in the subunit of the currency. The Kenya mobile-money documentation specifies the `/charge` endpoint with `currency: KES`, `mobile_money.phone`, and provider `mpesa`; the customer authorizes an asynchronous M-PESA prompt and the response may be `pay_offline`. The integration therefore verifies references server-side and fulfills records only after a successful provider status.

The official webhook documentation recommends validating the raw request body using the Paystack signature header before processing events. The current implementation also supports the legacy `x-paystack-signature` form with the server secret; the secret is read only at runtime from `PAYSTACK_SECRET_KEY` and is never sent to the browser.

Sources:

- https://paystack.com/docs/api/transaction/
- https://paystack.com/docs/payments/payment-channels/
- https://paystack.com/docs/payments/webhooks/
