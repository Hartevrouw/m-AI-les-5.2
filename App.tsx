import React, { useState, useCallback, useRef, useEffect, useMemo, memo } from 'react';
import Header from './components/Header';
import { FormState, initialFormState } from './types';
import { LogoIcon } from './constants';
import { VoiceAssistantSession } from './services/geminiService';

const STORAGE_KEY = 'm-ai-les-draft-v4';

const ORDERED_FIELDS = [
  "studentName", "date", "lessonTitle", "stageGroup", "studentCount", 
  "schoolName", "schoolLocation", "instituteCoach", "studentCoach", 
  "workplaceSupervisor", "schoolCoach", "startingKennis", "startingVaardigheden", 
  "startingGedrag", "procesdoel", "productdoel", "kerndoel", "taalontwikkeling", 
  "didactiekType", "phase_start_tijd", "phase_start_handelen", "phase_start_management", 
  "phase_start_werkvormen", "phase_start_groepering", "phase_kern_tijd", 
  "phase_kern_handelen", "phase_kern_management", "phase_kern_werkvormen", 
  "phase_kern_groepering", "phase_afsluiting_tijd", "phase_afsluiting_handelen", 
  "phase_afsluiting_management", "phase_afsluiting_werkvormen", "phase_afsluiting_groepering", 
  "leerinhouden", "vakdidactiek", "bronnen", "persoonlijkLeerdoel", "leeruitkomst", 
  "leerfeedback", "prestatiefeedback", "observatieMentor"
];

// --- Memoized UI Components ---

const PageHeader = memo(({ title }: { title: string }) => (
  <div className="bg-[#663366] text-white px-4 py-2 font-bold text-lg mb-4 tracking-wide uppercase shadow-sm">
    {title}
  </div>
));

const AiBadge = () => (
  <div className="absolute top-1 right-1 flex items-center gap-0.5 bg-purple-100 border border-purple-300 text-purple-700 px-1 rounded-[4px] text-[8px] font-black uppercase tracking-tighter shadow-sm pointer-events-none no-print">
    <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-pulse"></span>
    m-AI-les
  </div>
);

const PrintAiMarker = () => (
  <span className="hidden print:inline text-[8px] text-purple-400 ml-1 font-bold align-super">† AI</span>
);

const InfoGridRow = memo(({ label1, id1, val1, placeholder1, label2, id2, val2, placeholder2, special, activeFieldId, completedFields, aiGeneratedFields, onUpdate }: any) => {
  const isActive1 = activeFieldId === id1;
  const isActive2 = activeFieldId === id2;
  const isAi1 = aiGeneratedFields.includes(id1);
  const isAi2 = aiGeneratedFields.includes(id2);
  
  return (
    <div className={`flex flex-col md:flex-row border-b border-gray-400 transition-colors duration-300 ${isActive1 || isActive2 ? 'bg-purple-100/50' : ''}`}>
      <div className="md:w-1/4 bg-[#663366]/10 p-2 font-bold text-xs border-r border-gray-400 flex items-center justify-between">
        {label1}
        {completedFields.has(id1) && <span className="text-green-600">✓</span>}
      </div>
      <div id={`field-${id1}`} className={`md:w-1/4 p-2 border-r border-gray-400 relative ${isActive1 ? 'ring-2 ring-inset ring-[#663366]' : ''} ${isAi1 ? 'bg-purple-50/30' : ''}`}>
        {isAi1 && <AiBadge />}
        <input className="w-full text-xs italic bg-transparent outline-none" value={val1} onChange={e => onUpdate(id1, e.target.value)} placeholder={placeholder1} />
        {isAi1 && <PrintAiMarker />}
      </div>
      <div className="md:w-1/4 bg-[#663366]/10 p-2 font-bold text-xs border-r border-gray-400 flex items-center justify-between">
        {label2}
        {completedFields.has(id2) && <span className="text-green-600">✓</span>}
      </div>
      <div id={`field-${id2}`} className={`md:w-1/4 p-2 flex gap-1 relative ${isActive2 ? 'ring-2 ring-inset ring-[#663366]' : ''} ${isAi2 ? 'bg-purple-50/30' : ''}`}>
        {isAi2 && <AiBadge />}
        {special ? special : <input className="w-full text-xs italic bg-transparent outline-none" value={val2} onChange={e => onUpdate(id2, e.target.value)} placeholder={placeholder2} />}
        {isAi2 && <PrintAiMarker />}
      </div>
    </div>
  );
});

