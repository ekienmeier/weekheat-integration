"""How names and keywords are compared: plan names, day type names and keywords in event titles.

A name counts without case, accents, spaces and punctuation, so "Home office", "home-office" and
"Homeoffice" are the same (decisions.md, round 3, point 3, and round 12, point 5). A keyword is
found in a title as whole words: "Mama krank" has `krank`, "Krankenhausbesuch" has not. This
module compares text only; which plan a day uses is `plans.py`'s.
"""

import re
import unicodedata
from typing import Final

# What separates the words of an event title: anything but letters and digits.
WORD_BREAK: Final = re.compile(r"[\W_]+")


def name_key(name: str) -> str:
    """A name as it is compared: without case, accents, spaces and punctuation; "ß" counts as
    "ss"."""
    decomposed = unicodedata.normalize("NFKD", name.casefold())
    return "".join(character for character in decomposed if character.isalnum())


def title_words(title: str) -> list[str]:
    """A title's words, each as `name_key` compares it; empty ones left out."""
    return [key for word in WORD_BREAK.split(title) if (key := name_key(word))]


def has_keyword(title: str, keyword: str) -> bool:
    """Whether a title holds a keyword as whole words: some run of its words, joined, is the
    keyword's key ("Home-Office Papa" holds "Home Office" and "homeoffice")."""
    wanted = name_key(keyword)
    words = title_words(title)
    for first in range(len(words)):
        joined = ""
        for word in words[first:]:
            joined += word
            if joined == wanted:
                return True
            if len(joined) >= len(wanted):
                break
    return False
