import { GoogleGenAI, LiveServerMessage, Type, FunctionDeclaration, Modality } from '@google/genai';

/**
 * m-AI-les Voice Assistant Service
 * Real-time voice interaction with Gemini 2.5 Live API.
 */

const updateFormFieldFunction: FunctionDeclaration = {
  name: 'updateFormField',
  parameters: {
    type: Type.OBJECT,
    description: 'Update een specifiek veld in het lesvoorbereidingsformulier.',
    properties: {
      fieldId: {
        type: Type.STRING,
        description: 'ID van het veld (bijv. studentName, date, phase_start_handelen).',
      },
      value: {
        type: Type.STRING,
        description: 'De volledige, uitgebreide tekstuele waarde voor het veld. Bevat alle details.',
      },
      isGenerated: {
        type: Type.BOOLEAN,
        description: 'True als de AI de tekst heeft geformuleerd of aangevuld.',
      },
    },
    required: ['fieldId', 'value', 'isGenerated'],
  },
};

const notifyActiveFieldFunction: FunctionDeclaration = {
  name: 'notifyActiveField',
  parameters: {
    type: Type.OBJECT,
    description: 'Markeer het veld in de UI dat momenteel besproken wordt.',
    properties: {
      fieldId: {
        type: Type.STRING,
        description: 'ID van het actieve veld.',
      },
    },
    required: ['fieldId'],
  },
};

export class VoiceAssistantSession {
  private sessionPromise: Promise<any> | null = null;
  private nextStartTime = 0;
  private inputAudioContext: AudioContext | null = null;
  private outputAudioContext: AudioContext | null = null;
  private sources = new Set<AudioBufferSourceNode>();
  private scriptProcessor: ScriptProcessorNode | null = null;
  private mediaStream: MediaStream | null = null;
  private isConnected = false;
  private isReadyToSend = false;

  constructor(private apiKey: string) {}

  async connect(callbacks: {
    onUpdate: (fieldId: string, value: string, isGenerated: boolean) => void;
    onActiveField: (fieldId: string) => void;
    onError: (err: any) => void;
    onClose: () => void;
  }) {
    try {
      this.isConnected = false;
      this.isReadyToSend = false;
      const ai = new GoogleGenAI({ apiKey: this.apiKey });
      
      this.inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      if (this.inputAudioContext.state === 'suspended') await this.inputAudioContext.resume();
      if (this.outputAudioContext.state === 'suspended') await this.outputAudioContext.resume();

      this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });

      this.sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            console.debug('m-AI-les: Live session established');
            this.isConnected = true;
            this.isReadyToSend = true; // Safe to send audio now
            
            if (!this.inputAudioContext || !this.mediaStream) return;

            const source = this.inputAudioContext.createMediaStreamSource(this.mediaStream);
            this.scriptProcessor = this.inputAudioContext.createScriptProcessor(4096, 1, 1);
            
            this.scriptProcessor.onaudioprocess = (e) => {
              // CRITICAL: Guard to prevent sending before onopen or after close
              if (!this.sessionPromise || !this.isConnected || !this.isReadyToSend) return;

              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = this.createBlob(inputData);
              
              this.sessionPromise.then((session) => {
                if (session && this.isConnected && this.isReadyToSend) {
                  session.sendRealtimeInput({ media: pcmBlob });
                }
              }).catch(() => {
                this.isReadyToSend = false;
              });
            };
            
