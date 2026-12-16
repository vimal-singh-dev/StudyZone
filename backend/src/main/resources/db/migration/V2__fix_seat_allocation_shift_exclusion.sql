-- Allow multiple non-overlapping shifts (or distinct time ranges) to share the same seat
-- while still enforcing exclusion per (seat, shift, overlapping allocation_range) at the DB level.
ALTER TABLE seat_allocations
    DROP CONSTRAINT IF EXISTS seat_allocations_seat_id_allocation_range_excl;

ALTER TABLE seat_allocations
    DROP CONSTRAINT IF EXISTS uq_seat_alloc_no_overlap;

ALTER TABLE seat_allocations
    ADD CONSTRAINT uq_seat_alloc_no_overlap
        EXCLUDE USING gist (
            seat_id WITH =,
            COALESCE(shift_id, '00000000-0000-0000-0000-000000000000'::uuid) WITH =,
            allocation_range WITH &&
        ) WHERE (status = 'ACTIVE');
