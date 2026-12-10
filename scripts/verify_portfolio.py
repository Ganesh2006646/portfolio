"""
Automated Portfolio Verification Suite (DOM, Denylist/NDA, Internal Assets, External Links, Sitemap).
Run from repository root: python scripts/verify_portfolio.py
"""
from html.parser import HTMLParser
import json
import os
import re
import sys
import urllib.error
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
HTML_FILES = ['index.html', 'work.html', 'journey.html', 'contact.html']

FORBIDDEN_PATTERNS = [
    (r'\bbizfirst\b', 'Removed entity BizFirst.ai leaked'),
    (r'\bbrowserhub\b', 'Removed entity BrowserHub leaked'),
    (r'\bsanatan\b', 'NDA-restricted keyword leaked'),
    (r'\bunlox\b', 'Deprecated UNLOX entity leaked'),
    (r'\bai\s*pioneers\b', 'Deprecated AI Pioneers entity leaked'),
    (r'ganeshgiridhar\.dev', 'Deprecated domain ganeshgiridhar.dev leaked'),
    (r'\b8\.4\s*cgpa\b|\bcgpa[^0-9]*8\.4\b|\b8\.36\s*cgpa\b|\bcgpa[^0-9]*8\.36\b', 'Stale 8.4/8.36 CGPA leaked (verified Sem 5 CGPA is 8.39)'),
    (r'\bhenry\s*harvin\b', 'Unverified Henry Harvin role leaked'),
    (r'codsoft_task1\.git|codsoft_task2\.git', 'Stale CodSoft git URL found (use CODSOFT / codesoft_task2)'),
    (r'github\.com/Ganesh2006646/(?:ProjectX|project-alpha)', 'Dead/private 404 GitHub repo link exposed publicly'),
    (r'\b(iccct|iccct2027|research paper|manuscript|first author|co-author|pathways to sustainable|20 ieee)\b', 'Research paper reference leaked'),
]

VOID_ELEMENTS = {
    'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
    'link', 'meta', 'param', 'source', 'track', 'wbr',
}


class IntegrityParser(HTMLParser):
    def __init__(self, filename):
        super().__init__()
        self.filename = filename
        self.stack = []
        self.errors = []
        self.local_refs = []
        self.external_urls = []
        self.ids = set()
        self.anchors = []

    def handle_starttag(self, tag, attrs):
        attr_map = dict(attrs)
        if 'id' in attr_map and attr_map['id']:
            self.ids.add(attr_map['id'])

        for key in ('src', 'href'):
            val = attr_map.get(key)
            if not val:
                continue
            if val.startswith('http://') or val.startswith('https://'):
                self.external_urls.append(val)
            elif val.startswith('#'):
                self.anchors.append(val[1:])
            elif not val.startswith('mailto:') and not val.startswith('tel:') and not val.startswith('/_vercel'):
                self.local_refs.append(val.split('#')[0])

        if tag not in VOID_ELEMENTS:
            self.stack.append((tag, self.getpos()[0]))

    def handle_endtag(self, tag):
        if tag in VOID_ELEMENTS:
            return
        if not self.stack:
            self.errors.append(f'{self.filename}:{self.getpos()[0]} unexpected </{tag}>')
            return
        open_tag, open_line = self.stack.pop()
        if open_tag != tag:
            self.errors.append(
                f'{self.filename}:{self.getpos()[0]} mismatched </{tag}> (opened <{open_tag}> at line {open_line})'
            )

    def finish_check(self):
        for tag, line in self.stack:
            self.errors.append(f'{self.filename}:{line} unclosed <{tag}>')
        return self.errors