const BoxField = memo(({ title, prompt, id, value, activeFieldId, completedFields, aiGeneratedFields, onUpdate }: any) => {
  const isActive = activeFieldId === id;
  const isAi = aiGeneratedFields.includes(id);

  return (
    <div id={`field-${id}`} className={`mb-4 border border-gray-400 rounded-sm transition-all duration-300 ${isActive ? 'ring-2 ring-[#663366] bg-purple-100/30 shadow-md' : 'bg-white'} ${isAi ? 'bg-purple-50/20' : ''}`}>
      <div className="bg-[#f9f9f9] p-2 border-b border-gray-400 flex justify-between items-center relative">
        <span className="font-bold text-sm uppercase tracking-tight">{title}</span>
        <div className="flex items-center gap-2">
          {isAi && <AiBadge />}
          {completedFields.has(id) && <span className="text-green-600 font-bold">✓</span>}
        </div>
      </div>
      <div className="p-2 relative">
        <p className="text-[10px] text-gray-500 italic mb-1">{prompt}</p>
        <textarea 
          className="w-full text-sm min-h-[60px] outline-none resize-none bg-transparent overflow-hidden h-auto" 
          value={value} 
          onChange={e => onUpdate(id, e.target.value)}
          onInput={(e: any) => {
            e.target.style.height = 'auto';
            e.target.style.height = e.target.scrollHeight + 'px';
          }}
          style={{ height: 'auto' }}
        />
        {isAi && <PrintAiMarker />}
      </div>
    </div>
  );
});

const CheckboxList = memo(({ phase, type, options, formData, onUpdate }: any) => {
  const selected = (formData.phases as any)[phase][type] as string[];
  return (
    <div className="flex flex-wrap gap-2 mt-1">
      {options.map((opt: string) => (
        <label key={opt} className="flex items-center gap-1 text-[10px] cursor-pointer">
          <input 
            type="checkbox" 
            checked={selected.includes(opt)} 
            onChange={() => onUpdate(`phase_${phase}_${type}`, opt)}
            className="accent-[#663366] w-3 h-3"
          />
          {opt}
        </label>
      ))}
    </div>
  );
});

// --- Main App Component ---