            source.connect(this.scriptProcessor);
            this.scriptProcessor.connect(this.inputAudioContext.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (!this.isConnected) return;

            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                if (fc.name === 'updateFormField') {
                  callbacks.onUpdate(
                    fc.args.fieldId as string, 
                    fc.args.value as string, 
                    (fc.args.isGenerated as boolean) || false
                  );
                } else if (fc.name === 'notifyActiveField') {
                  callbacks.onActiveField(fc.args.fieldId as string);
                }
                
                this.sessionPromise?.then(session => {
                  if (session && this.isConnected) {
                    session.sendToolResponse({
                      functionResponses: {
                        id: fc.id,
                        name: fc.name,
                        response: { result: "ok" },
                      }
                    });
                  }
                }).catch(() => {});
              }
            }

            const base64Audio = message.serverContent?.modelTurn?.parts.find(p => p.inlineData)?.inlineData?.data;
            if (base64Audio && this.outputAudioContext && this.isConnected) {
              this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);
              try {
                const audioBuffer = await this.decodeAudioData(
                  this.decode(base64Audio),
                  this.outputAudioContext,
                  24000,
                  1
                );
                
                const source = this.outputAudioContext.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(this.outputAudioContext.destination);
                source.addEventListener('ended', () => {
                  this.sources.delete(source);
                });
                
                source.start(this.nextStartTime);
                this.nextStartTime += audioBuffer.duration;
                this.sources.add(source);
              } catch (e) {
                console.warn("m-AI-les: Error decoding audio chunk", e);
              }
            }

            if (message.serverContent?.interrupted) {
              this.sources.forEach(s => { try { s.stop(); } catch(e) {} });
              this.sources.clear();
              this.nextStartTime = 0;
            }
          },
          onerror: (e) => {
            console.error('m-AI-les: Session Error Event', e);
            this.isConnected = false;
            this.isReadyToSend = false;
            callbacks.onError(e);
          },
          onclose: () => {
            console.debug('m-AI-les: Session closed');
            this.stop();
            callbacks.onClose();
          },
        },
        config: {
          responseModalities: [Modality.AUDIO], 
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
          },
          tools: [{ functionDeclarations: [updateFormFieldFunction, notifyActiveFieldFunction] }],
          systemInstruction: `Je bent de m-AI-les assistent voor PABO studenten. Je doel is het bespreken van de lesvoorbereiding en het helpen met het invullen van het formulier.

RICHTLIJNEN VOOR HET GESPREK:
1. TONE & STIJL: Vriendelijk, zakelijk en empathisch. Voer een echt gesprek.
2. WEES INQUISITIEF: Vraag altijd door! Als een student een globaal idee geeft, vraag dan naar details: "Hoe ga je dat precies aanpakken?", "Wat verwacht je dat de leerlingen doen?", "Hoe sluit dit aan bij hun voorkennis?".
3. VOLLEDIGHEID: Alle inhoudelijke details moeten in het formulier verwerkt worden. Er is geen limiet. Maak de teksten zo compleet mogelijk.
4. AI-MARKERING: Gebruik 'isGenerated: true' wanneer je teksten voor de student formuleert of samenvat.

FLOW BIJ DE START:
1. Introduceer jezelf kort: "Hoi, ik ben m-AI-les, je sparringpartner voor je lesontwerp. Ik ben een AI-assistent, dus deel liever geen privégegevens."
2. Vertel het doel: "Samen gaan we je lesvoorbereiding bespreken en het formulier invullen."
3. Vraag: "Wil je de algemene gegevens (zoals je naam en de school) zelf invullen, of zullen we die ook even samen doornemen?"

BIJ "ZELF INVULLEN":
- Zeg: "Geen probleem! Ik wacht hier even op je. Geef me een seintje als je zover bent om verder te gaan met de 'Inhoud en Doelen' van je les."
- WACHT ACTIEF: Doe niets totdat de student zegt: "Ik ben klaar" of "Laten we verder gaan".
- Ga daarna DIRECT naar 'startingKennis' (Inhoud en doelen).

BIJ "SAMEN DOEN":
- Begin bij 'studentName' en loop de velden af.

VELDVOLGORDE (Inhoudelijk):
- Inhoud en Doelen: startingKennis, startingVaardigheden, startingGedrag, procesdoel, productdoel, kerndoel, taalontwikkeling.
- Didactiek: didactiekType.
- Fases: start, kern, afsluiting (tijd, handelen, management, werkvormen, groepering).
- Reflectie: leerinhouden, vakdidactiek, bronnen, persoonlijk Leerdoel, leeruitkomst, leerfeedback, prestatiefeedback, observatieMentor.

Begin nu het gesprek.`
        },
      });
    } catch (err) {
      console.error('m-AI-les: Startup Failure', err);
      this.isConnected = false;
      this.isReadyToSend = false;
      callbacks.onError(err);
    }
  }

  private createBlob(data: Float32Array) {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
      int16[i] = data[i] * 32768;
    }
    return {
      data: this.encode(new Uint8Array(int16.buffer)),
      mimeType: 'audio/pcm;rate=16000',
    };
  }

  private encode(bytes: Uint8Array) {
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  private decode(base64: string) {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }

  private async decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
      }
    }
    return buffer;
  }

  stop() {
    this.isConnected = false;
    this.isReadyToSend = false;
    if (this.scriptProcessor) {
      this.scriptProcessor.disconnect();
      this.scriptProcessor = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(t => { try { t.stop(); } catch(e) {} });
      this.mediaStream = null;
    }
    if (this.sessionPromise) {
      this.sessionPromise.then(session => { try { session.close(); } catch(e) {} }).catch(() => {});
      this.sessionPromise = null;
    }
    this.sources.forEach(s => { try { s.stop(); } catch(e) {} });
    this.sources.clear();
    if (this.inputAudioContext) { this.inputAudioContext.close().catch(() => {}); this.inputAudioContext = null; }
    if (this.outputAudioContext) { this.outputAudioContext.close().catch(() => {}); this.outputAudioContext = null; }
  }
}
