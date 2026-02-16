# Feedback Grouped by Feature

Parsed from production feedback (2026-02-13 to 2026-02-15). 31 items across 15 feature groups.

---

## Fitbit integration (2)

- Fitbit connection not work on android
- Fitbit connector not work on mobile

## Objectives (7)

- Place to see open objectives
- Sortable objectives
- Marking objective should count as touchpoint


## Nudges / MVA (3)
- Feature: reset button if things get away and everything is nudging you
- Way to silence nudge for a time?

## Life areas (4)

- Log touch directly to life area
- Custom colors and icons for activities and or areas?
- Ability to move activity to another life area
- Don't need check button for new life area

## Touchpoint / activity detail UX (4)

- Pretty easy to accidentally add one, so need a way to delete or undo
- Every interaction will be logged here is ambiguous
- Pills in activity page header look like buttons
- Slide up feels off cause the transparent thing slides up (settings sheet)

## Create / new idea flow (1)

- New idea experience needs work maybe different from other

## Data export (1)

- Data export

## Terminology / naming (1)

- Better word besides activity? → **Resolved:** Adopted "Thread" as the user-facing term (ADR-0017). UI and routes now use Thread/threads; API and code remain Activity.

## Documentation (1)

- Need a readme

## General overwhelm / philosophy (1)

- There's a point at which I start to feel like oh no is this overwhelming to track this many things. I think the more general grouping thing showing relative weights will help and also more emphasis on what you've done

## Future / roadmap (1)

- Future feature: custom connectors?

## Branding / design (1)

- Dont want the same blue buttons everyone has, need some brand work

## Technical / security (2)

- Rate limiting? Especially with ai now
- ~~User content sanitization needs?~~ Addressed: input validation (max length + trim) for all user-editable strings; see ADR-0018. HTML sanitization deferred until we render user content as HTML.

## Build / dev tooling (1)

- Expo build: Metro config check failed (watchFolders)
