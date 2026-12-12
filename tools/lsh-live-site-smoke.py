#!/usr/bin/env python3
"""Read-only, fail-closed LSH live smoke. The expected release is a Git commit,
not an untrusted public manifest. Keep every legacy semantic assertion."""
import argparse
import datetime
import hashlib
import json
import pathlib
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from dataclasses import dataclass

if not __debug__:
    raise RuntimeError("The live smoke must not run with Python assertions disabled")

ROOT = pathlib.Path(__file__).resolve().parents[1]
PUBLIC_BASE = 'https://ghrab-jazyky.github.io'
CARD = 'language-skills-hub/cteni/asteroids/index.html'
VERSION = 'language-skills-hub/version.json'
CRISIS_ID = 'cl-krizove-situace'
CRISIS_RELATIVE = 'konverzace/krizove-situace/index.html'
CRISIS_CARD = 'language-skills-hub/' + CRISIS_RELATIVE
F42_COMMIT = '4d8cc333e02c65bcd83d6a5304d6d389eeccf608'
F42_SHA = '6776eb422a143ed03a442abb057aa9e39d8175fdcbe9b01d4e126076630a8bc1'


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def git_bytes(root, *args):
    return subprocess.check_output(['git', '-C', str(root), *args])


@dataclass(frozen=True)
class Approved:
    commit: str
    asteroids_sha: str
    version_sha: str
    historical_f42_sha: str
    crisis_sha: str | None = None


def derive_approved(root, commit):
    """Derive trust only from immutable local Git objects; fail before HTTP."""
    if not isinstance(commit, str) or not re.fullmatch(r'[0-9a-f]{40}', commit):
        raise ValueError('Expected full approved Git SHA')
    actual = git_bytes(root, 'rev-parse', 'HEAD').decode('ascii').strip()
    if actual != commit:
        raise ValueError('Checkout is not the approved commit: '+actual)
    card = git_bytes(root, 'show', commit+':'+CARD)
    manifest = git_bytes(root, 'show', commit+':'+VERSION)
    current = digest(card)
    content_hashes = json.loads(manifest)['contentHashes']
    declared = content_hashes['rl-asteroids']
    if declared != current:
        raise ValueError('Approved commit manifest/card mismatch: '+str(declared)+' != '+current)
    historical = digest(git_bytes(root, 'show', F42_COMMIT+':'+CARD))
    if historical != F42_SHA:
        raise ValueError('Immutable F4.2 historical proof mismatch: '+historical)
    crisis_sha = content_hashes.get(CRISIS_ID)
    if crisis_sha is not None and digest(git_bytes(root, 'show', commit+':'+CRISIS_CARD)) != crisis_sha:
        raise ValueError('Approved commit manifest/CL-CRISIS card mismatch')
    return Approved(commit, current, digest(manifest), historical, crisis_sha)


class HttpProbe:
    """One attempt, cached GET/HEAD responses; cache busting is test-only."""
    def __init__(self, base, token, deadline):
        self.base = base.rstrip('/')
        u = urllib.parse.urlsplit(self.base)
        if self.base != PUBLIC_BASE and not (
            u.scheme == 'http' and u.hostname == '127.0.0.1'
            and u.port and not u.path and not u.query and not u.fragment
            and u.username is None and u.password is None
        ):
            raise ValueError('Smoke target must be public GitHub Pages or a loopback fixture')
        self.token, self.deadline = token, deadline
        self.cache = {}

    def _request(self, method, path):
        key = (method, path)
        if key in self.cache:
            return self.cache[key]
        if not path.startswith('/') or path.startswith('//') or '#' in path:
            raise ValueError('Expected absolute site-relative path')
        remaining = self.deadline-time.monotonic()
        if remaining <= 0:
            raise TimeoutError('Live smoke deadline reached')
        url = self.base+path+('&' if '?' in path else '?')+urllib.parse.urlencode({'ra10':self.token})
        req = urllib.request.Request(url, method=method, headers={
            'User-Agent':'LSH-live-deployment-healthcheck/2.0',
            'Cache-Control':'no-cache', 'Accept-Encoding':'identity'
        })
        with urllib.request.urlopen(req, timeout=min(18, remaining)) as response:
            if response.status != 200:
                raise RuntimeError('Unexpected HTTP status for '+path+': '+str(response.status))
            target = urllib.parse.urlsplit(response.geturl())
            expected = urllib.parse.urlsplit(self.base)
            if (target.scheme, target.netloc) != (expected.scheme, expected.netloc):
                raise RuntimeError('Unexpected redirect origin for '+path)
            raw = response.read() if method == 'GET' else b''
        self.cache[key] = raw
        return raw

    def get(self, path):
        return self._request('GET', path)

    def head(self, path):
        self._request('HEAD', path)


