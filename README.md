# Gating the UI is not access control

A small, runnable illustration of a bug that passes code review.

An interface is built from permission guards. Each guard is correct: it asks
whether the signed-in role may perform an action on a resource, and renders
accordingly. The screen that results looks locked down — a user sees six
records, because six records are theirs.

The API that fed that screen returned forty.

Nothing was bypassed. No devtools trick, no forged request. The page asked for
a list, and the server answered with every row in the table, because the only
thing standing between the caller and the collection was a boolean that said
"yes, you may read records of this kind" — which was true, and which says
nothing at all about *which*.

![Six records on screen, forty in the response](docs/ui-gated-api-unfiltered.png)

*Left: the gated interface, showing the six records that belong to the signed-in
user. Right: the response that built it, carrying all forty.*

## Run it

```sh
pnpm install
pnpm dev
```

Then open http://localhost:3000. No database to provision: the API starts an
in-memory MongoDB, seeds forty synthetic records and four roles, and throws it
all away on exit. Set `MONGODB_URI` to use a real server instead.

## The three scenes

**1. The gate looks right.** Signed in as the attending doctor, six records
are listed. `Edit` is visible; `Delete` is not, because that role has no
`delete` action. Every guard on the page is doing its job.

**2. The gate is cosmetic.** The panel on the right shows the response that
built the screen: **6 shown in the UI · 40 in the response**. The browser
received every record. Switch to the receptionist and the UI shows all forty,
because that role declares no condition the frontend can filter on — the same
response, differently displayed.

**3. The boundary exists.** Press `enforce`. Same role, same request, and the
response now carries six. The filter went into the query.

![The same screen, now with six in the response](docs/enforce-filter-applied.png)

*Nothing on the page changed but the panel. The interface was never what was wrong.*

## Three states, not two

The reason this bug is easy to ship is that most permission systems model two
states when there are three.

| question | shape | where it lives |
|---|---|---|
| May you act on this kind of thing at all? | boolean | `services/authorize.ts` |
| Which rows? | a query filter | `services/scopeFilter.ts` |
| What if the rule can't be evaluated? | a report | `unenforceable` |

The second is the one that gets skipped, because it does not fit the shape of
the first. There is no true/false answer to "may this user read records" when
the intended rule is "some of them". A boolean check that returns `true` and
then lets an unfiltered `find()` through is how row-level access control
quietly does not exist.

So `scopeFilter` returns a filter rather than a verdict:

```ts
const scope = await resolveScope(req.user, "patient", "read");
if (!scope.allowed) { /* 403 */ }
const rows = await Patient.find(scope.filter);
```

Use it *alongside* the boolean check, never instead of it. The middleware
answers whether you may call the endpoint; the filter answers what comes back.

### The third state is not optional

A rule can be declared and be impossible to evaluate. The `receptionist` role
here claims `own_branch_only`, and nothing in the data model records a branch —
so the honest answer is neither "allowed" nor "denied" but "this cannot be
answered, and rows are *not* restricted by it". `resolveScope` reports it, once
per condition, and the response says so in `X-ABAC-Unenforceable`.

A decision object whose `unenforceable` nobody reads is the same failure as no
boundary at all, one layer up.

![Forty rows under enforcement, with own_branch_only reported as unenforceable](docs/unenforceable-condition.png)

*The receptionist under full enforcement: forty rows, because the one condition
their role declares cannot be answered. Reported, not assumed.*

## Two details worth copying

**404, not 403, for an out-of-scope record.** A 403 says "this exists and you
may not see it", which discloses exactly what the scoping hides. Merging the
scope and the id into one query (`withId`) makes the two cases identical to the
caller by construction, rather than by remembering to conflate them at every
call site.

**Three modes, and an unrecognised value means off.**

| `ABAC_SCOPING` | filter computed | filter applied |
|---|---|---|
| unset / unrecognised | no | no |
| `observe` | yes | **no** |
| `enforce` | yes | yes |

`observe` exists so logs can be read against real traffic before rows start
disappearing. Turning row-level scoping straight on, against data whose
ownership is incompletely backfilled, is how a security fix takes production
down and gets reverted at 2am. And a misspelled `enfroce` must not fail open
into enforcement — nor fail closed into hiding everything.

**This is why the demo ships with scoping off by default.** That is not the
bug being left in for effect; it is the realistic state of a system that has
built the filter and not yet finished wiring it, which is a far more common
place to be than either fully enforced or entirely naive.

## What this is not

The frontend's `mine-ids` call resolves ownership *correctly*, every time,
whatever the mode. That is deliberate, and it is the heart of why the bug
survives: both halves look reasonable in isolation. A reviewer reading the
component sees a filter on a list. A reviewer reading the controller sees a
permission check. Neither sees the gap, because the gap is between them.

All names, records and conditions here are invented.

## Layout

```
api/src/
  services/authorize.ts         boolean: may you act at all
  services/scopeFilter.ts       which rows — returns a filter
  services/scopeEnforcement.ts  mode gate, withId, unenforceable reporting
  middleware/requirePermission.ts
  controllers/patientController.ts
web/
  components/PermissionGuard.tsx  correct, and not a boundary
  components/RawPanel.tsx         what the API actually returned
  app/page.tsx                    the client-side filter
```

## License

MIT. The point of the two details above is that you copy them, so there is a
licence here saying you may.
