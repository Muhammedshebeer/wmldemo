from html.parser import HTMLParser
from pathlib import Path
import html
import json
import re


class VisibleContentParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip_depth = 0
        self.current = None
        self.buffer = []
        self.items = []
        self.title = ""
        self.images = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in {"script", "style", "noscript", "svg"}:
            self.skip_depth += 1
            return
        if self.skip_depth:
            return
        if tag == "img":
            src = attrs.get("src", "")
            alt = attrs.get("alt", "")
            if src and "wixstatic" in src:
                self.images.append({"src": src, "alt": alt})
        if tag in {"title", "h1", "h2", "h3", "h4", "p", "li"}:
            self.current = tag
            self.buffer = []

    def handle_endtag(self, tag):
        if tag in {"script", "style", "noscript", "svg"} and self.skip_depth:
            self.skip_depth -= 1
            return
        if self.skip_depth:
            return
        if self.current == tag:
            text = re.sub(r"\s+", " ", "".join(self.buffer)).strip()
            if text:
                if tag == "title":
                    self.title = text
                else:
                    self.items.append({"tag": tag, "text": text})
            self.current = None
            self.buffer = []

    def handle_data(self, data):
        if not self.skip_depth and self.current:
            self.buffer.append(data)


def main():
    source = Path("marketing4779.wixsite.com/website-8")
    pages = {}
    excluded = {"window.location.html", "e.html", "feed.html", "robots.html", "t.html", "${s.html", "a,location.html", "O,location.html"}
    for path in sorted(source.glob("*.html")):
        if path.name in excluded or path.stat().st_size < 100000:
            continue
        parser = VisibleContentParser()
        parser.feed(path.read_text(encoding="utf-8", errors="ignore"))
        seen = set()
        items = []
        for item in parser.items:
            key = item["text"].casefold()
            if key not in seen and len(item["text"]) > 1:
                seen.add(key)
                items.append(item)
        pages[path.stem] = {"title": parser.title, "items": items, "images": parser.images}
    print(json.dumps(pages, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
