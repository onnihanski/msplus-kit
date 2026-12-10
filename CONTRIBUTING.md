# Contributing

Fixes and new pedals are welcome. Two rules keep the data trustworthy:

1. **Cite a source for every data change.** A page of a Zoom PDF or manual, or a
   MIDI log from a real pedal (say which pedal and firmware). Don't guess; if you
   must, mark it `GUESS` in a note and say so in the pull request.
2. **Never break a shared link.** Don't rename an effect id, reorder knobs, or
   reorder list values. Add new values at the end of a list. `npm test` checks this.

Run `npm test` (Node 20 or newer) before opening a pull request. There are no
dependencies to install.
