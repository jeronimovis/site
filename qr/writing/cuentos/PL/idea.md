# Idea: a soundboard and hub for online teachers

Idea from 1 January 2027. Nothing here is built yet.

Items marked *(Claude)* were Claude's suggestions. The rest are my own ideas.

## In short

One HTML page with a grid of buttons. Each button does something in class with one click or one key: play a funny sound, or open the book I use with a student.

**Is it possible?** Yes, as a single HTML file, with no server and no account.

## The basics

- Drop mp3s or other audio files on the page, and each one becomes a button.
- Everything is remembered in that browser.
- Key combinations trigger the buttons.
- Buttons can also open files, such as a coursebook PDF.

## What a button could do

| Button | What it does |
| --- | --- |
| Sound | Plays an audio file |
| File | Opens a PDF, picture, audio or video in a new tab |
| Link | Opens a LessonRender lesson, a WordDealer game, a website or HandeeScreen *(Claude)* |
| Timer | Starts a countdown, with a sound at the end *(Claude)* |
| Picker | Chooses a student or a question at random *(Claude)* |
| Text | Copies something I always write in the chat, such as homework instructions or a link *(Claude)* |
| Several at once | One key does two or three things, such as opening the book and starting the timer *(Claude)* |

## Other functions *(Claude)*

**For sounds**

- Volume for each button, and one for everything.
- One key that stops all the sounds.
- Fade out, for background music while students write.
- Loop.
- Play one random sound from a group, so "correct!" isn't always the same.
- Record a sound with the microphone, straight into a button.

**For class**

- Pages of buttons: one for each student, group or level.
- PDFs that open on the page where we stopped.
- Scoreboard for games, with a sound for each point.
- Dice and coin.

**For organising**

- Colours, emojis or pictures on the buttons.
- The key shown on each button.
- Search.
- Save everything to one file, to move it to another computer or share it with another teacher.

## Limits to know about

- **Keys only work while the soundboard is the active window.** If I'm in Zoom, the keys go to Zoom. A web page can't change that. Possible ways around it:
  - A small window that stays on top of the others, to click on. Works in Chrome and Edge.
  - A Windows version, like HandeeScreen has, with keys that work everywhere.
- **Students only hear the sounds if Zoom shares the computer's sound.** In Zoom that's "Share sound" when sharing the screen, or sharing only the computer audio.
- **Word and PowerPoint files don't open from a web page.** They only download. PDFs, pictures, audio and video are fine.
- **Saved in one browser only.** If the browser's data is cleared, everything is gone. That's why saving to a file matters.
- **Big files:** the page can keep a copy of short sounds. For big PDFs it's better to remember where the file is. That works in Chrome and Edge, and the browser may ask for permission again.
- **Some key combinations belong to the browser,** such as Ctrl+T and Ctrl+W. Single keys, or Alt or Shift with a letter or number, are safer.

## First version *(Claude)*

Small, to see if I really use it in class:

1. Drop sounds and PDFs, and they become buttons.
2. Add links as buttons.
3. Choose a key for each one.
4. Volume, and a key to stop everything.
5. Pages of buttons.
6. Everything remembered, and a button to save it all to a file.

Timer, picker, scoreboard and the rest come later.

## Still to decide

- [ ] Only for me, or for other teachers too?
- [ ] A new tool, or part of one I already have? Command Center already opens links, but it's personal. HandeeScreen is already open during class and has a Windows version.
- [ ] Do I need keys that work while I'm in Zoom? If so, a web page isn't enough.
- [ ] Name.
