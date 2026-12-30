import sys,pathlib,time,os,ssl,secrets,subprocess,json,threading,tempfile,urllib.request,http.server
from playwright.sync_api import sync_playwright
from pathlib import Path
t=Path(os.environ['TEMP'])/'taskmate-w14'
prod=len(sys.argv)>1
f,b=sys.argv[1:3] if prod else ('https://127.0.0.1:4315','https://localhost:4314')
out=Path('../Bukti-Publik' if prod else '../Bukti-Lokal')
out.mkdir(exist_ok=True)
if not prod:
 class Handler(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*args):pass
  def do_GET(self):
   if not self.path.startswith('/assets/'):self.path='/index.html'
   return super().do_GET()
 server=http.server.ThreadingHTTPServer(('127.0.0.1',4315),lambda *a,**kw:Handler(*a,directory='frontend/dist',**kw))
 sslctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
 sslctx.load_cert_chain(t/'test.crt',t/'test.key')
 server.socket=sslctx.wrap_socket(server.socket,server_side=True)
 threading.Thread(target=server.serve_forever,daemon=True).start()
 cmd="""const {createApp}=require('./dist/bootstrap'),fs=require('fs');
 (async()=>{const app=await createApp();await app.init();
 const opt={key:fs.readFileSync(process.env.TM+'/test.key'),cert:fs.readFileSync(process.env.TM+'/test.crt')};
 require('https').createServer(opt,app.getHttpAdapter().getInstance()).listen(4314,'127.0.0.1')})();"""
 proc=subprocess.Popen(['node','-e',cmd],cwd='backend',env={**os.environ,'NODE_ENV':'production','FRONTEND_URL':f,'TM':str(t)})
 time.sleep(2)
try:
 with sync_playwright() as pw,tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
  ctx=pw.chromium.launch_persistent_context(tmp,channel='chrome',headless=True,viewport={'width':1360,'height':875},ignore_https_errors=not prod,args=['--remote-debugging-port=0','--remote-allow-origins=devtools://devtools','--lang=en-US'])
  p=ctx.pages[0]
  p.set_default_timeout(45000)
  log=[]
  def reply(r):
   if r.url.startswith(b):
    log.append([r.request.method,r.url[len(b):].split('?')[0],r.status,r.headers.get('access-control-allow-origin',''),r.headers.get('access-control-allow-credentials','')])
    print(log[-1],flush=True)
  p.on('response',reply)
  email='test'+secrets.token_hex(7)+'@example.com'
  psw=secrets.token_urlsafe(20)
  def fill(name,text):p.locator('[name="'+name+'"]').fill(text)
  def click(name):p.get_by_role('button',name=name,exact=True).click()
  def shot(page,tag,full=False):
   page.wait_for_timeout(560)
   page.screenshot(path=out/(tag+'.png'),full_page=full)
  p.goto(f+'/register',timeout=60000)
  fill('name','Rasul');fill('email',email);fill('password',psw);fill('confirmPassword',psw)
  click('Daftar');p.wait_for_url('**/login')
  fill('email',email);fill('password',psw);click('Masuk')
  p.wait_for_url(f+'/')
  p.wait_for_timeout(1400)
  p.goto(f+'/ai')
  p.locator('textarea').first.fill('Tugas Pemrograman Web: kumpulkan laporan deployment TaskMate AI besok pukul 20.00 WIB. Lampirkan tangkapan layar aplikasi dan tulis hasil pengujian. Prioritas tinggi.')
  port=(Path(tmp)/'DevToolsActivePort').read_text().splitlines()[0]
  targets=json.load(urllib.request.urlopen(f'http://127.0.0.1:{port}/json/list'))
  target=next(it for it in targets if it['url']==p.url)
  dev=ctx.new_page()
  dev.set_viewport_size({'width':1200,'height':710})
  dev.goto('devtools://devtools/bundled/inspector.html?panel=network&ws='+target['webSocketDebuggerUrl'].split('://')[1])
  dev.wait_for_timeout(1600)
  tab=dev.get_by_role('tab',name='Network',exact=True)
  if tab.count() and tab.first.get_attribute('aria-selected')!='true':tab.first.click(timeout=2000)
  p.bring_to_front()
  with p.expect_response('**/ai/parse-task',timeout=45000) as res:click('Generate dengan AI')
  data=res.value.json()
  print('AI',res.value.status, 'fields:',list(data.keys())[:7])
  if res.value.status!=200:print(data.get('message'));shot(p,'AI-error');raise RuntimeError('AI')
  assert data.get('title')!='Tugas tanpa judul'
  p.get_by_text('Tinjau draf AI').wait_for()
  shot(p,'ai',True)
  dev.bring_to_front()
  shot(dev,'network-list')
  try:
   dev.mouse.move(901,525)
   dev.mouse.down()
   dev.mouse.move(350,525,steps=20)
   dev.mouse.up()
   dev.wait_for_timeout(450)
   dev.mouse.click(398,245)
   dev.get_by_role('tab',name='Headers').first.click(timeout=2000)
  except Exception:pass
  dev.wait_for_timeout(680)
  dev.screenshot(path=out/'network.png',clip={'x':0,'y':0,'width':1200,'height':500})
  p.bring_to_front()
  click('Simpan Tugas')
  p.wait_for_url('**/tasks/*')
  p.goto(f+'/')
  p.get_by_text(data['title'],exact=True).first.wait_for()
  shot(p,'dashboard')
  assert ['POST','/ai/parse-task',200,f,'true'] in log
  (out/'network.json').write_text(json.dumps(dict(frontend=f,backend=b,traffic=log),indent=2))
  ctx.close()
finally:
 if not prod:proc.terminate();proc.wait();server.shutdown()