def check_portal_policy_changelog(probe, approved, attempt):
    get, head = probe.get, probe.head
    home=get('/language-skills-hub/?verify='+str(attempt)).decode('utf-8')
    assert 'Tři dovednosti.' in home and 'id="catalog"' in home and 'id="skillChooser"' in home
    data=json.loads(get('/language-skills-hub/data/cards.json?verify='+str(attempt)))
    assert data['kind']=='LSH_PUBLIC_PRACTICE_R17'
    assert data['gradedTestsEnabled'] is False
    release=json.loads(get('/language-skills-hub/version.json?verify='+str(attempt)))
    assert digest(get('/language-skills-hub/version.json?verify='+str(attempt)))==approved.version_sha, 'Live manifest differs from exact approved commit'
    # R76: verify public teacher notes only after the new Reading release is published.
    teacher_notes=json.loads(get('/language-skills-hub/data/teacher-changelog.json?verify='+str(attempt)))
    assert teacher_notes['latestAnnouncementSequence']>=10, 'Asteroids Smart Feedback changelog not yet published'
    smart_note=next((r for r in teacher_notes['releases'] if r['id']=='lsh-2026-11-28-asteroids-smart-feedback'),None)
    assert smart_note and smart_note['sequence']==10 and smart_note['publishedAt']=='2026-11-28'
    reading_note=next((r for r in teacher_notes['releases'] if r['id']=='lsh-2026-11-18-reading-cefr-guidance'),None)
    assert reading_note and reading_note['sequence']==6 and reading_note['publishedAt']=='2026-11-18'
    assert any(c.get('area')=='reading' and 'B2–C2' in c.get('description','') for c in reading_note['changes']), 'Reading CEFR teacher note missing'

    assert release['version']=='R70-LISTENING-STUDIO-UNIFICATION'
    assert release['localGradeProposalsEnabled'] is True
    assert release['localTeacherReviewPersistenceEnabled'] is True
    assert release['localAnonymousCsvExportEnabled'] is True
    assert release['localFullPdfReportEnabled'] is True
    assert release['readingFullSourcePdfEnabled'] is True
    assert release['listeningTestAutoClosed'] is True
    assert release['listeningTestClosedFactualCloze'] is True
    assert release['listeningTestVisibleAnswerBank'] is False
    assert release['officialSchoolLogoPdfEnabled'] is True
    assert release['selfCheckEnabled'] is True
    assert release['gradedTestsEnabled'] is False
    assert release['officialGradesEnabled'] is False
    policy=json.loads(get('/language-skills-hub/data/test-mode-policy.json?verify='+str(attempt)))
    assert policy['status']=='PUBLIC_LOCAL_GRADE_PROPOSALS'
    assert policy['localGradeProposalsEnabled'] is True
    assert policy['selfCheckEnabled'] is True and policy['testUiEnabled'] is True
    assert policy['gradedTestsEnabled'] is False and policy['officialGradesEnabled'] is False
    assert policy['futureSelfCheck']['listeningTestOpenAnswersEnabled'] is False
    assert policy['futureSelfCheck']['listeningRequiresManualWrittenReviewForGrade'] is False
    assert policy['futureSelfCheck']['listeningTestObjectiveFillIn'] is True
    assert policy['futureSelfCheck']['listeningTestVisibleAnswerBank'] is False


