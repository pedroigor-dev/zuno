// 40 ms, 16 kHz mono. Logarithmic PCM, with a short tail after speech.
class VoiceEncoder extends AudioWorkletProcessor {
  frame=new Uint8Array(640);
  pos=0;
  power=0;
  tail=0;
  process(inputs){
    const samples=inputs[0]?.[0];
    if(!samples)return true;
    for(const raw of samples){
      const x=Math.max(-1,Math.min(1,raw));
      this.power+=x*x;
      this.frame[this.pos++]=128+Math.round(Math.sign(x)*127*Math.log1p(255*Math.abs(x))/Math.log(256));
      if(this.pos===640){
        if(this.power/640>0.000009)this.tail=8;
        if(this.tail>0){this.port.postMessage(this.frame);this.tail--;}
        this.pos=this.power=0;
      }
    }
    return true;
  }
}
registerProcessor("zuno-voice",VoiceEncoder);