def main():
    failures = []
    all_external = set()
    page_ids = {}

    for fname in HTML_FILES:
        fpath = os.path.join(ROOT, fname)
        with open(fpath, 'r', encoding='utf-8') as f:
            content = f.read()

        # 1. Denylist / NDA scan
        for pat, msg in FORBIDDEN_PATTERNS:
            for match in re.finditer(pat, content, re.IGNORECASE):
                line_no = content[:match.start()].count('\n') + 1
                failures.append(f'[LEAK/STALE] {fname}:{line_no} -> {msg}: {match.group(0)!r}')

        # 2. Structural HTML nesting & asset checks
        parser = IntegrityParser(fname)
        parser.feed(content)
        failures.extend(parser.finish_check())
        page_ids[fname] = parser.ids

        for ref in parser.local_refs:
            clean = ref.lstrip('/')
            if not clean:
                continue
            target = os.path.join(ROOT, clean.replace('/', os.sep))
            if not os.path.exists(target):
                failures.append(f'[MISSING ASSET/LINK] {fname} -> {ref}')

        for url in parser.external_urls:
            all_external.add(url)

    for code_file in ('data/kb_updates.json', 'api/chat.js', 'api/rag-retriever.js', 'sitemap.xml', 'robots.txt', 'js/shield.js'):
        fpath = os.path.join(ROOT, code_file)
        with open(fpath, 'r', encoding='utf-8') as f:
            raw = f.read()
        scan_text = raw.split('const SYSTEM_PROMPT')[1] if code_file == 'api/chat.js' else (
            raw.split('function isBlockedChunk')[1] if code_file == 'api/rag-retriever.js' else raw
        )
        for pat, msg in FORBIDDEN_PATTERNS:
            for match in re.finditer(pat, scan_text, re.IGNORECASE):
                failures.append(f'[LEAK/STALE] {code_file} -> {msg}: {match.group(0)!r}')

    # Validate JSON files
    for jf in ('data/kb_updates.json', 'data/vectors.json'):
        try:
            with open(os.path.join(ROOT, jf), 'r', encoding='utf-8') as f:
                data = json.load(f)
            print(f'[JSON OK] {jf}: {len(data)} records')
        except Exception as exc:
            failures.append(f'[JSON INVALID] {jf}: {exc}')

    # Validate sitemap covers all HTML routes on brandofganesh.vercel.app
    with open(os.path.join(ROOT, 'sitemap.xml'), 'r', encoding='utf-8') as f:
        sm = f.read()
    for expected in ('https://brandofganesh.vercel.app/', 'work.html', 'journey.html', 'contact.html'):
        if expected not in sm:
            failures.append(f'[SITEMAP] missing {expected}')

    print(f'[LINKS COLLECTED] {len(all_external)} unique external URLs across 4 HTML pages')

    if '--check-links' in sys.argv:
        # Also include URLs cited in work.js and kb_updates.json
        for extra in ('js/work.js', 'data/kb_updates.json', 'sitemap.xml'):
            with open(os.path.join(ROOT, extra), 'r', encoding='utf-8') as f:
                raw = f.read()
            for u in re.findall(r'https://[^\s"\'<>)\]]+', raw):
                all_external.add(u.rstrip('.,;:'))

        # Skip canonical self-domain links if not yet redeployed + third-party spec schemas
        verify_urls = sorted(
            u for u in all_external
            if 'brandofganesh.vercel.app' not in u and 'sitemaps.org' not in u
        )
        print(f'[HTTP CHECK] Verifying {len(verify_urls)} external URLs...')
        for u in verify_urls:
            try:
                req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})
                with urllib.request.urlopen(req, timeout=10) as resp:
                    print(f'  {resp.status}  {u}')
            except urllib.error.HTTPError as e:
                print(f'  {e.code}  {u}')
                expected_bot_block = (e.code == 403 and 'leetcode.com' in u) or (e.code == 999 and 'linkedin.com' in u)
                if not expected_bot_block:
                    failures.append(f'[HTTP {e.code}] {u}')
            except Exception as exc:
                print(f'  ERR  {u} -> {exc}')
                failures.append(f'[HTTP ERR] {u}: {exc}')

    if failures:
        print('\nFAILURES DETECTED:')
        for item in failures:
            print(' -', item)
        sys.exit(1)

    print('\n[ALL STATIC CHECKS PASSED]')


if __name__ == '__main__':
    main()