def check_catalog_and_hub(probe, approved, attempt):
    get, head = probe.get, probe.head
    data=json.loads(get('/language-skills-hub/data/cards.json?verify='+str(attempt)))
    entries=data['entries']
    release=json.loads(get('/language-skills-hub/version.json?verify='+str(attempt)))
    hub=get('/language-skills-hub/assets/hub.js?verify='+str(attempt)).decode('utf-8')
    assert "one('a','action test','TEST')" in hub
    assert 'Test – známka 1–5' not in hub
    assert "self-check/reading/teacher.html" in hub
    assert "self-check/listening/teacher.html" in hub
    assert "if(localSelfCheck&&['cteni','poslech']" in hub
    catalog_i18n=json.loads(get('/language-skills-hub/data/catalog-i18n.json?verify='+str(attempt)))
    entries=data['entries']
    skills={}
    for e in entries:skills[e['skill']]=skills.get(e['skill'],0)+1
    if approved.crisis_sha is None:
        assert len(entries)==36
        assert skills=={'konverzace':25,'cteni':5,'poslech':6}
        assert release['topicCount']==36 and release['variantCount']==750
        return

    assert len(entries)==37 and len({entry['id'] for entry in entries})==37
    assert skills=={'konverzace':26,'cteni':5,'poslech':6}
    assert release['topicCount']==37 and release['variantCount']==774
    assert release['contentHashes'][CRISIS_ID]==approved.crisis_sha
    card = next(entry for entry in entries if entry['id']==CRISIS_ID)
    assert card['relative']==CRISIS_RELATIVE and card['skill']=='konverzace'
    assert card['languages']==['en','es','de','fr']
    assert card['levels']==['A1','A2','B1','B2','C1','C2']
    assert sorted(catalog_i18n['entries'][CRISIS_ID])==['cs','de','en','es','fr']
    raw = get('/'+CRISIS_CARD+'?practice=1&verify='+str(attempt))
    assert digest(raw)==approved.crisis_sha, 'Live CL-CRISIS differs from exact approved commit'
    assert get('/'+CRISIS_CARD+'?practice=1&lang=en&level=B2&zamek=1')==raw


def check_city_quest(probe, approved, attempt):
    get, head = probe.get, probe.head
    data=json.loads(get('/language-skills-hub/data/cards.json?verify='+str(attempt)))
    entries=data['entries']
    release=json.loads(get('/language-skills-hub/version.json?verify='+str(attempt)))
    hub=get('/language-skills-hub/assets/hub.js?verify='+str(attempt)).decode('utf-8')
    catalog_i18n=json.loads(get('/language-skills-hub/data/catalog-i18n.json?verify='+str(attempt)))
    city=next(e for e in entries if e['id']=='cl-city-quest-f2')
    assert city['skill']=='konverzace' and city['cardType']=='interactive-language-game'
    assert city['relative']=='konverzace/city-quest-f2/index.html'
    assert city['languages']==['en','es','de','fr']
    assert city['levels']==['A1','A2','B1','B2','C1','C2']
    city_bytes=get('/language-skills-hub/'+city['relative']+'?verify='+str(attempt))
    assert hashlib.sha256(city_bytes).hexdigest()==release['contentHashes']['cl-city-quest-f2'], 'City Quest isolated HTML digest mismatch'
    assert b'data-lsh-topic-id="cl-city-quest-f2"' in city_bytes
    assert b"connect-src 'none'" in city_bytes and b"default-src 'none'" in city_bytes
    assert b'<script src=' not in city_bytes and b'<link rel="stylesheet"' not in city_bytes
    assert 'catalog-game-label' in hub, 'City Quest standalone-game label missing'
    assert 'cl-city-quest-f2' in catalog_i18n['entries'], 'City Quest translations missing'


