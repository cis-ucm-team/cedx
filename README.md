# CeDX (CIS) — role-based room booking

CeDX is the team's rebuild of the room booking part of the **Ciputra Information System (CIS)**, the student web portal at Universitas Ciputra Makassar. Today a student can open *My Activity > Booking*, but the Item type dropdown is empty ("No results found"), and booking URLs can be opened directly. This repo holds the **v0.2 RBAC slice**: every role sees only the booking menu, data and actions it is allowed to use, and the server refuses everything else.

CIS and CeDX mean the same system in this project.

## Links

| What | Where |
| :- | :- |
| PRD | [PRD_CIS (Google Doc)](https://docs.google.com/document/d/1mZVrcrK-FYTP0uFPS62AKf3YbEVpNEHM1atRiT4RXvk/edit) — summary and Jira keys in [docs/PRD.md](docs/PRD.md) |
| Jira | [CIS board](https://student-team-eg5936r6.atlassian.net/jira/software/projects/CIS/boards/35/backlog) — epic CIS-2 (RBAC for room booking), CIS-39 (engineering foundation) |
| Designs | [Figma: CIS_V2_mockup](https://www.figma.com/design/P69CbV36dMekhtqiztSWd3/CIS_V2_mockup?node-id=0-1) — booking hi-fi and the CIS-82 RBAC screens |

## Scope of the slice (v0.2, due 27 Dec 2026)

| Req | What it does | Jira |
| :- | :- | :- |
| R7 | Access rules per role are stored as data; the facilities admin edits them on an access settings page | CIS-46, CIS-61 |
| R8 | The Booking menu shows only for roles with view access; *+ Add new booking* only for roles that may create bookings | CIS-50 |
| R9 | Students get a view-only schedule of booked rooms; item lists are filtered per role; an empty date shows a clear message | CIS-53 |
| R10 | Booking URLs are checked on the server; a role without permission gets a 403 page | CIS-42, CIS-57 |

Roles and what they can do (from the PRD access matrix):

| Role | Booking menu | Search | Create | History | Item types |
| :- | :- | :- | :- | :- | :- |
| Student | Yes | Booked schedule only (view) | No | None | All rooms, view only |
| Lecturer | Yes | Allowed item types | Yes | Own | Classroom, discussion room, lab |
| Staff | Yes | Allowed item types | Yes | Own | Classroom, discussion room, meeting room, hall |
| Facilities admin | Yes, plus access settings | All item types | Yes | All | All, and edits this matrix |

The slice runs as a separate web app with sample data and one test account per role, because the team has no access to the CIS code or servers. Integration with CIS is planned with the ICT team after v1.0.

## How we work

- **Every branch, commit and pull request starts with a Jira key**, so it shows up on the issue in Jira:
  - branch: `CIS-50-booking-menu-per-role`
  - commit: `CIS-50 hide booking menu for roles without view_menu`
  - PR title: `CIS-50 Booking menu per role`
- `main` is protected: changes go through a pull request with one review and a passing CI run.
- Fill in the pull request template (key, summary, risk, rollback, test plan, screenshot).
- Never commit secrets. CI runs a secret scan on every push and pull request.

## Run locally

_To be filled in when the app code lands (CIS-64 / CIS-42): stack, install, test accounts per role, and how to run the tests._

## Team

- Patrick Shiawase Aruji
- Vallerio Rayford Phoatmojo
