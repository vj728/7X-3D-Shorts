"""Render a local Three.js timeline with recorded narration. Run with --help."""
from pathlib import Path
import argparse, base64, functools, http.server, json, math, shutil, subprocess, threading
from playwright.sync_api import sync_playwright, Error

def probe(path):
    return json.loads(subprocess.check_output(['ffprobe','-v','error','-show_format','-show_streams','-of','json',str(path)]))

class Local(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def list_directory(self,path): self.send_error(403)
    def guess_type(self,path):
        if path.endswith(('.js','.mjs')): return 'text/javascript'
        return super().guess_type(path)

def run():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('scene',type=Path,help='Dedicated static scene folder with index.html')
    p.add_argument('audio',type=Path)
    p.add_argument('output',type=Path,help='New empty output folder')
    p.add_argument('--srt',type=Path,help='UTF-8 timed captions. Required for both exports.')
    p.add_argument('--preview',help='Comma-separated times in seconds. Saves stills only.')
    p.add_argument('--fps',type=int,default=30)
    p.add_argument('--font',default='Arial',help='Installed font family for captions')
    a=p.parse_args()
    if not all(shutil.which(n) for n in ('ffmpeg','ffprobe')): p.error('Install FFmpeg and ffprobe.')
    scene=a.scene.resolve(); audio=a.audio.resolve(); out=a.output.resolve()
    if not (scene/'index.html').is_file() or not audio.is_file(): p.error('Missing index.html or narration')
    if out.is_relative_to(scene) or audio.is_relative_to(scene): p.error('Keep output and voiceover outside the public scene directory')
    if not 1<=a.fps<=120: p.error('Invalid frame rate')
    if not a.preview and (not a.srt or not a.srt.is_file()): p.error('Supply --srt or --preview')
    if any(c in a.font for c in "',;:[]"): p.error('Use a plain font name')
    info=probe(audio)
    if not any(s['codec_type']=='audio' for s in info['streams']): p.error('No audio')
    duration=float(info['format']['duration'])
    count=math.ceil(duration*a.fps-1e-7)
    print(f'{duration:.3f}s / {count} frames',flush=True)
    if a.preview:
        times=[float(t) for t in a.preview.split(',')]
        if not all(0<=t<duration for t in times): p.error('Preview time outside recording')
    else: times=(i/a.fps for i in range(count))
    if out.exists() and any(out.iterdir()): p.error('Choose a new output folder to preserve earlier work')
    frames=out/'frames'; frames.mkdir(parents=True)
    if not a.preview: shutil.copyfile(a.srt,out/'captions.srt')
    handler=functools.partial(Local,directory=str(scene))
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        try:
            try: browser=pw.chromium.launch(channel='chrome',headless=True)
            except Error: browser=pw.chromium.launch(headless=True)
            page=browser.new_page()
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
            origin='http://127.0.0.1:'+str(server.server_port)
            page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
            page.goto(origin+'/')
            try: page.wait_for_function("window.ready===true && typeof window.frame==='function'",timeout=60000)
            except Error as exc: raise RuntimeError(errors or 'Scene did not initialize') from exc
            for i,t in enumerate(times):
                blob=page.evaluate('t=>window.frame(t)',t)
                if errors: raise RuntimeError(errors[:3])
                data=base64.b64decode(blob,validate=True)
                if not data.startswith(b'\xff\xd8'): raise ValueError('frame(t) must return JPEG base64')
                name=f'{i:06d}.jpg' if not a.preview else f'{i:03d}-{t:.3f}s.jpg'
                (frames/name).write_bytes(data)
                if i%120==0: print(name,flush=True)
            browser.close()
        finally: server.shutdown()
    if a.preview: return
    vf="scale=out_range=tv,format=yuv420p"
    sub=",subtitles=captions.srt:force_style='Fontname="+a.font+",Bold=1,Fontsize=9.6,Outline=0.57,Shadow=0.38,MarginV=59'"
    for file,fx in [('clean.mp4',vf),('captioned.mp4',vf+sub)]:
        subprocess.run(['ffmpeg','-nostdin','-v','error','-n','-framerate',str(a.fps),'-i','frames/%06d.jpg','-i',str(audio),'-map','0:v:0','-map','1:a:0','-vf',fx,'-c:v','libx264','-crf','16','-preset','veryfast','-c:a','aac','-b:a','192k','-movflags','+faststart',file],cwd=out,check=True)
        meta=probe(out/file)
        v=next(s for s in meta['streams'] if s['codec_type']=='video')
        sound=next(s for s in meta['streams'] if s['codec_type']=='audio')
        if int(v['nb_frames'])!=count or v['width']*16!=v['height']*9 or abs(float(sound['duration'])-float(v['duration']))>.1:
            raise RuntimeError('Check frame count, aspect ratio or audio sync in '+file)
        print(file,v['width'],v['height'],v['nb_frames'],sound['duration'],flush=True)
if __name__=='__main__': run()
