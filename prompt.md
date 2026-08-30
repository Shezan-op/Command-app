# BUILD COMMANDER. PERSONAL EXECUTION OS

You are not being asked to design a mockup.

You are being asked to build a **fully functional, installable, offline-first Progressive Web App called COMMANDER** that I will actually use every day to overcome procrastination, decision fatigue, task switching, pointless research/inspiration collection, perfectionism, and failure to ship.

The application must be built as a real working product.

Do not produce a static UI and claim completion.

Do not leave placeholder buttons.

Do not build fake interactions.

Do not implement features visually but leave their underlying logic incomplete.

Every major feature must be implemented, persisted, recoverable, usable on mobile, usable offline, and tested against realistic failure cases.

---

# 1. PRODUCT PURPOSE

COMMANDER is a personal execution operating system.

Its job is NOT to help me organize my life beautifully.

Its job is to help me:

1. Decide what matters today.
2. Know exactly what to do next.
3. Start work immediately.
4. Stay on one task.
5. Capture distractions without following them.
6. Prevent endless inspiration/research loops.
7. Prevent endless polishing.
8. Force projects toward completion.
9. Reduce dependence on AI for tiny decisions.
10. Turn learning into output.
11. Ship completed work.
12. Track what actually happened during work.

The product must feel like a **commander**, not a productivity dashboard.

The interface should constantly answer:

> **What should I be doing right now?**

---

# 2. IMPORTANT USER BEHAVIOR TO DESIGN AROUND

The user has the following behavior patterns:

* Often knows what needs to be done but still cannot decide what to do next.
* Without external pressure, may open Instagram and doomscroll instead of starting.
* Frequently switches between unrelated tasks.
* Collects excessive inspiration instead of building.
* Starts projects and abandons them when execution does not match the imagined vision.
* Keeps polishing because things could theoretically be better.
* Creates content but frequently does not publish it.
* Saves useful AI outputs and ideas into Notes/ChatGPT, where they disappear.
* Starts learning resources but gets bored and skips them.
* Uses AI for many tiny decisions that could be made independently.
* Generates new project ideas while working, then uses those ideas as escape routes.
* Has many unfinished projects.
* Has no reliable daily execution system.
* Wants software that forces action instead of helping plan forever.

Design and functionality must actively defend against these behaviors.

---

# 3. CORE PRODUCT PHILOSOPHY

Follow these principles throughout the application.

## Principle 1. Execution beats organization.

Do not optimize for task management complexity.

## Principle 2. One action at a time.

The application should reduce cognitive load rather than increase it.

## Principle 3. Planning should be intentionally limited.

The app should not reward endlessly rearranging tasks.

## Principle 4. "Could be better" is not a valid reason to avoid shipping.

The application should challenge perfectionism.

## Principle 5. New ideas should not interrupt active work.

They must be parked.

## Principle 6. AI should not replace thinking.

The app must include a deliberate thinking-before-AI workflow.

## Principle 7. Data must survive everything.

Refreshing, closing the browser, reopening the app, going offline, changing routes, reopening the PWA, and restarting the device must not destroy user data.

## Principle 8. Mobile is first-class.

Do not build desktop-first and shrink it later.

Design the mobile experience intentionally.

---

# 4. RECOMMENDED TECH STACK

Use a modern production-quality frontend stack.

Preferred:

* React
* TypeScript
* Vite
* Tailwind CSS
* IndexedDB for persistent application data
* Dexie.js as the IndexedDB abstraction
* vite-plugin-pwa or equivalent reliable PWA implementation
* React Router if routing is necessary
* Zustand or another lightweight state manager only where genuinely useful
* date-fns for date/time handling where useful
* Lucide React or another clean icon library

No backend.

No database server.

No authentication.

No cloud dependency.

No required API.

No AI API.

No analytics service.

No external service should be required for normal operation.

Everything must work locally and offline after the application has initially loaded.

Avoid unnecessary dependencies.

---

# 5. VISUAL DIRECTION

Functionality is more important than visual decoration.

The app should nevertheless feel serious, focused, premium, and slightly intimidating.

Theme:

* Primary background: near-black / #1B1B1B
* Secondary surfaces: slightly lighter dark grays
* Primary text: off-white
* Secondary text: muted gray
* Borders: subtle dark gray
* Accent: choose ONE restrained accent color that communicates action
* Success: restrained green
* Warning: restrained amber
* Destructive: restrained red

Do not make the application neon.

Do not make it look like a gaming dashboard.

Do not use excessive gradients.

Do not use glassmorphism everywhere.

Do not fill the screen with cards.

Do not prioritize Dribbble-style decoration over usability.

Typography should prioritize readability.

Recommended font:

* Inter or Geist

Use strong weight contrast for important actions.

---

# 6. RESPONSIVE DESIGN REQUIREMENT

The application MUST be mobile optimized from the first line of implementation.

Do not create a desktop UI and later "make it responsive."

Support:

* Small phones
* Standard phones
* Large phones
* Tablets
* Laptops
* Desktop monitors

Minimum target:

320px width.

The application must remain usable at:

320px
375px
390px
412px
768px
1024px
1440px+

Touch targets must generally be at least approximately 44px where practical.

Avoid hover-only interactions.

Every important desktop interaction must have a mobile equivalent.

Bottom navigation is allowed/preferred on mobile if it improves usability.

Use responsive layouts rather than simply shrinking desktop components.

---

# 7. APP INFORMATION ARCHITECTURE

The primary areas are:

1. TODAY
2. WHAT NOW?
3. WORK
4. PARK
5. THINK FIRST
6. SHIP
7. PROJECTS
8. LEARNING
9. HISTORY
10. SETTINGS

Do not make every section equally prominent.

The most important surfaces are:

TODAY

WHAT NOW?

WORK

SHIP

