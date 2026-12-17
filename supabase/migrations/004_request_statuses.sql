-- =====================================================================
-- 004 — New appointment statuses for booking requests
--
-- Run ALONE (its own query), then run 005_appointment_requests.sql.
-- Postgres can't use new enum values in the same run that adds them.
-- =====================================================================

alter type public.appointment_status add value if not exists 'pending';   -- patient asked, doctor hasn't answered
alter type public.appointment_status add value if not exists 'declined';  -- doctor said no
