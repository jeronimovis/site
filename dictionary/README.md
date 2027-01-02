# aheadword

*one word ahead*

A free English dictionary that looks like a book: 147,745 words and phrases, with no account and no adverts.

**Open it: [jeronimov.org/dictionary](https://jeronimov.org/dictionary/)**

## What it does

- Turns from word to word like a printed dictionary, two pages at a time on a computer and one on a phone
- Shows meanings with examples, synonyms and opposites
- Explains grammar words (*the*, *because*, *would*, *don't*) in simple English, with mistakes that Spanish speakers often make
- Gives British pronunciation, and reads words aloud with your browser's own voice
- Has a separate book of synonyms, arranged by meaning
- Keeps your highlights on your device
- Sends any entry as a picture
- Finds rhymes, by number of syllables, and near rhymes
- Has vocabulary by level, A1 to C1: pick a category, then show easier or harder words
- Has two optional level tests, for students who don't know their level or want to check it
- Has eight word games for each level
- Adds Spanish if you want it (about 7 MB to download)
- Works offline once it has been saved, and can be installed like an app
- Has light, sepia and dark themes

## Run your own copy

There is nothing to build. Put the whole folder on any web host that serves plain files and open `index.html`. Offline use needs an `https` address.

If you publish a copy, delete the `cloud.umami.is` line near the top of `index.html`. It counts visits for jeronimov.org.

## What is in the folder

| File or folder | Contents |
|---|---|
| `index.html` | The whole dictionary page: design and code |
| `data/` | English entries, a thousand to a file |
| `learn.js`, `learn.css` | Vocabulary, level tests and games |
| `vocab/` | Word lists, grammar words, game clues and test questions, as plain text |
| `es/` | The optional Spanish part |
| `fonts/` | Old Standard TT and EB Garamond |
| `sw.js` | Offline use |
| `LICENCES.txt` | Licences of the data and fonts |

## Changing the word lists

Edit or replace the `.tsv` files in `vocab/`, then run `python vocab/check.py`, which reports any mistakes. The page reads the files as they are.

`grammar.tsv` holds the grammar words, which WordNet leaves out. Each line is one meaning, and a word can have several. Write `-` where there is nothing to say. Separate examples with ` | `, and write a mistake as `right > wrong`, or `right > wrong > why`. A definition can start with the kind of meaning in brackets, as in `(possibility)`. The level (a1 to c1) decides which words come first in a search.

At A1 and A2 the games use the vocabulary definitions as clues, because the clues in `games-a1.tsv` and `games-a2.tsv` are harder than the words. When those clues are easy enough, take the level out of `PLAIN_CLUES` near the top of `learn.js`.

## Licence

The code is released under the [MIT licence](LICENSE). The dictionary data and fonts keep their own licences: see [LICENCES.txt](LICENCES.txt).

The aheadword name and logo are not covered by the MIT licence.

## Credits

- Definitions: WordNet 3.1 © Princeton University
- Grammar words: written for aheadword
- Pronunciations: ipa-dict, by dohliam
- Spanish: Wikcionario and the Multilingual Central Repository
- Order of Spanish words: FrequencyWords, by Hermit Dave

Made by [Jerónimo Visñovezky](https://jeronimov.org), English teacher.
