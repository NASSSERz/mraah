"""خطة الفهارس: كل استعلام في التطبيق والمرسل على حقل له فهرس في tools/indexes/plan.mjs، وإلا يتعطل بعد إيقاف الفهارس التلقائية"""
import glob, json, os, re, subprocess

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))


def plan():
    r = subprocess.run(['node', '--input-type=module', '-e', "import{KEEP}from'./tools/indexes/plan.mjs';console.log(JSON.stringify(KEEP))"], cwd=ROOT, capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    return json.loads(r.stdout)


def test_every_query_field_is_indexed():
    keep = plan()
    src = {p: open(p, encoding='utf-8').read() for p in glob.glob(os.path.join(ROOT, 'src/js/*.js')) + glob.glob(os.path.join(ROOT, 'tools/notify/*.mjs'))}
    used = set()
    for p, t in src.items():
        assert 'orderBy(' not in t and 'collectionGroup(' not in t, p   # ترتيب أو بحث عبر الأقسام يحتاج فهرس يُضاف للخطة أول
        for m in re.finditer(r"(?:collection\('(\w+)'\)|fc\((?:'(\w+)'|\w+)\))\.where\('(\w+)'", t):
            used.add((m.group(1) or m.group(2) or '*', m.group(3)))
        for m in re.finditer(r"api\.(?:query|scan)\((?:base|parent), (?:'(\w+)'|\w+), \{[^}]*(?:eq|gt): \['(\w+)'", t):
            used.add((m.group(1) or '*', m.group(2)))
    assert ('farms', 'memberUids') in used and ('_gone', 'u') in used and ('*', 'u') in used and ('animals', 'status') in used, used
    for cg, f in used:
        groups = [cg] if cg != '*' else [g for g in keep if g not in ('farms', '_sync', 'photos', 'push', 'settings', '_ncache', 'meta')]
        for g in groups:
            assert f in keep.get(g, {}), (g, f)
    # firestore.indexes.json في المستودع نفس الخطة
    on_disk = json.load(open(os.path.join(ROOT, 'firestore.indexes.json'), encoding='utf-8'))
    r = subprocess.run(['node', '--input-type=module', '-e', "import{fieldOverrides}from'./tools/indexes/plan.mjs';console.log(JSON.stringify(fieldOverrides()))"], cwd=ROOT, capture_output=True, text=True)
    assert on_disk['fieldOverrides'] == json.loads(r.stdout)
