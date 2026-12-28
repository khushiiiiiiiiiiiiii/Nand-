# Security Specification: Limitless Stack Study Hub

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`tasks`, `flashcards`, `notes`, `chats`, `quizResults`, `topicNotes`) belongs exclusively to the authenticated owner whose `request.auth.uid == userId`.
2. No PII (email, phone, address) is stored in Firestore documents.
3. All write operations require `request.auth != null && request.auth.token.email_verified == true`.
4. All document IDs (`userId`, `taskId`, `cardId`, `noteId`, `messageId`, `resultId`, `topicId`) must pass `isValidId()` (`size() <= 128`, regex `^[a-zA-Z0-9_\-]+$`).
5. Every `create` verifies exact required and allowed keys (`hasAll` + `hasOnly`), exact field types, strict size/numeric bounds, `ownerId == request.auth.uid` (or `userId == request.auth.uid`), and `createdAt == request.time`.
6. Every `update` invokes its `isValid[Entity]` helper first, uses action-based `affectedKeys().hasOnly(...)`, protects immutable fields (`userId`/`ownerId`, `createdAt`, `topicId`), and enforces `updatedAt == request.time`.
7. Quiz results (`quizResults`) and chat messages (`chats`) are append-only (or deletable by owner) and reject client-side updates.
8. Every `list` rule enforces owner-only scoping (`isOwner(userId) && resource.data.ownerId == request.auth.uid`).

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Cross-user read** on `/users/victimUid/notes/note1` by `attackerUid`.
2. **Shadow field injection** on create of `/users/uid/tasks/t1` with extra key `isAdmin: true`.
3. **Owner spoofing** on create of `/users/uid/notes/n1` with `ownerId: "otherUid"`.
4. **Unverified email write** where `request.auth.token.email_verified == false`.
5. **ID poisoning** creating `/users/uid/flashcards/` with a 200-char ID or invalid characters (`$bad!`).
6. **Oversized payload DoW** creating `/users/uid/notes/n1` with `content` > 120000 chars.
7. **Forged timestamp** creating `/users/uid/tasks/t1` with client `createdAt` != `request.time`.
8. **Immutable field mutation** updating `ownerId` or `createdAt` on `/users/uid/flashcards/c1`.
9. **Value poisoning** updating `score` on `/users/uid/quizResults/r1` (updates disallowed) or setting `reviews: "many"` on flashcard update.
10. **Unbounded array** updating `completedTopics` on `/users/uid` with > 100 entries or non-string first element.
11. **Invalid enum state** creating `/users/uid/flashcards/c1` with `status: "hacked"`.
12. **Blanket list scraping** attempting `list` on `/users` or another user's `/users/victimUid/chats`.
