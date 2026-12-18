import Foundation
// What Vanta may and may not ask Notion
let id = "0b1c2d3e-4f50-4a6b-8c7d-9e0f1a2b3c4d", other = "11111111-2222-4333-8444-555555555555"
var bad = 0
func check(_ want: Bool, _ m: String, _ p: String, _ b: String = "") { if NotionGate.allows(method: m, path: p, body: b) != want { bad += 1; print("GATE FAIL", m, p, b) } }
for p in ["/v1/users/me", "/v1/blocks/\(id)/children?page_size=100", "/v1/data_sources/\(id)"] { check(true, "GET", p) }
for p in ["/v1/search", "/v1/data_sources/\(id)/query"] { check(true, "POST", p, "{}") }
let page = "{\"parent\":{\"type\":\"workspace\",\"workspace\":true},\"properties\":{},\"children\":[]}"
func db(_ p: String) -> String { "{\"parent\":{\"type\":\"page_id\",\"page_id\":\"\(p)\"},\"title\":[],\"is_inline\":true,\"initial_data_source\":{}}" }
check(true, "POST", "/v1/pages", page)
check(false, "POST", "/v1/databases", db(id))                       // not a page Vanta made
NotionGate.noteCreated(path: "/v1/pages", status: 400, answer: "{\"id\":\"\(id)\"}"); check(false, "POST", "/v1/databases", db(id))
NotionGate.noteCreated(path: "/v1/pages", status: 200, answer: "{\"id\":\"\(id)\"}"); check(true, "POST", "/v1/databases", db(id))
check(false, "POST", "/v1/databases", db(other))
for b in ["", "{}", "[]", "{\"parent\":{\"page_id\":\"\(id)\"}}", "{\"parent\":{\"data_source_id\":\"\(id)\"}}", "{\"parent\":{\"workspace\":true,\"page_id\":\"\(id)\"}}", "{\"parent\":{\"workspace\":true},\"template\":{}}"] { check(false, "POST", "/v1/pages", b) }
for m in ["PATCH", "DELETE", "PUT"] { for p in ["/v1/pages/\(id)", "/v1/databases/\(id)", "/v1/data_sources/\(id)", "/v1/blocks/\(id)", "/v1/pages", "/v1/databases"] { check(false, m, p, page) } }
for p in ["/v1/pages/\(id)", "/v1/comments", "/v1/data_sources", "/v1/pages?x=1", "/v1/../v1/pages", "/v1/pages/", "/v1/file_uploads"] { check(false, "POST", p, page) }
check(false, "GET", "/v1/users"); check(false, "GET", "/v1/pages/\(id)")
print(bad == 0 ? "Notion permissions ok" : "\(bad) permission checks FAILED"); exit(bad == 0 ? 0 : 1)