The rest support them.

---

# 8. HOME SCREEN. TODAY

The home screen should immediately answer:

> What matters today?

Show:

## Header

Current date.

Optional compact greeting.

Do not waste vertical space.

## Today's missions

Maximum 3 primary missions.

There must NEVER be 20 "top priorities."

The user can create up to 3 main missions per day.

Example:

MISSION 01
Finish portfolio hero

MISSION 02
Publish one LinkedIn post

MISSION 03
Complete Python lesson

Each mission should have:

* Title
* Project
* Estimated duration
* Current status
* Next action
* Optional deadline
* Progress state

Statuses:

* Not started
* In progress
* Done
* Blocked
* Parked

---

# 9. DAILY MISSION LIMIT

The user should not be able to casually create unlimited "main missions."

Maximum:

3.

If the user tries to add a fourth:

Show:

> You already chose today's 3 missions.

Then offer:

* Replace a mission
* Add to backlog
* Park as idea

Do not simply add a fourth priority.

However, normal projects may contain many tasks.

The restriction applies specifically to TODAY'S PRIMARY MISSIONS.

---

# 10. MISSION CREATION

When creating a mission require:

### Mission name

Short, concrete wording.

Bad:

"Work on portfolio."

Good:

"Finish portfolio hero section."

Then require:

### Desired outcome

Example:

"Hero works on mobile and desktop."

Then:

### Next physical action

Example:

"Open hero.tsx and replace the current placeholder section."

This is critical.

The mission should not be considered properly configured without a next action.

---

# 11. NEXT PHYSICAL ACTION

Every project/task must be capable of storing a "next physical action."

This should be a concrete action that can begin immediately.

Good:

* Open the Figma file and adjust hero spacing.
* Write the first five lines of the post.
* Watch lesson 7.
* Create API route.
* Export client logo as SVG.

Bad:

* Work on project.
* Improve website.
* Do content.
* Learn Python.
* Fix life.

The UI should educate the user through examples.

---

# 12. WHAT NOW?

This is one of the most important features.

Create a dedicated screen called:

# WHAT NOW?

When opened, the system should choose ONE action for the user.

Never display a giant task list as the default answer.

It should show:

> YOUR NEXT MOVE

Then:

Project:
Portfolio

Action:
Open hero.tsx and fix the mobile hero spacing.

Estimated:
25 minutes

Button:

# START

Secondary options:

* Blocked
* Wrong task
* Park
* Choose manually

But choosing manually must not become an easy escape hatch.

---

# 13. SMART NEXT-ACTION SELECTION

Selection logic should roughly prioritize:

1. Active task currently being worked on.
2. Current day's highest-priority mission.
3. In-progress project with an actionable next step.
4. Deadline-sensitive task.
5. Oldest actionable task.
6. User-defined priority.

Avoid constantly selecting random tasks.

Do not surface blocked tasks as if they're ready.

Do not surface already completed tasks.

Do not select parked tasks.

Do not select tasks whose parent project is dead unless explicitly reopened.

---

# 14. WORK MODE

When the user starts a task, enter a dedicated WORK MODE.

Work Mode should dramatically reduce distractions.

Show:

PROJECT
TASK

NEXT ACTION

Elapsed time

Optional session target

Main actions:

# DONE

# BLOCKED

# PAUSE

# PARK IDEA

Do not show irrelevant project lists during Work Mode.

Do not encourage browsing.

Do not show inspirational quotes.

Do not gamify excessively.

The purpose is execution.

---

# 15. FULLSCREEN / FOCUS EXPERIENCE

Provide a focus mode that visually simplifies the interface.

Desktop:

* Hide secondary navigation where practical.
* Keep task context visible.
* Keep timer visible.
* Keep primary action buttons accessible.

Mobile:

* Full-screen-like experience.
* Keep controls reachable.
* Avoid tiny floating buttons that are hard to tap.

---

# 16. SESSION TIMER

Include a work-session timer.

Support:

* Start
* Pause
* Resume
* Stop
* Complete

Do not require Pomodoro.

Let users choose:

* Open-ended
* 15 min
* 25 min
* 45 min
* 60 min
* Custom duration

Default should be open-ended or a reasonable focused session.

The timer must continue correctly if the browser temporarily sleeps.

Do not rely only on incrementing a JavaScript counter every second.

Store start timestamp and calculate elapsed duration from timestamps.

This prevents timer corruption when:

* browser tab sleeps
* device locks
* laptop sleeps
* mobile browser suspends JavaScript

---

# 17. SESSION INTERRUPTION LOGGING

If the user leaves Work Mode, capture the interruption.

Ask:

> Why did you leave?

Options:

* Genuine break
* Needed information
* Needed an asset
* WhatsApp
* Instagram
* YouTube
* AI
* Random research
* New idea
* Other

Allow custom reason.

Do not punish genuine breaks.

The purpose is measurement.

---

# 18. DISTRACTION LOG

Track interruptions during work sessions.

Store:

* timestamp
* reason
* duration if known
* current task

At session end show something like:

SESSION

72 min total

44 min focused

13 min Instagram

7 min AI

8 min random research

The exact calculation can be approximate if the user does not provide exit duration, but do not invent fake precision.

Use truthful estimates.

---

# 19. PARK BUTTON

While working, the user will inevitably get new ideas.

Create a highly accessible:

# PARK

button.

Pressing PARK opens a tiny capture dialog.

Example:

"I should build a website inspiration analyzer."

Save it.

Then automatically return the user to the current work session.

Do NOT navigate to a giant ideas page.

Do NOT encourage the user to explore the new idea immediately.

---

# 20. PARKED IDEAS

Parked ideas should have:

* Title
* Created timestamp
* Optional note
* Source/context
* Tags optional
* Status
* Review date optional

Statuses:

