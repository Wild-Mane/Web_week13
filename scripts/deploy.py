"""Jalankan dari folder TaskMate-AI pada Windows dengan Python 3.11+."""
import json, os, re, secrets, subprocess, sys, time, urllib.request
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit, urlencode

root = Path(__file__).resolve().parent.parent
os.chdir(root)
tools = Path(os.environ['TEMP']) / 'taskmate-w14'
tools.mkdir(exist_ok=True)
bins = tools/'node_modules'/'.bin'
vc = str(bins/'vercel.cmd')
neon = str(bins/'neonctl.cmd')
os.environ['VERCEL_TELEMETRY_DISABLED']='1'
local=Path('.local')
local.mkdir(exist_ok=True)
statefile=local/'projects.json'
state=json.loads(statefile.read_text()) if statefile.exists() else {}
def save():
    statefile.write_text(json.dumps(state,indent=2))
def run(args,cwd=root,env=None,secret=None,private=False):
    r=subprocess.run(args,cwd=cwd,input=secret,env=env,text=True,encoding='utf8',errors='replace',capture_output=True)
    if r.returncode:
        if not private and not secret:
            print(re.sub(r'postgres(?:ql)?://\S+|gsk_\S+', '[disamarkan]',(r.stdout+r.stderr)[-1400:]))
        raise SystemExit('Gagal pada langkah '+Path(args[0]).name+' '+args[1]+'. Periksa akses dan konfigurasi.')
    return r.stdout.strip()
def check_api():
    if not Path('backend/.env').exists():
        raise SystemExit('Siapkan backend/.env lebih dahulu.')
    env=run(['node','-e',"""const {parse}=require('dotenv'),v=parse(require('fs').readFileSync('.env'));
    process.stdout.write(JSON.stringify({GROQ_API_KEY:v.GROQ_API_KEY,GROQ_MODEL:v.GROQ_MODEL}));"""],root/'backend',private=True)
    ai=json.loads(env)
    if not ai.get('GROQ_API_KEY','').startswith('gsk_'):raise SystemExit('Lengkapi GROQ_API_KEY di backend/.env.')
    return ai
def login():
    if not all(Path(x).exists() for x in [vc,neon]):
        run(['npm.cmd','install','--no-fund','--no-audit','vercel@50.1.3','neonctl@2.15.0'],tools)
    if subprocess.run([vc,'whoami'],cwd=tools,capture_output=True).returncode:
        print('Masuk ke akun Vercel pribadi melalui browser.',flush=True)
        if subprocess.call([vc,'login'],cwd=tools):raise SystemExit('Login Vercel belum selesai.')
    if subprocess.run([vc,'whoami'],cwd=tools,capture_output=True).returncode:
        raise SystemExit('Akses Vercel belum terhubung. Jalankan ulang login.')
    if not (Path.home()/'.config/neonctl/credentials.json').exists():
        print('Izinkan Neon CLI di browser dalam 60 detik.',flush=True)
        if subprocess.call([neon,'auth','--no-analytics'],cwd=tools):raise SystemExit('Login Neon belum selesai.')
    run([neon,'orgs','list','-o','json','--no-analytics'],tools,private=True)
    print('Akses Vercel dan Neon siap.')
def create_db():
    if 'neon' not in state:
        orgs=json.loads(run([neon,'orgs','list','-o','json','--no-analytics'],tools,private=True))
        if len(orgs)!=1 and not os.getenv('NEON_ORG_ID'):
            raise SystemExit('Pilih organisasi Neon gratis dengan NEON_ORG_ID.')
        org=os.getenv('NEON_ORG_ID') or orgs[0]['id']
        args=[neon,'projects','create','--name','taskmate-'+state['suffix'],'--org-id',org,'--region-id','aws-ap-southeast-1','-o','json','--no-analytics']
        resp=json.loads(run(args,tools,private=True))
        state['neon']=resp['project']['id']
        save()
    def uri(pooled):
        s=run([neon,'connection-string','--project-id',state['neon'],'--no-analytics']+(['--pooled'] if pooled else []),tools,private=True)
        u=urlsplit(s)
        if not u.hostname or not u.hostname.endswith('.neon.tech') or u.path!='/neondb':
            raise SystemExit('Periksa alamat dan nama database proyek Neon.')
        opts={'sslmode':'require','connect_timeout':'20'}
        if pooled: opts.update(connection_limit='3',pool_timeout='20')
        return urlunsplit(u._replace(query=urlencode(opts)))
    direct=uri(False)
    print('Verifikasi target dan jalankan migrasi pada proyek baru.')
    run(['npm.cmd','run','db:migrate'],root/'backend',env={**os.environ,'NODE_ENV':'production','DATABASE_URL':direct,'MIGRATION_HOST':urlsplit(direct).hostname,'MIGRATION_DB':'neondb'},private=True)
    return uri(True)
