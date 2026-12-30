# Inspection of the museum app

29 December 2026. The app was inspected and improved in a separate test copy, with test data. Nothing was changed in AI Studio or Firebase.

## Result

The booking core was already strong: the original 62 tests passed, prices and places are checked on the server, staff pages need an allowed Google account, and visitors cannot read the database. The weak points were some exposed files, a few wrong rules and a plain design.

| Check | Before | After |
|---|---|---|
| Automatic tests | 62 of 62 | 102 of 102 (40 new) |
| Code a visitor downloads first | 777 KB | 367 KB |
| Accessibility scan, 27 page views | A few faults | No faults found |
| Sideways scrolling, 320 to 1440 px, both languages | Not all sizes tested | None on the pages tested |

## Faults found and fixed

**Security**

1. The upgrade prompts, with the art hunt answers, could be downloaded by anyone.
2. In the preview, server code, hunt answers and staff emails could also be downloaded.
3. One device could hold places without limit. Now it can start 60 bookings in 10 minutes.

**Rules and data**

4. Finished entry times were still sold. In the evening, the app offered today's 10:00. A time now closes when its hour ends, online and at the desk.
5. The age group was already set to "30 to 59". Visitors who skipped it were counted there, which makes the under-30 result too low. Now each visitor must choose, and "Prefer not to say" is allowed.
6. A gallery link called "Next artwork" opened the same artwork.

**Added after trying the finished app**

- A friend's invitation for the 10:00 entry ended at 10:00, although tickets were still sold until 11:00. Both now close at 11:00. Event invitations still end when the event starts.

**Design and use**

7. New home page: artwork of the day, next free entry, stories, hunt, tour, shop, next event and galleries.
8. New menu, phone bar and footer. The basket is always visible, and staff links are now one link.
9. Computer screens use the full width. Events have pictures, and an event that has started has no booking button.
10. Stories fill the screen.
11. Dates read "Tue 29 Dec" instead of "2026-12-29", and tickets have "Add to calendar".
12. Each page has its own browser title, and there is a page for wrong addresses.

## New: Artists section

- 42 real Egyptian painters and sculptors, with search in English and Arabic, filters and a page for each artist.
- Life and art texts are in both languages. Work titles and awards stay in English, as in the sources.
- There are no artwork pictures yet, because they need permission.
- 13 artists have only one source, and 14 pages tell visitors that sources differ. The full notes are in `Artists/Modern Egyptian Artists.html`.

## Update: more artists and photos

This is a separate patch, in the folder `Artists and photos update`.

- The list grew from 42 to 74 artists, 21 of them women. All 117 automatic tests pass (15 new).
- Managers have a new page, "Artist photos". Each photo needs a credit and a confirmed permission.
- Only managers can add or remove photos. The server refuses other files, large files and unsafe links.
- 25 artists have only one source, and 25 pages tell visitors that sources differ.
- No photos are included. The feature was tested with drawings, not with your real Firebase project.

## What I could not test

- The app with your real Firebase project and real Google sign-in
- The camera scanner on a real phone
- Many visitors at the same time

## Before you call it a real product

These need the museum or money, not more code: real payment, real emails, real artwork photographs, a privacy review, and testing with 5 to 8 real young visitors.

The request limits are kept in memory, so they restart with the server. This is enough for a demo, not for a public launch.

## New Arabic text to check

A native reader should check these before the presentation, and also the Artists section: its menu words, 74 life texts and 74 art texts.

| English | Arabic |
|---|---|
| Daily. Entry times from 10:00 to 15:00 | يوميًا. مواعيد الدخول من 10:00 إلى 15:00 |
| Choose an age group | اختر الفئة العمرية |
| Choose an age group for each visitor. "Prefer not to say" is fine. | اختر الفئة العمرية لكل زائر. يمكنك اختيار "أفضّل عدم الإجابة". |
| Closed | انتهى |
| Skip to content | انتقل إلى المحتوى |
| Staff | للموظفين |
| Add to calendar | أضف إلى التقويم |
| Artwork of the day | عمل اليوم الفني |
| Make it your visit | اجعل الزيارة على طريقتك |
| Six clues. One team. Find the art that others walk past. | ستة ألغاز وفريق واحد. اكتشفوا فنًا يمر به الآخرون دون أن يلاحظوه. |
| Walk through three rooms before you come. | تجوّل في ثلاث قاعات قبل أن تأتي. |
| Take your favourite picture home. | خذ لوحتك المفضلة معك إلى البيت. |
| Explore the galleries | استكشف القاعات |
| All events | كل الفعاليات |
| Book this event | احجز هذه الفعالية |
| This page does not exist. | هذه الصفحة غير موجودة. |