* Parked
* Accepted
* Rejected
* Converted to project

The default state is Parked.

---

# 21. IDEA REVIEW

Create a controlled review area.

During review, each idea gets:

# KEEP

# KILL

# LATER

# TURN INTO PROJECT

Do not let review turn into building.

The purpose of review is decision-making.

---

# 22. INSPIRATION BUDGET

Create a dedicated mechanism for research/inspiration.

The user has a habit of collecting endless website inspiration.

This application must actively restrict that behavior.

When creating a reference session, require:

### WHAT ARE YOU BUILDING?

Example:

Katana website hero

### WHAT ARE YOU TRYING TO SOLVE?

Example:

Hero composition.

Then allow a default maximum of:

# 5 REFERENCES

Each reference must include:

* Image
* Source URL if known
* Note
* "What exactly am I taking from this?"

Example:

"Camera composition."

Not:

"Looks cool."

---

# 23. REFERENCE LIMIT

Once five references have been collected, display:

# BUILD NOW

Then:

> You have enough references. Stop collecting and implement.

Do not allow unlimited collection through a hidden loophole.

Allow an explicit extension only after meaningful execution time.

For example:

"Unlock 5 more references after 30 minutes of active work."

This must be configurable.

---

# 24. REFERENCE SESSION STATE

Reference session states:

* Researching
* Building
* Complete
* Archived

Once switched to Building, the UI should make research less prominent.

The app must encourage transition:

Research → Build

not:

Research → Research → Research.

---

# 25. THINK FIRST

This is another core feature.

The purpose is to rebuild independent reasoning before consulting AI.

When the user wants help making a decision, open:

# THINK FIRST

Require:

### QUESTION

"What hero animation should I use?"

### MY ANSWER

"What do I currently think?"

### WHY

"Why do I believe that?"

### WHAT I DON'T KNOW

"What exactly am I uncertain about?"

Only after those fields are completed should the UI reveal:

# ASK AI

This does NOT call an AI API.

It simply prepares the user to make better use of external AI.

---

# 26. AI RESPONSE REVIEW

After obtaining an external AI response, the user can paste it into COMMANDER.

Fields:

### AI SAYS

Paste response.

### DO I AGREE?

* Yes
* No
* Partially

### MY FINAL DECISION

Required.

This is explicitly designed to prevent the application from becoming another tool that thinks for the user.

---

# 27. DECISION LOG

Save decisions locally.

Each decision stores:

* Question
* Initial belief
* Reasoning
* AI input optionally
* AI response optionally
* Final decision
* Created date
* Review date optional

This creates a personal record of decision-making.

---

# 28. DECISION LOCK

After making a decision, optionally allow:

# LOCK DECISION

For 24 hours.

The user can still override it, but if they do, require:

> What objective information changed?

Do not prevent emergency changes.

The purpose is reducing pointless second-guessing.

---

# 29. PROJECTS

Projects should have minimal structure.

A project contains:

* Name
* Description
* Desired outcome
* Why it matters
* Must-have outcomes
* Nice-to-have outcomes
* Fantasy features
* Current phase
* Next physical action
* Tasks
* Sessions
* References
* Decisions
* Shipping status

---

# 30. PROJECT VISION CONTROL

Every project should have:

## MUST HAVE

What makes the project successful?

## NICE TO HAVE

What improves it but isn't essential?

## FANTASY

Things that would be cool but aren't required.

This exists specifically to prevent:

> "It didn't become what I imagined, so I'll abandon it."

---

# 31. VISION MISMATCH CHECK

Provide a mechanism:

# IT DOESN'T LOOK LIKE MY VISION

When triggered, ask:

### What is objectively wrong?

Require a concrete answer.

Then:

### Is the MUST-HAVE OUTCOME still achievable?

YES / NO

If YES:

> Continue. The project does not need to match your fantasy to be successful.

If NO:

> Revise scope.

Do not automatically encourage restarting the entire project.

---

# 32. PROJECT STATUS

Project states:

* Idea
* Planned
* Active
* Review
* Ready to Ship
* Shipped
* Paused
* Dead

The user must be able to move projects between states.

---

# 33. PROJECT GRAVEYARD

Dead projects should not disappear.

Store them in a Graveyard.

For every killed project capture:

Why was it killed?

Options:

* Not valuable
* Too complex
* Lost interest
* Wrong timing
* Vision changed
* Duplicate
* Scope exploded
* Avoiding difficult work
* Other

This should help reveal patterns later.

---

# 34. SHIP SYSTEM

The application must strongly distinguish:

BUILDING

from

SHIPPING.

When the user declares a project ready:

# READY TO SHIP

Then show a checklist.

Example:

* Core function works
* Required content exists
* Major bugs fixed
* Mobile checked
* Desktop checked
* Final asset exported
* Delivery location ready
* Publish/delivery action identified

Once complete:

# SHIP IT

---

# 35. POLISHING DEFENSE

A user can always say:

"It could be better."

This must NOT indefinitely keep projects from shipping.

If the user attempts to move a ready-to-ship project back into endless building/polish mode, ask:

> What measurable problem are you fixing?

Require a specific answer.

Reject vague reasons such as:

* Doesn't feel premium
* Could look better
* Maybe I should improve it
* Not perfect

Allow:

* Mobile layout broken
* Button doesn't work
* Client requirement missing
* Major typography issue
* Wrong information
* Broken animation
* Export error

---

# 36. SHIP BLOCKERS

A project may be blocked.

Blockers should contain:

* Problem
* Created date
* Required action
* Optional dependency
* Status

Blocked projects should not continuously appear as executable tasks.

---

# 37. SHIPPING LOG

When shipped, store:

* Project
* Date
* Time
* What was shipped
* Destination
* Notes

This is important because the user frequently creates things that never get published.

---