def publish(folder,slug,variables):
    path=root/folder
    marker=path/'.vercel/project.json'
    if not marker.exists():
        if not state.get(folder+'_created'):
            run([vc,'project','add',slug],tools)
            state[folder+'_created']=True
            save()
        run([vc,'link','--yes','--project',slug],path)
    info=json.loads(marker.read_text())
    if info.get('projectName') and info['projectName']!=slug:
        raise SystemExit('Proyek Vercel tidak sesuai. Periksa tautan direktori.')
    if folder in state and info['projectId']!=state[folder]:
        raise SystemExit('ID proyek tidak sesuai.')
    state[folder]=info['projectId'];save()
    for k,v in variables.items():
        print('Konfigurasi',folder,k,flush=True)
        args=[vc,'env','add',k,'production','--force']
        if k in ['DATABASE_URL','JWT_SECRET','GROQ_API_KEY']:args.append('--sensitive')
        run(args,path,secret=v,private=True)
    print('Deploy',slug,flush=True)
    output=run([vc,'deploy','--prod','--yes'],path)
    deployments=re.findall(r'https://[a-z0-9-]+\.vercel\.app',output)
    if not deployments:raise SystemExit('Periksa hasil deployment di dasbor Vercel.')
    run([vc,'alias','set',deployments[-1],slug+'.vercel.app'],path)
def main():
    if '--check' in sys.argv:
        check_api()
        print('Kunci Groq tersedia. Belum ada perubahan di cloud.')
        return
    if '--proof' in sys.argv:
        name='taskmate-'+state['suffix']
        subprocess.run([sys.executable,'scripts/proof.py','https://'+name+'.vercel.app','https://'+name+'-api.vercel.app'],check=True)
        subprocess.run([sys.executable,'scripts/report.py','--public'],check=True)
        return
    login()
    if '--login' in sys.argv:return
    if '--publish' not in sys.argv:raise SystemExit('Gunakan --publish untuk menerbitkan aplikasi.')
    ai=check_api()
    if 'suffix' not in state:
        state['suffix']=secrets.token_hex(4)
        save()
    name='taskmate-'+state['suffix']
    print("Gunakan akun pribadi dengan kuota gratis. Hentikan bila penyedia meminta pembayaran.")
    api=name+'-api'
    front='https://'+name+'.vercel.app'
    back='https://'+api+'.vercel.app'
    dburl=create_db()
    jwt=local/'jwt.key'
    if not jwt.exists():jwt.write_text(secrets.token_hex(48))
    publish('backend',api,{'DATABASE_URL':dburl,'FRONTEND_URL':front,'JWT_SECRET':jwt.read_text().strip(),'GROQ_API_KEY':ai['GROQ_API_KEY'],'GROQ_MODEL':ai.get('GROQ_MODEL') or 'openai/gpt-oss-120b'})
    publish('frontend',name,{'VITE_API_URL':back})
    print(front,back+'/health')
    for _ in range(8):
        try:
            if json.load(urllib.request.urlopen(back+'/health',timeout=25))['status']=='ok' and urllib.request.urlopen(front,timeout=25).status==200:
                break
        except Exception:time.sleep(4)
    else:raise SystemExit('Alamat publik belum dapat diakses. Periksa log Vercel.')
    subprocess.run([sys.executable,'scripts/proof.py',front,back],check=True)
    subprocess.run([sys.executable,'scripts/report.py','--public'],check=True)
if __name__=='__main__':main()
