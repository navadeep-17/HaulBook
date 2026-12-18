# Driver-centric UI refinement — approved Batch 8 extension

This implements the user's Batch 8 request on 17 December 2026. It extends UI/UX v1.0 and the Batch 7 assistant design. The original versioned SRS, SDD and UI/UX documents remain unchanged. The explicitly requested teal/slate identity replaces v1.0's blue primary colour; calculations, API contracts, owner isolation, trip lifecycle and quotation/payment safeguards are unchanged.

## Audit from the running application

The pre-change Chrome workflow captured real synthetic records at mobile and desktop widths. Findings were based on rendered screens and source inspection, not on wireframes alone.

| Screen | Observed issue | Refinement |
| --- | --- | --- |
| Dashboard | Six equal-weight cards pushed routine tasks below the first mobile screen. Monthly and all-date figures competed visually. | Four common actions first; primary monthly revenue/collections/recorded-expense cards; separate all-date pending-payment strip; today's and upcoming work; secondary monthly figures clearly separated. |
| Trips | A large filter form occupied the entire desktop first screen, hiding the trip list. No visible next action. | Collapsible filters; desktop table that becomes labelled mobile cards; textual status badges; state-appropriate next-step links. |
| Trip creation | Optional address/map fields consumed most of the first mobile screen. Similar fields were visually ungrouped. | Numbered Customer/Journey/Schedule sections, paired fields on wider screens, travel guidance and optional-detail expanders. |
| Trip detail | Start/complete/confirm controls came after financial sections. | Next-step section near the top; historical data, estimates and payment history remain available. |
| Pricing | Opening quotation followed a lengthy flat list of costs; scenario/history forms made the page long. | Prominent opening price, separate break-even and target, expandable cost details; desktop inputs/results side by side; distinct offer feedback and native scenario/history disclosures. |
| Dues/payments | Picker and unnecessary pagination preceded the amount owed; payment history was a dense inline list. | Pending amount first, helpful empty state, explicit payment actions per trip, grouped collection/balance figures and readable receipt rows. |
| Customers | Long names became dense underlined paragraphs; metrics were inline prose. | Responsive cards, clear call/history links, grouped history metrics, concise form help. |
| Expenses | Delete looked like the primary action. Filter/add/edit spacing varied. | Secondary red destructive controls, clear amounts/category badges, consistent cards, primary Add action and filter disclosure. |
| Vehicle | One long undifferentiated form. | Vehicle details, running costs and pricing-goal groups with mileage/margin guidance. |
| Reports | Uneven six-card wrapping; terms lacked separation. | Three primary metrics plus three secondary metrics; explicit surplus explanation; existing patterned SVG trends and exact daily table retained. |
| Account/navigation | Blue illustration/nav surfaces differed from the desired identity; tablet/mobile rules accumulated overrides. | Existing truck/road artwork recoloured, unified teal/slate tokens, consolidated layout breakpoints, active More indication and focusable navigation. |
| Shared states | Generic errors did not associate server messages with operational inputs. Empty lists showed inactive paging controls. | Inline described errors and focus, summary/retry feedback, loading announcements, clear empty states and pagination only when needed. |

## Design system and interaction contract

- Primary `#0F766E`, hover/quote emphasis `#115E59`, text `#172D38`, muted text `#475569`, neutral background `#F3F6F6`, white surfaces and pale teal `#E6F4F1`. Semantic success/warning/error colours retain text labels.
- System typography, 16px base text, consistent card/control radii and spacing tokens. Buttons/links have at least 44px height; inputs/selects/summaries use 48px minimum height. Financial values use the existing INR formatter and tabular digits.
- `base.css` owns tokens/defaults; `layout.css` owns account/shell/navigation/breakpoints; `components.css` owns cards, forms, tables, metrics and assistant presentation. Repeated conflicting mobile-nav rules were removed.
- Mobile retains Home, Trips, Dues and More. Desktop uses a stable sidebar; tablet uses wrapping navigation. Current links use `aria-current`; More highlights when a contained route is active. Escape closes More and returns focus to its summary. Route changes focus main content; the skip link remains.
- Native details/summary controls expose secondary information to keyboard users. Native browser confirmations are retained rather than introducing a custom modal dependency. Unsafe mutations still require their existing confirmations.
- Recoverable form failures keep drafts; field messages use `aria-invalid`/`aria-describedby` and focus the first mapped input. Native invalid input also produces feedback. Form submission guards and payment intent/recovery logic remain intact. Unmapped server errors appear in the form summary.
- Required numerical report data remains available in the daily values table; chart series retain different line patterns, captions and labels. Colours alone do not communicate status.

Today's work reuses authenticated GET `/api/trips` with IST-day boundaries and a maximum of 100 scheduled records, then displays confirmed/active trips. If more records exist, the screen labels the limited result and links to Trips. Upcoming work retains the existing eight-trip summary. This is presentation using existing contracts, not a new scheduling engine; refresh updates the view.

## Acceptance and verification

| Acceptance criterion | Evidence |
| --- | --- |
| No financial/security regression | All 50 existing Node server tests pass; no server application, API contract, dependency or lockfile changes in Batch 8 |
| Every major screen fits 320–1440px | Chrome width sweep at 320, 360, 390, 430, 768, 1024, 1280 and 1440; repeated with disclosures open |
| Quote remains understandable and safe | Reference calculations, offer evaluation, scenario selection/restoration, ordinary quote save, below-cost acknowledgement and immutable backend snapshots retained |
| Operational forms remain reliable | Actual server validation maps to phone field; draft retention under server failure; two rapid submissions send one request; interrupted successful payment reconciles after refresh |
| Financial views reconcile | Complete ₹2,400 workflow, partial/final receipts, expenses, dues, performance, dashboard and reports verified in Chrome |
| Accessibility is checked without overclaiming | Label/touch-size assertions, keyboard More interaction, native confirmation dismissal/focus, 200% text sizing and real Chrome browser zoom, reduced-motion emulation and computed contrast checks |
| Authentic evidence | Before screenshots captured before application changes; matching mobile/desktop after captures and review of rendered results |

See [Batch 8 report](BATCH-8-REPORT.md) for executed commands, outcomes, changed files and limitations, and the [comparison gallery](screenshots/batch-8/README.md) for actual captures.

## Batch 9 · Public introduction and quotation sharing

The public `/` hash entry presents the existing teal/slate identity, product heading, registration action, six functional features, five booking-to-review steps and authentic desktop/mobile application captures. Header section links scroll and focus their headings without changing the app's hash route. Native links/buttons remain keyboard reachable, and a signed-in visitor gets Open dashboard. The registration form links back to the public introduction. No testimonials, adoption counts or live-looking mock financial data were added; all preview images are marked synthetic examples.

Trip details expose a collapsed Share quotation section. Opening it loads the persisted customer-facing message with loading/error/retry states. Copy reports success or selects the text for manual copying if clipboard access fails. The WhatsApp link requires a deliberate click and clearly leaves sending to the driver. Missing/invalid international phone numbers use a recipient chooser. The preview labels the saved estimate, actual quoted fare or agreed fare and can be refreshed. Cancelled trips cannot generate quotations. These changes implement the approved M13/M14 extension without changing the pricing engine or payment lifecycle.

Evidence: [Batch 9 report](BATCH-9-REPORT.md) and [screenshots](screenshots/batch-9/README.md). Browser checks cover 320, 360, 390, 430, 768, 1024, 1280 and 1440 px. Physical-device and screen-reader evaluation remains pending.
