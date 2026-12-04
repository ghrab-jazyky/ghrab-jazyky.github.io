"""D13-R2: offline audition only; never overwrite approved media or deploy."""
import sys, pathlib, re, json, hashlib, subprocess, urllib.request, urllib.parse, html
root=pathlib.Path(sys.argv[1]).resolve();out=pathlib.Path(sys.argv[2]).resolve()
out.mkdir(parents=True,exist_ok=True)
base=root/'language-skills-hub/konverzace/christmas-quest/audio'
def run(*args):
    subprocess.run(args,check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,timeout=35)
def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
pins={'S04_artefakt.mp3':'3c03557098e93e667f67af07efab257e18251f1b1641e920eb3ab637925d778c','S05_razitko.mp3':'cfa30a0bce7f553bb7cd28e4332ec3e31ef800c6f536b8e8a3102c3b18c2935a','S07_dopis.mp3':'feae3757949f4f722901b3f21f19b4fbe31362abc4e42dd28e06223198dbe89b'}
for n,h in pins.items():
    assert digest(base/n)==h,n
def wav(source,name,gain=0):
    dest=out/(name+'.wav')
    run('ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(source),'-vn','-ac','1','-ar','44100','-af',f'volume={gain}dB','-c:a','pcm_s16le',str(dest))
    return dest
def sequence(name,gain):
    dest=out/(name+'.wav')
    run('ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(base/'S04_artefakt.mp3'),'-i',str(base/'S05_razitko.mp3'),'-filter_complex',f'[0:a]aformat=sample_rates=44100:channel_layouts=mono[a];[1:a]volume={gain}dB,aformat=sample_rates=44100:channel_layouts=mono[b];[a][b]concat=n=2:v=0:a=1[c]','-map','[c]','-c:a','pcm_s16le',str(dest))
    return dest
sequence('S04_S05_A_original',0);sequence('S04_S05_B_S05_plus4dB',4)
wav(base/'S07_dopis.mp3','S07_A_original');wav(base/'S07_dopis.mp3','S07_B_plus4dB',4)
sources=[('A','531021','https://freesound.org/people/creeeeak/sounds/531021/','bell2.wav'),('B','531022','https://freesound.org/people/creeeeak/sounds/531022/','bell15.wav')]
results=[]
def read_url(url,max_size):
    request=urllib.request.Request(url,headers={'User-Agent':'AuroraEducationalAudition/1.0'})
    with urllib.request.urlopen(request,timeout=12) as res:
        final=urllib.parse.urlparse(res.geturl())
        assert final.scheme=='https' and final.hostname in ('freesound.org','www.freesound.org','cdn.freesound.org','preview.freesound.org','www.freesound.org'), 'Unexpected redirect host'
        data=res.read(max_size+1)
        assert len(data)<=max_size,'size bound'
        return data
for label,sid,url,title in sources:
    item={'option':label,'title':title,'source':url,'license':'CC0 1.0 (public source page, checked 4.12.2026)','status':'LINK_ONLY'}
    try:
        # Derive the precise official preview URL from the public source page.
        # No guessing user IDs, authentication, cookies, or paid download.
        page=html.unescape(read_url(url,3_000_000).decode('utf8','replace')).replace(r'\/','/')
        found=re.findall(r'https://(?:cdn|preview|www)\.freesound\.org/previews/'+sid[:3]+r'/'+sid+r'_[0-9]+-(?:hq|lq)\.mp3',page)
        found=sorted(set(found),key=lambda x:('hq' not in x,x))
        if not found: raise ValueError('No official preview URL in accessible page')
        preview=found[0];data=read_url(preview,2_000_000)
        raw=out/(f'I01_{label}_source_preview.mp3');raw.write_bytes(data)
        probe=subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(raw)],text=True,timeout=10)
        duration=float(probe.strip());assert .2<duration<5,'unexpected duration'
        # Preserve preview waveform and level for audition; no approved gain implied.
        wav(raw,'I01_'+label)
        item.update(status='LOCAL_PREVIEW',preview=preview,sha256=digest(raw),seconds=duration)
    except Exception as exc:
        # Keep the original source link for manual listening if networking fails.
        item['reason']=str(exc).splitlines()[0][:200]
        for n in (f'I01_{label}_source_preview.mp3',f'I01_{label}.wav'):
            (out/n).unlink(missing_ok=True)
    results.append(item)
def player(file,label):
    return f'<div class="sample"><b>{html.escape(label)}</b><audio controls preload="none" src="{file}"></audio></div>'
cards=[]
for item in results:
    label=item['option']; url=item['source']
    cards.append(f'<section><h2>I01 – {label}</h2><p>{html.escape(item["title"])} · CC0 · <a href="{url}">Původní nahrávka</a></p>'+ (player(f'I01_{label}.wav','Místní předposlech') if item['status']=='LOCAL_PREVIEW' else '<p>Lokální nahrávku se nepodařilo získat. Poslechni na původním odkazu.</p>')+'</section>')
cards.append('<section><h2>L2 – artefakt a razítko</h2>'+player('S04_S05_A_original.wav','A – původní posloupnost')+player('S04_S05_B_S05_plus4dB.wav','B – pouze razítko +4 dB')+'</section>')
cards.append('<section><h2>L2 – dopis</h2>'+player('S07_A_original.wav','A – původní')+player('S07_B_plus4dB.wav','B – +4 dB')+'</section>')
(out/'OTEVRIT_POSLECH.html').write_text('<!doctype html><html lang="cs"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Aurora D13 – poslech</title><style>body{background:#0c1628;color:#f3f6fa;font:16px/1.6 system-ui,sans-serif;margin:0;padding:24px}main{max-width:760px;margin:auto}h1{color:#d4ae63}section{border:1px solid #7891a5;border-radius:16px;padding:18px;margin:16px 0;background:#142338}audio{display:block;width:100%;margin:12px 0}a{color:#d4ae63}.sample{margin:12px 0}small{color:#c0d6e4}</style><main><h1>Aurora D13 – zvuková přejímka</h1><p>Oddělený offline poslech. Žádné změny hry. Porovnej při stejné hlasitosti zařízení. I01 zvol A/B; L2 zvol A (beze změny) nebo B. Varianta B je pouze poslechový návrh gainu, nikoli nová verze schválených MP3.</p>'+''.join(cards)+'<small>Zvuky nejsou součástí produkčního balíku. Náklady 0 Kč. Přesná evidence v AUDITION_REPORT.json.</small></main></html>',encoding='utf8')
report={'approved_source_sha256':pins,'bell_candidates':results,'L2':{'S05':'original vs +4 dB after unchanged S04','S07':'original vs +4 dB','status':'AUDITION_ONLY'},'outputs':{p.name:digest(p) for p in out.iterdir() if p.is_file()},'cost_czk':0}
(out/'AUDITION_REPORT.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
print('R2_AUDITION '+json.dumps({'bell':results,'L2':'four local WAV candidates verified from pinned MP3','count':len(list(out.iterdir()))},ensure_ascii=False))
