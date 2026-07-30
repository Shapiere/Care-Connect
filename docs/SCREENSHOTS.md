# Portfolio screenshot guide

The repository should show the real CareConnect interface, not mockups or generated product images. This checklist keeps screenshots consistent, safe, and easy to replace as the UI changes.

## Before capturing

1. Run the backend migrations and seed command.
2. Start the backend and frontend using the main README.
3. Use only the fictional seed accounts and seed content.
4. Do not include browser bookmarks, local file paths, notifications, or unrelated tabs.
5. Confirm that no real email address, phone number, bank information, or payment proof is visible.

## Recommended set

Save final images in `docs/screenshots/` with these names:

| File                  | Screen                | What it should demonstrate                                   |
| --------------------- | --------------------- | ------------------------------------------------------------ |
| `home.png`            | Landing page          | Product identity, navigation, statistics, featured campaigns |
| `projects.png`        | Campaign list         | Search, category filters, cards, verified progress           |
| `project-detail.png`  | Campaign detail       | Story, progress, donation and volunteer actions              |
| `admin-donations.png` | Admin donation review | Status filters, proof-review workflow, pagination            |
| `mobile-home.png`     | Mobile landing page   | Responsive navigation, readable hierarchy, and campaign card |

Three strong images are better than many repetitive ones. Prioritize the landing page, project detail, and administrator review workflow.

## Capture settings

- Desktop viewport: `1440 x 900` or `1440 x 960`
- Mobile viewport: `390 x 844`
- Browser zoom: 100%
- Image format: PNG
- Theme: use the application's default appearance
- Content: keep headings, dialogs, and tooltips fully visible

Capture at the viewport size rather than resizing the PNG afterward. This preserves text sharpness and shows the responsive layout honestly.

## Repository presentation

After genuine images have been captured:

1. Add a compact `Screenshots` section after `Product workflow` in the main README.
2. Show at most two desktop images side by side and one mobile image at a smaller width.
3. Give every image concise alternative text.
4. Re-run the local application before future replacements so screenshots never document stale behavior.

Actual screenshots are intentionally not committed until the seeded application is running. Empty placeholders or fabricated visuals would make the portfolio less credible.
