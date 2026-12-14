#!/usr/bin/env python3
"""Build the dashboard data for tosem-playstore-testing.

Reads ../data/Supplement Data.zip (never extracted to disk) and writes
  site/data/*.json   – Reddit posts, coded comments, developer survey and its coding
  site/files/*       – the original survey document, spreadsheets and zip

Usage:  python dashboard/build_data.py
"""
from __future__ import annotations

import io
import json
import re
import shutil
import zipfile
from collections import Counter
from pathlib import Path

import docx
import openpyxl

HERE = Path(__file__).resolve().parent
ZIP = HERE.parent / "data" / "Supplement Data.zip"
OUT = HERE / "site" / "data"
FILES = HERE / "site" / "files"
ROOT = "Data/"

# Column order in every coded sheet. Most sheets head the third column "Ambivalence", one heads it
# "Priase", and the Subreddits summary abbreviates it "P"; the flagged comments support the policy,
# so the dashboard calls it "Praise" and says so in a note.
THEMES = ["Frustration", "Discrimination", "Praise", "Adherence", "Bypass"]

QUESTIONS = {
    "Why did you choose Google Play to publish your app?": "q1",
    "What are your plans to comply with the new testing requirements?": "q2",
    "What is your opinion of such requirements?": "q3",
    "What is the main application domain of your app?": "domain",
    "What country do you operate from?": "country",
    "How old are you?": "age",
    "How many years of experience do you have as an app developer?": "experience",
}
CODE_FIX = {"market-demand": "market demand", "traget users": "target users", "third party": "third-party",
            "friends and family": "family and friends", "discriminatory": "discrimination", "cross platform": "cross-platform"}


def code_norm(c: str) -> str:
    c = re.sub(r"\s+", " ", c.strip().lower())
    c = CODE_FIX.get(c, c)
    return c[:1].upper() + c[1:]


def codes_in(s) -> list[str]:
    return [code_norm(c) for c in re.findall(r"\[([^\]]+)\]", str(s or ""))]


def num(v):
    try:
        f = float(v)
        return int(f) if f.is_integer() else f
    except (TypeError, ValueError):
        return None


def dump(name, obj):
    OUT.mkdir(parents=True, exist_ok=True)
    p = OUT / f"{name}.json"
    p.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":"), default=str), encoding="utf-8")
    print(f"  data/{name}.json  {p.stat().st_size / 1024:,.0f} KB")


def main():
    print(f"Reading {ZIP.relative_to(HERE.parent)}")
    with zipfile.ZipFile(ZIP) as z:
        wb = openpyxl.load_workbook(io.BytesIO(z.read(ROOT + "Reddit_ Data.xlsx")), data_only=True)
        ws = wb["Subreddits"]
        posts = []
        for r in range(2, ws.max_row + 1):
            v = [ws.cell(r, c).value for c in range(1, 17)]
            if not isinstance(v[0], (int, float)):
                continue
            date = v[5].date().isoformat() if hasattr(v[5], "date") else v[5]
            posts.append({
                "id": int(v[0]), "subreddit": (v[1] or "").strip().rstrip("/") or None, "title": (v[2] or "").strip(),
                "comments": num(v[3]), "link": v[4], "collected": date, "judges": [num(v[6]), num(v[7]), num(v[8])],
                "included": str(v[9]).strip().upper() == "Y", "coded": num(v[10]),
                "themes": {t: num(x) or 0 for t, x in zip(THEMES, v[11:16])} if str(v[9]).strip().upper() == "Y" else None,
            })
        short = [ws2.cell(r, 1).value for ws2 in [wb["posts with less than 3 comments"]] for r in range(1, ws2.max_row + 1) if ws2.cell(r, 1).value]

        by_id = {p["id"]: p for p in posts}
        comments = []
        for name in wb.sheetnames:
            m = re.fullmatch(r"(\d+)\s*-\s*n", name.strip())
            if not m:
                continue
            pid = int(m.group(1))
            s = wb[name]
            for r in range(2, s.max_row + 1):
                text = s.cell(r, 1).value
                if not isinstance(text, str) or not text.strip():
                    continue  # totals rows hold numbers only
                flags = [t for i, t in enumerate(THEMES) if num(s.cell(r, i + 2).value) == 1]
                post = by_id.get(pid, {})
                comments.append({"post": pid, "subreddit": post.get("subreddit"), "title": post.get("title"), "text": text.strip(), "themes": flags})

        # developer survey (Word) – one block per participant
        d = docx.Document(io.BytesIO(z.read(ROOT + "Survey.docx")))
        paras = [p.text.strip() for p in d.paragraphs if p.text.strip()]
        survey, cur, q = [], None, None
        for t in paras:
            m = re.match(r"Percipient Number:\s*(\d+)", t, re.I)
            if m:
                cur = {"id": int(m.group(1))}
                survey.append(cur)
                q = None
            elif t in QUESTIONS:
                q = QUESTIONS[t]
            elif cur is not None and q:
                cur[q] = (cur.get(q, "") + "\n" + t).strip()
        for p in survey:
            for k in ("q1", "q2", "q3"):
                p[k + "Codes"] = sorted(set(codes_in(p.get(k))))
            p["age"] = num(p.get("age"))
            p["experience"] = num(p.get("experience"))

        cw = openpyxl.load_workbook(io.BytesIO(z.read(ROOT + "survey_coding.xlsx")), data_only=True).active
        coding = []
        for r in range(3, cw.max_row + 1):
            pid = num(cw.cell(r, 1).value)
            if pid is None:
                continue
            row = {"id": int(pid)}
            for qi, q in enumerate(("q1", "q2", "q3")):
                row[q] = [codes_in(cw.cell(r, 2 + qi * 3 + j).value) for j in range(3)]
            coding.append(row)

        dump("reddit", {"posts": posts, "shortPosts": short, "themes": THEMES})
        dump("comments", comments)
        dump("survey", {"participants": survey, "coding": coding,
                        "questions": {v: k for k, v in QUESTIONS.items()}})
        dump("meta", {"builtFrom": ZIP.name, "zipBytes": ZIP.stat().st_size,
                      "counts": {"posts": len(posts), "included": sum(p["included"] for p in posts), "comments": len(comments),
                                 "survey": len(survey), "coded": len(coding)},
                      "themeTotals": dict(Counter(t for c in comments for t in c["themes"]))})

        if FILES.exists():
            shutil.rmtree(FILES)
        FILES.mkdir(parents=True)
        for src, dst in {"Survey.docx": "survey.docx", "Reddit_ Data.xlsx": "reddit-data.xlsx", "survey_coding.xlsx": "survey-coding.xlsx"}.items():
            (FILES / dst).write_bytes(z.read(ROOT + src))
    shutil.copyfile(ZIP, FILES / "supplement-data.zip")
    print(f"Done. {len(posts)} posts, {len(comments)} coded comments, {len(survey)} survey responses.")


if __name__ == "__main__":
    main()