# 38. CONTENT WORKFLOW

Do NOT build a content generator.

The user already has AI for content creation.

Instead create a lightweight content shipping workflow.

Possible states:

* Idea
* Draft
* Assets Ready
* Editing
* Ready
* Scheduled externally
* Published
* Repurposed

The central goal is:

# POST IT

When a piece becomes Ready, make the next step obvious.

---

# 39. CONTENT "POST LATER" DEFENSE

When a piece is marked Ready but not published, require either:

* Actual scheduled date/time entered externally
* Reason for delay
* Explicit park decision

Do not allow infinite "I'll post later."

Show a small warning:

> Ready content does not become published content by itself.

---

# 40. LEARNING SYSTEM

This should not be a course marketplace.

It is a learning execution tracker.

A learning item can contain:

* Topic
* Resource
* URL
* Current lesson
* Next action
* Expected output
* Status

Example:

Topic:
Python

Resource:
YouTube course

Next action:
Watch lesson 7.

Expected output:
Build a small script using dictionaries.

---

# 41. LEARNING COMPLETION RULE

Watching a video is NOT enough to mark a learning item complete.

Support:

WATCH

then:

RECALL

then:

BUILD

then:

PASS

The user should write what they remember.

Then complete a small output task.

---

# 42. LEARNING SESSION

A session should show:

Current lesson

Next action

Expected output

Then:

# START

After watching, the user clicks:

# I WATCHED IT

Then the app changes state to:

# NOW PROVE IT

Require a note or small output.

---

# 43. DAILY MINIMUM

Create a lightweight personal daily minimum.

Keep it intentionally small.

Default categories:

WORK
LEARNING
BODY
PRAYER
PERSONAL

Do not create a giant habit-tracking framework.

Each category gets a simple completion state.

The user should be able to change category labels in Settings.

This feature is supportive, not the primary product.

---

# 44. DAILY COMPLETION

At the end of the day show:

MISSIONS

x / 3 completed

FOCUS

actual work time

DISTRACTIONS

count / categories

SHIP

number shipped

LEARNING

done/not done

DAILY MINIMUM

completed/not completed

Do not use fake productivity scores unless based on actual stored data.

---

# 45. HISTORY

Create a simple history view.

Allow filtering by:

* Day
* Week
* Project
* Task
* Session
* Interruption
* Decision
* Shipped item

The user should be able to answer:

"What did I actually do?"

---

# 46. WEEKLY REVIEW

Keep it short.

Show:

### What got shipped?

### What was worked on?

### Where did time go?

### What kept getting postponed?

### Which distraction appeared most?

### Which projects remained stuck?

### What should be killed?

### What are next week's three major missions?

Do not turn this into a giant journaling screen.

---

# 47. DATA MODEL

Use a robust normalized IndexedDB schema.

At minimum create entities for:

UserSettings
DailyPlans
Missions
Projects
Tasks
WorkSessions
Interruptions
Ideas
ReferenceSessions
References
Decisions
LearningItems
LearningSessions
ShipRecords

Use IDs generated locally.

Use timestamps.

Prefer ISO timestamps / Date serialization consistently.

Include createdAt and updatedAt wherever appropriate.

Do not depend on array indexes as identifiers.

---

# 48. DATA PERSISTENCE REQUIREMENTS

Every user-generated action must persist.

Test:

1. Create project.
2. Refresh.
3. Project remains.

Create mission.
Refresh.
Mission remains.

Start session.
Refresh.
Session state remains correctly recoverable.

Create idea.
Close browser.
Reopen.
Idea remains.

Create references.
Go offline.
Refresh.
References remain.

Mark item done.
Restart application.
State remains.

---

# 49. OFFLINE-FIRST

Once the app has been loaded/installable assets cached, it must function without network access.

Test:

* First normal load
* Reload offline
* Navigate offline
* Create data offline
* Edit data offline
* Delete data offline
* Search offline
* View history offline
* Start timer offline
* Stop timer offline

No feature may silently fail merely because `navigator.onLine === false`.

Do not add unnecessary online checks around local functionality.

---

# 50. PWA

Implement:

* Web App Manifest
* Service worker
* Offline cache
* App icons
* Theme color
* Standalone display mode
* Installability
* Proper application name
* Proper short name
* Splash/startup behavior appropriate to the platform

Provide sensible app metadata.

The app must be installable on Android and desktop browsers supporting PWAs.

---

# 51. SERVICE WORKER SAFETY

Do not blindly cache everything.

Ensure updates can reach the user.

Avoid stale application shells that prevent new builds from loading.

Handle service worker updates safely.

Provide an update/reload mechanism if appropriate.

Test:

1. Install app.
2. Deploy new version.
3. Open old cached version.
4. Verify updated assets can eventually replace old assets without corrupting IndexedDB.

Never delete user data during version updates.

---

# 52. DATABASE MIGRATIONS

Plan IndexedDB schema versioning.

If the database schema changes:

* Migrate existing data.
* Never silently wipe the database.
* Preserve backward-compatible fields where possible.
* Test migration on realistic old data.

---

# 53. EXPORT / IMPORT

This is mandatory.

Add:

# EXPORT DATA

Export all user data to a JSON file.

Add:

# IMPORT DATA

Allow restoring from exported JSON.

Validate imported structure.

Reject malformed files safely.

Never wipe existing data merely because an import is invalid.

For valid imports, provide a clear strategy:

* Replace all
* Merge

If only one strategy is implemented, clearly state it.

---

# 54. BACKUP SAFETY

Before destructive operations, create clear warnings.

For:

* Delete all data
* Import replace
* Factory reset

Require confirmation.

For especially destructive operations, require an explicit confirmation phrase or second confirmation.

---

# 55. DELETE BEHAVIOR

Deleting an item must behave predictably.

Consider relationships.

Example:

