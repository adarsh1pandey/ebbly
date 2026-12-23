# Free launch plan

The story in one line: **"A to-do app that doesn't guilt you."** Every post, video and listing comes back to that.

Who it's for first: people who have quit two or three to-do apps, people with ADHD or burnout, students, and anyone whose days are uneven. They already talk about this pain in public, which makes them easy to find.

## Phase 0: before launch (weeks 1 to 2)

The 14-day closed test is also your first marketing.

1. Make a simple landing page (GitHub Pages or Carrd free): headline, 3 screenshots, "Join the beta" form (Google Form) that collects the Gmail address testers need.
2. Recruit 20+ testers (Google needs 12 who stay 14 days, so aim high):
   - Friends and coworkers who complain about to-do apps.
   - r/SideProject, r/AndroidApps beta threads, r/TestersCommunity, Indie Hackers.
   - Your X account: a "building in public" thread with the problem, the research and a screen recording.
3. Ask every tester one question after a week: "What almost made you stop using it?" Fix the top answer before launch.
4. Collect 5 short quotes you have permission to use (real ones only).

## Phase 1: launch week

| Day | Where             | What                                                                                                                                                                       |
| --- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mon | Google Play       | Production release with the listing in `STORE_LISTING.md`.                                                                                                                 |
| Tue | Product Hunt      | Launch at 00:01 PT. Tagline: "The to-do app that doesn't guilt you." First comment tells the research story.                                                               |
| Wed | Reddit            | r/productivity and r/androidapps: a story post ("I read 1,000 complaints about to-do apps and built the opposite"), not an ad. Read each sub's self-promotion rules first. |
| Thu | Hacker News       | "Show HN: Ebbly, a to-do app with no overdue tasks". Lead with the design choices.                                                                                         |
| Fri | dev.to / Hashnode | Technical post: Expo Router + Zustand offline-first app with 76 tests and CI. Developers share these.                                                                      |

Also list it, free, on AlternativeTo (as an alternative to Todoist, TickTick, Tiimo) and on SaaSHub.

## Phase 2: every week after (2 to 3 hours a week)

- **Short videos (Reels, TikTok, Shorts), 3 a week.** Formats that work for this idea:
  - "POV: you open your to-do app after a bad week" (red overdue wall) vs Ebbly's "New day, clean slate."
  - "Things my to-do app will never say to me."
  - 15-second screen recording: low energy, 10 minutes, here's what fits.
- **Reddit, 1 helpful comment a day** in threads where people say they quit to-do apps. Mention Ebbly only where it truly answers the question.
- **Build in public on X:** weekly numbers (installs, ratings), one design decision, one tester quote.
- **Ask for ratings at the right moment:** after the 3rd "That counts." screen, use Google's in-app review prompt (add `expo-store-review`). Never after a fresh start.

## App store optimisation (free and lasting)

- Title keeps the main keyword: "Ebbly: Guilt-Free To-Do List".
- Short description uses: to-do list, planner, energy, no account.
- Translate the listing (Play Console offers machine translation) into Hindi, Spanish, Portuguese, Arabic and German. Many indie apps get most installs from translated listings.
- Reply to every review within a day.

## Making money later (keep the core free forever)

Say publicly that the core app stays free. That promise is part of the trust story.

**Ebbly Plus**, once there are about 1,000 weekly active users:

- Home screen widget showing "what fits now".
- Encrypted sync between devices (the only feature that costs you money to run).
- Extra themes and app icons.
- Monthly insights: when your energy is highest, what kinds of tasks you finish.

Pricing idea: about $2/month or $15/year, plus a one-time lifetime option (people tired of subscriptions like it). Use Google Play Billing through RevenueCat, which is free until you earn meaningful revenue.

**Measure first:** add a privacy-friendly, opt-in analytics or simply track Play Console retention (day 1, day 7, day 30). Don't charge until day-30 retention looks healthy.

## What not to do

- Don't buy installs or reviews, and don't swap reviews. Play removes them and can suspend the account.
- Don't post the same link in many subreddits on the same day.
- Don't make health claims (like "treats ADHD").
