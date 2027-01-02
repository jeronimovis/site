import csv, os, re
here = os.path.dirname(os.path.abspath(__file__))
problems, levels = [], ["a1", "a2", "b1", "b2", "c1"]

def read(name, header):
    path = os.path.join(here, name)
    if not os.path.exists(path):
        print("not there yet:", name)
        return []
    with open(path, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.reader(f, delimiter="\t", quoting=csv.QUOTE_NONE))
    if not rows or rows[0] != header:
        problems.append(f"{name}: the header must be {header}")
    good = []
    for n, r in enumerate(rows[1:], 2):
        if len(r) != len(header) or any(c != c.strip() or not c for c in r):
            problems.append(f"{name} line {n}: wrong columns, empty value or extra spaces")
        else:
            good.append((f"{name} line {n}", r))
    return good

def has(word, text):
    return re.search(r"\b" + re.escape(word.lower()) + r"(s|es|ed|ing)?\b", text.lower())

cats = set()
for where, (cid, _) in read("categories.tsv", ["id", "name"]):
    if not re.fullmatch(r"[a-z]+(-[a-z]+)*", cid) or cid in cats:
        problems.append(f"{where}: bad or repeated id {cid}")
    cats.add(cid)

seen = {}
for lv in levels:
    vocab = {}
    for where, (word, pos, cat, text) in read(f"vocab-{lv}.tsv", ["word", "pos", "category", "definition"]):
        key = (word.lower(), pos, cat)
        if key in seen: problems.append(f"{where}: {word} is already in {seen[key]}")
        seen.setdefault(key, where)
        vocab.setdefault(word.lower(), set()).add(text.lower())
        if pos not in ("noun", "verb", "adjective", "adverb", "phrase"): problems.append(f"{where}: pos {pos}")
        if cat not in cats: problems.append(f"{where}: unknown category {cat}")
        if len(text) > 80: problems.append(f"{where}: definition has {len(text)} characters")
        if text.endswith("."): problems.append(f"{where}: remove the full stop")
        if has(word, text): problems.append(f"{where}: {word} is in its own definition")
    answers, games = set(), read(f"games-{lv}.tsv", ["answer", "category", "clue"])
    for where, (answer, cat, clue) in games:
        if not re.fullmatch(r"[A-Za-z]{4,12}", answer): problems.append(f"{where}: {answer} must be 4 to 12 letters")
        if answer.lower() in answers: problems.append(f"{where}: {answer} is repeated")
        answers.add(answer.lower())
        if answer.lower() not in vocab: problems.append(f"{where}: {answer} is not in vocab-{lv}.tsv")
        if clue.lower() in vocab.get(answer.lower(), ()): problems.append(f"{where}: clue is the same as the definition")
        if cat not in cats: problems.append(f"{where}: unknown category {cat}")
        if len(clue) > 80: problems.append(f"{where}: clue has {len(clue)} characters")
        if has(answer, clue): problems.append(f"{where}: {answer} is in its own clue")
    if len(games) > 365: problems.append(f"games-{lv}.tsv has more than 365 rows")
    print(f"{lv}: {sum(map(len, vocab.values()))} words, {len(games)} games")

kinds = ("article", "determiner", "pronoun", "preposition", "conjunction", "modal verb", "auxiliary verb",
         "verb form", "question word", "contraction", "exclamation", "phrase", "particle", "adverb")
forms = {"be": "am|is|are|was|were|been|being|'s|'re|'m", "have": "has|had|'ve", "used to": "use to", "have to": "has to",
         "have got": "'ve got|have you got", "have got to": "'ve got to", "have something done": "having|had", "had better": "'d better",
         "would like": "'d like", "would rather": "'d rather|would you rather", "will": "'ll|won't", "would": "'d", "so as to": "so as not to"}
known, meanings = {}, set()
for where, (word, pos, level, sound, text, examples, slip) in read("grammar.tsv", ["word", "pos", "level", "pronunciation", "definition", "examples", "mistake"]):
    w = word.lower()
    if pos not in kinds: problems.append(f"{where}: pos {pos}")
    if level not in levels: problems.append(f"{where}: level {level}")
    if (w, text.lower()) in meanings: problems.append(f"{where}: {word} has this definition twice")
    meanings.add((w, text.lower()))
    if sound != "-":
        if w in known and known[w]: problems.append(f"{where}: give the pronunciation of {word} only once")
        if not all(re.fullmatch(r"((strong|weak|before vowels) )?[a-zæðŋɑɒɔəɜɡɪʃʊʌʒθː\u02c8\u02cc ]+", x) for x in sound.split(", ")): problems.append(f"{where}: pronunciation {sound}")
    known[w] = known.get(w) or sound != "-"
    text = re.sub(r"^\(.+?\) ", "", text)  # the kind of meaning, as in (possibility)
    if len(text) > 90: problems.append(f"{where}: definition has {len(text)} characters")
    if text.endswith("."): problems.append(f"{where}: remove the full stop")
    if pos != "contraction" and len(word) > 3 and re.search(r"(?<!\w)" + re.escape(w) + r"(?!\w)", text.lower()): problems.append(f"{where}: {word} is in its own definition")
    options = [re.sub(r"^be ", "", w)] + [o for o in forms.get(w, "").split("|") if o]
    for x in examples.split(" | "):
        if not any(re.search(r"(?<![a-z])" + re.escape(o) + r"(n't)?(?![a-z])" if o[0] != "'" else re.escape(o), x.lower()) for o in options): problems.append(f"{where}: {word} is not in the example: {x}")
        if not re.search(r"[.?!]$", x): problems.append(f"{where}: no full stop: {x}")
    if slip != "-" and not 2 <= len(slip.split(" > ")) <= 3: problems.append(f"{where}: write the mistake as right > wrong, or right > wrong > why")
print(f"grammar: {len(known)} words, {len(meanings)} meanings")

print("\n".join(problems) if problems else "No problems found.")
print(len(problems), "problems")
