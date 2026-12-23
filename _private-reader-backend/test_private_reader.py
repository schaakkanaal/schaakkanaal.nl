import tempfile, unittest, json
from pathlib import Path
from flask import Flask, session
from private_reader import register_private_reader

class PrivateReaderTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.path = Path(self.temp.name) / "fake.json"
        self.path.write_text(json.dumps({"marker": "SYNTHETIC_TEST_ONLY"}))
        app = Flask(__name__)
        app.secret_key = "test-key-not-for-production"
        register_private_reader(app, current_user_id=lambda: session.get("id"), owner_id="owner", private_path=self.path)
        self.client = app.test_client()
    def tearDown(self):
        self.temp.cleanup()
    def identity(self, value):
        with self.client.session_transaction() as s:
            s.clear()
            if value is not None:
                s["id"] = value
    def test_denial_and_success(self):
        for uid, code in [(None,401),("other",403),("owner",200)]:
            self.identity(uid)
            for path, expected in [("",code),("/access",204 if code == 200 else code)]:
                r = self.client.get("/study/v1/private-reader"+path, headers={"Origin":"https://schaakkanaal.nl","X-User-Id":"owner"})
                self.assertEqual(r.status_code,expected)
                self.assertIn("no-store",r.headers["Cache-Control"])
                self.assertEqual(b"SYNTHETIC_TEST_ONLY" in r.data, expected == 200)
                self.assertEqual(r.headers.get("Access-Control-Allow-Origin"),"https://schaakkanaal.nl")
    def test_missing_and_origin(self):
        self.identity("owner")
        self.path.unlink()
        r=self.client.get("/study/v1/private-reader",headers={"Origin":"https://example.net"})
        self.assertEqual(r.status_code,403)
        self.assertEqual(self.client.get("/study/v1/private-reader").status_code,404)
        self.assertIsNone(r.headers.get("Access-Control-Allow-Origin"))
    def test_logout(self):
        self.identity("owner")
        self.assertEqual(self.client.get("/study/v1/private-reader").status_code,200)
        self.identity(None)
        self.assertEqual(self.client.get("/study/v1/private-reader").status_code,401)

if __name__ == "__main__":
    unittest.main()
