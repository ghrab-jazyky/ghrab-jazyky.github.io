#!/usr/bin/env python3
"""RA10-A: exact positive and adversarial monitoring regressions, no deployment."""
import ast
import collections
import functools
import http.server
import importlib.util
import json
import os
import pathlib
import subprocess
import sys
import tempfile
import threading
import time
import unittest
import urllib.parse
import urllib.error
from unittest import mock

HERE=pathlib.Path(__file__).resolve().parent
ROOT=HERE.parent
spec=importlib.util.spec_from_file_location('lsh_live_smoke',HERE/'lsh-live-site-smoke.py')
smoke=importlib.util.module_from_spec(spec)
sys.modules[spec.name]=smoke
spec.loader.exec_module(smoke)
LEGACY='11459aa5e6c89abfe9831fed795ffd74d8f3fc14'
LEGACY_WORKFLOW='.github/workflows/lsh-live-site-smoke.yml'
FIXTURE=pathlib.Path(os.environ.get('LSH_SMOKE_FIXTURE_ROOT',str(ROOT))).resolve()


class FixtureProbe:
    def __init__(self, overrides=None, unavailable=None):
        self.overrides=overrides or {}
        self.unavailable=unavailable or set()
        self.requests=[]

    def get(self,path):
        name=urllib.parse.urlsplit(path).path.lstrip('/')
        self.requests.append(('GET',name))
        if name in self.unavailable:
            raise OSError('synthetic unavailable resource: '+name)
        if name in self.overrides:
            return self.overrides[name]
        f=FIXTURE/name
        if f.is_dir():
            f=f/'index.html'
        return f.read_bytes()

    def head(self,path):
        self.get(path)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class LiveSmokeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.head=smoke.git_bytes(ROOT,'rev-parse','HEAD').decode().strip()
        cls.approved=smoke.derive_approved(ROOT,cls.head)
        cls.manifest=(FIXTURE/smoke.VERSION).read_bytes()
        cls.card=(FIXTURE/smoke.CARD).read_bytes()
        cls.old_card=smoke.git_bytes(ROOT,'show',smoke.F42_COMMIT+':'+smoke.CARD)

    def statuses(self, overrides=None, unavailable=None):
        results=smoke.verify_once(FixtureProbe(overrides,unavailable),self.approved,1)
        self.assertEqual(len(results),10)
        return {r['group']:r['status'] for r in results}

    def assert_only_expected_failure(self, states, expected):
        self.assertEqual({name for name,value in states.items() if value=='FAIL'},set(expected),states)

    def manifest_with(self,sha):
        m=json.loads(self.manifest)
        m['contentHashes']['rl-asteroids']=sha
        return json.dumps(m).encode()

    def test_exact_published_preview_over_real_loopback_http(self):
        handler=functools.partial(QuietHandler,directory=str(FIXTURE))
        server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
        thread=threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        try:
            probe=smoke.HttpProbe('http://127.0.0.1:'+str(server.server_port),'ra10-local',time.monotonic()+120)
            results=smoke.verify_once(probe,self.approved,1)
            self.assertEqual(len(results),10)
            self.assertTrue(all(r['status']=='PASS' for r in results),results)
            # Both transport checks reject non-200; never accept an error page.
            for method in (probe.get,probe.head):
                with self.assertRaises(urllib.error.HTTPError) as err:
                    method('/__ra10_deliberately_absent__')
                self.assertEqual(err.exception.code,404)
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=5)

    def test_legacy_assertions_preserved_exactly_except_explicit_pin_and_http_transport(self):
        old=smoke.git_bytes(ROOT,'show',LEGACY+':'+LEGACY_WORKFLOW).decode()
        raw=old.split("          python3 - <<'PY'\n",1)[1].split('\n          PY',1)[0]
        code='\n'.join(l[10:] if l.startswith('          ') else l for l in raw.splitlines())
        tree=ast.parse(code)
        previous=collections.Counter()
        for node in ast.walk(tree):
            if isinstance(node,ast.Assert):
                # The exact HTTP 200 check is now enforced by HttpProbe, and
                # only the obsolete historical literal is replaced by the
                # trusted commit-derived approved pin. All other ASTs survive.
                if ast.unparse(node.test)=='r.status == 200':
                    continue
                if isinstance(node.test,ast.Compare) and isinstance(node.test.left,ast.Name) and node.test.left.id=='ast_sha':
                    continue
                previous[ast.dump(node,include_attributes=False)]+=1
        current=collections.Counter(ast.dump(n,include_attributes=False) for n in ast.walk(ast.parse((HERE/'lsh-live-site-smoke.py').read_text())) if isinstance(n,ast.Assert))
        self.assertFalse(previous-current,previous-current)
        self.assertGreater(len(previous),90)
        print('Preserved legacy semantic assertion occurrences:',sum(previous.values()),flush=True)

    def test_historical_and_approved_commit_proofs(self):
        self.assertEqual(self.approved.historical_f42_sha,smoke.F42_SHA)
        self.assertEqual(self.approved.asteroids_sha,smoke.digest(self.card))
        self.assertEqual(self.approved.version_sha,smoke.digest(self.manifest))
        self.assertNotEqual(self.approved.asteroids_sha,smoke.F42_SHA)
        with self.assertRaisesRegex(ValueError,'Checkout is not the approved commit'):
            smoke.derive_approved(ROOT,smoke.F42_COMMIT)

    def test_only_live_card_tampered(self):
        states=self.statuses({smoke.CARD:self.card+b'\n<!-- tampered -->'})
        self.assert_only_expected_failure(states,['asteroids'])

    def test_only_live_manifest_tampered(self):
        states=self.statuses({smoke.VERSION:self.manifest_with(smoke.F42_SHA)})
        self.assert_only_expected_failure(states,['portal_policy_changelog','asteroids'])

    def test_self_consistent_historical_rollback_rejected(self):
        states=self.statuses({smoke.CARD:self.old_card,smoke.VERSION:self.manifest_with(smoke.F42_SHA)})
        self.assert_only_expected_failure(states,['portal_policy_changelog','asteroids'])

    def test_self_consistent_arbitrary_live_tampering_rejected(self):
        changed=self.card+b'\n<!-- synthetic foreign release -->'
        states=self.statuses({smoke.CARD:changed,smoke.VERSION:self.manifest_with(smoke.digest(changed))})
        self.assert_only_expected_failure(states,['portal_policy_changelog','asteroids'])

    def test_asteroids_http_failure_does_not_hide_unrelated_groups(self):
        states=self.statuses(unavailable={smoke.CARD})
        # The card is also one of the catalog routes checked by HEAD. Both
        # dependent groups must fail; the other eight still execute and PASS.
        self.assert_only_expected_failure(states,['asteroids','catalog_routes_and_assets'])

    def test_committed_manifest_mismatch_fails_before_network_then_consistent_successor_is_derivable(self):
        # A genuine local Git commit with a bad manifest, not an edited working
        # copy and not a pushed mutation. The historical pin remains immutable.
        with tempfile.TemporaryDirectory(prefix='ra10-live01-') as tmp:
            work=pathlib.Path(tmp)/'worktree'
            subprocess.run(['git','-C',str(ROOT),'worktree','add','--detach',str(work),self.head],check=True,capture_output=True)
            try:
                env={**os.environ,'GIT_AUTHOR_NAME':'RA10 Test','GIT_AUTHOR_EMAIL':'ra10@example.invalid',
                     'GIT_COMMITTER_NAME':'RA10 Test','GIT_COMMITTER_EMAIL':'ra10@example.invalid'}
                def commit(message):
                    subprocess.run(['git','-C',str(work),'add',smoke.VERSION,smoke.CARD],check=True,capture_output=True)
                    subprocess.run(['git','-C',str(work),'-c','commit.gpgsign=false','commit','-m',message],check=True,capture_output=True,env=env)
                    return smoke.git_bytes(work,'rev-parse','HEAD').decode().strip()
                (work/smoke.VERSION).write_bytes(self.manifest_with(smoke.F42_SHA))
                bad=commit('synthetic wrong manifest, local only')
                with self.assertRaisesRegex(ValueError,'Approved commit manifest/card mismatch'):
                    smoke.derive_approved(work,bad)
                evidence=pathlib.Path(tmp)/'negative.json'
                negative=subprocess.run([sys.executable,'-I',str(HERE/'lsh-live-site-smoke.py'),'--repo',str(work),'--commit',bad,'--base','http://127.0.0.1:1','--attempts','1','--max-seconds','1','--evidence',str(evidence)],capture_output=True,text=True)
                self.assertEqual(negative.returncode,1,negative.stdout+negative.stderr)
                self.assertIn('FAIL before any network request',negative.stdout)
                report=json.loads(evidence.read_text())
                self.assertEqual(report['status'],'FAIL')
                self.assertEqual(report['attempts'],[])
                self.assertIn('Approved commit manifest/card mismatch',report['approvalError'])
                changed=self.card+b'\n<!-- synthetic consistent successor; not a product approval -->'
                (work/smoke.CARD).write_bytes(changed)
                (work/smoke.VERSION).write_bytes(self.manifest_with(smoke.digest(changed)))
                good=commit('synthetic consistent successor, local only')
                result=smoke.derive_approved(work,good)
                self.assertEqual(result.asteroids_sha,smoke.digest(changed))
                self.assertEqual(result.historical_f42_sha,smoke.F42_SHA)
                self.assertNotEqual(result.asteroids_sha,self.approved.asteroids_sha)
            finally:
                subprocess.run(['git','-C',str(ROOT),'worktree','remove','--force',str(work)],check=True,capture_output=True)

    def test_historical_proof_cannot_be_substituted(self):
        real=smoke.git_bytes
        def tamper(root,*args):
            if args==('show',smoke.F42_COMMIT+':'+smoke.CARD):
                return b'foreign historical bytes'
            return real(root,*args)
        with mock.patch.object(smoke,'git_bytes',side_effect=tamper):
            with self.assertRaisesRegex(ValueError,'Immutable F4.2 historical proof mismatch'):
                smoke.derive_approved(ROOT,self.head)


if __name__=='__main__':
    unittest.main(verbosity=2)