const App: React.FC = () => {
  const [formData, setFormData] = useState<FormState>(initialFormState);
  const [isAssistantActive, setIsAssistantActive] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const [showSaveToast, setShowSaveToast] = useState(false);
  const [activeFieldId, setActiveFieldId] = useState<string | null>(null);
  const [completedFields, setCompletedFields] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  
  const sessionRef = useRef<VoiceAssistantSession | null>(null);

  const progress = useMemo(() => {
    return Math.min(100, Math.round((completedFields.size / ORDERED_FIELDS.length) * 100));
  }, [completedFields.size]);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.studentName || parsed.lessonTitle) {
          setFormData(parsed);
          setHasDraft(true);
        }
      } catch (e) {}
    }
  }, []);

  const handleFieldUpdate = useCallback((fieldId: string, value: any, isAiGenerated: boolean = false) => {
    setFormData(prev => {
      let newState: FormState;
      const updatedAiFields = isAiGenerated 
        ? (prev.aiGeneratedFields.includes(fieldId) ? prev.aiGeneratedFields : [...prev.aiGeneratedFields, fieldId])
        : prev.aiGeneratedFields.filter(f => f !== fieldId);

      if (fieldId.startsWith('phase_')) {
        const parts = fieldId.split('_');
        const phaseName = parts[1] as 'start' | 'kern' | 'afsluiting';
        const subField = parts[2];

        if (subField === 'werkvormen' || subField === 'groepering') {
          const currentList = (prev.phases[phaseName] as any)[subField] as string[];
          let newList: string[];
          if (Array.isArray(value)) {
            newList = value;
          } else {
            newList = currentList.includes(value) 
              ? currentList.filter(i => i !== value)
              : [...currentList, value];
          }
          newState = { ...prev, aiGeneratedFields: updatedAiFields, phases: { ...prev.phases, [phaseName]: { ...prev.phases[phaseName], [subField]: newList } } };
        } else {
          newState = { ...prev, aiGeneratedFields: updatedAiFields, phases: { ...prev.phases, [phaseName]: { ...prev.phases[phaseName], [subField]: value } } };
        }
      } else {
        newState = { ...prev, aiGeneratedFields: updatedAiFields, [fieldId]: value };
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
      return newState;
    });

    setCompletedFields(prev => {
      const next = new Set(prev);
      const isComplete = value && value.toString().length > 0 && value !== 'NVT';
      if (isComplete || value === 'NVT') next.add(fieldId);
      else next.delete(fieldId);
      return next;
    });
  }, []);

  const startAssistant = async () => {
    setShowConfirm(false);
    setError(null);
    const apiKey = process.env.API_KEY;
    if (!apiKey) return;
    try {
      const session = new VoiceAssistantSession(apiKey);
      await session.connect({
        onUpdate: (fid, val, isGen) => handleFieldUpdate(fid, val, isGen),
        onActiveField: (fid) => {
          setActiveFieldId(fid);
          // Auto scroll with offset
          const el = document.getElementById(`field-${fid}`);
          if (el) {
            const top = el.getBoundingClientRect().top + window.pageYOffset - 150;
            window.scrollTo({ top, behavior: 'smooth' });
          }
        },
        onError: (err) => {
          setError("Er is een verbindingsfout opgetreden. Herstart de assistent.");
          setIsAssistantActive(false);
        },
        onClose: () => {
          setIsAssistantActive(false);
          setActiveFieldId(null);
        }
      });
      sessionRef.current = session;
      setIsAssistantActive(true);
    } catch (e) {
      setError("Kon assistent niet starten.");
    }
  };

  const stopAssistant = () => {
    sessionRef.current?.stop();
    setIsAssistantActive(false);
    setActiveFieldId(null);
  };

  const downloadPDF = () => {
    const el = document.getElementById('lesson-form');
    if (!el) return;
    (window as any).html2pdf().from(el).set({
      margin: 10,
      filename: `m-AI-les_${formData.studentName || 'ontwerp'}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' },
    }).save();
  };

  return (
    <div className="min-h-screen flex flex-col text-gray-800 selection:bg-[#663366]/20">
      <Header />

      {hasDraft && (
        <div className="bg-[#FFEBCC] border-b border-[#663366] px-4 py-2 no-print">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <span className="text-sm font-medium">Concept gevonden! Wil je dit ontwerp verder bewerken?</span>
            <div className="flex gap-2">
              <button onClick={() => { setFormData(initialFormState); setHasDraft(false); }} className="text-xs text-gray-500 underline">Nieuw</button>
              <button onClick={() => setHasDraft(false)} className="bg-[#663366] text-white px-4 py-1.5 rounded-full text-xs font-bold">Hervatten</button>
            </div>
          </div>
        </div>
      )}

      {isAssistantActive && (
        <div className="sticky top-20 z-40 bg-white border-b border-purple-100 px-4 py-3 shadow-sm no-print">
          <div className="max-w-7xl mx-auto flex items-center gap-6">
            <div className="flex-grow">
               <div className="flex justify-between text-[11px] font-bold text-[#663366] mb-1.5 uppercase tracking-widest">
                 <span>Voortgang Lesontwerp</span>
                 <span>{progress}%</span>
               </div>
               <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                 <div className="bg-[#663366] h-full transition-all duration-700 ease-out" style={{ width: `${progress}%` }}></div>
               </div>
            </div>
            <div className="flex items-center gap-3 bg-red-50 px-4 py-1.5 rounded-full border border-red-100">
              <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse shadow-sm"></div>
              <span className="text-[11px] font-black text-red-600 uppercase tracking-tighter">Luisteren</span>
            </div>
          </div>
        </div>
      )}
      
      <main className="flex-grow p-4 md:p-8 max-w-[1050px] mx-auto w-full">
        {error && (
          <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded-sm">
            {error}
          </div>
        )}
        <div id="lesson-form" className="bg-white p-6 md:p-10 shadow-lg border border-gray-200 rounded-sm">
          
          <PageHeader title="I. Ontwerp Leeractiviteit (Algemeen)" />
          <div className="border border-gray-400 mb-12">
            <InfoGridRow label1="Naam student" id1="studentName" val1={formData.studentName} placeholder1="Naam student" label2="Datum" id2="date" val2={formData.date} placeholder2="DD-MM-JJJJ" activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />
            <InfoGridRow label1="Titel les" id1="lessonTitle" val1={formData.lessonTitle} placeholder1="Titel of thema" label2="Stagegroep + lln" id2="stageGroup"
                         activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate}
                         special={<>
                           <input id="field-stageGroup" className="w-1/2 text-xs italic bg-transparent outline-none border-r border-gray-400 mr-1" placeholder="Groep" value={formData.stageGroup} onChange={e => handleFieldUpdate('stageGroup', e.target.value)} />
                           <input id="field-studentCount" className="w-1/2 text-xs italic bg-transparent outline-none" placeholder="Aantal" value={formData.studentCount} onChange={e => handleFieldUpdate('studentCount', e.target.value)} />
                         </>} />
            <InfoGridRow label1="School" id1="schoolName" val1={formData.schoolName} placeholder1="Naam school" label2="Plaats" id2="schoolLocation" val2={formData.schoolLocation} placeholder2="Plaats" activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />
            <InfoGridRow label1="Instituutsopleider" id1="instituteCoach" val1={formData.instituteCoach} placeholder1="Naam" label2="Studentcoach" id2="studentCoach" val2={formData.studentCoach} placeholder2="Naam" activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />
            <InfoGridRow label1="Werkplekbegeleider" id1="workplaceSupervisor" val1={formData.workplaceSupervisor} placeholder1="Naam" label2="Schoolopleider" id2="schoolCoach" val2={formData.schoolCoach} placeholder2="Naam" activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />
          </div>

          <PageHeader title="II. Inhoud en Doelen" />
          <div className="mb-12">
            <h3 className="font-bold text-sm mb-3 text-[#663366]">1. Beginsituatie</h3>
            <BoxField title="Kennis" prompt="Wat weten de leerlingen al?" id="startingKennis" value={formData.startingKennis} activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />
            <BoxField title="Vaardigheden" prompt="Wat kunnen de leerlingen al?" id="startingVaardigheden" value={formData.startingVaardigheden} activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />
            <BoxField title="Gedrag" prompt="Specifieke aandachtspunten?" id="startingGedrag" value={formData.startingGedrag} activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />
            
            <h3 className="font-bold text-sm mb-3 mt-8 text-[#663366]">2. Leerdoelen</h3>
            <BoxField title="Procesdoel" id="procesdoel" value={formData.procesdoel} activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />
            <BoxField title="Productdoel" id="productdoel" value={formData.productdoel} activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />
            <BoxField title="Kerndoel (SLO)" id="kerndoel" value={formData.kerndoel} activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />

            <h3 className="font-bold text-sm mb-3 mt-8 text-[#663366]">3. Taal</h3>
            <BoxField title="Taalontwikkelingskans" id="taalontwikkeling" value={formData.taalontwikkeling} activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />
          </div>

          <PageHeader title="III. Didactische Opbouw" />
          <div className="mb-12">
            <div id="field-didactiekType" className={`border border-gray-400 p-3 flex gap-12 mb-6 text-xs transition-all ${activeFieldId === 'didactiekType' ? 'ring-2 ring-[#663366] bg-purple-100/30' : 'bg-white'} ${formData.aiGeneratedFields.includes('didactiekType') ? 'bg-purple-50/20' : ''}`}>
              <label className="flex items-center gap-3 font-bold cursor-pointer group relative">
                <input type="radio" checked={formData.didactiekType === 'directief'} onChange={() => handleFieldUpdate('didactiekType', 'directief')} className="w-4 h-4 accent-[#663366]" />
                <span className="group-hover:text-[#663366]">Directief (o.a. EDI)</span>
              </label>
              <label className="flex items-center gap-3 font-bold cursor-pointer group">
                <input type="radio" checked={formData.didactiekType === 'onderzoekend'} onChange={() => handleFieldUpdate('didactiekType', 'onderzoekend')} className="w-4 h-4 accent-[#663366]" />
                <span className="group-hover:text-[#663366]">Onderzoekend</span>
              </label>
              {formData.aiGeneratedFields.includes('didactiekType') && <AiBadge />}
            </div>

            <div className="overflow-x-auto border border-gray-400">
              <table className="w-full border-collapse text-[10px]">
                <thead>
                  <tr className="bg-gray-100 font-bold uppercase border-b border-gray-400">
                    <th className="border-r border-gray-400 p-2 w-20">Fase</th>
                    <th className="border-r border-gray-400 p-2 w-16 text-center">Tijd</th>
                    <th className="border-r border-gray-400 p-2">Handelen & Management</th>
                    <th className="border-r border-gray-400 p-2 w-32">Vorm & Groepering</th>
                  </tr>
                </thead>
                <tbody>
                  {['start', 'kern', 'afsluiting'].map((ph) => {
                    const phase = ph as 'start'|'kern'|'afsluiting';
                    const isPhaseActive = activeFieldId?.includes(`phase_${phase}`);
                    return (
                      <tr key={phase} className={`align-top border-b border-gray-400 transition-colors ${isPhaseActive ? 'bg-purple-100/20' : ''}`}>
                        <td className="border-r border-gray-400 p-3 font-black bg-[#f9f9f9] text-[#663366] uppercase text-center">{phase}</td>
                        <td id={`field-phase_${phase}_tijd`} className={`border-r border-gray-400 p-1 relative ${activeFieldId === `phase_${phase}_tijd` ? 'bg-purple-200' : ''}`}>
                          <input className="w-full text-center outline-none bg-transparent font-bold" placeholder="min" value={formData.phases[phase].tijd} onChange={e => handleFieldUpdate(`phase_${phase}_tijd`, e.target.value)} />
                        </td>
                        <td className="border-r border-gray-400 p-0">
                          <div id={`field-phase_${phase}_handelen`} className={`p-2 border-b border-gray-200 relative ${activeFieldId === `phase_${phase}_handelen` ? 'bg-purple-200' : ''} ${formData.aiGeneratedFields.includes(`phase_${phase}_handelen`) ? 'bg-purple-50/20' : ''}`}>
                            {formData.aiGeneratedFields.includes(`phase_${phase}_handelen`) && <AiBadge />}
                            <textarea className="w-full min-h-[80px] outline-none resize-none italic text-gray-600 bg-transparent" placeholder="Handelen..." value={formData.phases[phase].handelen} onChange={e => handleFieldUpdate(`phase_${phase}_handelen`, e.target.value)} />
                          </div>
                          <div id={`field-phase_${phase}_management`} className={`p-2 relative ${activeFieldId === `phase_${phase}_management` ? 'bg-purple-200' : ''} ${formData.aiGeneratedFields.includes(`phase_${phase}_management`) ? 'bg-purple-50/20' : ''}`}>
                            {formData.aiGeneratedFields.includes(`phase_${phase}_management`) && <AiBadge />}
                            <textarea className="w-full min-h-[60px] outline-none resize-none text-gray-500 bg-transparent" placeholder="Management & Afspraken..." value={formData.phases[phase].management} onChange={e => handleFieldUpdate(`phase_${phase}_management`, e.target.value)} />
                          </div>
                        </td>
                        <td className="p-2">
                           <div id={`field-phase_${phase}_werkvormen`} className={`${activeFieldId === `phase_${phase}_werkvormen` ? 'bg-purple-200 p-1 rounded' : ''}`}>
                             <p className="font-bold mb-1">Werkvorm:</p>
                             <CheckboxList phase={phase} type="werkvormen" options={['interactie', 'instructie', 'opdracht', 'spel', 'anders']} formData={formData} onUpdate={handleFieldUpdate} />
                           </div>
                           <div id={`field-phase_${phase}_groepering`} className={`mt-3 ${activeFieldId === `phase_${phase}_groepering` ? 'bg-purple-200 p-1 rounded' : ''}`}>
                             <p className="font-bold mb-1">Groepering:</p>
                             <CheckboxList phase={phase} type="groepering" options={['klassikaal', 'kring', 'groepen', 'tweetallen', 'individueel']} formData={formData} onUpdate={handleFieldUpdate} />
                           </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <PageHeader title="IV. Onderbouwing & Reflectie" />
          <div className="mb-8">
            <BoxField title="Leerinhouden" id="leerinhouden" value={formData.leerinhouden} activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />
            <BoxField title="Vakdidactiek" id="vakdidactiek" value={formData.vakdidactiek} activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />
            <BoxField title="Bronnen" id="bronnen" value={formData.bronnen} activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />
            <BoxField title="Persoonlijk Leerdoel" id="persoonlijkLeerdoel" value={formData.persoonlijkLeerdoel} activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />
            <BoxField title="Leeruitkomst" id="leeruitkomst" value={formData.leeruitkomst} activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />
            <BoxField title="Feedback (Leer)" id="leerfeedback" value={formData.leerfeedback} activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />
            <BoxField title="Feedback (Prestatie)" id="prestatiefeedback" value={formData.prestatiefeedback} activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />
            <BoxField title="Observatie Mentor" id="observatieMentor" value={formData.observatieMentor} activeFieldId={activeFieldId} completedFields={completedFields} aiGeneratedFields={formData.aiGeneratedFields} onUpdate={handleFieldUpdate} />
          </div>

          <div className="mt-12 pt-8 border-t border-gray-300 text-[10px] text-gray-400 italic flex justify-between items-center print:mt-4 print:pt-4">
            <div>Gegenereerd door m-AI-les - Jouw sparringpartner bij lesvoorbereiding.</div>
            {formData.aiGeneratedFields.length > 0 && (
              <div className="flex items-center gap-1 text-purple-600 font-bold">
                <span className="text-[14px]">†</span> AI-Gegenereerde of aangevulde secties
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="sticky bottom-0 bg-white border-t border-gray-200 p-4 shadow-2xl no-print">
        <div className="max-w-7xl mx-auto flex flex-wrap gap-6 items-center justify-center">
          <button onClick={() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(formData)); setShowSaveToast(true); setTimeout(() => setShowSaveToast(false), 3000); }} className="flex items-center gap-2.5 px-6 py-2.5 bg-gray-100 text-[#663366] rounded-full font-bold hover:bg-gray-200">Opslaan</button>
          <button onClick={() => isAssistantActive ? stopAssistant() : setShowConfirm(true)} className={`flex items-center gap-4 px-10 py-4 rounded-full font-black uppercase tracking-widest transition-all ${isAssistantActive ? 'bg-red-500 text-white animate-pulse' : 'bg-[#663366] text-[#FFEBCC]'}`}>
            <LogoIcon className={`w-7 h-7 ${isAssistantActive ? 'invert brightness-0' : ''}`} />
            <span>{isAssistantActive ? 'Stop Assistent' : 'Start m-AI-les'}</span>
          </button>
          <button onClick={downloadPDF} className="flex items-center gap-2.5 px-10 py-4 bg-teal-600 text-white rounded-full font-black uppercase hover:bg-teal-700 shadow-lg">PDF Export</button>
          <button onClick={() => { if(window.confirm("Formulier leegmaken?")) { setFormData(initialFormState); setCompletedFields(new Set()); } }} className="text-red-500 text-xs font-bold uppercase">Wis alles</button>
        </div>
      </footer>

      {showConfirm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[100] p-4 backdrop-blur-md">
          <div className="bg-white rounded-3xl max-w-lg w-full p-10 shadow-3xl">
            <h2 className="text-3xl font-black uppercase text-[#663366] mb-6">m-AI-les Assistent</h2>
            <div className="space-y-4 text-gray-600 mb-10 leading-relaxed">
              <p className="font-bold text-gray-800">Doel: Bespreken van de lesvoorbereiding en helpen met het invullen van het formulier.</p>
              <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 text-sm">
                <p className="font-bold text-amber-800 mb-1">Belangrijk om te weten:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Deze assistent is een <span className="font-bold">AI</span> en geen echt persoon.</li>
                  <li>Deel <span className="font-bold text-red-600">geen privégegevens</span> of vertrouwelijke informatie.</li>
                  <li>Het gesprek is bedoeld als ondersteuning bij je ontwerpkeuzes.</li>
                </ul>
              </div>
              <p className="text-sm">Weet je zeker dat je wilt beginnen met de spraakgestuurde assistent?</p>
            </div>
            <div className="flex gap-4 mt-8">
              <button onClick={() => setShowConfirm(false)} className="flex-1 py-4 border-2 border-gray-200 rounded-2xl font-black text-gray-400 hover:bg-gray-50 transition-colors uppercase tracking-widest">Terug</button>
              <button onClick={startAssistant} className="flex-1 py-4 bg-[#663366] text-white rounded-2xl font-black shadow-xl hover:bg-[#552255] transition-colors uppercase tracking-widest">Start nu</button>
            </div>
          </div>
        </div>
      )}

      {showSaveToast && (
        <div className="fixed top-24 right-6 bg-[#663366] text-white px-8 py-4 rounded-2xl shadow-2xl z-50 font-bold">✓ Ontwerp opgeslagen!</div>
      )}
    </div>
  );
};

export default App;
