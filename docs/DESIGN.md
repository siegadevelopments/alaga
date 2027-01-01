# Design

## The feeling

A family member who is concerned about the people they love. That means:

- **Notices, doesn't nag.** One gentle reminder is better than three urgent ones.
- **Asks, doesn't scold.** Never blame, guilt or shame.
- **Calm when it matters.** Alarm colors and strong words are for real emergencies only.
- **Cares about the caregiver too.** Their own health appears first on Today.
- **Honest.** It is an AI helper. It never claims to love, worry or be a relative (R16).

## Voice

Plain English, short sentences, "you" and "your family". Use the names the caregiver chose ("Nanay").

| Moment | Say | Don't say |
|---|---|---|
| Reminder in app | "It's time for Nanay's morning medicine." | "Don't forget again!" |
| Missed item | "This one isn't marked yet. Was it taken?" | "You missed a dose." |
| Refill | "Nanay's tablets may run out in about 5 days." | "Running out!" |
| Caregiver's check-up | "How about you? Your check-up isn't scheduled yet." | "You are neglecting your health." |
| Over budget | "Health spending is ₱500 over your budget this month." | "You overspent!" |
| Error | "I couldn't read that. You can fill in the form instead." | "Invalid input." |
| Consent | "Nanay decides what is saved about her health." | "Consent required." |

Avoid exclamation marks, streaks, scores and countdowns.

## Colors

| Token | Hex | Use |
|---|---|---|
| `background` | `#F4F6EE` | Page |
| `surface` | `#FFFFFF` | Cards |
| `text` | `#1F2A23` | Main text |
| `text-muted` | `#52605A` | Secondary text |
| `primary` | `#1F6B43` | Main buttons, links (white text) |
| `care` | `#1F6B43` | Done and confirmed (white text) |
| `soft` | `#E3EFE0` | Highlighted cards |
| `notice-bg` / `notice-text` | `#FFF1D6` / `#7A4F00` | Needs attention |
| `urgent` | `#B3261E` | Emergency only |

Text pairs meet WCAG AA. Never rely on color alone; add an icon or words. Light theme only in the first release.

## Type and layout

- Nunito for headings, system font for body.
- Body text 17px or larger; nothing below 14px.
- Design for 360px width first. One column.
- Touch targets at least 48px. Spacing in steps of 4px.
- Rounded corners: 24px cards, pill buttons. Soft shadows.
- Today cards are colored by kind: medicine green, check-up cream, errand charcoal, marked pale. Each also has an icon and words.
- The progress wheel shows a plain count ("2 of 3 marked today"), never a percentage or a streak.
- Floating dark bottom navigation: Today, Family, Money, Meals. Settings sits at the top.

## Screens

| Screen | Must show |
|---|---|
| Today | "For you" first, then each family member's items, including pick-ups and low supplies |
| Member page | Consent status, link expiry and resend when pending, message box, form option, records |
| Draft card | "Here's what I understood", every field editable, missing fields empty with a question, Save and Discard |
| Reply card | Plain answer for non-records, pointer to a doctor or pharmacist for medical questions, link to the form |
| Emergency | Full-width warning, a call 911 button, before anything else |
| Consent page | Who is asking, what is saved, why, how long, Agree and Decline with equal weight |

## Family circle

A 3D picture on Today, below the day's cards so it never pushes a reminder off the first screen: a beating heart for the caregiver, an orb for each family member.

- Names are real links, so it works without 3D and with a screen reader.
- A gold halo always comes with words ("2 to check"). No red, no alarm.
- Still when the device asks for reduced motion; pauses when off screen.
- The 3D code loads after the page, so it never delays a reminder being read.

## First screen

Sign-in is the front door. A new account goes to the setup steps; an account with anything saved goes to Today.

## Setup guide

Shown on Today, Family and member pages until setup is finished: add a person, get consent, add the first reminder, turn on reminders.

- One step at a time, saying what to have ready. "See all steps" lists the rest.
- Progress comes from what is already saved. It can be hidden, and shown again from Settings.
- While a parent has not answered, offer a pick-up, which needs no consent.

## Every screen needs

- Loading, empty, error and offline states. Empty states invite the next step warmly.
- Visible labels on inputs, keyboard access and screen-reader names.
- Reduced motion when the device asks for it.
- Dates as "Fri, 8 Jan", times in 12-hour Manila time, money as ₱1,250.00.
