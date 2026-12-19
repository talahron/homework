import base64, io, json, subprocess, sys, wave
from piper_tts import PiperVoice, SynthesisConfig
if len(sys.argv) != 2:
    raise SystemExit('Usage: render-reading-audio.py PATH_TO_HEBREW_ONNX < dataset.json')
model=PiperVoice.load(sys.argv[1])
config=SynthesisConfig(length_scale=1.17,noise_scale=0.5,noise_w_scale=0.333)
bank=json.load(sys.stdin)
out={}
for level, items in bank.items():
    for item in items:
        b=io.BytesIO()
        with wave.open(b,'wb') as f:
            model.synthesize_wav(item['question'],f,config)
        wav=b.getvalue()
        mp3=subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-i','pipe:0','-ac','1','-ar','22050','-c:a','libmp3lame','-b:a','24k','-f','mp3','pipe:1'],input=wav,stdout=subprocess.PIPE,check=True).stdout
        out[item['id']]=base64.b64encode(mp3).decode()
print('export const readingAudio = '+json.dumps(out,separators=(',',':'))+';')
