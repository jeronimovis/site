# LessonRender: lesson check (progress saved in the browser)

Plan, 1 January 2027. Nothing here is built yet.

Goal: a course remembers what each student has done and shows it on the course page. Progress is saved in the student's own browser, with no accounts and no database.

Items marked *(proposed)* came from Claude and can still change.

## When progress is saved

- Saved only when the lesson or course is opened online, in student mode.
- A lesson opened from the computer, or loaded by hand, is always clean. No progress from a previous student.
- Opening a course online tracks progress, whoever opens it, including me.
- No "start fresh" button.

Limit: it only works on that browser and that device. On another phone or computer, the course starts empty.

## In the lesson

| Part | Counts as done when | Scored? |
| --- | --- | --- |
| Exercises with "Check answers" | The student checks their answers | Yes, for example 4 / 6 |
| Open questions with a model answer *(proposed)* | The student opens the model answer | No, it only says "seen" |
| Writing task *(proposed)* | Word count reached and checklist ticked | No, it has its own mark |

- Scores and answers come back when the student returns.
- Pressing "Show answers" alone doesn't count as done. *(proposed)*
- Open questions are never marked as correct. In class they are usually answered out loud.

## Writing tasks *(proposed)*

- A short checklist under the box, written by me in each lesson. For example: "Used three words from the vocabulary".
- The page counts the words by itself. The student ticks the rest.
- The model answer opens only after both are done: writing first, model after.
- The student's text stays saved in the browser.

## On the course page *(proposed)*

- Beside each lesson: an empty circle (not started), "3 of 6" (halfway) or a tick (done).
- A small pen for the writing task, separate from the tick, so a skipped one is easy to see.
- Under the course title: a thin bar with "2 of 8 lessons done".
- A Continue button that opens the lesson where the student stopped.

## What has to change

- `index.html`: save each exercise's score and answers, and put them back. The lesson already counts right answers and numbers every exercise.
- `index.html` and `SKILL.md`: a way to write the checklist and word count in a lesson, if the writing idea goes ahead.
- `course-builder.html`: the course page it makes reads the progress and shows it.
- Courses exported before this need exporting again.

To watch: all my sites on the same address share one browser storage, so progress must be saved under the address of each course and lesson. If exercises are added or moved later, old progress may no longer match.

## Later

- "Send my writing" button: opens WhatsApp with the student's text already in the message.
- Student accounts with Supabase: the same progress on any device, and a teacher page with everyone's progress and writing.