Deleting project:

Warn:

> This project contains 12 tasks, 4 sessions, and 3 decisions.

Offer:

* Archive project
* Delete project and related data
* Cancel

Never silently orphan dozens of records.

---

# 56. SEARCH

Provide local search over:

* Projects
* Tasks
* Ideas
* Decisions
* References
* Learning items
* Ship records

Search must work offline.

Search should be fast.

Do not require exact capitalization.

---

# 57. KEYBOARD SHORTCUTS

Desktop users should have useful shortcuts.

Examples:

N
New task/mission

W
What Now

P
Park idea

S
Ship

T
Think First

Space
Start/pause timer when appropriate

Escape
Close modal

Do not trigger shortcuts while typing into text inputs.

Display shortcuts in tooltips or help.

---

# 58. MOBILE GESTURES

Do not depend on gestures alone.

Support touch interaction where helpful:

* swipe between relevant states if useful
* bottom navigation
* large buttons
* touch-friendly controls

But every important feature must remain accessible with taps.

---

# 59. NOTIFICATIONS

Do NOT depend on push notifications.

This is an offline local app.

You may implement optional local/browser notifications only if they work reliably, but they are NOT required for core functionality.

The application must remain complete without notifications.

---

# 60. SETTINGS

Settings should include:

* Name
* Default session duration
* Reference limit
* Inspiration unlock requirement
* Daily mission limit
* Theme preference
* Accent color
* Week start day
* Daily minimum labels
* Keyboard shortcut toggle
* Export data
* Import data
* Reset app

Keep Settings simple.

---

# 61. NO ACCOUNT

There should be no login.

There should be no "create account" page.

There should be no email verification.

The application is personal and local.

---

# 62. PRIVACY

All normal data stays in the user's browser.

Do not send user data to an external server.

Do not add tracking.

Do not collect analytics.

Do not embed advertising.

---

# 63. ERROR HANDLING

Every operation that can fail must have graceful handling.

Examples:

* IndexedDB unavailable
* Storage quota exceeded
* Invalid import file
* Corrupt data
* Service worker error
* Permission denied
* Timer state invalid
* Missing related record
* Old database schema
* malformed URL
* failed image file load

Do not show raw JavaScript stack traces to users.

Provide useful error messages.

---

# 64. STORAGE QUOTA

Because references may include images, design storage carefully.

Do not automatically store massive original-resolution images forever.

Compress images client-side before storing where practical.

For stored reference images:

* Resize sensibly
* Compress
* Preserve useful visual quality
* Store efficient formats where browser support allows

Show approximate storage usage if feasible.

If storage becomes constrained, clearly tell the user.

---

# 65. IMAGE REFERENCES

References may be:

* uploaded local image
* pasted image if technically supported
* URL
* screenshot file

Do not rely on external image URLs remaining available forever.

Prefer storing user-provided local files in IndexedDB when feasible.

---

# 66. MODALS AND FORMS

Avoid giant forms.

Use progressive disclosure.

For creating:

Project
Mission
Task
Idea
Decision
Reference

only ask essential information first.

Optional fields can be expanded.

Forms must preserve partially typed data when practical.

Do not lose text because a modal accidentally closes.

---

# 67. UNSAVED CHANGES

If a user has typed substantial content into a form and attempts to close it, warn appropriately.

Do not constantly nag for trivial text changes.

---

# 68. EMPTY STATES

Every major screen needs useful empty states.

Bad:

"No data."

Good:

"No active project yet."

Then:

"Create the thing you're currently trying to finish."

Primary action should always be obvious.

---

# 69. FIRST-RUN EXPERIENCE

First launch should NOT show a complex onboarding carousel.

Instead show a short setup:

1. What do you want COMMANDER to call you?
2. What are your normal work hours?
3. What daily minimum categories do you want?
4. Create today's first mission.

Then immediately enter execution mode.

The first experience should take less than a few minutes.

---

# 70. DEMO DATA

During development, include optional seed/demo data.

But never insert fake demo data into a normal fresh user installation without explicit consent.

Add:

# LOAD DEMO DATA

only in a developer/demo mechanism.

---

# 71. ACCESSIBILITY

Support:

* Keyboard navigation
* Visible focus state
* Semantic HTML
* Proper labels
* Accessible buttons
* Screen-reader-friendly names
* Sufficient contrast
* Reduced motion preference

Do not communicate state through color alone.

---

# 72. REDUCED MOTION

Respect:

`prefers-reduced-motion`

Animations should be subtle and optional.

The app is about focus, not spectacle.

---

# 73. PERFORMANCE

Target fast load times.

Avoid:

* giant libraries
* unnecessary animation frameworks
* enormous bundles
* repeated expensive rendering
* excessive local image processing

Use lazy loading where appropriate.

Avoid storing redundant state.

---

# 74. STATE MANAGEMENT

Do not create multiple conflicting sources of truth.

Persistent application state should have clear ownership.

Do not keep critical database data only in React state.

Database persistence is authoritative.

UI state can remain local.

---

# 75. CONCURRENCY AND RAPID CLICKING

Test what happens if the user:

* clicks Save twice quickly
* clicks Complete twice
* presses Start repeatedly
* clicks Park repeatedly
* opens the same modal multiple times
* refreshes during a save
* closes app during save

The application must avoid duplicate records and corrupted states.

---

# 76. TIMER EDGE CASES

Explicitly test:

* Browser minimized
* Device locked
* Laptop sleep
* Tab backgrounded
* User changes system time
* Timer crosses midnight
* User closes app
* App reopens
* User pauses and resumes
* Multiple tabs open

Do not trust a simple interval counter.

---

# 77. DATE EDGE CASES

Test:

* Midnight
* New day
* New week
* Month change
* Year change
* timezone changes
* daylight-saving environments even though the target user may not use DST

