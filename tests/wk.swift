import AppKit
import WebKit
// wk <dir> <script> <pre-js> <flow>... : runs each flow in its own web view, in parallel
let a=CommandLine.arguments,dir=URL(fileURLWithPath:a[1]),names=Array(a.dropFirst(4))
let app=NSApplication.shared; app.setActivationPolicy(.accessory)
let w=NSWindow(contentRect:NSRect(x:40,y:40,width:1320,height:860),styleMask:[.titled],backing:.buffered,defer:false);w.collectionBehavior=[.canJoinAllSpaces,.fullScreenAuxiliary];w.level = .floating
let root=NSView(frame:w.contentView!.bounds);w.contentView=root
func text(_ f:String)->String{try! String(contentsOf:dir.appendingPathComponent(f),encoding:.utf8)}
var left=names.count
final class H:NSObject,WKScriptMessageHandlerWithReply{weak var v:WKWebView?;func userContentController(_ c:WKUserContentController,didReceive m:WKScriptMessage,replyHandler r:@escaping(Any?,String?)->Void){let n=m.body as! String;let p=n.split(separator:"@").map(String.init);if p.count>1,let x=Double(p[1]){v!.setFrameSize(NSSize(width:x,height:860))};DispatchQueue.main.asyncAfter(deadline:.now()+0.5){self.v!.takeSnapshot(with:nil){i,_ in if let d=i?.tiffRepresentation,let b=NSBitmapImageRep(data:d),let q=b.representation(using:.jpeg,properties:[.compressionFactor:0.8]){try? q.write(to:dir.appendingPathComponent(p[0]+".jpg"))};r(true,nil)}}}}
final class D:NSObject,WKNavigationDelegate{let n:String;init(_ n:String){self.n=n};func webView(_ v:WKWebView,didFinish x:WKNavigation!){v.callAsyncJavaScript(text("t.js")+"\n"+text(a[2])+"\nconst shot=n=>window.webkit2.postMessage(n);await T.start();return JSON.stringify(await FL[n](shot))",arguments:["n":n],in:nil,in:.page){r in switch r{case .success(let s):print(self.n,s);case .failure(let e):print(self.n,"FAIL",(e as NSError).userInfo)};left-=1;if left==0{exit(0)}}}}
var keep:[Any]=[]
for n in names{let c=WKWebViewConfiguration();c.websiteDataStore = .nonPersistent();let h=H();c.userContentController.addScriptMessageHandler(h,contentWorld:.page,name:"shot");c.userContentController.addUserScript(WKUserScript(source:"window.webkit2=window.webkit.messageHandlers.shot;"+a[3],injectionTime:.atDocumentStart,forMainFrameOnly:true));let v=WKWebView(frame:root.bounds,configuration:c);h.v=v;let d=D(n);keep += [d,v,h];v.navigationDelegate=d;root.addSubview(v);v.loadFileURL(dir.appendingPathComponent("page.html"),allowingReadAccessTo:dir)}
w.orderFrontRegardless();DispatchQueue.main.asyncAfter(deadline:.now()+170){print("timeout");exit(1)};app.run()
