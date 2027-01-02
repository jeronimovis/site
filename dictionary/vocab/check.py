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

print("\n".join(problems) if problems else "No problems found.")
print(len(problems), "problems")