Store timestamps consistently.

Display dates in local time.

---

# 78. MULTIPLE TABS

If possible, handle multiple open tabs gracefully.

At minimum, prevent catastrophic state loss.

Where practical, use BroadcastChannel or storage events to reflect changes between tabs.

Do not make this more complex than necessary.

---

# 79. TASK DEPENDENCIES

Do not create a giant dependency-management system.

Simple task dependency support is acceptable if useful.

Example:

Task B cannot begin because Task A is incomplete.

The app can show:

> Blocked by Task A.

But avoid turning Commander into Jira.

---

# 80. TASK SIZE

Tasks that take several hours should be breakable into smaller next actions.

Example:

Bad:

"Build portfolio."

Better:

"Create hero layout."

Better:

"Implement hero image layer."

Better:

"Position hero PNG at desktop width."

The app should gently encourage smaller actions.

---

# 81. QUICK CAPTURE

Global quick-capture should allow fast entry of:

* Idea
* Task
* Distraction
* Note
* Decision

It should take only seconds.

The purpose is to prevent thoughts from hijacking active work.

---

# 82. GLOBAL COMMAND MENU

Optional but recommended.

Create a command palette.

For desktop:

Ctrl/Cmd + K

Allow:

"Start current task"

"Park idea"

"Create mission"

"What now?"

"Ship"

"Think first"

"Search"

On mobile, expose this through a visible button.

---

# 83. NO FAKE ANALYTICS

Any statistic shown must be calculated from stored data.

Never display:

"Productivity +37%"

unless there is a real calculation behind it.

Prefer simple truthful metrics:

Actual work time
Tasks completed
Tasks shipped
Interruptions
Most common distraction
Projects completed
Projects stuck

---

# 84. THE MOST IMPORTANT METRIC

The application should emphasize:

# SHIPPED

rather than:

# TASKS CREATED

A user can create 100 tasks and accomplish nothing.

The product must visually reinforce that completion and shipping matter.

---

# 85. OPTIONAL EXECUTION SCORE

A score may exist, but only if it is transparent.

Possible calculation:

* Mission completion
* Actual focused work
* Shipping
* Avoided distractions

But do NOT punish rest.

Do not create shame mechanics.

Do not manufacture pseudo-science.

---

# 86. PSYCHOLOGICAL DESIGN

The product should be strict without becoming hostile.

Use language like:

> Stop planning. Start the next action.

> You have enough references. Build.

> This does not need to be perfect to ship.

> You already chose today's three missions.

> That's a new idea. Park it.

Avoid:

> You're lazy.

> You failed.

> You're wasting your life.

The app should create pressure through structure, not insults.

---

# 87. CONTENT SHIP EXAMPLE

The application must support this flow:

Idea

↓

Draft

↓

Assets

↓

Ready

↓

SHIPPED

At Ready:

Show:

# POST IT

The system must not care which external platform is used.

It only tracks the state.

---

# 88. PORTFOLIO EXAMPLE

A project could be:

Portfolio

Must-have:

* Homepage exists
* Projects visible
* Contact method visible
* Mobile works

Nice:

* Advanced animations
* Case studies
* Extra pages

Fantasy:

* World-class cinematic experience

The app should make this hierarchy visible.

---

# 89. WEBSITE INSPIRATION EXAMPLE

Reference session:

Project:
Katana Website

Problem:
Hero composition

Reference limit:
5

Reference #1:

Image

What I'm taking:
Composition

Reference #2:

Image

What I'm taking:
Typography

Then:

BUILD.

This prevents Pinterest becoming a substitute for work.

---

# 90. DATA SAFETY PRINCIPLE

Never use destructive migrations.

Never clear IndexedDB to fix a development issue.

Never silently reset data.

Never use fake seed data in production.

Never assume a record exists.

Always check.

---

# 91. ROUTING

Potential routes:

/
/today
/now
/work
/park
/think
/projects
/projects/:id
/ship
/learning
/history
/settings

Routes are optional if another architecture provides an equally robust UX.

Do not create routes simply to increase complexity.

---

# 92. RESPONSIVE NAVIGATION

Desktop:

Sidebar or compact navigation.

Mobile:

Bottom navigation for primary destinations.

Primary mobile destinations should likely be:

Today
Now
Work
Park
More

Do not create a 10-item bottom navigation bar.

---

# 93. UI HIERARCHY

Every screen should have:

ONE dominant action.

Example:

Today:
START NEXT ACTION

What Now:
START

Work:
DONE

Ship:
SHIP IT

Think:
MAKE DECISION

Park:
CAPTURE

Do not make five buttons visually equal.

---

# 94. TOASTS

Use concise feedback:

"Mission created."

"Idea parked."

"Session saved."

"Decision locked."

"Data exported."

Avoid intrusive notification spam.

---

# 95. CONFIRMATION AFTER IMPORTANT ACTIONS

For actions such as:

* delete
* kill project
* reset
* replace import
* overwrite data

require confirmation.

For simple actions such as:

* complete task
* park idea

use lightweight confirmation/undo where appropriate.

---

# 96. UNDO

Where practical, support undo for accidental:

* deletion
* completion
* parking
* archiving

Especially on mobile.

---

# 97. SEARCHABLE HISTORY

A completed task should not disappear forever.

The user must be able to find it later.

This provides proof that work actually happened.

---

# 98. DEVELOPMENT MODE

Add a development-only debug area or documented development tooling allowing:

* inspect database
* seed test data
* clear test data
* simulate offline
* inspect PWA status
* inspect storage errors
* test migration

Do not expose destructive debugging tools in normal production UI.

---

# 99. TESTING REQUIREMENT

This is CRITICAL.

Before claiming completion, perform real verification.

Do not merely compile the project.

Test the actual application behavior.

---

