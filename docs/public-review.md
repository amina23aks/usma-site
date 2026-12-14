# Public interface review — 14 December 2026

This pass covers loading, readable secondary text, small screens and keyboard
navigation. It does not enable a mail service, change content, add a provider,
change database caching or replace the owner's real-device/admin acceptance.
The separate restore-verification PR #16 should be accepted before this PR.

## Changes

- The four local fonts now use WOFF2 through next/font/local. Family, weight,
  Unicode character maps, glyph counts, horizontal advances, units-per-em and
  ascent/descent were compared with the existing TTF sources. No subsetting was
  performed. Original TTFs and their OFL licences remain in the repository.
- Every mobile navigation link now shares the same close-on-selection behaviour
  and current-page indicator. Contact and Partners previously left the menu open
  after a client-side navigation. Escape still closes it and restores summary focus.
- Short content pages reserve the viewport below the fixed header; the squad
  campaign reserves a full viewport. A footer initially visible below a loading
  message no longer jumps away when news or squad rows stream into the page.
- The over-photo header has a dark transparent gradient, so white navigation is
  readable over bright team photos. Archive credits, history sources, squad
  numbers/notes and the footer wordmark have stronger contrast in the same palette.

## Font-file sizes

These are source file bytes, not a measured percentage improvement in page speed
or an HTTP compression benchmark.

| Font | TTF bytes | WOFF2 bytes |
| --- | ---: | ---: |
| Barlow Condensed Bold | 87,120 | 33,088 |
| Barlow Condensed ExtraBold | 87,556 | 33,136 |
| Source Sans 3 Regular | 234,708 | 75,028 |
| Source Sans 3 SemiBold | 234,680 | 74,768 |
| Total | 644,064 | 216,020 |

Reduction: 428,044 bytes, approximately 66%. The production build emits four
WOFF2 assets; the local browser loaded those assets and no TTF font requests.

## Verification and limits

Lint, typecheck, production build and the 48 existing unit tests pass. A local
production-mode Chromium/axe review exercised `/`, `/actualites`, `/matchs`,
`/equipe`, `/histoire` and `/palmares` at 320, 390 and 1365 px: 18 page/viewport
checks, one visible h1 each, HTTP 200, no horizontal overflow and no reported
WCAG 2 A/AA or 2.1 AA violations in the selected automated rules. This is not a
complete accessibility certification. Local data were the explicit no-database
sample fallback; no hosted credentials or editorial records were used.

The baseline reproduced the stuck mobile Contact menu. News/squad loading also
moved the visible footer; one 390 px news sample recorded a 0.257 layout shift.
The final local samples recorded zero layout shift across the 18 checks. These
are controlled local observations, not field Core Web Vitals or a guarantee for
real networks, hosted data sizes or every browser. Direct production browser
measurements were not obtained in this environment. A separate read-only HTTP
probe returned 200 and exact healthy JSON from Production `/api/health`.

Keyboard checks passed for Contact/Partners navigation, current-page indication,
Escape focus return and the skip link moving keyboard navigation into main.
Reduced-motion preference was enabled for the full automated page review;
normal-motion and real-device appearance remain owner acceptance.

## Owner acceptance

1. After accepting PR #16, open this PR's Vercel Preview on a phone. Open Menu,
   choose Contact then Partners, and confirm the menu closes on both pages.
2. With a keyboard, Tab to the skip link and use it; open Menu and press Escape.
   Focus should return to Menu. Check the white navigation on the squad photograph.
3. Hard-reload News and Squad on a slow connection. Loading/empty/error content
   should be readable and the footer should not flash into the viewport then jump.
4. Check French accents, headings and body weights on Home, History and Honours.
   In DevTools Network, filter Font and confirm WOFF2, with no external font host.
5. Review normal scroll motion and OS reduced-motion on the actual phone. Run
   Lighthouse/PageSpeed or a real-device recording against the accepted deployment
   and retain the device/network context with the results. No paid monitor is required
   or configured by this change.

## Still required before handover

- Final owner/admin acceptance of real uploads, publish/unpublish, category
  transfer/delete, result editing, retained squad and latest-four YouTube behaviour.
- Independent private copies of original images and database backups; an agreed
  backup schedule, actual provider recovery windows and account recovery ownership.
- Review account MFA, runtime permissions, usage/error alerts and measured live
  performance. No automatic monitoring/paid service was enabled.
- Approve official content, photo/sponsor rights, club-owned accounts/domain and
  launch metadata/indexing. The demo stays noindex until launch approval.
- Contact delivery remains a simulated form. Choose approved direct contact links
  or scope real delivery/spam controls before presenting it as an active inbox.
- Automatic sports feeds, Arabic RTL, a full store and provider migration are later scopes.
