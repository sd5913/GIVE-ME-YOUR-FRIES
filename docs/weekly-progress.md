# Weekly Progress

Retrospective assembled 7 December 2026, covering work through 6 December. Teaching-week headings are course milestones, not invented meeting dates. Completed Work means supported implementation or documentation, not proof of real-user success. Side-branch evidence is labelled below.

## 5 November 2026 — First working interaction

| Field | Record |
|---|---|
| Goal | Create a playable input–grab–nest loop. |
| Completed Work | Two-player prototype entered the repository; review branch added camera-error and keyboard feedback. |
| Evidence | [ba51823](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/commit/ba51823942ed4fded6eb9ecf28b6569ced4f193b); [55d840c](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/commit/55d840c6afa2f16ada045947f79818e449492121). |
| Feedback | Nov 5 feedback was backfilled on Nov 12: shared map, unobstructed nests and clearer pickup feedback. This is not a Nov 12 feedback session. |
| Blockers | Real webcam and player-identity validation remained incomplete. |
| Next Steps | Integrate shared space and test camera permissions with real devices. |
| Task Owners | LIN: repository/issues; Liu: prototype/review branch. |

## 12 November 2026 — Integrated core experience

| Field | Record |
|---|---|
| Goal | Integrate shared-map play and readable interaction. |
| Completed Work | Solo/Duo/shared-map, alignment and visitor warning changes reached main; review notes were backfilled. |
| Evidence | [56209d4](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/commit/56209d47ee86fcd9624770fc7b1b25d99218e893); [775d33c](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/commit/775d33ca64f872be677d5d5e6f95b18cc9b293b0). |
| Feedback | LIN confirms Nov 12 was the project-opening stage with no new tutor feedback. Earlier Nov 5 feedback remains separately attributed. |
| Blockers | Tracking loss and hand assignment needed real-camera checks. |
| Next Steps | Compare novice comprehension and preserve a repeatable keyboard baseline. |
| Task Owners | LIN: integration; Liu: requirements and feedback transcription. |

## 19 November 2026 — Playtest and feedback

| Field | Record |
|---|---|
| Goal | Compare learnability and develop the body-flight direction. |
| Completed Work | First-person runner and gesture tutorials; P0 branch preserved synthetic tests and snapshots. |
| Evidence | [fdf041f](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/commit/fdf041f838857b20dcffed7b83ada22aa1c92304); [f068848](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/commit/f068848350ff752cf19522c90f0a4dd8816d3334). |
| Feedback | Issue 9 reports informal novice play of gesture and keyboard builds plus LIN’s separate camera self-test. A Nov 15 review was source/documentation review, not a playtest. |
| Blockers | No controlled device/build/coaching log; real-camera P0 checks still pending. |
| Next Steps | Improve descent, grab/escape timing and uncoached instructions. |
| Task Owners | LIN: runner and test report; Liu: P0 work and archived versions. |

## 26 November 2026 — Delivery candidate

| Field | Record |
|---|---|
| Goal | Make actions understandable and integrate the second route. |
| Completed Work | Bilingual guided practice, configurable second-level targets and reusable obstacle work. |
| Evidence | [1dbb88e](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/commit/1dbb88ee1700789c1fed0cb051362d498d2f8be5); [1c58b90](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/commit/1c58b90f7d31a9e4fbdc4cdab71d969bba053e6b). |
| Feedback | Supplied Nov 26 transcript: sensitivity/calibration, visible sensing feedback, action tutorial and public access discussed. See tutor feedback digest. |
| Blockers | Tester needed verbal explanation; deployment discussion did not prove a deployed build. |
| Next Steps | Make action feedback explicit and validate the public entry. |
| Task Owners | LIN: route/HUD/obstacle integration; Liu: guided practice and visual feedback. |

## 3 December 2026 — Final tutor delivery review

| Field | Record |
|---|---|
| Goal | Connect calibration, tutorial, menus and gameplay; improve visual anticipation. |
| Completed Work | v35 entry, independent hands, real-input tutorial, hands-free results, scene/audio and visible distant tourists. |
| Evidence | [5054d18](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/commit/5054d18f40d15aa2764136c12c9d55d046ceaa78); [b64f4d3](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/commit/b64f4d33f1aa791442d5f60f11d5c4a0800fe825). |
| Feedback | Dec 3 transcript stresses that final detail work takes substantial time; it is not a feature sign-off. |
| Blockers | Recognition reliability and cross-device testing remained unresolved. |
| Next Steps | Integrate teammate visuals and verify full-route transitions. |
| Task Owners | LIN: input/menu/tutorial integration; Liu: scene/audio/flight visibility. |

## 4–6 December 2026 — Final submission preparation

| Field | Record |
|---|---|
| Goal | Consolidate routes and the project presentation. |
| Completed Work | Shorter second-route target, Aurora fresh-motion gates/headwind, escape/menu fixes and bilingual visual README. |
| Evidence | [9f79613](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/commit/9f7961391c3f72c7427b8d944d6e9471c487389f); [fe3fa6a](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/commit/fe3fa6ab1ef77ec153c7fdc415a7fb750612617e). |
| Feedback | LIN’s project conversation reports fatigue, poor obstacle anticipation, premature escape and confirmation failures. These are developer/self-test reports, not a controlled study. |
| Blockers | Hardware retesting, licensing and submission/access confirmation remain pending. |
| Next Steps | Complete documentation and team verification; do not claim Canvas submission without receipt. |
| Task Owners | LIN: routes/integration/brand docs; Liu: scenes/endings/illustrated guide. |

## Source interpretation

[Issue 9](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/issues/9), [test-report comment](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/issues/9#issuecomment-6999711994), [Nov 5 feedback recorded Nov 12](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/issues/4#issuecomment-6814967910), [PR 7](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/pull/7) and [PR 10](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/pull/10) support the timeline. PRs 7 and 10 are unmerged historical evidence, not main releases. [Tutor feedback](tutor-feedback.md) records the supplied transcripts. [Team contributions](team-contributions.md) distinguishes submitted work from shared design.

The teammate’s retrospective places early concept exploration on 22 October; that private-chat chronology has not been independently verified. No earlier LIN-specific concept ownership is inferred. Exact meeting times, unpublished tests and contemporaneous weekly plans remain subject to team confirmation; retrospective Next Steps summarize recorded unresolved work rather than invented minutes.

中文说明：本记录为回顾性整理；教学周不等于会议日期。11 月 12 日无新增导师反馈；11 月 5 日意见在 12 日回填。未合并分支、代码实现、真人验证分别记录。
