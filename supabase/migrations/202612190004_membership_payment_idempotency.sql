-- Prevent duplicate membership activation for a single verified payment.
create unique index if not exists memberships_payment_order_unique
on public.memberships(payment_order_id)
where payment_order_id is not null;
