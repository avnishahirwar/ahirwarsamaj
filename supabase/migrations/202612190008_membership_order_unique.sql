-- Make payment-order membership activation idempotent for all rows.
-- PostgreSQL unique indexes allow multiple NULL values, so existing free/manual
-- membership records without a payment_order_id remain unaffected.
drop index if exists public.memberships_payment_order_unique;
create unique index memberships_payment_order_unique
on public.memberships(payment_order_id);
