# Session Persistence

## User Value

A user can save the current study set, reload the page, and continue without another model request. The most recently updated session is restored automatically, and up to eight sessions remain selectable in the library.

## Data Format

Local storage contains an envelope:

```text
version: 2
sessions:
  id
  sourceText
    studySet
      generation targets and count modes
  createdAt
  updatedAt
```

`SavedSessionEnvelopeSchema` validates the complete stored value after JSON parsing. Version 2 persists continuation progress. A narrow version-1 reader restores older fixed-count sessions as completed 5/5 plans; malformed JSON, unsupported versions, wrong shapes, and invalid nested study sets are ignored rather than rendered.

## Update Behavior

Saving an already loaded session updates it in place and preserves `createdAt`. New and updated sessions sort by `updatedAt`; the oldest entry falls off after the eighth session.

If local storage throws because of quota, privacy mode, or browser policy, the in-memory library remains usable for the current tab and the UI reports that persistence failed.

## Why Local Storage

- The assignment does not require authentication.
- No database or account lifecycle is needed.
- Stored study sets are small and synchronous reads happen only during initialization.
- It demonstrates schema versioning and untrusted persisted-data handling within scope.

## Alternatives Rejected

- IndexedDB is better for large/offline datasets but adds asynchronous database ceremony here.
- Server persistence requires identity and a data-retention policy.
- Saving raw model text would bypass the validated domain boundary.

## Tests

- Malformed and structurally invalid stored values.
- Versioned write and validated readback.
- Update-in-place semantics.
- Eight-session limit and newest-first ordering.
- Stable storage key.
- Version-1 fixed-count migration.

## Interview Questions

**Why validate data written by our own app?** Storage can outlive deployments, be edited by extensions or devtools, or contain an older schema.

**How is version 1 migrated?** The reader checks the current envelope first, then a narrow legacy envelope. `StudySetSchema` supplies completed 5/5 generation defaults, and the next save writes version 2.