def check_christmas_quest(probe, approved, attempt):
    get, head = probe.get, probe.head
    data=json.loads(get('/language-skills-hub/data/cards.json?verify='+str(attempt)))
    entries=data['entries']
    release=json.loads(get('/language-skills-hub/version.json?verify='+str(attempt)))
    catalog_i18n=json.loads(get('/language-skills-hub/data/catalog-i18n.json?verify='+str(attempt)))
    cq=next(e for e in entries if e['id']=='cl-christmas-quest')
    assert cq['skill']=='konverzace' and cq['cardType']=='interactive-language-game'
    assert cq['relative']=='konverzace/christmas-quest/index.html'
    cq_bytes=get('/language-skills-hub/'+cq['relative']+'?verify='+str(attempt))
    assert hashlib.sha256(cq_bytes).hexdigest()==release['contentHashes']['cl-christmas-quest']
    assert b'data-cq-access="locked"' in cq_bytes and b'cqGatedRuntime' in cq_bytes
    assert b'id="cqSessionBootstrap"' in cq_bytes or b'id="cqDeveloperGate"' in cq_bytes
    assert 'cl-christmas-quest' in catalog_i18n['entries']


def check_plural(probe, approved, attempt):
    get, head = probe.get, probe.head
    data=json.loads(get('/language-skills-hub/data/cards.json?verify='+str(attempt)))
    entries=data['entries']
    release=json.loads(get('/language-skills-hub/version.json?verify='+str(attempt)))
    plural=next(e for e in entries if e['id']=='cl-plural')
    assert plural['skill']=='konverzace'
    assert plural['languages']==['de','es','fr']
    assert plural['levels']==['A1','A2','B1','B2','C1','C2']
    assert plural['relative']=='konverzace/plural/index.html'
    plural_bytes=get('/language-skills-hub/'+plural['relative']+'?verify='+str(attempt))
    assert hashlib.sha256(plural_bytes).hexdigest()==release['contentHashes']['cl-plural'], 'PLURAL V6 HTML digest mismatch'
    assert b'data-lsh-topic-id="cl-plural"' in plural_bytes, 'PLURAL V6 page identifier missing'


def check_asteroids(probe, approved, attempt):
    get, head = probe.get, probe.head
    data=json.loads(get('/language-skills-hub/data/cards.json?verify='+str(attempt)))
    entries=data['entries']
    release=json.loads(get('/language-skills-hub/version.json?verify='+str(attempt)))
    asteroid=next(e for e in entries if e['id']=='rl-asteroids')
    assert asteroid['relative']=='cteni/asteroids/index.html', 'Unexpected Asteroids catalog source'
    ast_bytes=get('/language-skills-hub/'+asteroid['relative']+'?verify='+str(attempt))
    ast_sha=hashlib.sha256(ast_bytes).hexdigest()
    assert ast_sha==release['contentHashes']['rl-asteroids']==approved.asteroids_sha, ('Asteroids exact approved release not published',ast_sha,approved.asteroids_sha)
    for path in ['self-check/reading/reading.js','self-check/results/pdf-report.js']:
        runtime=get('/language-skills-hub/'+path+'?verify='+str(attempt))
        assert (b'renderSmartResults' if path.endswith('reading.js') else b'downloadLocal') in runtime, path+' Smart Feedback runtime not published'


