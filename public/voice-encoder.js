// 60 ms at 16 kHz. Keep 300 ms of room tone after speech.
class VoiceEncoder extends AudioWorkletProcessor {
  frame=new Float32Array(960);
  pos=0;
  power=0;
  tail=0;
  process(inputs){
    const samples=inputs[0]?.[0];
    if(!samples)return true;
    for(const raw of samples){
      const x=Math.max(-1,Math.min(1,raw));
      this.power+=x*x;
      this.frame[this.pos++]=x;
      if(this.pos===960){
        if(this.power/960>0.000009)this.tail=6;
        if(this.tail>0){this.port.postMessage(this.frame);this.tail--;}
        this.pos=this.power=0;
      }
    }
    return true;
  }
}
registerProcessor("zuno-voice",VoiceEncoder);
