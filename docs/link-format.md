# Share link format

A share link carries a whole patch in the part of a URL after `#`, so the link
opens the same patch anywhere: `https://onnihanski.github.io/BassFXGen/#v2/b2four/...`.
Tools should accept the text with or without the leading `#`.

These formats are **frozen**. A future change gets a new version (`v3`, `set2`);
`v1`, `v2` and `set1` decode forever.

## Recipe link, v2

```
v2/<pedal id>[/<key>=<value>...]/<slot>/<slot>...
```

- `<pedal id>`: `b2four`, `g2four` or `ms60bplus`.
- Fields, each at most once, before or between slots:

  | Key | Meaning | Limit |
  | --- | --- | --- |
  | `n` | patch name | 14 characters |
  | `l` | patch level, whole number | 0–100 |
  | `s` | seed, only for a recipe exactly as generated | 0–4294967295 |
  | `t` | patch notes (line breaks allowed) | 200 characters |
  | `a` | nickname of the person who made it | 24 characters |
  | `b` | based on: `"<name> by <nickname>"` or `"gallery:<id>"` | 80 characters |

  Text is URI-encoded, including `! ' ( ) *`, so a link contains only letters,
  digits and `- . _ ~ / : , = %`. Text longer than its limit is cut when read.
  **Unknown fields are ignored**, so links from newer tools still open.
- A slot is `<effect id>:<value>,<value>,...`, one value per knob in the order of
  the pedal's `effects.json`. A range knob is its number (`-12.5`), a list knob is
  the position of its value in the list (0 = first). `~` before the effect id
  means the effect is switched off.
- Slots are in signal order, input first. Any order is allowed (the pedal lets
  you reorder effects); the chain must still fit the pedal's limits and every
  value must be on its knob's grid.

Example:

```
v2/b2four/n=Funk/l=80/t=Thumb%20only/a=Onni/dynamic-compressor:6,1,40,80/~bass-auto-wah:13,5,20,80
```

## Recipe link, v1

The same as v2 with only the fields `n`, `l` and `s`. An unknown field makes a
v1 link invalid.

## Setlist link, set1

```
set1/<pedal id>/<data>
```

`<data>` is base64url (no padding) of deflate-raw of UTF-8 JSON:

```json
{ "name": "Friday gig", "author": "Onni", "patches": [{ "name": "Intro", "recipe": "n=Funk/l=80/dynamic-compressor:6,1,40,80" }] }
```

`recipe` is a v2 link without its leading `v2/<pedal id>/`. At most 50 patches;
the unpacked JSON may be at most 256 KiB. A patch that can't be read is skipped,
not the whole list. A patch without its own `a=` nickname was made by the list's
`author`.

## Reference code

`src/links.js` in this package. `test/fixtures/link-corpus.json` holds 396 real
links with what each must decode to.
