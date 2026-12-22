import argparse, base64, io, json, subprocess, sys, wave
from piper_tts import PiperVoice, SynthesisConfig
parser=argparse.ArgumentParser(description='Render Hebrew question clips offline from the reading bank on stdin.')
parser.add_argument('model',help='Path to the Hebrew ONNX voice')
parser.add_argument('--length-scale',type=float,default=1.08)
args=parser.parse_args()
model=PiperVoice.load(args.model)
config=SynthesisConfig(length_scale=args.length_scale,noise_scale=0.5,noise_w_scale=0.333)
bank=json.load(sys.stdin)
out={}
for level, items in bank.items():
    for item in items:
        b=io.BytesIO()
        with wave.open(b,'wb') as f:
            model.synthesize_wav(item['question'],f,config)
        wav=b.getvalue()
        mp3=subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-i','pipe:0','-ac','1','-ar','22050','-c:a','libmp3lame','-b:a','40k','-f','mp3','pipe:1'],input=wav,stdout=subprocess.PIPE,check=True).stdout
        out[item['id']]=base64.b64encode(mp3).decode()
print('export const readingAudio = '+json.dumps(out,separators=(',',':'))+';')