def check_listening_cards(probe, approved, attempt):
    get, head = probe.get, probe.head
    data=json.loads(get('/language-skills-hub/data/cards.json?verify='+str(attempt)))
    entries=data['entries']
    release=json.loads(get('/language-skills-hub/version.json?verify='+str(attempt)))
    sad=next(e for e in entries if e['id']=='ll-sad')
    assert sad['levels']==['A1','A2','B1','B2','C1','C2']
    conlangs=next(e for e in entries if e['id']=='ll-conlangs')
    assert conlangs['levels']==['A1','A2','B1','B2','C1','C2']
    assert conlangs['languages']==['en']
    # R70: verify both updated listening cards and their shared student UI assets.
    sad_bytes=get('/language-skills-hub/'+sad['relative']+'?verify='+str(attempt))
    assert hashlib.sha256(sad_bytes).hexdigest()==release['contentHashes']['ll-sad']
    assert b'class="studio-levelbar"' in sad_bytes and b'class="hero-aside"' in sad_bytes
    assert b'href="#finish"' in sad_bytes
    for asset in ['assets/lsh/listening-studio.css','assets/lsh/listening-studio.js']:
        head('/language-skills-hub/'+asset)
    conlangs_bytes=get('/language-skills-hub/'+conlangs['relative']+'?verify='+str(attempt))
    assert hashlib.sha256(conlangs_bytes).hexdigest()==release['contentHashes']['ll-conlangs']
    assert b'class="studio-levelbar"' in conlangs_bytes and b'class="hero-aside"' in conlangs_bytes
    assert b'href="#finish"' in conlangs_bytes
    import re
    matched=re.search(rb'const DATA=(\{.*?\});\s*const SOURCES=',conlangs_bytes,re.S)
    assert matched is not None, 'Conlangs source DATA block missing'
    conlangs_data=json.loads(matched.group(1).decode('utf-8'))
    assert conlangs_data['levels']==['A1','A2','B1','B2','C1','C2']
    assert all(len(conlangs_data['variants'][lv]['questionBank'])==17 and len(conlangs_data['practiceVariants'][lv]['questionBank'])==17 for lv in conlangs_data['levels'])
    news=next(e for e in entries if e['id']=='ll-how-to-choose-your-news')
    assert news['levels']==['A1','A2','B1','B2','C1','C2']
    assert news['languages']==['en']
    assert news['relative']=='poslech/how-to-choose-your-news/index.html'
    news_bytes=get('/language-skills-hub/'+news['relative']+'?verify='+str(attempt))
    assert hashlib.sha256(news_bytes).hexdigest()==release['contentHashes']['ll-how-to-choose-your-news']
    assert b'class="studio-levelbar"' in news_bytes and b'class="hero-aside"' in news_bytes
    assert b'href="#finish"' in news_bytes
    news_match=re.search(rb'const DATA=(\{.*?\});\s*const SOURCES=',news_bytes,re.S)
    assert news_match is not None, 'NEWS source DATA block missing'
    news_data=json.loads(news_match.group(1).decode('utf-8'))
    assert news_data['id']=='ll-how-to-choose-your-news'
    assert news_data['levels']==['A1','A2','B1','B2','C1','C2']
    assert all(len(news_data['variants'][lv]['questionBank'])==17 and len(news_data['practiceVariants'][lv]['questionBank'])==17 for lv in news_data['levels'])
    for asset in ['news-core.js','news-practice.js','news-practice-extras.css']:
        head('/language-skills-hub/poslech/how-to-choose-your-news/'+asset)


def check_listening_sequence_and_teacher_keys(probe, approved, attempt):
    get, head = probe.get, probe.head
    # R75 live sequencing: do not accept an old Pages asset after squash merge.
    studio=get('/language-skills-hub/assets/lsh/listening-studio.js?verify='+str(attempt)).decode('utf-8')
    assert 'window.LSHListeningSequence=Object.freeze' in studio, 'R75 shared sequencing runtime not published'
    assert "'ll-sad'" in studio and "'ll-conlangs'" in studio
    assert 'function defaultOrder(n)' in studio and 'function mount({' in studio
    studio_css=get('/language-skills-hub/assets/lsh/listening-studio.css?verify='+str(attempt)).decode('utf-8')
    assert '.lsq .seq-card' in studio_css and '.lsq .seq-grip' in studio_css
    for topic in ['sad','conlangs']:
        practice=get('/language-skills-hub/poslech/'+topic+'/'+topic+'-practice.js?verify='+str(attempt)).decode('utf-8')
        assert 'function installSequence()' in practice and 'window.LSHListeningSequence' in practice, topic+' R75 missing'
        assert 'sequence.mount({' in practice and 'sequenceKey=lv' in practice
    news_practice=get('/language-skills-hub/poslech/how-to-choose-your-news/news-practice.js?verify='+str(attempt)).decode('utf-8')
    assert 'window.LSHListeningSequence' in news_practice and 'sequence.mount({' in news_practice
    assert 'news-sequence-move' not in news_practice, 'NEWS still uses old up/down controls'
    key_html=get('/language-skills-hub/self-check/practice-answers/teacher.html?verify='+str(attempt)).decode('utf-8')
    key_js=get('/language-skills-hub/self-check/practice-answers/teacher-key.js?verify='+str(attempt)).decode('utf-8')
    assert 'assets/lsh/listening-studio.js' in key_html
    assert 'host.LSHListeningSequence?.bankFor(e.id,level)' in key_js, 'R75 teacher key parity missing'