# 100. REQUIRED TEST CATEGORIES

## A. Fresh install

* App opens
* Setup works
* No fake data
* Database initializes

## B. CRUD

For every major entity:

Create
Read
Update
Delete
Refresh
Reopen

## C. Persistence

Test browser restart.

## D. Offline

Disable network and retest core functionality.

## E. PWA

Install and relaunch.

## F. Mobile

Test small viewport and touch interaction.

## G. Desktop

Test keyboard and layout.

## H. Timer

Test sleep/background/refresh.

## I. Import/export

Export then import into clean state.

## J. Error cases

Malformed data, missing relations, duplicate actions.

## K. Navigation

Every route must load and recover correctly.

---

# 101. REQUIRED END-TO-END TEST SCENARIO

Perform this complete scenario before saying DONE:

### Step 1

Launch fresh app.

### Step 2

Create project:

"Portfolio"

### Step 3

Add:

Must-have:
Homepage works.

Nice-to-have:
Animations.

Fantasy:
Cinematic masterpiece.

### Step 4

Create mission:

"Finish portfolio hero."

### Step 5

Set next action:

"Open hero file and implement structure."

### Step 6

Go to What Now?

Verify that this action is selected.

### Step 7

Start work.

### Step 8

Let timer run.

### Step 9

Refresh the page.

Verify session state remains correct.

### Step 10

Park a new idea.

Verify it saves and returns to Work Mode.

### Step 11

Record interruption:

Instagram.

Verify it appears in session history.

### Step 12

Mark task complete.

### Step 13

Move project to Review.

### Step 14

Attempt to polish without objective reason.

Verify the app challenges the user.

### Step 15

Complete shipping checklist.

### Step 16

Ship project.

Verify ship record.

### Step 17

Open History.

Verify project appears.

### Step 18

Export all data.

### Step 19

Clear test environment.

### Step 20

Import exported file.

Verify all important records return correctly.

### Step 21

Disable network.

Repeat core operations.

### Step 22

Install PWA.

Close browser.

Reopen installed app.

Verify data survives.

If any step fails, fix it before claiming completion.

---

# 102. FAILURE-DRIVEN TESTING

Also deliberately test these weird cases:

1. User creates mission, then immediately refreshes.
2. User double-clicks save.
3. User closes modal with text entered.
4. User starts timer twice.
5. User pauses timer twice.
6. User completes task twice.
7. User deletes project containing tasks.
8. User deletes project containing sessions.
9. User imports malformed JSON.
10. User imports valid JSON with unknown fields.
11. User imports duplicate IDs.
12. User tries to import empty file.
13. User is offline.
14. IndexedDB throws an error.
15. Browser blocks storage.
16. User opens two tabs.
17. User changes date at midnight.
18. User leaves app for several hours.
19. Device sleeps during timer.
20. App receives an update after installation.
21. User tries to add a fourth daily mission.
22. User collects five references.
23. User tries to collect a sixth.
24. User starts another project while one task is active.
25. User kills a project accidentally.
26. User archives a project.
27. User restores an archived project.
28. User marks a blocked task as done.
29. User removes a blocker.
30. User switches from mobile to desktop.
31. User uses keyboard shortcuts while typing.
32. User pastes huge text into a field.
33. User uploads a very large image.
34. User uploads unsupported file type.
35. User deletes a reference while it's being viewed.
36. User reloads during an active save.
37. User loses network while using a local-only feature.
38. User changes device orientation.
39. User uses 320px viewport.
40. User uses reduced-motion setting.
41. User has no existing projects.
42. User has hundreds of ideas.
43. User has hundreds of completed tasks.
44. User has a year of history.
45. User clears browser cache.
46. User reinstalls PWA.
47. User opens the application after a long period.
48. User system clock changes.
49. User's local storage quota fills.
50. User rapidly navigates between routes.

The application should fail gracefully.

---

# 103. VISUAL QA

Do not only test logic.

Inspect the actual interface at:

320px
375px
390px
412px
768px
1024px
1440px

Check:

* overflowing text
* broken buttons
* hidden controls
* modal width
* navigation
* scrolling
* input usability
* touch targets
* timer visibility
* contrast
* truncation
* empty states

Correct every obvious usability issue.

---

# 104. BROWSER TESTING

At minimum verify in Chromium-based desktop/mobile emulation.

Where feasible test:

* Chrome
* Edge
* Android Chrome

Do not rely on unsupported browser behavior.

---

# 105. BUILD VALIDATION

Before saying complete, verify:

* TypeScript passes
* Build passes
* Lint passes where configured
* Tests pass
* PWA manifest valid
* Service worker generated
* No console errors during normal use
* No broken routes
* No missing imports
* No obvious accessibility errors
* No dead buttons

---

# 106. NO PLACEHOLDERS

Before completion search the codebase for:

TODO
FIXME
coming soon
placeholder
stub
mock
fake data
temporary

Anything remaining must be intentional and documented.

Do not claim a feature is implemented if it is merely represented visually.

---

# 107. NO FAKE INTERACTIONS

Every button must do something meaningful.

If a feature cannot be fully implemented, remove it rather than displaying a fake control.

Examples of unacceptable behavior:

* Button changes color but does nothing.
* Timer visually counts while underlying session isn't stored.
* "Export" downloads an empty JSON.
* "Import" accepts file but doesn't restore data.
* "Offline" screen exists but app actually fails offline.
* "Ship" changes text but creates no ship record.
* "Think First" stores nothing.
* "Park" opens a modal but loses data.
* "What Now?" randomly chooses tasks instead of using actual priority logic.

---

# 108. CODE QUALITY

Code must be readable.

Use:

* clear TypeScript types
* reusable components
* predictable naming
* small focused functions
* proper error handling
* comments only where useful
* no giant 2000-line component if avoidable

