import os, tempfile, unittest, io, json, secrets
from wsgiref.util import setup_testing_defaults
T=tempfile.TemporaryDirectory()
os.environ["MEMORIAL_DB"]=T.name+"/test.db"
import app
PUBLIC="https://schaakkanaal.nl"
ADMIN="https://api.schaakkanaal.nl"
def request(path,method="GET",data=None,origin=PUBLIC,admin=False,token=None):
    e={};setup_testing_defaults(e);e["PATH_INFO"],_,e["QUERY_STRING"]=path.partition("?");e["REQUEST_METHOD"]=method;e["HTTP_ORIGIN"]=origin
    if admin:e["HTTP_X_MEMORIAL_ADMIN"]="testuser"
    if token:e["HTTP_AUTHORIZATION"]="Bearer "+token
    if data is not None:
        raw=json.dumps(data).encode();e["wsgi.input"]=io.BytesIO(raw);e["CONTENT_TYPE"]="application/json";e["CONTENT_LENGTH"]=str(len(raw))
    result={}
    def start(status,headers):result["status"]=int(status.split()[0]);result["headers"]=dict(headers)
    result["body"]=json.loads(b"".join(app.application(e,start)));return result
def admin(path,method="GET",data=None):return request("/memorial-admin/api/"+path,method,data,ADMIN,True)
def post(msg="A fictional test tribute",token=None):return request("/memorial-api/tributes","POST",{"name":"Test","country":"NL","message":msg,"token":token or secrets.token_hex(32)})
class Tests(unittest.TestCase):
    def setUp(self):
        with app.connect() as db:
            db.execute("DELETE FROM tributes");db.execute("UPDATE settings SET value='1' WHERE key='enabled'")
        app.cached_public.cache_clear()
    def test_owner_and_public(self):
        token=secrets.token_hex(32);r=post(token=token);self.assertEqual(r["status"],201);id=r["body"]["id"]
        self.assertEqual(post(token=token)["body"]["id"],id)
        public=request("/memorial-api/tributes")["body"];self.assertEqual(len(public["items"]),1);self.assertNotIn("token_hash",public["items"][0])
        self.assertEqual(request("/memorial-api/tributes/"+id,"PATCH",{"message":"changed"},token=secrets.token_hex(32))["status"],404)
        self.assertEqual(request("/memorial-api/tributes/"+id,"PATCH",{"message":"changed"},token=token)["status"],200)
        self.assertEqual(request("/memorial-api/tributes")["body"]["items"][0]["message"],"changed")
        self.assertEqual(request("/memorial-api/tributes/"+id,"DELETE",token=token)["status"],200);self.assertEqual(len(request("/memorial-api/tributes")["body"]["items"]),0)
    def test_moderation(self):
        token=secrets.token_hex(32);id=post(token=token)["body"]["id"]
        self.assertEqual(request("/memorial-admin/api/list",origin=ADMIN)["status"],403)
        self.assertEqual(request("/memorial-admin/api/action","POST",{"action":"hide","ids":[id]},origin=PUBLIC,admin=True)["status"],403)
        self.assertEqual(admin("action","POST",{"action":"hide","ids":[id]})["status"],200)
        self.assertEqual(len(request("/memorial-api/tributes")["body"]["items"]),0)
        self.assertEqual(request("/memorial-api/tributes/"+id,"PATCH",{"message":"edited while hidden"},token=token)["status"],200)
        self.assertEqual(len(request("/memorial-api/tributes")["body"]["items"]),0)
        admin("action","POST",{"action":"restore","ids":[id]})
        self.assertEqual(len(request("/memorial-api/tributes")["body"]["items"]),1)
    def test_500_private(self):
        post();self.assertEqual(admin("test","POST",{"action":"generate"})["status"],200)
        r=admin("list?filter=test")["body"];self.assertEqual(r["counts"]["test"],500);self.assertEqual(len(r["items"]),30)
        self.assertEqual(len(request("/memorial-api/tributes")["body"]["items"]),1)
        self.assertEqual(r["test_counts"],{"all":500,"new":500,"reviewed":0,"hidden":0})
        admin("action","POST",{"action":"review","ids":[r["items"][0]["id"]]})
        admin("action","POST",{"action":"hide","ids":[r["items"][1]["id"]]})
        after=admin("list?filter=test")["body"]
        self.assertEqual(after["test_counts"],{"all":500,"new":498,"reviewed":1,"hidden":1})
        self.assertEqual(after["counts"]["new"],1)
        self.assertEqual(request("/memorial-admin/api/preview",origin=ADMIN)["status"],403)
        preview=admin("preview")["body"]
        self.assertTrue(preview["preview"]);self.assertFalse(preview["enabled"])
        self.assertEqual(len(preview["items"]),12)
        self.assertNotIn(r["items"][1]["id"],[x["id"] for x in preview["items"]])
        page2=admin("preview?before="+preview["next"])["body"]
        self.assertEqual(len(page2["items"]),12)
        self.assertFalse(set(x["id"] for x in preview["items"]) & set(x["id"] for x in page2["items"]))
        self.assertNotIn("A fictional test tribute",[x["message"] for x in preview["items"]])

        admin("action","POST",{"action":"delete","ids":[r["items"][1]["id"]]})
        self.assertEqual(admin("list?filter=test")["body"]["test_counts"],{"all":499,"new":498,"reviewed":1,"hidden":0})
        admin("test","POST",{"action":"clear"});self.assertEqual(admin("list")["body"]["counts"]["test"],0);self.assertEqual(admin("list")["body"]["counts"]["all"],1)
    def test_validation(self):
        self.assertEqual(post("https://spam.example")["status"],400);self.assertEqual(post("x"*1001)["status"],400)
        self.assertEqual(request("/memorial-api/tributes","POST",{"message":"spam"},origin="https://elsewhere.test")["status"],403)
        self.assertEqual(admin("settings","POST",{"enabled":False,"nl":"Test NL","en":"Test EN"})["status"],200)
        self.assertEqual(post()["status"],503)
    def test_pagination(self):
        for i in range(25):self.assertEqual(post(str(i))["status"],201)
        first=request("/memorial-api/tributes")["body"];self.assertEqual(len(first["items"]),12)
        second=request("/memorial-api/tributes?before="+first["next"])["body"];self.assertEqual(len(second["items"]),12)
        third=request("/memorial-api/tributes?before="+second["next"])["body"];self.assertEqual(len(third["items"]),1)
        self.assertEqual(len({x["id"] for d in [first,second,third] for x in d["items"]}),25)
if __name__=="__main__":unittest.main(verbosity=2)