def check_catalog_routes_and_assets(probe, approved, attempt):
    get, head = probe.get, probe.head
    data=json.loads(get('/language-skills-hub/data/cards.json?verify='+str(attempt)))
    entries=data['entries']
    root=get('/?verify='+str(attempt)).decode('utf-8')
    assert 'href="language-skills-hub/"' in root
    head('/zkusebni/')
    for e in entries:
        head('/language-skills-hub/'+e['relative'])
        if e.get('lockSource'):
            head('/language-skills-hub/'+e['lockSource'])
    for asset in [
      'self-check/reading/teacher.html',
      'self-check/reading/index.html',
      'self-check/reading/reading-teacher.js',
      'self-check/listening/teacher.html',
      'self-check/listening/student.html',
      'self-check/listening/listening-teacher.js',
      'self-check/results/result-core.js',
      'self-check/results/grade-core.js',
      'self-check/results/export-core.js',
      'self-check/results/pdf-report.js',
      'assets/school-logo.png',
      'self-check/results/share-tools.js',
      'self-check/results/share.css',
      'self-check/session/attempt-core.js',
      'self-check/session/session-ui.js',
      'self-check/session/session.css',
      'assets/hub.css','assets/hub.js','assets/qr.js',
      'assets/lsh/v2/lock.js','assets/lsh/v3/model.js',
      'assets/lsh/v3/card-bridge.js','assets/lsh/v3/card-bridge.css',
      'assets/lsh/v3/store.js']:
        head('/language-skills-hub/'+asset)


def check_exports_and_school_logo(probe, approved, attempt):
    get, head = probe.get, probe.head
    assert 'id="exportPdf"' in get('/language-skills-hub/self-check/reading/index.html').decode('utf-8')
    assert 'id="exportPdf"' in get('/language-skills-hub/self-check/listening/student.html').decode('utf-8')
    student_js=get('/language-skills-hub/self-check/listening/listening-student.js').decode('utf-8')
    assert 'core.assessAuto(' in student_js
    assert 'clozeTask()' in student_js
    assert 'function matching()' in student_js
    assert 'school-logo.png' in get('/language-skills-hub/self-check/results/pdf-report.js').decode('utf-8')
    logo=get('/language-skills-hub/assets/school-logo.png')
    assert logo[:8]==b'\x89PNG\r\n\x1a\n' and len(logo)>1000
    assert int.from_bytes(logo[16:20],'big')==384 and int.from_bytes(logo[20:24],'big')==384
    assert hashlib.sha1(b'blob '+str(len(logo)).encode()+b'\0'+logo).hexdigest()=='0b23733540b01fe70f35feda45037b0cd2c995cb'

CHECKS = (
    ('portal_policy_changelog', check_portal_policy_changelog),
    ('catalog_and_hub', check_catalog_and_hub),
    ('city_quest', check_city_quest),
    ('christmas_quest', check_christmas_quest),
    ('plural', check_plural),
    ('asteroids', check_asteroids),
    ('listening_cards', check_listening_cards),
    ('listening_sequence_and_teacher_keys', check_listening_sequence_and_teacher_keys),
    ('catalog_routes_and_assets', check_catalog_routes_and_assets),
    ('exports_and_school_logo', check_exports_and_school_logo),
)