Do not over-engineer.

Build the simplest architecture that can reliably support the requirements.

---

# 109. SECURITY

Because data is local:

* sanitize rendered user content
* do not use dangerous HTML injection unnecessarily
* validate imported JSON
* validate URLs
* never execute imported code
* never use imported values directly inside dangerous APIs

---

# 110. ACCESSIBILITY TEST CHECKLIST

Verify:

* keyboard can reach buttons
* focus remains visible
* modal focus is sensible
* Escape closes dialogs
* labels are associated with inputs
* icon-only buttons have accessible labels
* color isn't the only state indicator
* text remains legible
* reduced motion works

---

# 111. PERFORMANCE TEST CHECKLIST

Verify:

* initial UI loads quickly
* navigation is fast
* database reads are efficient
* large history doesn't freeze UI
* hundreds of ideas don't make app unusable
* large reference collections are paginated/lazy loaded if necessary

---

# 112. DATA ARCHITECTURE RULE

Use database queries rather than loading the entire database into memory unnecessarily.

For example, History should query only what it needs.

Do not render 10,000 records at once.

Use pagination, virtualization, or incremental loading if required.

---

# 113. FUTURE EXTENSIBILITY

Architect cleanly enough that future versions could optionally add:

* AI assistance
* desktop packaging
* optional cloud sync
* calendar integration
* browser extension
* website blocking
* advanced analytics

BUT DO NOT IMPLEMENT THESE NOW unless required by another section.

The first version is about reliable offline execution.

---

# 114. WHAT NOT TO BUILD

Do NOT build:

* generic habit tracker
* generic notes app
* generic calendar
* generic to-do list
* generic AI chatbot
* content generator
* AI writing assistant
* social media scheduler
* inspirational quote engine
* giant productivity dashboard
* reward points economy
* unnecessary gamification
* login system
* backend
* cloud database
* subscription system

COMMANDER is an **execution control system**.

---

# 115. MVP PRIORITY ORDER

Build in this order:

## PHASE 1

Foundation

* React
* TypeScript
* Tailwind
* IndexedDB/Dexie
* PWA
* responsive shell

## PHASE 2

Core execution

* Today
* Missions
* What Now
* Tasks
* Work Mode
* Timer
* Park

## PHASE 3

Completion

* Projects
* Vision control
* Ship system
* Shipping log
* Project graveyard

## PHASE 4

Thinking

* Think First
* AI response review
* Decision log
* decision lock

## PHASE 5

Research control

* Inspiration budget
* Reference sessions

## PHASE 6

Learning

* Learning workflow
* Recall
* Build proof

## PHASE 7

Support systems

* History
* Weekly review
* Daily minimum
* Search
* Import/export
* Settings

## PHASE 8

Hardening

* Edge cases
* Offline verification
* PWA verification
* mobile QA
* performance
* accessibility
* migration testing

---

# 116. DEVELOPMENT WORKFLOW

Do NOT implement the entire application blindly before testing.

Instead build in vertical slices.

For each major module:

1. Implement UI.
2. Implement data layer.
3. Implement real persistence.
4. Connect interactions.
5. Test normal flow.
6. Test failure cases.
7. Test refresh.
8. Test offline.
9. Fix bugs.
10. Only then continue.

Do not accumulate untested modules.

---

# 117. REQUIRED SELF-CHECK AFTER EACH PHASE

Before continuing, ask internally:

### Does the UI work?

### Does the data work?

### Does persistence work?

### Does refresh work?

### Does mobile work?

### Does offline work?

### Do edge cases work?

### Are there fake controls?

### Are there console errors?

Only proceed once the phase is genuinely functional.

---

# 118. DEFINITION OF DONE

COMMANDER is NOT done when:

* the UI looks finished
* routes exist
* buttons exist
* components compile
* animations work

COMMANDER is done only when:

1. Core flows function.
2. Data persists.
3. Offline mode functions.
4. PWA installs.
5. Mobile works.
6. Desktop works.
7. Timer survives lifecycle interruptions.
8. Export/import works.
9. Projects/tasks/ideas/decisions are genuinely stored.
10. Shipping workflow genuinely records completion.
11. No critical feature is mocked.
12. Normal and weird use cases were tested.
13. Build passes.
14. TypeScript passes.
15. No obvious console errors.
16. Responsive QA passes.
17. Accessibility basics pass.
18. Application remains usable with a large amount of local data.

---

# 119. FINAL DELIVERY REQUIREMENT

At the end, provide a concise implementation report containing:

## Built

List every completed major feature.

## Verified

List which workflows were actually tested.

## Edge cases tested

List the important failure cases.

## Known limitations

Be honest.

## How to run

Exact commands.

## How to build

Exact production build commands.

## How to install as PWA

Brief instructions.

## Database

Describe where/how local data is stored.

## Test status

Report actual results, not guesses.

DO NOT SAY "100% COMPLETE" merely because the UI has been generated.

Only claim completion after real verification.

---

# 120. FINAL INSTRUCTION TO THE CODING AGENT

You are building software for someone whose biggest problem is **not lack of information. It is failure to execute.**

Therefore every product decision should answer this question:

> **Does this help the user do the next necessary thing, or does it give them another place to hide?**

When those two conflict:

# CHOOSE EXECUTION.

Do not make COMMANDER beautiful at the expense of being useful.

Do not make it complex because complex software looks impressive.

Do not give the user 100 options when one decision will do.

Do not optimize for screenshots.

Do not optimize for feature count.

Optimize for this loop:

**DECIDE → START → FOCUS → FINISH → SHIP → REVIEW → REPEAT**

Build that loop extremely well.

And before declaring the project finished, actually use every major workflow yourself through the UI and verify that the underlying data changes correctly.

If something does not work, fix it.

Do not explain why it should work.

Make it work.
