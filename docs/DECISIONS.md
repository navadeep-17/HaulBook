# Approved implementation decisions

These choices apply to P0. Later domains remain pending after Batch 1.

| ID | Decision |
| --- | --- |
| SPEC-01 | Register with a trimmed lowercase email and a 12–128 character password. Sign in separately. |
| SPEC-02 | Accept negotiation buffers from 0 through 10,000 basis points inclusive. |
| SPEC-03 | Follow SDD §7.1. Round components to nearest paise, round target up to paise, then opening up to ₹50. Preserve exact multiples. |
| SPEC-04 | Show daily IST values within the selected calendar month, including zero days. |
| SPEC-05 | Allow positive quotedPaise in versioned enquiry edits. Keep the price actually quoted separate from the suggestion and agreed price. |
| SPEC-06 | Use server/src/utils/validate.js for common bounds. Reject overlong fields without truncation. |
| SPEC-07 | Scope payment keys to owner and trip. Identical normalized retries return the original receipt and current totals. Changed payload returns 409. |
| SPEC-08 | Use paginated trip searches by eligible status. Recheck eligibility on the server at write time. |
| SPEC-09 | Return data, optional meta (page, limit, total), and optional warnings (array of code and message objects, e.g. BELOW_COST). Errors follow SDD §10.2. Public users contain id, name and email. Sort customers by name ascending, trips by schedule descending, expenses by business date descending, then _id ascending. Use SDD §9 for reporting ties and ascending normalized keys for equal rankings. |
