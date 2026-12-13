# PRD

The PRD lives in one place: the Google Doc **PRD_CIS** (status FINAL v1.1, 13 Dec 2026).
This file only points to it, so there is a single copy to keep up to date.

- PRD: [PRD_CIS (Google Doc)](https://docs.google.com/document/d/1mZVrcrK-FYTP0uFPS62AKf3YbEVpNEHM1atRiT4RXvk/edit)
- Jira: [CIS board](https://student-team-eg5936r6.atlassian.net/jira/software/projects/CIS/boards/35/backlog) — epics CIS-1 (grade simulation) and CIS-2 (RBAC for room booking)
- Figma: [CIS_V2_mockup](https://www.figma.com/design/P69CbV36dMekhtqiztSWd3/CIS_V2_mockup?node-id=0-1)

## Requirements and Jira keys

| # | Requirement | MoSCoW | Build issue |
| :- | :- | :- | :- |
| R1 | One combined grade simulation view | Must | CIS-73 |
| R2 | Optional grade target fills the minimum scores needed | Must | CIS-75 |
| R3 | Two-way simulation: scores update the grade, the grade updates the scores | Must | CIS-74 |
| R4 | Pin a score so only unpinned components adjust | Must | CIS-76 |
| R5 | Scores uploaded by the lecturer are locked and look different | Should | CIS-77 |
| R6 | Message when the target can't be reached | Should | CIS-78 |
| R7 | Booking access matrix per role, editable by the facilities admin | Must | CIS-46, CIS-61 |
| R8 | Booking menu only for roles with access; + Add new booking only for roles that can book | Must | CIS-50 |
| R9 | Students get a view-only schedule of booked rooms; filtered item lists; clear empty state | Must | CIS-53 |
| R10 | Access checked on the server; direct booking URLs return 403 | Must | CIS-42, CIS-57 |

R7–R10 are the v0.2 slice built in this repo (due 27 Dec 2026).