def verify_once(probe, approved, attempt):
    # A failed group does not hide subsequent checks. Shared dependencies may
    # fail in several groups; every group is still attempted. PASS requires all
    # groups in the SAME attempt, never a union of different attempts.
    results = []
    for name, check in CHECKS:
        started = time.monotonic()
        try:
            check(probe, approved, attempt)
            result = {'group':name,'status':'PASS'}
        except Exception as exc:
            result = {'group':name,'status':'FAIL','error':type(exc).__name__+': '+str(exc)}
        result['durationSeconds'] = round(time.monotonic()-started, 3)
        results.append(result)
    return results


def write_report(path, report):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix+'.tmp')
    temporary.write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    temporary.replace(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', type=pathlib.Path, default=ROOT)
    parser.add_argument('--commit', required=True)
    parser.add_argument('--base', default=PUBLIC_BASE)
    parser.add_argument('--attempts', type=int, default=50)
    parser.add_argument('--retry-seconds', type=float, default=12)
    parser.add_argument('--max-seconds', type=float, default=700)
    parser.add_argument('--evidence', type=pathlib.Path, default=pathlib.Path('live-evidence/LIVE_SMOKE.json'))
    args = parser.parse_args()
    if not (1 <= args.attempts <= 50 and 0 <= args.retry_seconds <= 12 and 0 < args.max_seconds <= 700):
        parser.error('Invalid bounded retry configuration')
    report = {'commit':args.commit,'target':args.base,'startedAtUTC':datetime.datetime.now(datetime.timezone.utc).isoformat(),
              'status':'FAIL','attempts':[]}
    try:
        approved = derive_approved(args.repo, args.commit)
    except Exception as exc:
        report['approvalError'] = type(exc).__name__+': '+str(exc)
        write_report(args.evidence, report)
        print('FAIL before any network request:',report['approvalError'],flush=True)
        return 1
    report.update({'approvedAsteroidsSHA256':approved.asteroids_sha,'historicalF42SHA256':approved.historical_f42_sha,
                   'approvedVersionSHA256':approved.version_sha})
    print('approved='+approved.asteroids_sha+' historical_F42='+approved.historical_f42_sha,flush=True)
    deadline=time.monotonic()+args.max_seconds
    nonce=str(time.time_ns())
    for attempt in range(1,args.attempts+1):
        if time.monotonic() >= deadline:
            break
        probe = HttpProbe(args.base,approved.commit+'-'+nonce+'-'+str(attempt),deadline)
        checks=verify_once(probe,approved,attempt)
        passed=sum(r['status']=='PASS' for r in checks)
        record={'attempt':attempt,'passed':passed,'total':len(checks),'checks':checks}
        report['attempts'].append(record)
        print('Attempt '+str(attempt)+'/'+str(args.attempts)+': '+str(passed)+'/'+str(len(checks))+' groups PASS',flush=True)
        for result in checks:
            print(json.dumps(result,ensure_ascii=False),flush=True)
        if passed==len(CHECKS):
            report['status']='PASS'
        report['updatedAtUTC']=datetime.datetime.now(datetime.timezone.utc).isoformat()
        write_report(args.evidence,report)
        if report['status']=='PASS':
            print('PASS LIVE HTTPS: exact approved manifest and Asteroids; every legacy check group, '+str(37 if approved.crisis_sha else 36)+' cards, six Listening topics, CQ, teacher keys and school logo',flush=True)
            return 0
        if attempt<args.attempts:
            time.sleep(max(0,min(args.retry_seconds,deadline-time.monotonic())))
    write_report(args.evidence,report)
    return 1


if __name__ == '__main__':
    sys.exit(main())
